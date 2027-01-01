// Track AM-10161: the boardroom meeting command of the base plugin, and the business-area files. What Claude does in a meeting is checked
// by the live cases (boardroom-live.test.mjs); this checks what must be deterministic. TC numbers are those of the track's test.md.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { REPO, PLUGIN_REL, buildPlugin } from '../../scripts/build-plugin.mjs';
import { AREAS, AREA_FILES, AREA_MAX_LINES, areaMd } from '../src/areas.mjs';
import { AREA_GITIGNORE_LINES, writeScaffold, renderScaffold } from '../src/newproject/scaffold.mjs';
import { isPlaceholderOnly } from '../src/board-docs.mjs';
import { parseKpis } from '../src/kpis.mjs';
import { connect } from './helpers/mcp.mjs';
import { FAKES } from './helpers/fakes.mjs';
import { git, makeRepo, writeFile, commitAll, addRemote, rm, INDEX } from './helpers/repo.mjs';

const BASE = path.join(REPO, PLUGIN_REL);
const SKILL = path.join(REPO, '.claude/skills/laneconductor');
const command = (name) => fs.readFileSync(path.join(BASE, `commands/${name}.md`), 'utf8');
const source = (rel) => fs.readFileSync(path.join(SKILL, rel), 'utf8');
const TMP = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lc-boardroom-test-'));
const cleanup = [TMP];
const sessions = [];
after(async () => {
  await Promise.all(sessions.map((s) => s.close().catch(() => {})));
  rm(...cleanup);
});
let n = 0;
const fresh = () => path.join(TMP, `p${n++}`);
const read = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
const ANSWERS = { name: 'Fixture', summary: 'A small tool.' };

const ROOMS = {
  Strategy: 'CEO adviser', Product: 'Head of product', Engineering: 'CTO', Marketing: 'Head of marketing', Sales: 'Head of sales',
  Partnerships: 'Head of partnerships', Customers: 'Head of customers', 'Money and legal': 'CFO', People: 'Head of people',
};

test('the boardroom command carries its rules once, with the request after all of them', () => {
  const t = command('boardroom');
  assert.equal(t.split('$ARGUMENTS').length, 2, 'the request stands once: it can be hundreds of kilobytes');
  assert.ok(t.endsWith('\n\n$ARGUMENTS\n'), 'and nothing of the command comes after it');
  assert.doesNotMatch(t, /\$\d/, 'no positional placeholder that Claude Code would replace');
  assert.doesNotMatch(t, /(^|\s)!`|(^|\s)@[\w./~]/m, 'no shell line and no file mention in the command itself');
  for (const [room, role] of Object.entries(ROOMS)) assert.match(t, new RegExp(`\\| ${room} \\| ${role} \\|`), room);
  assert.match(t, /Write nothing before a yes/);
  assert.match(t, new RegExp(`at most ${AREA_MAX_LINES} lines`));
  assert.match(t, /### `ops\/tracks\.md` \(Search first/, 'how an approved piece of work is filed');
  assert.ok(!fs.existsSync(path.join(BASE, 'skills/laneconductor/ops/boardroom.md')), 'the rules are in the base once, in the command');
  assert.match(fs.readFileSync(path.join(BASE, 'skills/laneconductor/SKILL.md'), 'utf8'), /the `\/laneconductor:boardroom` command/);
  assert.equal(t, String(buildPlugin(REPO, 'base').get('commands/boardroom.md').content), 'on disk is what the generator builds');
});

// Review of 277923f8: a meeting in chat wrote the app's mark, a line nobody approved, and a file unlike the template.
test('a meeting in Claude writes no app mark, only approved lines, and says where a turned-down one goes', () => {
  const t = command('boardroom');
  assert.match(t, /A meeting here writes no `Boardroom decision` mark/);
  assert.doesNotMatch(t, /^- Keep a `Boardroom decision/m, 'the line that read as "add one"');
  assert.match(t, /Write only what the owner said yes to/);
  assert.match(t, /In a public repository, or one with no remote, all six area files and `boardroom\.md` go into\n\s*`\.gitignore` together/);
  assert.match(t, /Not now: <decision>, because <why>`, in the place the decision would have gone/);
});

test('the command carries the area template, for a file that a meeting creates', () => {
  const t = command('boardroom');
  for (const [, , question] of AREAS) assert.ok(t.includes(question), question);
});

test('the add-on prompt carries the meeting rules, and names no file that no plugin ships', async () => {
  const s = await connect(withIgnoredAreas({}));
  sessions.push(s);
  const { messages } = await s.client.getPrompt({ name: 'boardroom', arguments: {} });
  const text = messages[0].content.text;
  assert.match(text, /## Rooms and roles/);
  assert.match(text, /Write nothing before a yes/);
  assert.ok(text.includes(AREAS[0][2]), 'and the template of a new area file');
  assert.doesNotMatch(text, /ops\/boardroom\.md/);
  const built = String(buildPlugin(REPO, 'parallel').get('server/guides/boardroom.md').content);
  assert.ok(text.endsWith(built), 'the add-on ships the same text its prompt carries');
});

test('the answer shape and the request blocks are those of the contract', () => {
  const t = command('boardroom');
  const answer = JSON.parse(t.match(/```json\n(\{"lines".*)\n```/)[1]);
  assert.deepEqual(Object.keys(answer), ['lines', 'question', 'go', 'decisions']);
  assert.deepEqual(Object.keys(answer.lines[0]), ['room', 'text']);
  assert.deepEqual(Object.keys(answer.go), ['room', 'why']);
  assert.deepEqual(Object.keys(answer.decisions[0]), ['title', 'why', 'type', 'room', 'track', 'against', 'kpi', 'day']);
  for (const part of ['`roles:`', '`owner-holds:`', '`<owner>`', '`<information>`', '`<talk>`', '`data`']) assert.ok(t.includes(part), part);
});

test('one source for the area files: the skill template, the list of files and the scaffold code say the same', () => {
  const templates = source('setup/templates.md');
  const block = templates.match(/\*\*Business-area files\*\*[\s\S]*?```markdown\n([\s\S]*?)```/)[1];
  for (const area of AREAS) {
    const [stem, title, question] = area;
    assert.equal(block.replace('<Title>', title).replace('<Question>', question).trim(), areaMd(area).trim(), stem);
    assert.ok(templates.includes(`| ${title} | ${question} |`), `${title} in the table`);
    assert.ok(templates.includes(`\`${stem}.md\``) || templates.includes(`conductor/${stem}.md`), `${stem}.md is named`);
  }
  for (const name of ['setup', 'new-project']) {
    const t = command(name);
    assert.ok(t.includes('## Who and what') && t.includes('## Decisions'), `${name} carries the template`);
    assert.match(t, /or one with no remote, git-ignore all six/, `${name} carries the privacy rule`);
  }
});

test('TC-1: a new project gets the six files, each with its question and the answer given, and ignores them (no remote)', () => {
  const dir = fresh();
  writeScaffold(dir, { ...ANSWERS, areas: { marketing: 'Small shops,\nin their own forum.' } });
  for (const area of AREAS) {
    const text = read(dir, `conductor/${area[0]}.md`);
    assert.ok(text.includes(`> ${area[2]}`), `${area[0]} holds its question`);
    assert.ok(text.split('\n').length <= AREA_MAX_LINES);
  }
  assert.ok(read(dir, 'conductor/marketing.md').includes(`> ${AREAS[0][2]}\nSmall shops, in their own forum.\n`), 'the answer, on one line, under the question');
  const ignored = read(dir, '.gitignore').split('\n');
  for (const line of AREA_GITIGNORE_LINES) assert.ok(ignored.includes(line), line);
  git(dir, 'add', '--', 'conductor');
  assert.doesNotMatch(git(dir, 'status', '--porcelain'), /marketing|sales|partnerships|customers|money-and-legal|people/);
});

test('TC-2: an existing marketing.md stays as it is and the other five are added', () => {
  const dir = makeRepo({ files: { 'conductor/marketing.md': 'MINE\n' } });
  cleanup.push(dir);
  const r = writeScaffold(dir, ANSWERS, { firstTrack: false });
  assert.equal(read(dir, 'conductor/marketing.md'), 'MINE\n');
  assert.ok(r.skipped.includes('conductor/marketing.md'));
  assert.deepEqual(AREA_FILES.filter((f) => r.created.includes(`conductor/${f}`)), AREA_FILES.slice(1));
});

test('TC-3: every area question skipped leaves the question alone, nothing invented', () => {
  const files = renderScaffold(ANSWERS);
  for (const area of AREAS) assert.equal(files.get(`conductor/${area[0]}.md`), areaMd(area), area[0]);
  assert.ok(isPlaceholderOnly(files.get('conductor/sales.md')), 'the board shows no untouched file');
});

test('TC-4: a public project that commits its tracks still ignores the six; a private one with a remote does not', () => {
  const withRemote = (files) => {
    const dir = makeRepo({ files });
    cleanup.push(dir);
    cleanup.push(addRemote(dir));
    writeScaffold(dir, { ...ANSWERS, tracks: 'committed' }, { firstTrack: false });
    return dir;
  };
  const open = withRemote({ 'README.md': '# Tool\n\nAn open source tool.\n' });
  const ignored = read(open, '.gitignore').split('\n');
  for (const line of AREA_GITIGNORE_LINES) assert.ok(ignored.includes(line), line);
  assert.ok(!ignored.includes('conductor/tracks/'), 'the tracks stay committed');
  const offered = git(open, 'status', '--porcelain', '--untracked-files=all');
  assert.match(offered, /conductor\/product\.md/);
  for (const f of AREA_FILES) assert.ok(!offered.includes(f), `git does not offer ${f}`);
  const closed = withRemote({ 'README.md': '# Tool\n\nOur internal tool.\n' });
  assert.ok(!read(closed, '.gitignore').includes('conductor/sales.md'));
});

/** A repository as a new or public project has it: the area files on disk, git-ignored, never committed. */
function withIgnoredAreas(files) {
  const dir = makeRepo({ files: { '.gitignore': `${AREA_GITIGNORE_LINES.join('\n')}\n` } });
  cleanup.push(dir);
  for (const [stem, text] of Object.entries(files)) writeFile(dir, `conductor/${stem}.md`, text);
  return dir;
}

test('TC-12: the board shows the area files that hold something, and withholds one with personal data', () => {
  const dir = withIgnoredAreas({ marketing: areaMd(AREAS[0], 'Small shops.'), sales: areaMd(AREAS[1], `Ask ${FAKES['email address']} first.`), people: areaMd(AREAS[5]) });
  writeFile(dir, 'conductor/tracks/AM-601-one/index.md', INDEX(601, 'One', { lane: 'plan', status: 'queue' }));
  commitAll(dir);
  assert.doesNotMatch(git(dir, 'ls-files'), /marketing|sales|people/);
  const site = path.join(TMP, 'site');
  const r = spawnSync('node', [path.join(REPO, 'connector/bin/lc-board.mjs'), '--repo', dir, '--site', site, '--json'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const doc = JSON.parse(read(site, 'ctx/business.json'));
  assert.equal(doc.t, 'Business');
  assert.match(doc.md, /## marketing\.md[\s\S]*Small shops\./);
  assert.match(doc.md, /## sales\.md\n\n\*withheld: possible secret or personal data/);
  assert.ok(!doc.md.includes(FAKES['email address']) && !doc.md.includes('people.md'), 'no address, and no untouched file');
});

test('TC-13: get_context lists the six files, also when they are git-ignored', async () => {
  const dir = withIgnoredAreas(Object.fromEntries(AREAS.map((area) => [area[0], areaMd(area)])));
  const s = await connect(dir);
  sessions.push(s);
  const { manifest } = (await s.call('get_context')).env.data;
  assert.deepEqual(manifest.map((f) => f.name).filter((name) => AREA_FILES.includes(name)), AREA_FILES);
  const one = (await s.call('get_context', { files: ['sales.md'] })).env.data.files[0];
  assert.equal(one.content, areaMd(AREAS[1]));
});

test('kpis.md has a Now column, keeps Focus and names Serves; an untouched one is still a placeholder', () => {
  const made = renderScaffold({ ...ANSWERS, kpis: [{ metric: 'Weekly users', target: '50' }] }).get('conductor/kpis.md');
  for (const t of [made, source('setup/templates.md')]) {
    assert.match(t, /\| Focus \| Now \| Notes \|/);
    assert.match(t, /\*\*Serves\*\*/);
    assert.match(t, /`<value> on <date>, before <value> on <date>`/);
  }
  assert.deepEqual(parseKpis(made), [{ id: 'KPI-1', metric: 'Weekly users', focus: 'active' }]);
  assert.ok(isPlaceholderOnly(renderScaffold(ANSWERS).get('conductor/kpis.md')));
});

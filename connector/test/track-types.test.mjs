// Track AM-10167 Phase 5 (REQ-27 to REQ-29, TC-30 to TC-33): a track type for each room. The new types are worked like `support` (no code,
// no branch, no sub-agent, no KPI needed), and a money, legal, people or partnerships track in a project whose tracks are committed says
// in one line that it goes where the code goes. It warns; it never refuses.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildBoard, boardPageData, publishedType, TRACK_TYPES } from '../src/board.mjs';
import { createTrack } from '../src/tools/create-track.mjs';
import { outcomeCandidate } from '../src/owner-steps.mjs';
import { PRIVATE_GITIGNORE_LINES } from '../src/newproject/scaffold.mjs';
import { connect } from './helpers/mcp.mjs';
import { makeRepo, readFile, rm, git } from './helpers/repo.mjs';
import { runPage, restorePage, stubGlobal, unstub, all, cls } from './helpers/page-dom.mjs';
import { REPO, RELS } from '../../scripts/build-plugin.mjs';

const NEW = ['product', 'strategy', 'partnerships', 'finance', 'legal', 'people'];
const ALL = ['dev', 'marketing', 'sales', 'support', ...NEW, 'other'];
const SAYS = ['finance', 'legal', 'people', 'partnerships'];
const WHERE = /goes where the code goes/;

const cleanup = [];
const sessions = [];
after(async () => {
  await Promise.all(sessions.map((s) => s.close().catch(() => {})));
  rm(...cleanup);
  restorePage();
  unstub();
});
const session = async (files) => {
  const dir = makeRepo({ files });
  cleanup.push(dir);
  const s = await connect(dir);
  sessions.push(s);
  return { dir, s };
};
const create = (s, type) => s.call('create_track', { title: `A ${type} job`, problem: `Do the ${type} work.`, type });
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const flat = (t) => t.replace(/\s+/g, ' ');

test('TC-30: one list of types, in the board script, in create_track and on the board page', () => {
  assert.deepEqual(TRACK_TYPES, ALL);
  assert.deepEqual([...createTrack.input.shape.type.unwrap().options], ALL);
  const page = read('connector/src/board-page.html');
  assert.deepEqual(JSON.parse(page.match(/var TYPES = (\[[^\]]*\]);/)[1].replace(/'/g, '"')), ALL);
});

test('TC-30 and TC-32: the board publishes each new type; a word in no list still reads as dev', () => {
  for (const t of NEW) assert.equal(publishedType(` ${t.toUpperCase()} `), t);
  for (const t of ['design', 'content', 'research', 'money', 'hr', 'partnership']) assert.equal(publishedType(t), null, t);
});

test('TC-30: create_track accepts each new type, writes the marker, and the board page labels it', async () => {
  const { dir, s } = await session();
  const entries = [];
  for (const type of NEW) {
    const c = await create(s, type);
    assert.equal(c.isError, false, `${type}: ${c.text}`);
    const folder = c.env.data.files_created[0].split('/')[2];
    const index = readFile(dir, `conductor/tracks/${folder}/index.md`);
    assert.match(index, new RegExp(`^\\*\\*Type\\*\\*: ${type}$`, 'm'));
    entries.push({ folder, index: { content: index } });
  }
  assert.equal((await create(s, 'design')).isError, true, 'a word in no list is still refused, as before');
  const data = boardPageData(buildBoard(entries, { generatedAt: '2027-01-01T10:00:00.000Z', project: 'Types' }));
  assert.deepEqual(data.tracks.map((t) => t.y).sort(), [...NEW].sort());
  stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const ids = await runPage(async () => ({ ok: true, status: 200, json: async () => data }));
  const chips = ids['type-chips'].children;
  assert.deepEqual(chips.map((c) => c.dataset.type), ['all', ...NEW]);
  assert.deepEqual(chips.map((c) => c._text), ['All', 'Product', 'Strategy', 'Partnerships', 'Finance', 'Legal', 'People']);
  assert.deepEqual(all(ids.lanes, cls('typetag')).map((x) => x.textContent).sort(), [...NEW].sort());
  unstub();
});

test('TC-31 and TC-32: a new type needs no KPI, and no shipped text names only the old types as the ones without code', () => {
  const closed = (type) => outcomeCandidate({ Lane: 'done', 'Lane Status': 'success', Type: type });
  assert.equal(closed('marketing'), true, 'control: a marketing track with no outcome is a candidate');
  for (const type of NEW) assert.equal(closed(type), false, type);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const files = [...walk(path.join(REPO, '.claude/skills/laneconductor')).filter((f) => !f.includes('/legacy/')), ...walk(path.join(REPO, 'connector/guides')),
    ...Object.values(RELS).flatMap((r) => walk(path.join(REPO, r)))].filter((f) => f.endsWith('.md'));
  files.push(path.join(REPO, 'connector/src/commands.mjs'), path.join(REPO, 'scripts/plugin-texts.mjs'));
  const old = /sales`?,? `?support`?,? (or )?`?other|sales\|support\|other/;
  assert.deepEqual(files.filter((f) => old.test(flat(fs.readFileSync(f, 'utf8')))).map((f) => path.relative(REPO, f)), []);
});

test('TC-33: where tracks are committed, a money, legal, people or partnerships track says in one line that it goes where the code goes', async () => {
  const { dir, s } = await session();
  for (const type of SAYS) {
    const c = await create(s, type);
    assert.equal(c.isError, false, 'it warns, it never refuses');
    const said = c.env.warnings.filter((w) => WHERE.test(w));
    assert.equal(said.length, 1, `${type}: ${JSON.stringify(c.env.warnings)}`);
    assert.ok(said[0].includes(type) && !said[0].includes('\n') && said[0].length <= 160, said[0]);
    assert.ok(git(dir, 'ls-files', c.env.data.files_created[0]), 'the track is committed');
  }
  for (const type of ['dev', 'marketing', 'sales', 'support', 'product', 'strategy', 'other']) {
    const c = await create(s, type);
    assert.deepEqual(c.env.warnings.filter((w) => WHERE.test(w)), [], type);
  }
});

test('TC-33: private (git-ignored) tracks get no such line', async () => {
  const { s } = await session({ '.gitignore': `${PRIVATE_GITIGNORE_LINES.join('\n')}\n` });
  for (const type of SAYS) {
    const c = await create(s, type);
    assert.equal(c.isError, false);
    assert.deepEqual(c.env.warnings.filter((w) => WHERE.test(w)), [], type);
  }
});

test('the new-track steps name every type and say the line, in the skill and in the commands that carry them', () => {
  const files = ['.claude/skills/laneconductor/ops/tracks.md', ...['new', 'bug', 'feature'].map((n) => `${RELS.base}/commands/${n}.md`)];
  for (const f of files) {
    const t = flat(read(f));
    assert.ok(t.includes(`**Type**: [${ALL.join('|')}]`), `${f}: the type list`);
    assert.match(t, /A committed `finance`, `legal`, `people` or `partnerships` track: say in one line that it goes where the code goes\./, f);
  }
  const skill = flat(read(`${RELS.base}/skills/laneconductor/SKILL.md`));
  assert.ok(skill.includes(`| \`**Type**\` | ${ALL.map((t) => `\`${t}\``).join(', ')}. `), 'SKILL.md names every type');
});

test('the meeting lists the new types for a decision and says which area each type means without a Room line', () => {
  const t = flat(read(`${RELS.base}/commands/boardroom.md`));
  assert.ok(t.includes(`\`type\` is ${ALL.slice(0, -1).map((x) => `\`${x}\``).join(', ')} or \`other\``), 'the types of a decision');
  assert.ok(t.includes('dev is Engineering, marketing is Marketing, sales is Sales, support is Customers, product is Product, strategy is Strategy, partnerships is Partnerships, finance and legal are Money and legal, people is People.'), 'the area of each type');
});

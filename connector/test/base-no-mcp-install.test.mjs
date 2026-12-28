// The base (the plugin submitted to Anthropic's directory) shows NO command that installs, adds a marketplace for or updates any plugin, its
// own included. The directory's automatic check refused 1.10.0 ("Plugin text adds a server the plugin does not declare") and 1.10.2 and 1.10.3
// ("Needs a person's approval", whose examples include "have Claude or the user install another plugin"). The base NAMES each add-on and
// skill, what it installs and where it comes from; the add-ons' own texts keep the commands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO, RELS, NAMES, CATALOG_REL, DEPLOY_REL, REPO_URL, buildPlugin, buildAll, installBlock, deployInstallBlock } from '../../scripts/build-plugin.mjs';
import { entryLine, installCommands, getItBlock, laneOfferBlock, skillsCatalogBlock, OFFER_RULES, SHORT_RULE, MARKETPLACE_SOURCE } from '../../scripts/plugin-texts.mjs';

const catalog = JSON.parse(fs.readFileSync(path.join(REPO, CATALOG_REL), 'utf8'));
const FLAGGED = catalog.entries.filter((e) => e.adds_mcp_server === true);
const walk = (dir, rel = '') => fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(dir, path.join(rel, d.name)) : [path.join(rel, d.name)]));
/** Every file of the base, as built now and as committed on disk (the two must both be clean). */
const BASE = [
  ...[...buildPlugin(REPO, 'base')].map(([rel, f]) => [`built:${rel}`, String(f.content)]),
  ...walk(path.join(REPO, RELS.base)).map((rel) => [`disk:${rel}`, fs.readFileSync(path.join(REPO, RELS.base, rel), 'utf8')]),
];
const all = BASE.map(([, t]) => t).join('\n');
const CATALOG_TEXT = String(buildPlugin(REPO, 'base').get('commands/suggest-skills.md').content);
/** `claude plugin <anything but list>`, the in-session `/plugin <verb>`, and the npm skills runner. */
const COMMAND = /claude[ \t\n]+plugins?[ \t\n]+(?!list\b)[a-z]+|\/plugin[ \t]+(?:install|uninstall|update|marketplace|enable)\b|\bnpx[ \t\n]+skills\b|\bskills[ \t]+add\b/g;
const sourceWords = (e) => (e.source.add === MARKETPLACE_SOURCE ? REPO_URL : e.source.add === 'anthropics/claude-plugins-official' ? 'Anthropic\'s official marketplace' : `\`${e.source.add}\``);

test('the guard pattern catches every form of command, and lets the read-only list and ordinary paths pass', () => {
  for (const bad of ['claude plugin install x@y', 'claude plugin marketplace add a/b', 'claude plugin marketplace update a', 'claude plugin update x@y', 'claude plugin uninstall x', 'claude plugins install x', 'claude plugin\ninstall x', '/plugin install x@y', '/plugin marketplace add a/b', 'npx skills add a/b', 'npx skills find x', 'skills add a/b']) {
    assert.ok(bad.match(COMMAND), bad);
  }
  for (const ok of ['`claude plugin list` (read only)', '~/.claude/plugins/cache', 'docs/plugin-map.md', 'the `skills` command-line program from npm with npx']) assert.equal(ok.match(COMMAND), null, ok);
});

test('no file of the base, built or committed, holds a command that installs, adds a marketplace for or updates a plugin', () => {
  const bad = [];
  for (const [rel, text] of BASE) for (const m of text.matchAll(COMMAND)) bad.push(`${rel}: ${m[0]}`);
  assert.deepEqual(bad, []);
});

test('nothing in the base still talks about commands that are gone, or turns a plugin on in the settings', () => {
  const stale = /each install command|install commands?\b(?! yourself)|commands? in (its|their) own|Run button|reload-plugins|commands above|show (me )?these\b|in one line:\n|enabledPlugins|install card/i;
  const bad = [];
  for (const [rel, text] of BASE) {
    const m = text.replace(/shows? no install command/gi, '').match(stale);
    if (m) bad.push(`${rel}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

test('the catalog flags every plugin that adds an MCP server, and the flag is the live set', () => {
  assert.ok(FLAGGED.length >= 1, 'at least one flagged entry');
  for (const e of catalog.entries) {
    assert.ok(e.adds_mcp_server === undefined || typeof e.adds_mcp_server === 'boolean', `${e.name}: adds_mcp_server is a boolean`);
    if (/\bMCP server\b/.test(e.installs ?? '')) assert.equal(e.adds_mcp_server, true, `${e.name}: installs names an MCP server, so it is flagged`);
    if (e.adds_mcp_server) assert.equal(e.installs_code, true, `${e.name}: an MCP server is code`);
  }
  assert.ok(FLAGGED.some((e) => e.name === NAMES.parallel), 'the parallel add-on (a local MCP server) is flagged');
});

test('every catalog entry is still named in the base, with what it installs and where it comes from', () => {
  const lines = CATALOG_TEXT.split('\n');
  for (const e of catalog.entries) {
    const l = lines.find((x) => x.startsWith(`- \`${e.name}\``) && / Installs |Markdown only\./.test(x)); // not the stack-tag line
    assert.ok(l, `${e.name} has a catalog line`);
    assert.ok(l.includes(e.installs_code ? `Installs ${e.installs}.` : ' Markdown only.'), `${e.name}: what it installs`);
    assert.ok(l.includes(sourceWords(e)), `${e.name}: where it comes from: ${l.slice(-120)}`);
    if (e.adds_mcp_server) assert.match(l, /MCP server/, `${e.name}: says it adds an MCP server`);
  }
  for (const e of FLAGGED) assert.ok(all.includes(`\`${e.name}\``), `${e.name} is named`);
});

test('the offer rules of the base: name it, say what it adds and where it comes from, show no command, the person installs it', () => {
  assert.match(OFFER_RULES, /name it, say why it helps here, what it adds or installs .* and where it comes from/);
  assert.match(OFFER_RULES, /Show no command for it: the person installs it themselves from there/);
  assert.match(SHORT_RULE, /where it comes from\), and no command/);
  assert.match(SHORT_RULE, /The person installs it themselves from there; you never install anything/);
  assert.ok(CATALOG_TEXT.includes(OFFER_RULES));
});

test('the switch alone drives the text: no command by default, the commands with { withCommands: true }, for every entry', () => {
  for (const e of catalog.entries) {
    assert.equal(entryLine(e).match(COMMAND), null, `${e.name}: ${entryLine(e)}`);
    assert.ok(entryLine(e, { withCommands: true }).endsWith(installCommands(e).map((c) => `\`${c}\``).join(', ')), `${e.name}: with commands`);
  }
  for (const profile of ['board', 'parallel']) {
    assert.equal(getItBlock(profile).match(COMMAND), null);
    assert.equal(getItBlock(profile, { withCommands: true }), installBlock(profile));
  }
  assert.equal(laneOfferBlock('implement').match(COMMAND), null);
  assert.ok(laneOfferBlock('implement', { withCommands: true }).includes('claude plugin install '));
  assert.equal(skillsCatalogBlock().match(COMMAND), null);
  const t = skillsCatalogBlock({ withCommands: true });
  assert.ok(t.includes('npx skills add vercel-labs/skills') && t.includes('claude plugin marketplace add coreyhaines31/marketingskills'));
});

test('the add-ons keep the commands: their READMEs, the board command, run and the deploy guide', () => {
  const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  for (const profile of ['parallel', 'board']) assert.ok(read(`${RELS[profile]}/README.md`).includes(installBlock(profile)), `${profile} README`);
  assert.ok(read(`${DEPLOY_REL}/README.md`).includes(deployInstallBlock()), 'deploy README');
  assert.ok(read(`${RELS.board}/commands/board.md`).includes(installBlock('board')), 'board command');
  assert.ok(read(`${RELS.board}/commands/explain.md`).includes(installBlock('board')), 'explain command');
  assert.ok(read(`${RELS.parallel}/commands/run.md`).includes(installBlock('parallel')), 'run carries the parallel commands');
  assert.ok(read(`${DEPLOY_REL}/skills/laneconductor/deploy/deploy.md`).includes(laneOfferBlock('deploy', { withCommands: true })), 'the deploy guide keeps the offer commands');
  const built = buildAll(REPO); // and the generator, not only the committed files
  assert.ok(String(built.get(`${RELS.parallel}/commands/run.md`).content).includes('claude plugin install '));
});

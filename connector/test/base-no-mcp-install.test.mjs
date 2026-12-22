// Anthropic's directory refused the base 1.10.0: "Plugin text adds a server the plugin does not declare." The base may NAME a plugin that adds
// an MCP server (what it adds, where it comes from) but must show no install command for it: no `claude plugin install X@...`, no
// `/plugin install X@...`, and no `marketplace add` that exists only for it. The set of such plugins is the catalog's flag `adds_mcp_server`
// (connector/plugin-extras/recommended-plugins.json), read here, so a new MCP entry is covered as soon as it is flagged. The add-ons' own
// texts keep the commands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO, RELS, NAMES, CATALOG_REL, buildPlugin } from '../../scripts/build-plugin.mjs';
import { entryLine, installCommands, installBlock, skillsCatalogBlock, MARKETPLACE_SOURCE } from '../../scripts/plugin-texts.mjs';

const catalog = JSON.parse(fs.readFileSync(path.join(REPO, CATALOG_REL), 'utf8'));
const FLAGGED = catalog.entries.filter((e) => e.adds_mcp_server === true);
const UNFLAGGED = catalog.entries.filter((e) => e.adds_mcp_server !== true);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/** Every Markdown and JSON text of a plugin, as built now and as committed on disk (the two must both be clean). */
const texts = (profile) => {
  const built = [...buildPlugin(REPO, profile)].filter(([rel]) => /\.(md|json)$/.test(rel)).map(([rel, f]) => [`built:${rel}`, String(f.content)]);
  const walk = (dir, rel = '') => fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(dir, path.join(rel, d.name)) : [path.join(rel, d.name)]));
  const disk = walk(path.join(REPO, RELS[profile])).filter((rel) => /\.(md|json)$/.test(rel)).map((rel) => [`disk:${rel}`, fs.readFileSync(path.join(REPO, RELS[profile], rel), 'utf8')]);
  return [...built, ...disk];
};
const BASE = texts('base');
const all = BASE.map(([, t]) => t).join('\n');

test('the catalog flags every plugin that adds an MCP server, and the flag is the live set', () => {
  assert.ok(FLAGGED.length >= 1, 'at least one flagged entry');
  for (const e of catalog.entries) {
    assert.ok(e.adds_mcp_server === undefined || typeof e.adds_mcp_server === 'boolean', `${e.name}: adds_mcp_server is a boolean`);
    if (/\bMCP server\b/.test(e.installs ?? '')) assert.equal(e.adds_mcp_server, true, `${e.name}: installs names an MCP server, so it is flagged`);
    if (e.adds_mcp_server) assert.equal(e.installs_code, true, `${e.name}: an MCP server is code`);
  }
  assert.ok(FLAGGED.some((e) => e.name === NAMES.parallel), 'the parallel add-on (a local MCP server) is flagged');
});

test('the base shows no install command for a flagged plugin, in any form', () => {
  const bad = [];
  for (const e of FLAGGED) {
    const name = esc(e.source.plugin);
    const re = new RegExp(`(?:claude plugin|/plugin) install ${name}@`, 'g');
    for (const [rel, text] of BASE) for (const m of text.matchAll(re)) bad.push(`${rel}: ${m[0]}`);
  }
  assert.deepEqual(bad, [], 'an install command for a plugin that adds an MCP server');
});

test('the base has no `marketplace add` that exists only for flagged plugins', () => {
  const onlyFlagged = [...new Set(FLAGGED.map((e) => e.source.add))].filter((add) => add !== MARKETPLACE_SOURCE && !UNFLAGGED.some((u) => u.source.add === add));
  const bad = [];
  for (const add of onlyFlagged) for (const [rel, text] of BASE) if (new RegExp(`marketplace add ${esc(add)}\\b`).test(text)) bad.push(`${rel}: marketplace add ${add}`);
  assert.deepEqual(bad, []);
});

test('a flagged plugin is still named in the base, with what it adds and where it comes from', () => {
  for (const e of FLAGGED) {
    assert.ok(all.includes(`\`${e.name}\``), `${e.name} is named`);
    const lines = all.split('\n').filter((l) => l.startsWith(`- \`${e.name}\``) && l.includes(' Installs ')); // catalog lines, not the stack-tag lines
    assert.ok(lines.length > 0, `${e.name} has a catalog line`);
    for (const l of lines) assert.ok(l.includes(`Installs ${e.installs}.`) && l.includes('No command here') && /marketplace|its own page/.test(l), `${e.name}: what it adds and where it comes from: ${l.slice(0, 80)}`);
  }
});

test('plugins without an MCP server keep their install commands in the base', () => {
  for (const name of [NAMES.board, 'superpowers', 'frontend-design']) {
    const e = UNFLAGGED.find((x) => x.name === name);
    assert.ok(e, `${name} is an unflagged entry`);
    for (const c of installCommands(e)) assert.ok(all.includes(c), `${name}: ${c}`);
  }
  for (const e of UNFLAGGED.filter((x) => x.third_party_source !== true)) assert.ok(entryLine(e).includes(installCommands(e).at(-1)), `${e.name}: its line keeps the commands`);
});

test('the add-ons keep the commands: the parallel README its own install block, and its run command the parallel commands', () => {
  const readme = fs.readFileSync(path.join(REPO, RELS.parallel, 'README.md'), 'utf8');
  assert.ok(readme.includes(installBlock('parallel')), 'the parallel README keeps its own install block');
  const run = fs.readFileSync(path.join(REPO, RELS.parallel, 'commands/run.md'), 'utf8');
  assert.ok(run.includes(`claude plugin install ${NAMES.parallel}@`), 'run (in the add-on) keeps the commands');
});

test('the flag alone drives the text: flagging an entry removes its commands from its base line, the add-ons copy keeps them', () => {
  const e = UNFLAGGED.find((x) => x.name === 'superpowers');
  const flagged = { ...e, adds_mcp_server: true, installs: 'an MCP server (test)' };
  const line = entryLine(flagged);
  assert.ok(line.includes('No command here') && !installCommands(e).some((c) => line.includes(c)), line);
  assert.ok(entryLine(flagged, { mcpInstall: true }).includes(installCommands(e).at(-1)));
});

// Second refusal (base 1.10.2, 2026-12-18, "Needs a person's approval"): the base must not tell the person to install a third-party source
// (neither LaneConductor's nor Anthropic's marketplaces) or to run a package with npx. The catalog flag `third_party_source` and the fallback
// finder's no-command text are read here; the add-ons' own texts keep the commands.
const THIRD = catalog.entries.filter((e) => e.third_party_source === true);
test('third-party sources: no install or marketplace command in the base, still named with where they come from', () => {
  assert.ok(THIRD.some((e) => e.name === 'marketing-skills'), 'marketing-skills is flagged');
  const bad = [];
  for (const e of THIRD) {
    for (const [rel, text] of BASE) {
      if (new RegExp(`(?:claude plugin|/plugin) install ${esc(e.source.plugin)}@`).test(text)) bad.push(`${rel}: install ${e.name}`);
      if (new RegExp(`marketplace add ${esc(e.source.add)}\\b`).test(text)) bad.push(`${rel}: marketplace add ${e.source.add}`);
    }
    assert.ok(all.includes(`\`${e.name}\``) && all.includes(e.source.add), `${e.name} is named with its source`);
  }
  assert.deepEqual(bad, []);
});
test('every marketplace add in the base names only LaneConductor or Anthropic sources', () => {
  const allowed = new Set([MARKETPLACE_SOURCE, 'anthropics/claude-plugins-official']);
  const bad = [];
  for (const [rel, text] of BASE) for (const m of text.matchAll(/marketplace add ([\w.-]+\/[\w.-]+)/g)) if (!allowed.has(m[1])) bad.push(`${rel}: ${m[0]}`);
  assert.deepEqual(bad, []);
});
test('the base runs and shows no `npx skills` and no `skills add` command (the fallback finder is a pointer only)', () => {
  const bad = BASE.filter(([, t]) => /npx\s+skills|skills add/.test(t)).map(([rel]) => rel);
  assert.deepEqual(bad.filter((r) => !r.includes('laneconductor-skill-from-code') ), [], 'a command that runs a package');
});
test('the add-ons keep the commands: the add-on copy of the catalog still shows the finder command and marketing-skills', () => {
  const t = skillsCatalogBlock({ mcpInstall: true });
  assert.ok(t.includes('npx skills add vercel-labs/skills') && t.includes('claude plugin marketplace add coreyhaines31/marketingskills'));
  assert.ok(!skillsCatalogBlock().includes('npx skills add'), 'the base block has no finder command');
});

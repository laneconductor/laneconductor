// Track AM-10128 (owner decision 2026-11-18): the full version (base + board + parallel) is offered in ONE copy-pasteable line. The two lines are
// derived by scripts/plugin-texts.mjs from the catalog (connector/plugin-extras/recommended-plugins.json): `full_install` for use OUTSIDE Claude
// (the add-ons' READMEs, the root README, the website) and `addons_install` for use INSIDE a session where the base is already installed. The base's
// own text (its README, new-project, next) uses both without the plugins that add an MCP server (Anthropic's directory rule).
// The per-add-on commands stay for a person who wants one add-on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO, RELS, NAMES, PROFILES, RECOMMENDED, ADDONS, CATALOG_REL, buildPlugin, setupRecommendBlock, frontDoorBlock } from '../../scripts/build-plugin.mjs';
import { STARTER, FULL_INSTALL, FULL_UPDATE, ADDONS_INSTALL, BASE_FULL_INSTALL, BASE_ADDONS_INSTALL, BASE_BUNDLES, oneLineInstall, fullInstallBlock, BUNDLES, MARKETPLACE, MARKETPLACE_SOURCE } from '../../scripts/plugin-texts.mjs';

const catalog = JSON.parse(fs.readFileSync(path.join(REPO, CATALOG_REL), 'utf8'));
const market = JSON.parse(fs.readFileSync(path.join(REPO, '.claude-plugin/marketplace.json'), 'utf8'));
const bashFences = (text) => [...text.matchAll(/```bash\n([\s\S]*?)\n```/g)].map((m) => m[1]);
const generated = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const known = new Set([NAMES.base, ...RECOMMENDED.map((e) => e.name)]);

test('the catalog names the plugins of each line, and addons_install is exactly the add-on entries', () => {
  assert.deepEqual(BUNDLES, catalog.bundles);
  assert.deepEqual(BUNDLES.full_install, [NAMES.base, NAMES.board, NAMES.parallel]);
  assert.deepEqual([...BUNDLES.addons_install].sort(), ADDONS.map((e) => e.name).sort(), 'every add-on entry, and nothing else');
  assert.deepEqual(BUNDLES.full_install, [NAMES.base, ...BUNDLES.addons_install], 'the full line is the base then the add-ons');
  for (const n of [...BUNDLES.full_install, ...BUNDLES.addons_install]) assert.ok(known.has(n), `${n} is the base or a catalog entry`);
});

test('the two lines are built only from catalog names and the marketplace, as exactly the expected `claude plugin ...` segments joined by &&', () => {
  assert.equal(market.name, MARKETPLACE);
  const marketplaceAdd = `claude plugin marketplace add ${MARKETPLACE_SOURCE}`;
  const install = (n) => `claude plugin install ${n}@${market.name}`;
  assert.equal(FULL_INSTALL, [marketplaceAdd, install('laneconductor'), install('laneconductor-board'), install('laneconductor-parallel')].join(' && '));
  assert.equal(ADDONS_INSTALL, [marketplaceAdd, install('laneconductor-board'), install('laneconductor-parallel')].join(' && '));
  // the literal text of the owner decision
  assert.equal(FULL_INSTALL, 'claude plugin marketplace add laneconductor/laneconductor && claude plugin install laneconductor@laneconductor && claude plugin install laneconductor-board@laneconductor && claude plugin install laneconductor-parallel@laneconductor');
  assert.equal(ADDONS_INSTALL, 'claude plugin marketplace add laneconductor/laneconductor && claude plugin install laneconductor-board@laneconductor && claude plugin install laneconductor-parallel@laneconductor');
  for (const line of [FULL_INSTALL, ADDONS_INSTALL]) {
    const segments = line.split(' && ');
    assert.equal(segments.filter((s) => s.startsWith('claude plugin marketplace add ')).length, 1, 'one marketplace add');
    for (const s of segments.slice(1)) {
      const m = /^claude plugin install ([a-z-]+)@([a-z-]+)$/.exec(s);
      assert.ok(m && known.has(m[1]) && m[2] === market.name, s);
      assert.ok(market.plugins.some((p) => p.name === m[1]), `${m[1]} is in the marketplace file`);
    }
  }
  // derived, not typed: the line follows the names it is given
  assert.equal(oneLineInstall(['laneconductor-board']), 'claude plugin marketplace add laneconductor/laneconductor && claude plugin install laneconductor-board@laneconductor');
});

// Anthropic's directory rule: the base's text installs no plugin that adds an MCP server, so the base's bundles leave those out (they are derived
// from the catalog's flag `adds_mcp_server`); the add-ons' READMEs, the root README and the website keep the full lines.
test('the base bundles are the catalog bundles without the plugins that add an MCP server', () => {
  const keep = (n) => n === NAMES.base || !RECOMMENDED.find((e) => e.name === n).adds_mcp_server;
  assert.deepEqual(BASE_BUNDLES.full_install, BUNDLES.full_install.filter(keep));
  assert.deepEqual(BASE_BUNDLES.addons_install, BUNDLES.addons_install.filter(keep));
  assert.equal(BASE_FULL_INSTALL, oneLineInstall(BASE_BUNDLES.full_install));
  assert.equal(BASE_ADDONS_INSTALL, oneLineInstall(BASE_BUNDLES.addons_install));
  for (const e of RECOMMENDED.filter((x) => x.adds_mcp_server)) for (const line of [BASE_FULL_INSTALL, BASE_ADDONS_INSTALL]) assert.ok(!line.includes(`install ${e.name}@`), `${e.name} is in no base line`);
  // the live catalog: parallel adds an MCP server, so the base's lines are the base and the board
  assert.equal(BASE_FULL_INSTALL, 'claude plugin marketplace add laneconductor/laneconductor && claude plugin install laneconductor@laneconductor && claude plugin install laneconductor-board@laneconductor');
  assert.equal(BASE_ADDONS_INSTALL, 'claude plugin marketplace add laneconductor/laneconductor && claude plugin install laneconductor-board@laneconductor');
});

test('the shared setup/next block carries the base add-ons line alone in its own bash fence only when two add-ons are left in it, and never as a command to run', () => {
  const block = setupRecommendBlock();
  const fences = bashFences(block);
  assert.ok(!fences.includes(ADDONS_INSTALL), 'no line with an add-on that adds an MCP server');
  if (BASE_BUNDLES.addons_install.length >= 2) {
    assert.equal(fences.at(-1), BASE_ADDONS_INSTALL, 'it comes after the per-add-on offers');
    assert.ok(block.includes(`Both add-ons in one line:\n\n\`\`\`bash\n${BASE_ADDONS_INSTALL}\n\`\`\``), 'the sentence right before the fence');
  } else assert.deepEqual(fences, [], 'one add-on left: its own offer, no combined line');
  assert.ok(!block.includes(FULL_INSTALL) && !block.includes(BASE_FULL_INSTALL), 'the full line is for outside Claude, not for the session block');
  assert.match(block, /never run an install command yourself/);
  assert.match(block, /install nothing unless the person says yes/);
  assert.ok(!/\b(now|then|please)\s+run\s+`?claude plugin/i.test(block));
  for (const e of STARTER) assert.equal(block.includes(`claude plugin install ${e.source.plugin}@${e.source.marketplace}`), !(e.adds_mcp_server || e.third_party_source), `the per-entry commands stay, except for a plugin that adds an MCP server (${e.name})`);
});

test('the block is for the case where BOTH add-ons are missing; with one add-on the offer is the single one and adds nothing', () => {
  // two add-ons without an MCP server get the combined line (a test catalog); the live base has one, so it has none
  const two = setupRecommendBlock(ADDONS.map((e) => ({ ...e, adds_mcp_server: false })));
  assert.match(two, /When BOTH add-ons \(`laneconductor-parallel` and `laneconductor-board`\) are missing/);
  assert.match(two, /When only one of them is missing, keep its offer above and add nothing/);
  assert.ok(bashFences(two).includes(ADDONS_INSTALL), 'two add-ons without an MCP server: the combined line');
  const block = setupRecommendBlock();
  assert.equal(block.includes('When BOTH add-ons'), BASE_BUNDLES.addons_install.length >= 2, 'the live base: the combined line only with two add-ons left');
  assert.match(block, /counts as installed when/, 'the detection wording is the existing one');
  // a catalog with a single add-on offers no combined line
  const one = setupRecommendBlock(RECOMMENDED.slice(0, 1));
  assert.ok(!one.includes('Both add-ons in one line') && !bashFences(one).includes(ADDONS_INSTALL));
  assert.equal(bashFences(one).length, 0, 'the per-add-on commands are inline code, there is no combined fence');
  // a catalog where the second entry is a skill pack, not an add-on, offers none either
  const withPack = setupRecommendBlock([RECOMMENDED[0], { ...RECOMMENDED[1], kind: 'skillpack' }]);
  assert.ok(!withPack.includes('Both add-ons in one line'));
});

test('the generated texts carry the block: new-project (the starter set), and next (the front door points at the one line of its first-track card, written once)', () => {
  // Release 1.9.5: setup offers no starter set, so only new-project carries the full block; next keeps the add-ons offer of the front door and
  // shows the one line once, in its first-track card (the front door says "show the one line of the first-track card").
  for (const f of ['skills/laneconductor/ops/new-project.md', 'commands/new-project.md']) {
    const text = generated(`${RELS.base}/${f}`);
    const shared = setupRecommendBlock();
    if (f.startsWith('skills/')) assert.ok(text.includes(shared), `${f} carries the shared block`);
    assert.ok(!text.includes(ADDONS_INSTALL), `${f}: no line with an add-on that adds an MCP server`);
    assert.equal(text.includes(`Both add-ons in one line:\n\n\`\`\`bash\n${BASE_ADDONS_INSTALL}\n\`\`\``), BASE_BUNDLES.addons_install.length >= 2, f);
  }
  for (const f of ['commands/next.md']) { // track AM-10148 Task 7.4: the base ships ops/next.md only inside the next command, which carries it in full
    const text = generated(`${RELS.base}/${f}`);
    const door = frontDoorBlock(ADDONS);
    assert.equal(door.includes('show the "one line" of the first-track card above instead of two blocks'), BASE_BUNDLES.addons_install.length >= 2, 'the front door points at the one line only when two add-ons are left in it');
    assert.ok(!text.includes(ADDONS_INSTALL), `${f}: no line with an add-on that adds an MCP server`);
    assert.equal(text.split(`\`\`\`bash\n${BASE_ADDONS_INSTALL}\n\`\`\``).length - 1, 1, `${f}: the base's one line is shown once`);
  }
  for (const f of ['commands/setup.md', 'skills/laneconductor/setup/setup.md']) assert.ok(!generated(`${RELS.base}/${f}`).includes('Both add-ons in one line'), `${f}: no starter set`);
  const source = fs.readFileSync(path.join(REPO, '.claude/skills/laneconductor/ops/next.md'), 'utf8');
  assert.ok(!/claude plugin (install|marketplace)/.test(source) && !source.includes('Both add-ons in one line'), 'the source ops/next.md has the block only through the marker');
  const added = setupRecommendBlock().split('When BOTH add-ons')[1];
  assert.ok(!/\bAM-\d+|\btrack \d{3,}/i.test(added), 'no track number in the added text');
});

test('the READMEs of the add-ons, the connector README and the root README carry full_install as "The full version in one line"; the base README its own line', () => {
  const fenced = `The full version in one line:\n\n\`\`\`bash\n${FULL_INSTALL}\n\`\`\``;
  assert.equal(fullInstallBlock(), fenced);
  for (const p of PROFILES) {
    const text = generated(`${RELS[p]}/README.md`);
    const want = p === 'base' ? fullInstallBlock({ base: true }) : fenced;
    assert.ok(text.includes(want), `${RELS[p]}/README.md`);
    assert.ok(!text.includes('{{'), 'no placeholder left');
  }
  // the base's line leaves out a plugin that adds an MCP server (Anthropic's directory rule)
  assert.ok(fullInstallBlock({ base: true }).includes(BASE_FULL_INSTALL) && !generated(`${RELS.base}/README.md`).includes(FULL_INSTALL));
  for (const rel of ['README.md', 'connector/README.md']) assert.ok(generated(rel).includes(fenced), rel);
  // the root README keeps its per-plugin lines after it
  const root = generated('README.md');
  const after = root.slice(root.indexOf(fenced));
  for (const e of ADDONS) assert.ok(after.includes(`claude plugin install ${e.name}@${MARKETPLACE}`), `root README still shows ${e.name}`);
  assert.ok(root.includes('claude plugin install laneconductor@laneconductor'));
});

test('the base stays Markdown-only and free of daemon-era words, with the new text in it', () => {
  const BAD = /make install|laneconductorrc|\bworkers?\b|collection|daemon/i;
  for (const [rel, f] of buildPlugin(REPO, 'base')) {
    assert.ok(/\.(md|json)$|^LICENSE$/.test(rel), `${rel} is Markdown, JSON or the licence (no icon: directory policy 2026-12-04)`);
    if (/\.md$/.test(rel)) assert.ok(!BAD.test(String(f.content)), `${rel} has a daemon-era word`);
  }
});

test('the update one-liner is built from the same bundle, updates every plugin of the full version, and is in the root README', () => {
  assert.equal(FULL_UPDATE, 'claude plugin marketplace update laneconductor && claude plugin update laneconductor@laneconductor && claude plugin update laneconductor-board@laneconductor && claude plugin update laneconductor-parallel@laneconductor');
  assert.ok(!FULL_UPDATE.includes('install'), 'an update line never installs');
  const readme = fs.readFileSync(path.join(REPO, 'README.md'), 'utf8');
  assert.ok(readme.includes('```bash\n' + FULL_UPDATE + '\n```'), 'the root README carries the update line alone in its bash fence');
});

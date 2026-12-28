// Track AM-10128 (owner decision 2026-11-18): the full version (base + board + parallel) is offered in ONE copy-pasteable line. The two lines are
// derived by scripts/plugin-texts.mjs from the catalog (connector/plugin-extras/recommended-plugins.json): `full_install` for use OUTSIDE Claude
// (the add-ons' READMEs, the root README, the website) and `addons_install` for use INSIDE a session where the base is already installed. The base's
// own text uses neither: it shows no install command at all (Anthropic's directory rule; see base-no-mcp-install.test.mjs).
// The per-add-on commands stay for a person who wants one add-on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO, RELS, NAMES, PROFILES, RECOMMENDED, ADDONS, CATALOG_REL, buildPlugin, setupRecommendBlock, frontDoorBlock } from '../../scripts/build-plugin.mjs';
import { STARTER, FULL_INSTALL, FULL_UPDATE, ADDONS_INSTALL, oneLineInstall, fullInstallBlock, BUNDLES, MARKETPLACE, MARKETPLACE_SOURCE } from '../../scripts/plugin-texts.mjs';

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

test('the shared setup/next blocks carry no command and no one-line install, whatever the catalog holds', () => {
  const catalogs = [STARTER, ADDONS.map((e) => ({ ...e, adds_mcp_server: false, setup_fit: e.setup_fit })), RECOMMENDED.slice(0, 1)];
  for (const block of [...catalogs.map((c) => setupRecommendBlock(c)), frontDoorBlock(ADDONS)]) {
    assert.deepEqual(bashFences(block), []);
    assert.ok(!/claude plugin (install|marketplace|update)|\/plugin |Both add-ons in one line|When BOTH add-ons/.test(block), block);
    assert.match(block, /show no command: the person installs it themselves from there/);
  }
  assert.match(setupRecommendBlock(), /counts as installed when/, 'the detection wording is the existing one');
});

test('the generated texts of the base carry no one-line install', () => {
  for (const f of ['skills/laneconductor/ops/new-project.md', 'commands/new-project.md', 'commands/next.md', 'commands/setup.md', 'skills/laneconductor/setup/setup.md', 'README.md']) {
    const text = generated(`${RELS.base}/${f}`);
    for (const line of [FULL_INSTALL, ADDONS_INSTALL, 'Both add-ons in one line']) assert.ok(!text.includes(line), `${f}: ${line}`);
    assert.ok(!/claude plugin (?!list\b)/.test(text), `${f}: only the read-only list`);
  }
  assert.ok(generated(`${RELS.base}/skills/laneconductor/ops/new-project.md`).includes(setupRecommendBlock()), 'new-project carries the shared block');
  const source = fs.readFileSync(path.join(REPO, '.claude/skills/laneconductor/ops/next.md'), 'utf8');
  assert.ok(!/claude plugin (install|marketplace)/.test(source) && !source.includes('Both add-ons in one line'), 'the source ops/next.md has the block only through the marker');
});

test('the READMEs of the add-ons, the connector README and the root README carry full_install as "The full version in one line"; the base README none', () => {
  const fenced = `The full version in one line:\n\n\`\`\`bash\n${FULL_INSTALL}\n\`\`\``;
  assert.equal(fullInstallBlock(), fenced);
  for (const p of PROFILES) {
    const text = generated(`${RELS[p]}/README.md`);
    assert.equal(text.includes(fenced), p !== 'base', `${RELS[p]}/README.md`);
    assert.ok(!text.includes('{{'), 'no placeholder left');
  }
  assert.ok(!generated(`${RELS.base}/README.md`).includes('The full version in one line'), 'the base shows no install line');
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

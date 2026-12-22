# Spec: Split the plugin in three: base (directory), parallel (worktrees, safe writes), board

## Problem Statement

Decision (human, 2026-11-18): the directory portal blocks the all-in-one plugin for an organization that is not Verified (local MCP server, package.json and lockfile, scripts, the agent key `isolation`). So the product becomes three plugins from one generator, installed from the owner's marketplace `meller/laneconductor`; only the first is submitted to Anthropic's directory (for discoverability).

The owner's requirement (2026-11-18, also stated in plan.md): the three plugins must WORK TOGETHER, and the owner installs all three on their own computer to check it. So interoperability is tested, not assumed. (The owner's local install check moved to AM-10160 on 2026-12-22, see Decisions.)

## The three plugins

1. `laneconductor` (base, public, in the directory): Markdown only. The skill with its lane guides and skill suggestions, all commands, the read-only `plan-reviewer` agent, README, LICENSE, icon, plugin.json with only fields the portal knows plus `privacyPolicyUrl`. It does the whole plan-first process by editing the track files directly. It carries no connector tool calls, no scripts, no `isolation` key.
2. `laneconductor-parallel` (add-on, our marketplace only): parallel work in git worktrees. The local connector (conflict-checked writes so several sessions and sub-agents can write track state at once, automatic commits, freshness warnings, generated track summary, secret and personal-data scan, advice log and health report, MCP prompts), the scaffold script, and the `track-runner` agent WITH `isolation: worktree` (one sub-agent per track, each in its own worktree). Its MCP tools become `mcp__plugin_laneconductor-parallel_lc__*`.
3. `laneconductor-board` (add-on, our marketplace only): the board script and its page, published by Claude as a private artifact. It works without the connector.

## Requirements

- REQ-1 One generator, three outputs: `scripts/build-plugin.mjs` builds all three plugins and `.claude-plugin/marketplace.json` from the same sources and one catalog; `--check` covers all three plus the marketplace file.
- REQ-2 Layout: `plugins/laneconductor` becomes the base (the directory plugin path stays `plugins/laneconductor`); the connector and agents move to `plugins/laneconductor-parallel`; the board script to `plugins/laneconductor-board`; `.claude-plugin/marketplace.json` lists all three. Track 10127 (the Markdown-only build and Lite naming) is the first step: reuse its profile and fold it into this layout; its funnel text and privacy page stay.
- REQ-3 Base: Markdown only, as described above, and it passes the directory portal's blocking rules (emulated in tests).
- REQ-4 No hard dependency between the plugins (the base comes from the directory, the add-ons from our marketplace, and cross-marketplace dependencies are unverified); each works alone and they work best together.
- REQ-5 Detection: Claude sees which tools and commands exist. When the connector tools or the board script are present the base uses them and recommends nothing. When they are missing the base mentions the add-on once per session, only when relevant (the person asks for a board, mentions several sessions, people or sub-agents writing the same tracks, worktrees, or wants automatic commits, a privacy scan or health report), and NEVER runs an install itself. What it shows depends on the add-on (reworded 2026-12-22 to what base 1.10.3 asserts): for `laneconductor-board` (no MCP server) it shows the install commands (`claude plugin marketplace add laneconductor/laneconductor`, then `claude plugin install laneconductor-board@laneconductor`, then `/reload-plugins`); for `laneconductor-parallel` (adds an MCP server) the base ships NO install command, since the directory said a third-party source or an MCP-server install in the base's text needs a person's approval, and only points to the add-on's own page, where the install steps are. The directory policy bans listings that exist mainly as advertising, so the base must be useful alone and the pointers short.
- REQ-6 The base's board commands find the board script by Glob and, when absent, show the board add-on's install commands (the board add-on has no MCP server, so this stays in the base; for the parallel add-on see REQ-5). The base's commands use the connector tools only when they are present; the generator maps the plain tool names to the add-on's prefix.
- REQ-7 Migration: people on the all-in-one `laneconductor@laneconductor` (0.x) would lose the connector if they update to the new base. Bump to a new major version (1.0.0) for the base, write a short migration note in the README and the plugin READMEs (uninstall the all-in-one, install the base and the add-ons you want), and tell existing users once. The files in git are unchanged, so nothing is lost. (Telling existing users once moved to AM-10160.)
- REQ-8 Connector fixes from a failing otralingo session (2026-11-18): (a) the connector rejects `update_track` when a project's workflow.json uses other lane names than the skill's (otralingo has planning, in-progress; the skill says plan, implement; its statuses are queue, running, success, failure, waiting, and `in_progress` was rejected). The error is correct but unhelpful: add a suggestion of the nearest valid lane or status (for example implement to in-progress) and put the valid lanes and statuses in `get_track` and `get_context` so the first write succeeds. (b) A user saw "Connection closed" and could not get the connector's tools back; not reproduced (the installed 0.3.0 and 0.5.0 servers answer list_tracks and get_track for that project, and its log is healthy through 11:33), but the server cannot leave a trace of why it exits: add handlers for uncaught exceptions and unhandled rejections that log the reason to stderr and keep serving, and a short exit-reason line. (c) Running connector processes keep the plugin version they started with; say in the update note that sessions must be restarted after a plugin update.
- REQ-9 Interoperability is tested: an automated matrix over the generated folders (base alone, base + parallel, base + board, all three), a stdio smoke test of the add-on connector, and a scripted try-it-yourself for the owner.
- REQ-10 Directory: the portal's Validate on the base is run as a check only; the owner submits. (Owner step, tracked in AM-10148 and AM-10160.)

## Decisions

- 2026-11-18: Three plugins from one generator and one catalog (`connector/plugin-extras/recommended-plugins.json`), installed from the owner's marketplace `meller/laneconductor`; only the base is submitted to Anthropic's directory.
- 2026-11-18: No hard dependency between the plugins (cross-marketplace dependencies are unverified).
- 2026-11-18: The base never runs an install; it shows the commands and the person runs them.
- 2026-11-18: The base moves to a new major version, 1.0.0, with a migration note; the add-ons start at 1.0.0.
- 2026-11-18: The interface between the plugins (script path, tool prefix, server key `lc`) is written down in connector/ARCHITECTURE.md.
- 2026-11-18 (owner): NO-GO on the optional fourth plugin `laneconductor-full`. The test passed (dependencies install automatically) but the plugin list would show four entries, not one, so it adds clutter; the one-line `&&` chain stays the one way to install the full version.
- 2026-11-18 (owner): The split stays, because Anthropic's directory accepts only the Markdown-only base (it blocks the local MCP server, scripts and package files for non-verified organisations). The full version (base, board, parallel) is offered in ONE line: a single `&&` chain of the install commands now, and, only if a test shows it is worth it, an optional empty fourth plugin `laneconductor-full` that only depends on the other three. No combined plugin with duplicated content. The visible command set shrinks: help in three tiers, `bug` and `feature` folded into `new`, `status` possibly dropped. Details in the next section.
- 2026-12-22 (owner-approved, review of AM-10128): CLOSE THIS TRACK ON THE SPLIT. The split itself (three plugins from one generator, the interop matrix, the connector fixes, the migration notes, the one-line install) is built and verified: `node scripts/build-plugin.mjs --check` is clean and the connector suite (`ls test/*.test.mjs | grep -v try-local | xargs node --test`) ran 1152 tests, 1151 pass, 0 fail, 1 skipped (a skills-tools case that needs `npm ci`, unrelated). The rest is command-catalog work and owner-only steps, so it moved to the follow-up track AM-10160 (Depends On 10128) instead of holding this one open: the help tiers, folding `bug` and `feature` into `new`, the decision on `status`, trimming `run.md` with a size test (old AC-6 to AC-9, tasks 8.4 to 8.7, TC-16 to TC-19), task 8.8 (ask the directory reviewer), task 8.9 (the portal blocks `user-invocable`), the owner steps (plan 5.4 / TC-10 local install of all three, TC-11 the portal's Validate), the release note to existing 0.x users, and the wiki part of Phase 6 Task 2. Two checks that were never run here are moved with them: running every base command by hand (the second half of TC-4) and the try-local run (TC-14, `try-local.test.mjs`, excluded from this review because it spawns processes). The Phase 7 move to AM-10148 stands.
- 2026-12-22: Wording amended to base 1.10.3, which removed third-party install commands from the base's text (directory: needs a person's approval): the base's own lines (its README, `new-project`, `next`, the shared block) carry only the base and the board add-on; the full line with `laneconductor-parallel` is shown outside the base (the add-ons' READMEs, the root README, the website). REQ-5, REQ-6, AC-3 and the interop criterion below say what `connector/test/one-line-install.test.mjs` and `interop.test.mjs` assert.

## One command for the full version, and fewer visible commands (owner, 2026-11-18)

Owner decision of 2026-11-18, added on top of the split; nothing above changes.

### 1. The split stays

Anthropic's directory accepts only the Markdown-only base: for organisations that are not verified it blocks the local MCP server, scripts and package files. So the base is the directory entry and the discovery funnel, and the add-ons stay in the owner's marketplace `meller/laneconductor`.

### 2. The full version (base, board, parallel) in one line

- Step 1 (now): a single `&&` chain of the install commands, built from the catalog (`connector/plugin-extras/recommended-plugins.json`, new lines `full_install` and `addons_install`). It is shown on the website, in the add-ons' READMEs and the root README (the full chain), in the base README (its own line without the add-on that adds an MCP server, since base 1.10.3) and inside Claude in `new-project` and `next` only as the base's line and only when two add-ons are left in it (show-not-run: the person runs it, Claude never does; `setup` offers no starter set since 1.9.5). One shared block, one source, so the text cannot drift.
- Step 2 (after a test with `scripts/try-local.sh`): an optional EMPTY fourth plugin `laneconductor-full` that only declares dependencies on the other three. To be offered only if `claude plugin install` installs dependencies automatically (UNVERIFIED today) AND the one-liner still feels clumsy. If the test fails or the one-liner is good enough, no fourth plugin: go/no-go is recorded here.
- Result (2026-11-18, test with a scratch local marketplace): `claude plugin install laneconductor-full@<marketplace> --scope local` installed the empty plugin and the three it depends on automatically; `claude plugin validate --strict` passed on it; uninstalling it leaves the three installed until `claude plugin prune`. DECISION (owner, 2026-11-18): **no-go**. The plugin list would show four entries instead of three (dependencies are not hidden), so it saves typing but not clutter, and the one-liner already installs everything in one paste. The one-liner is the way to install the full version; `laneconductor-full` is not built.
- No combined plugin with duplicated content: it would clash with the directory version's `/laneconductor:` command names (two plugins registering the same commands).

### 3. Fewer visible commands (moved to AM-10160 on 2026-12-22; kept here as the design record)

- Group the help output in three tiers: start here (`next`, `setup` or `new-project`, `board`); lanes (`plan`, `implement`, `review`, `quality-gate`, `merge`); more (the rest).
- Fold `bug` and `feature` into `new` with an argument (for example `new bug ...`, `new feature ...`).
- Consider dropping `status` (`board` and `next` cover it).
- Keep natural-language use: people can still say "file a bug as a track" and the skill routes it; only the visible command list shrinks.
- Trim the size of the carried command text: the `run` command is about 51 KB (66,193 bytes on 2026-12-22). Open question for the directory reviewer: is 300 to 700 lines per command acceptable?

### Acceptance criteria (this decision)

- [x] AC-1 The directory entry stays the Markdown-only base and the add-ons stay in the owner's marketplace; the split is unchanged by this decision. (Seen 2026-12-22: plugin-build.test.mjs and directory-base.test.mjs pass.)
- [x] AC-2 The catalog has the lines `full_install` and `addons_install`, and one shared block built from them is the only source of the one-line install text. (Seen 2026-12-22: one-line-install.test.mjs passes.)
- [x] AC-3 The one-line `&&` chain is derived from the catalog and shown, never run: the full chain in the add-ons' READMEs, the root README, `connector/README.md` and the landing install box; the base README, `new-project` and `next` carry only the base's own line (the base, plus the board add-on, without the add-on that adds an MCP server; base 1.10.3), the combined add-ons line only when two add-ons are left in it, and `setup` carries none. The text says "never run an install command yourself". (Seen 2026-12-22: one-line-install.test.mjs passes; landing/index.html line 1863 carries the full chain.)
- [x] AC-4 A try-local test of a dependency-only `laneconductor-full` plugin is done and a go/no-go is recorded (does `claude plugin install` install dependencies automatically; is the one-liner still clumsy). (Recorded 2026-11-18 above; not re-run.)
- [x] AC-5 If built, `laneconductor-full` is empty (no commands, skills, agents or scripts), only depends on the other three and is offered only after the go decision; no combined plugin with duplicated content exists. Not applicable: the decision was no-go, so it is not built, and no combined plugin exists.
- Old AC-6 to AC-9 (help tiers, fold `bug` and `feature` into `new`, decision on `status`, trim `run.md` and ask the reviewer) moved to AM-10160 on 2026-12-22; see Decisions.

## Data model and API

- Plugin folders: `plugins/laneconductor` (base), `plugins/laneconductor-parallel`, `plugins/laneconductor-board`; marketplace file `.claude-plugin/marketplace.json` with three entries, base first.
- Connector tool names of the add-on: `mcp__plugin_laneconductor-parallel_lc__*` (server key `lc`).
- Board script found by the base through the Glob `**/laneconductor-board/**/bin/lc-board.mjs` (searched only in the installed-plugins cache).
- `get_track` and `get_context` list the valid lanes and statuses; `update_track` answers a VALIDATION_FAILED with the nearest valid lane or status.

## Acceptance criteria

Ticked where I saw the evidence hold on 2026-12-22 (build `--check` clean; connector suite 1152 tests, 1151 pass, 0 fail, 1 skipped) or read the file named.

- [x] Three plugin folders exist, the marketplace lists them with the base first, and the base holds no script, package file, `.mcp.json` or `isolation` key while the parallel add-on's `track-runner` has it (REQ-1, REQ-2, REQ-3; plugin-build.test.mjs, directory-base.test.mjs).
- [x] The base passes the emulated portal rules and the add-ons are blocked by them (REQ-3; directory-base.test.mjs).
- [x] The matrix over the generated folders validates every plugin, finds no duplicate command, skill or agent name (except the base's board proxies), finds the board script by the Glob only when the board add-on is present, and shows the board add-on's install commands when it is absent; the base ships no install command for the parallel add-on (base 1.10.3), only a pointer to its page (REQ-5, REQ-6, REQ-9; interop.test.mjs, one-line-install.test.mjs).
- [x] The base's tool prefix equals the add-on's real tool names, read over stdio (REQ-6, REQ-9; interop.test.mjs).
- [x] The lane-name suggestion, the valid lanes and statuses in `get_track` and `get_context`, and the exit-reason and uncaught-error logging exist (REQ-8; lane-names.test.mjs).
- [x] The base README, each plugin README and the root README carry a migration note for 0.x users that includes restarting sessions (REQ-7, REQ-8c; read the four READMEs on 2026-12-22).
- [x] The base's text never tells Claude to run an install: it says "never run an install command yourself" and the test rejects "now/then/please run claude plugin" (REQ-3, REQ-5; one-line-install.test.mjs). That every base command works when run by hand is moved to AM-10160.
- [x] docs/why-laneconductor.md and the landing install box describe the three plugins (REQ-7; read 2026-12-22: why-laneconductor.md names `laneconductor-parallel` and `laneconductor-board`, landing/index.html carries the full one-line chain). The wiki part moved to AM-10160.
- Moved to AM-10160 on 2026-12-22 (owner steps and unrun checks): the owner's local install of all three and test.md TC-10; the portal's Validate and submission (TC-11); the release note to existing 0.x users; `scripts/try-local.sh` run (`try-local.test.mjs`, not run in this review).

## Risks and limits

- Running connector processes keep the version they started with; sessions must be restarted after a plugin update.
- The "Connection closed" report was not reproduced; the logging only makes a future occurrence traceable.
- Cross-marketplace dependencies are unverified, which is why there is no hard dependency; a person who installs only the base never gets the add-ons' behaviour.
- The directory policy bans listings that exist mainly as advertising, so the pointers to the add-ons must stay short and relevant.
- People on 0.x who update without reading the migration note lose the connector until they install the add-on; their files in git are unchanged.
- `claude plugin install` does install declared dependencies automatically (verified 2026-11-18), but the optional `laneconductor-full` plugin was rejected (no-go) because the plugin list would show four entries.
- Removing or folding commands (`bug`, `feature`, `status`) changes the visible command set for existing users; natural-language use and the help text must keep them able to find the new forms (AM-10160).

## Out of scope

- Submitting to the directory (the owner does it).
- Deploying the landing page or the wiki (only when the owner says so).
- Running any install from the base.

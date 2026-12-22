# Track 10128: Split the plugin in three: base (directory), parallel (worktrees, safe writes), board

The design is in spec.md. The owner's requirement (2026-11-18): the three plugins must WORK TOGETHER, and the owner installs all three on their own computer to check it. So interoperability is tested, not assumed. (Closed on the split on 2026-12-22; the rest moved to AM-10160, see spec.md Decisions.)

## Phase 1: One generator, three outputs

- [x] Task 1: `scripts/build-plugin.mjs` builds `plugins/laneconductor` (base, Markdown only), `plugins/laneconductor-parallel` and `plugins/laneconductor-board` from the same sources; `--check` covers all three and `.claude-plugin/marketplace.json` (three entries, base first)
- [x] Task 2: Tool-name mapping: commands and guides use plain tool names; the generator writes the add-on prefix `mcp__plugin_laneconductor-parallel_lc__*` where the base mentions connector tools (only as `if present`)
- [x] Task 3: Versions: base 1.0.0; add-ons start at 1.0.0 and the interface between them (script path, tool prefix, server key `lc`) is written down in connector/ARCHITECTURE.md

## Phase 2: The base

- [x] Task 1: Fold in track 10127's Markdown-only build and renaming; the base keeps the name `laneconductor` and the namespace `/laneconductor:`
- [x] Task 2: Detection and funnel text (one source): use the add-on's tools or script when present and recommend nothing; when missing, mention the add-on once per session, only when relevant, never run an install; the pointers stay short (directory policy). Install commands are shown for the board add-on; since base 1.10.3 the base ships no install command for the parallel add-on, only a pointer to its page (see spec.md REQ-5)
- [x] Task 3: Board commands find the board script by Glob (`**/laneconductor-board/**/bin/lc-board.mjs`) and otherwise show the board add-on's install commands
- [x] Task 4: Without the add-on, `/laneconductor:run` explains how to do parallel work by hand (git worktree) and says what the add-on adds (isolated sub-agents, safe shared state)

## Phase 3: laneconductor-parallel (worktrees)

- [x] Task 1: The connector, its server key `lc`, the scaffold script, package.json and lockfile move here; tools become `mcp__plugin_laneconductor-parallel_lc__*`
- [x] Task 2: The `track-runner` agent WITH `isolation: worktree` and the connector tools in its `tools` list
- [x] Task 3: Connector fixes from the otralingo finding: suggest the nearest valid lane or status on VALIDATION_FAILED; list the valid lanes and statuses in `get_track` and `get_context`; handlers for uncaught exceptions and unhandled rejections that log the reason and keep serving; an exit-reason line on stderr

## Phase 4: laneconductor-board

- [x] Task 1: The board script and its page move here and work with the base alone (no connector needed)

## Phase 5: Interoperability (the owner's requirement)

- [x] Task 1: Automated matrix over the generated folders: base alone, base + parallel, base + board, all three. For each: every plugin validates (`claude plugin validate --strict`), no two plugins register the same command or skill name, the base's board command finds the board script when the add-on folder is present and shows the board add-on's install commands when it is not, the base's connector-tool prefix matches the add-on's real tool names (read over stdio from the running add-on server)
- [x] Task 2: A stdio smoke test of the add-on connector with the new prefix and the lane-name suggestion (otralingo-style workflow.json with `planning` and `in-progress`)
- [x] Task 3: A scripted try-it-yourself: `scripts/try-local.sh` (or documented commands) that adds the repository as a LOCAL marketplace (`claude plugin marketplace add <path>`), installs the three at local scope into a scratch repository, and prints what to type
- Task 4 (HUMAN, plan 5.4): the owner installs all three from the local marketplace and runs the checks; moved to AM-10160 on 2026-12-22

## Phase 6: Docs, migration, landing

- [x] Task 1: README, plugin READMEs and docs/why-laneconductor.md describe three plugins and how they fit; migration note for people on the all-in-one 0.x (uninstall it, install the base and the add-ons you want, restart sessions). Seen 2026-12-22: the four READMEs carry the migration note with the restart line; why-laneconductor.md names both add-ons
- [x] Task 2: Landing install box (the full one-line chain, landing/index.html line 1863, seen 2026-12-22); deploy only when the owner says so. The wiki part moved to AM-10160

## Phase 7: Directory (moved)

Moved on 2026-11-18 (owner decision) to its own track, AM-10148, because review feedback and re-checks will outlive this one. Nothing in this phase is open here.

- [x] Task 1: Push, and re-run the portal's Validate (moved to track AM-10148)
- [x] Task 2 (HUMAN): the owner submits (moved to track AM-10148)

## Phase 8: one command for the full version and command tiers

Owner decision 2026-11-18 (design in spec.md, section "One command for the full version, and fewer visible commands").

- [x] Task 1 (8.1): Catalog lines `full_install` and `addons_install` in `connector/plugin-extras/recommended-plugins.json` and the shared block built from them in `next`, `new-project` and the READMEs (show-not-run; the base's text carries only its own lines since 1.10.3)
- [x] Task 2 (8.2): The website's second install box shows the one-liner (deploy only when the owner says so)
- [x] Task 3 (8.3): try-local test of a dependency-only `laneconductor-full` plugin (does `claude plugin install` install dependencies automatically?) and a go/no-go recorded in spec.md (recorded: no-go, the one-liner stays)
- Tasks 8.4 to 8.9 (help tiers, fold `bug` and `feature` into `new`, decide on `status`, trim `run.md`, ask the directory reviewer, hide the skill from the slash menu) moved to AM-10160 on 2026-12-22 (spec.md Decisions has the reason). Wording is kept in AM-10128's git history.

**Impact**: People find the base in the directory and get the full plan-first process; the add-ons give parallel worktrees with safe shared state and the board, and everything works together.

## Gaps (closed 2026-12-22)

The review of 2026-12-22 failed only on the unbuilt command-catalog items and owner steps. They moved to AM-10160 (Gaps 1 to 4: 8.4 to 8.7, AC-6 to AC-9, TC-16 to TC-19; the owner-only items 5.4, TC-10, TC-11, 8.8, 8.9). Gap 5 is done: the wording of REQ-5, REQ-6, AC-3, the interop criterion and TC-4, TC-12, TC-13 now says what base 1.10.3 asserts (spec.md, test.md). The hand-run of every base command and the try-local run (TC-14) moved with them.

## ✅ REVIEWED

Review of 2026-12-22 on the split: `node scripts/build-plugin.mjs --check` clean; connector suite 1152 tests, 1151 pass, 0 fail, 1 skipped (unrelated); every remaining criterion in spec.md and test.md was seen to hold or named the file read.

## ✅ QUALITY PASSED

Quality gate of 2026-12-22 on the split only (AM-10160 carries the rest). The checks of test.md were run this time: `node scripts/build-plugin.mjs --check` clean; `ls test/*.test.mjs | grep -v try-local | xargs node --test` in `connector/`: 1152 tests, 1151 pass, 0 fail, 1 skipped. Stub scan (`not yet implemented|not implemented|FFU|FIXME`) over `connector/src`, `connector/bin`, `scripts` and the parallel and board plugins found nothing, and none of FFU, deferred or stub appears in this track's index, plan or spec. Done-gate: no capability of the split is deferred; the command-tier work was a separate owner decision added on top of the split and moved by an owner-approved, dated decision to AM-10160 (spec.md Decisions), which holds it, so this track no longer claims it. Real-product evidence: the add-on connector's tools were read over stdio and compared with the base's prefix, and the generated base passes the emulated portal rules (interop.test.mjs, directory-base.test.mjs). No UI, no worker or e2e suites were run (not applicable and excluded). The project-wide `conductor/quality-gate.md` holds the worker, vitest and live-stack checks of an earlier track; they do not touch this track's files and were not run.

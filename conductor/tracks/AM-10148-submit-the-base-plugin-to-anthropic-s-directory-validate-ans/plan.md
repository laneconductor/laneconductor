# Track 10148: Submit the base plugin to Anthropic's directory (validate, answers, review loop)

The design is in spec.md. Split out of track 10128, Phase 7. The owner submits.

## Phase 1: Before the portal

- [x] Task 1: Name the version to submit (the current release of the base) and run the local checks of REQ-1 on it; record the results here. Version 1.9.1 (main 70d8c053), 2026-11-19: 769 of 769 connector tests, drift check clean, `claude plugin validate --strict` and the directory profile pass on plugins/laneconductor, the catalog resolves online (12 entries), README, LICENSE and icon present, no script, package file, .mcp.json or isolation key in the base, the privacy page, the homepage and the repository answer 200.
- [x] Task 2 (HUMAN): the real-session setup and next check of track 10132 (no "Allow reads outside the working directories" prompt); record the result. Done 2026-11-19 headlessly (the owner's suggestion) on a scratch copy of a real project: no read-outside denial; a chained Bash denial in next on 1.9.0 was fixed in 1.9.1.
- [x] Task 3: Draft the answers of REQ-4 (the two earlier reviewer holds and the data-handling questions) from the plugin's real behaviour, for the owner to read and edit. Written in spec.md, section "Draft answers for the portal"; they need the portal's exact wording to be matched

## Phase 2: The portal's Validate

- [x] Task 1 (HUMAN): run the portal's Validate on the current base; paste the blocking items, warnings and reviewer holds here with the date and version. Done 2026-11-19 in the owner's browser at the owner's request: passed, 1 warning (privacyPolicyUrl, no action), 2 policy holds, nothing blocking; the full result is in spec.md, section "Portal Validate result"
- [x] Task 2: Fix every blocking item (a task each), re-release if the plugin changes, and repeat Task 1 until none blocks. There is no blocking item; the two holds are for a reviewer to release (done: the `.vercel` line was removed from the deploy guide's .gitignore list in 1.9.10 and the credential hold cleared on the second portal run)

## Phase 3: Submit

- [x] Task 1 (HUMAN): the owner answers the data-handling questions, ticks the acknowledgements and submits (submitted 2026-11-19)

## Phase 4: Review loop

- [ ] Task 1: Keep the review table in this plan's spec section "Review log" (date, comment, answer or fix, version); one task per change a reviewer asks for
- [ ] Task 2: If size is raised, do task 8.7 of track 10128 (trim the carried command text) and answer 8.8. Size is now raised for new submissions: see Phase 7

## Phase 5: After the listing

- [ ] Task 1 (HUMAN): in a clean profile with no marketplace of ours, install the base from the directory, run setup and next, record the result
- [ ] Task 2: Only now update the README and the website to mention the directory install (the website is deployed only when the owner says deploy)

**Impact**: The base plugin is discoverable in Anthropic's directory, with each reviewer comment answered and the version that fixed it on record.

## Phase 6: A reusable skill for other projects (owner request, 2026-11-20)

- [x] Task 6.1: The skill `plugin-from-skills` written from this track's spec and track 10128: layout, a pack list and a generator template (tested in a scratch project: generate, `--check` passing and failing, a skill in no pack refused, `claude plugin validate --strict` on the plugin and the marketplace, hidden template files copied), the local checks, the clean-install test, the portal's six steps, Data handling guidance, and the pitfalls (the credential-word hold, the README link ending in a period, the publisher-name hold, files too large or too many, the stale validation after a push). Checker 0 errors and the privacy gate clean with the private deny list. Shipped in the pack `laneconductor-skill-from-code` 0.2.0
- [ ] Task 6.2: When the reviewer decides, add the outcome and any reviewer comment to the skill's Pitfalls and Unproven sections, set a new `verified` date and bump the pack

## Phase 7: Get the base under 500 KiB of text, and the option of a new owner (owner request, 2026-12-04)

Why: the appeal on the publisher-name hold (CASE-8FB54594, sent 2026-11-26) has no answer yet. A move to the GitHub organization `laneconductor` avoids the name hold, but it means withdrawing and submitting again as a new plugin, and new plugins over 500 KiB of text are accepted only from Verified organizations. The owner wants this work done in parallel with the wait. Nothing here is pushed to meller/laneconductor main while the appeal is open (a push closes it).

- [x] Task 7.1: Test and measure (2026-12-04). (a) The owner created the organization `laneconductor` and the fork `laneconductor/laneconductor` (kept, to hold the name). The portal's Validate on the fork, plugins/laneconductor on main at c94a0e9, without submitting: the name hold is gone; 1 blocking "New plugins with over 500 KiB of text accepted only from Verified organizations" (largest file commands/run.md), 1 warning (privacyPolicyUrl), notes (icon passed, the repository is a fork and uses the upstream name; a transfer would not be a fork). (b) Size of the base: 630,959 bytes of text (616 KiB; the limit is 512,000 bytes): commands 405,940 (of which 280,234 are the Reference copies of skill text from scripts/plugin-references.mjs and plugin-inline.mjs; run.md alone 66,061 with 62,336 copied), skills 211,876, README, license and manifest about 12,000. (c) The copies are still needed: on Claude Code 2.1.330, headless from a fresh project, a Read of the installed skill file ops/lanes-and-statuses.md is denied both directly and right after the skill is loaded (permission_denials on Read in both runs), so track 10132's reason stands.
- [x] Task 7.2 (HUMAN): decided by the owner on 2026-12-04. `board` and `explain` move to the board add-on; the base keeps a short proxy command for each that checks whether the board add-on is installed and, if not, shows its install commands. `run` moves to the parallel add-on (the base's `implement` and the other lane commands are enough). `deploy` and the deploy skill files become a new Markdown-only plugin, `laneconductor-deploy`.
- [ ] Task 7.2b (HUMAN): also decide on the skill files (212 KB, the source of the commands' copies). A read of a supporting file is refused without a prompt anyway (Task 7.1 c), so the base could ship a slim SKILL.md that routes natural-language asks to the commands, and keep the full skill files as the generator's source only. That alone would bring the base to about 430 KiB. Natural-language triggering must be checked before and after.
- [x] Task 7.3: Implement the moves of 7.2 in the generator and pack lists: the proxy `board` and `explain` commands in the base, `board`, `explain` and ops/board.md in the board add-on, `run` in the parallel add-on, the new `laneconductor-deploy` plugin in the marketplace. Regenerate, update the tests and the help, next and README pointers, and bump the versions. Done 2026-12-04 on branch track-AM-10148 (0d825b38, a26b4213): base and parallel 1.10.0, board 1.11.0, deploy 0.1.0 (new). The proxies name `/laneconductor-board:board` and `/laneconductor-board:explain` when the add-on is installed, show the update commands when an installed board add-on is older than 1.11.0, and the install commands otherwise. Base text: 630,959 -> 506,603 bytes (494.7 KiB), still 15,083 bytes over 480 KiB; board add-on 522,000, parallel 398,253, deploy 36,288. validate --strict passes on all four and the marketplace.
- [x] Task 7.4: A size budget test: fail when the base's text (all files except images and fonts) passes 480 KiB, so the margin under the limit is kept. Test written (connector/test/base-size-budget.test.mjs, b7e95ea2); it was red at 506,603 bytes. Owner decision 2026-12-04 (option A): the base ships `ops/next.md` only inside the `next` command, which carries its full text (05224bd4; a test checks no shipped file links to it). Done 2026-12-04: the base is 477,255 bytes (466.1 KiB), 14,265 under 491,520; board add-on 521,989, parallel 398,248, deploy 36,288. The test is green; validate --strict passes on all four plugins and the marketplace.
- [ ] Task 7.5: Push the change to a branch of the fork laneconductor/laneconductor (not meller/laneconductor, so the appeal is not touched) and run the portal's Validate on it without submitting; record the result here.
- [ ] Task 7.6 (HUMAN): decide the route: keep waiting on the appeal, or transfer the repository to the organization, withdraw and submit again. Whatever the route, the smaller base merges to main only after the portal answers or the move is chosen.

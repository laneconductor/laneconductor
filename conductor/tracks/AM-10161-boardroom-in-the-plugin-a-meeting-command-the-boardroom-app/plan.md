# Track 10161: Boardroom in the plugin

Sources, never the built copies: `.claude/skills/laneconductor/**`, the command catalog `connector/src/commands.mjs`, and `scripts/plugin-inline.mjs`, `plugin-references.mjs`, `plugin-texts.mjs`. `node scripts/build-plugin.mjs` writes `plugins/**`; sources and output are committed together.

## Phase 0: Size first

- [x] A test that the base's total size is under 500 KiB (REQ-14, TC-11); measure after each phase and stop if it does not fit

## Phase 1: Business-area files

**Problem**: most areas of a business have no file.
**Solution**: one shared template, six files, created by the scaffold.

- [x] Shared area template in the skill's `setup/templates.md` (REQ-6, REQ-7)
- [x] `setup/scaffold.md` and `ops/new-project.md` create the six; setup on an existing project adds the missing ones (REQ-6)
- [x] One skippable interview question per area (REQ-8)
- [x] Privacy rule: git-ignore the six in a public repository or one with no remote (REQ-9)
- [x] `kpis.md` template: `Now` column, `**Serves**` in its note (REQ-11)
- [x] Optional `**Room**` marker described in `ops/tracks.md` (REQ-12)

**Impact**: every project has a place for each area's direction and decisions.

## Phase 2: The meeting command

**Problem**: a meeting exists only in the app, with rules of its own.
**Solution**: one guide in the skill, one command, two modes.

- [x] Guide `ops/boardroom.md` in the skill: roles, rules, decision lines, where each goes; keep it short (the base ships it once, inside the command) (REQ-1 to REQ-4, REQ-10, REQ-13, REQ-15)
- [x] `boardroom` in the command catalog, carrying its guide; listed in help (REQ-1, REQ-5)
- [x] Data mode as the contract in spec.md describes it; the long contract stays in the spec (REQ-5)

**Impact**: a meeting works in Claude alone, and the app can use the same rules.

## Phase 3: Other readers of the project files

- [x] `connector/src/tools/get-context.mjs`: list the six files
- [x] `connector/src/newproject/scaffold.mjs`: create the six
- [x] `connector/src/board-docs.mjs`: show them on the board, through the same privacy scan

**Impact**: the add-ons see the same files as the base.

## Phase 4: Check and hand over

- [ ] Run the cases in test.md; the cases that call the real `claude` run only behind an environment flag
- [ ] Give the app's builder the contract section of spec.md
- [ ] Release after the directory appeal is answered; ask the owner before any push

**Impact**: the app can switch to the command.

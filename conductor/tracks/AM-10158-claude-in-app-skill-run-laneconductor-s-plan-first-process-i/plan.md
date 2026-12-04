# Track AM-10158: Claude in-app skill: run LaneConductor's plan-first process inside a Claude app Project

## Phase 1: Spike in the Claude app

**Problem**: Four things the design depends on are not yet seen in the app (spec, open question 4).
**Solution**: A throwaway skill ZIP that does each one, run by the owner in the app.

- [ ] Task 1.1: Build `spike/app-skill/laneconductor-app-spike.zip`: a SKILL.md that (a) reads a bundled reference file and quotes its first line, (b) publishes an artifact `LaneConductor spike` with a bundled page and a small `project.json`, (c) runs a bundled stdlib Python script that writes a ZIP and offers it as a download; description exactly 200 characters.
- [ ] Task 1.2 (HUMAN): upload it at Customize > Skills in the desktop app and on claude.ai; run the three steps in a fresh chat; then in a second fresh chat read the artifact back and change one value.
- [ ] Task 1.3: Record results in `spec.md` (a dated decision) and adjust the design if a step fails (fallback for b: the page inline; for c: file-by-file downloads).

**Impact**: The build starts from what the app actually does.

## Phase 2: Package and build (REQ-1, REQ-8)

- [ ] Task 2.1: Source folder `app-skill/laneconductor-app/` with a hand-written `SKILL.md` (frontmatter, at most 200-character description).
- [ ] Task 2.2: `scripts/build-app-skill.mjs`: copy the reference sections (new-project interview, templates, track file roles, lane statuses, plan lane, brainstorm) from `.claude/skills/laneconductor` into `references/`, with a header saying they come from the base skill; `--check` fails on drift.
- [ ] Task 2.3: Generate the plugin `plugins/laneconductor-app/` (manifest, `skills/laneconductor-app/`) and `dist/laneconductor-app.zip` (top folder `laneconductor-app/`); add the plugin to `.claude-plugin/marketplace.json`.
- [ ] Task 2.4: Size and content checks in the build: at most 150 KiB of text; no `~/.claude/plugins` paths; no `/laneconductor:` command presented as usable in the app except in the hand-off section.

## Phase 3: The skill text (REQ-2, REQ-3, REQ-4, REQ-5)

- [ ] Task 3.1: The state rules: find or create the artifact by exact title; the `project.json` format; read, modify, write with `rev`; read-back check of file paths; UTC timestamps.
- [ ] Task 3.2: New project: the interview, the conductor files, the first tracks (initials from the person's name, else `XX`), all written into `project.json`; what differs from the base skill (no disk, no git, no commands).
- [ ] Task 3.3: Plan, brainstorm, status, move, comment on tracks in `project.json`, by the reference rules; history lines go to each track's `history.md` key.
- [ ] Task 3.4: Project setup: the project-instructions template (what the app is, the standing decisions, the pointer to the artifact), where to paste it, and what goes into knowledge; never claim it was set.
- [ ] Task 3.5: The closing message after each step: what changed, the board link, the one next step.

## Phase 4: The board page (REQ-6)

- [ ] Task 4.1: `board.js`, a module with no DOM use in its parser: `parseProject(projectJson)` returns lanes, cards (id, title, lane, status, progress, phase) and documents per track, from the `index.md` markers and `conductor/workflow.json`.
- [ ] Task 4.2: `board.html`: reads `project.json`, renders lanes and cards, opens a track's documents, shows `rev` and `updated_at`, the private and snapshot note; colour tokens with dark mode; phone width without horizontal scroll.
- [ ] Task 4.3: The skill publishes the page, `board.js` and `project.json` together on every write.

## Phase 5: Hand-off (REQ-7)

- [ ] Task 5.1: `scripts/export_conductor.py` (stdlib only): `project.json` in, `laneconductor-<project>.zip` out with the `conductor/` tree; refuses a path outside `conductor/` or with `..`.
- [ ] Task 5.2: The hand-off section of SKILL.md: run the script, offer the download, the steps in Claude Code (unzip at the root, commit, install the plugin, `/laneconductor:next`).
- [ ] Task 5.3: A repository test: the exported tree is read by the Claude Code board script and by the parallel add-on's `list_tracks` with no error.

## Phase 6: Docs (REQ-8)

- [ ] Task 6.1: README section "In the Claude app": what it does, both install routes, what stays in Claude Code.
- [ ] Task 6.2: The skill's own short README in the package (what it stores, where, how to delete the artifact).

## Phase 7: Live check in the app and post 12 (REQ-9)

- [ ] Task 7.1 (HUMAN): install from the ZIP and from the marketplace; run the acceptance criteria in a fresh Project (new project, a second chat plans a track, the instructions text, the hand-off into an empty repository and `/laneconductor:next` in Claude Code).
- [ ] Task 7.2: Record the results in `history.md`; fix what failed.
- [ ] Task 7.3: Replace the TODO paragraph in `landing/posts/drafts/12-write-it-down-once.md` with the paragraph about the skill and its install line (the post stays a draft for the owner).

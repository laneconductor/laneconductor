# Spec: Claude in-app skill: run LaneConductor's plan-first process inside a Claude app Project

## Problem Statement

The owner's other apps (MakroDash, SessionArc, the mentor plugin) each have a skill that works inside the Claude app, so the work can start in a chat or a Project, without Claude Code. LaneConductor has none: today it needs Claude Code and a git repository, so starting a new project is slower than it should be.

The request (owner, 2026-12-04): a Claude in-app skill that runs the plan-first process inside a Claude app Project. It sets up the Project (project instructions and knowledge that keep the app's decisions consistent), runs the new-project interview and brainstorm, writes the conductor files and the first tracks (spec, plan, tests), shows a board as an artifact, and hands the files to a git repository when the owner is ready to build in Claude Code. The goal is a faster bootstrap of new projects.

It must be Markdown only (a skill, no server), so it can also be offered in Anthropic's directory. The draft post 12 ("Chat or Project?", landing/posts/drafts/12-write-it-down-once.md) should show this skill as the practical way to set a Project up. Related: AM-10121 (a server connector for claude.ai, backlog; not this), AM-10148 (directory submission and the 500 KiB text limit for new plugins), new-project (ops/new-project.md) and the board (ops/board.md) for the procedures to reuse.

## Who it is for

A person who starts an app idea in the Claude app (web, desktop or phone), plans it there, and moves to Claude Code when there is code to write. The owner first: new projects (like the dual reader, MakroDash) start faster.

## What the Claude app allows (sourced 2026-12-04)

From the research for this plan (official help pages and docs; the owner's mentor-plugin spike AM-1 for artifacts):
- A skill is uploaded as a ZIP at Customize > Skills > + > Create skill > Upload a skill. The ZIP holds `<skill-name>/SKILL.md`; the folder name equals `name`. All plans. Code execution and file creation must be on. A plugin can also be added at Customize > Plugins from a marketplace URL or a ZIP: its skills and commands load in chat; hooks, agents and local MCP servers are ignored.
- Frontmatter: `name` lowercase, at most 64 characters. `description`: the docs say 1,024 characters, the help center says 200. Keep it at most 200.
- The whole skill folder is copied into the code-execution sandbox, so SKILL.md can point to bundled reference files and a bundled script (progressive disclosure). This is unlike Claude Code, where a plugin's own folder is outside the project (AM-10132).
- Files leave the chat as downloads. Nothing writes to GitHub: the GitHub integration is read only. Claude cannot write project instructions or project knowledge; the person pastes and uploads them.
- Artifacts: the mentor spike (AM-1, 2026-11-26) showed a fresh claude.ai chat and the desktop app finding an artifact by its exact title, reading a JSON file published with it, and updating it in place. A stale write is silent last-writer-wins, so every write is read, modify, write with a `rev` counter, and the writer checks that the read-back still has every earlier entry.

## Design decisions (2026-12-04, plan lane)

- **One artifact per project is the live state.** Title exactly `LaneConductor: <project name>`. It holds a static page (the board) and one data file, `project.json`: `{ "format": 1, "rev": N, "updated_at": "<UTC Z>", "project": "<name>", "files": { "conductor/product.md": "...", "conductor/tracks/XX-1-slug/index.md": "..." } }`. The keys of `files` are the paths the files will have in a repository, so the hand-off is a copy. Reason: one file makes the rev check simple, the spike proved JSON files read back byte for byte, and the board page needs no other data.
- **Project instructions hold a short pointer, not copies.** The skill writes the text for the person to paste: what the app is, the five to ten standing decisions, and "at the start of work, read the artifact titled LaneConductor: <name>". Conductor files are not uploaded as knowledge by default, because a copy goes stale (the lesson of post 12). Knowledge is for material the person already has (a brief, examples).
- **The board is the artifact's own page** (`board.html` plus `board.js`, bundled with the skill), which reads `project.json` in the browser and shows lanes, cards and each track's documents. It does not reuse the Claude Code board page, whose data files (`board.json`, `docs/*.json`) come from a Node script that does not run in the app. A static page is text in the package, not a program on the person's computer.
- **One small export script, Python standard library only** (`scripts/export_conductor.py`), run in the app's sandbox: `project.json` in, a ZIP of the `conductor/` tree out, for the hand-off. Reason: deterministic and testable, where a by-hand ZIP would not be. Fallback when code execution is unavailable: Claude offers each file as a download. (Open question 2.)
- **Separate distribution, not in the base plugin.** A plugin `laneconductor-app` in the existing marketplace (for Customize > Plugins) and a ZIP of the skill folder (for Customize > Skills), built from this repository. The base plugin's size budget (AM-10148, under 500 KiB) is untouched. The package itself stays under 150 KiB of text, so it can be submitted as a new plugin.
- **Reference text is copied from the base skill by the build, never edited by hand**, with a drift check like `scripts/plugin-references.mjs`: the new-project interview, the templates, the track file rules, the lane statuses and the plan lane. SKILL.md (written for the app) says what differs in the app: files live in `project.json`, not on disk; no git, no worktrees, no commands.
- **Scope in the app: the planning half.** New project (interview, conductor files, first tracks), brainstorm, plan a track, status, move, comment, the board, Project setup text, and the hand-off. Implement, review, quality gate and merge stay in Claude Code, where the code is.

## Requirements

- REQ-1: A skill folder `laneconductor-app/` (working name, open question 1) with SKILL.md, bundled references, the board page and the export script; `name` and folder match; `description` at most 200 characters; at most 150 KiB of text in all.
- REQ-2: Find or create the project artifact by its exact title; with several, use the newest and name the others. Every write: re-read, change, bump `rev`, publish, read back and check that every file path from before is still there (unless the person asked to delete it). Timestamps are UTC with a Z.
- REQ-3: New project in the app: the short interview and brainstorm of `ops/new-project.md`, then the conductor files (product, tech stack, workflow with `workflow.json`, product guidelines) and the first tracks (index, spec, plan, test, with real test cases), written into `project.json` at their repository paths, with the same markers and templates as the base skill.
- REQ-4: Plan a track, brainstorm, status, move and comment work on the tracks in `project.json` by the base skill's rules (lane statuses, track file roles, history lines).
- REQ-5: Project setup: the skill writes the project instructions text (short, concrete, with the pointer to the artifact) and says where to paste it, and says what (if anything) belongs in project knowledge. It never claims it set them itself.
- REQ-6: The board: the artifact's page shows lanes and cards from `project.json`, opens a track's documents, shows `rev` and `updated_at`, works in dark mode and at phone width, and says it is private and a snapshot of the artifact.
- REQ-7: Hand-off: the export script makes `laneconductor-<project>.zip` holding the `conductor/` tree exactly as a repository has it; the skill gives the download and the steps (unzip at the repository root, commit, install the plugin in Claude Code, run `/laneconductor:next`).
- REQ-8: Build and distribution: `scripts/build-app-skill.mjs` generates the references and the package, checks drift and size, and writes `dist/laneconductor-app.zip`; the marketplace lists the plugin `laneconductor-app`. README and the install steps say how to add it in the Claude app.
- REQ-9: Post 12's TODO paragraph is replaced with a short paragraph about this skill, with its install line, once the live check (Phase 7) passes.

## Acceptance Criteria

- [ ] In a fresh Claude Project in the Claude app, with the skill added, saying "start a new project with LaneConductor" runs the interview and ends with an artifact `LaneConductor: <name>` whose board shows the first tracks in their lanes.
- [ ] A second, new chat in the same Project continues from the artifact: "plan track N" writes that track's spec, plan and tests, and the board shows it at plan:success, with no file from before lost.
- [ ] The skill gives a project-instructions text that the person pastes; after that a new chat in the Project names the project's standing decisions without being told.
- [ ] The hand-off ZIP, unzipped at the root of an empty git repository, is read by the Claude Code plugin: `/laneconductor:next` names the next step from those tracks, and the Claude Code board builds from them with no error.
- [ ] The package installs from the ZIP at Customize > Skills and from the marketplace at Customize > Plugins, and is under 150 KiB of text.
- [ ] Post 12 names the skill with a working install line.

## Out of scope

- Implement, review, quality gate and merge in the app (they stay in Claude Code).
- Writing to GitHub or to project knowledge from the app (not possible today).
- Sync from a repository back into the artifact. The hand-off goes one way; a later track can add the way back.
- The server connector for claude.ai (AM-10121).

## Open questions

1. ~~The name~~ Decided 2026-12-04 (owner): `laneconductor-app`. The folder name, `name` and the artifact title follow it.
2. ~~Python script~~ Decided 2026-12-04 (owner): yes, one stdlib Python script (`scripts/export_conductor.py`) for the hand-off ZIP; file-by-file downloads stay the fallback.
3. The directory route: the repository is now `laneconductor/laneconductor` (2026-12-04). The directory policy refuses plugin text that tells the user to install a plugin running an MCP server the submitted plugin does not declare (finding on the base, 2026-12-04): this package names the Claude Code plugins but never prints the install commands of `laneconductor-parallel`; the hand-off steps name the base plugin only, with its directory or marketplace install line.
4. Not yet checked in the app (Phase 1): an artifact published from a chat with a skill-bundled page; the ZIP download of a file made in the sandbox; which description limit the upload enforces.

## Put in the backlog 2027-01-02

- Built on a branch and never merged; the first trial in the Claude app was never run.

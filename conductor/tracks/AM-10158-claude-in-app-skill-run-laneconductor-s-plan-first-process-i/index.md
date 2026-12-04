# Track AM-10158: Claude in-app skill: run LaneConductor's plan-first process inside a Claude app Project

**Lane**: review
**Lane Status**: queue
**Progress**: 70%
**Phase**: Phases 2-6 built on branch track-AM-10158; Phase 1 spike ZIP ready for the owner
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Problem**: The owner's other apps (MakroDash, SessionArc, the mentor plugin) each have a skill that works inside the Claude app, so the work can start in a chat or a Project, without Claude Code. LaneConductor has none: today it needs Claude Code and a git repository, so starting a new project is slower than it should be.

The request (owner, 2026-12-04): a Claude in-app skill that runs the plan-first process inside a Claude app Project. It sets up the Project (project instructions and knowledge that keep the app's decisions consistent), runs the new-project interview and brainstorm, writes the conductor files and the first tracks (spec, plan, tests), shows a board as an artifact, and hands the files to a git repository when the owner is ready to build in Claude Code. The goal is a faster bootstrap of new projects.

It must be Markdown only (a skill, no server), so it can also be offered in Anthropic's directory. The draft post 12 ("Chat or Project?", landing/posts/drafts/12-write-it-down-once.md) should show this skill as the practical way to set a Project up. Related: AM-10121 (a server connector for claude.ai, backlog; not this), AM-10148 (directory submission and the 500 KiB text limit for new plugins), new-project (ops/new-project.md) and the board (ops/board.md) for the procedures to reuse. Open questions for planning: what a skill in the Claude app can do (artifacts, project knowledge, files the user downloads), how the hand-off to a repository works, and whether it ships as its own plugin.
**Summary**: An in-app skill for the Claude app: start a project in a Claude Project (interview, conductor files, first tracks, a board page), keep the state in one artifact, and hand the files to a git repository for Claude Code.
**Step**: Review branch track-AM-10158 (not merged); owner: spike run (1.2), marketplace entry (2.3), live check (7.1)

# Product Guidelines

## Positioning
LaneConductor combines the conventions of Conductor, the discipline of Superpowers and a Kanban board: plan, build and review with Claude, with the plans kept as plain files in your git repository. The core message:
- **Plan first, in git.** Each piece of work is a track: a folder with a spec, a plan, tests and a conversation. The decisions are written down before the run, and git keeps the history.
- **An engineering process, not a product tracker.** Jira, Linear and similar tools hold the product view. LaneConductor is the process and the paper trail for work done with an AI agent.
- **Not a ticket-to-pull-request agent.** Do not compete with them or claim it as our feature. The unique part is the process and where the plan lives, not code generation.
- **Measure before you optimize.** The run statistics (`explain`) show where the time and tokens went, so the process can be improved with numbers.

When writing copy, docs or posts: lead with plan-first and files in git, credit Conductor and Superpowers, say who it is not for, and frame the work as engineering, never as hype. Every claim about another product needs a dated source. Personal project, a pattern being explored: never claim to have invented a category.

## Design Principles
- **Claude plus git**: no database to run and no background process to keep alive. The base plugin is Markdown only.
- **Optional add-ons**: the board and the parallel connector add capability. The base never depends on them.
- **Files are the state**: track markers live in `index.md`. Read the file again before writing it, and change only the lines you mean to change.
- **The human decides**: ask before any push, merge, install or spend. Nothing is installed silently.
- **Track types are equal**: dev, marketing, sales and support tracks follow the same lanes. Non-dev tracks end with an owner action, not code.
- **Skills, not recipes**: lane guides name the skills that help. Recommend them and install only on an explicit yes.
- **Simple output**: a short answer first, details folded (like SQL `EXPLAIN`: a step table and at most three ranked actions).

## Board and UI
- The board is a private Claude artifact: a snapshot generated from the track files, never live. It says when it was generated.
- Compact cards: information dense but readable. Lanes left to right: backlog, plan, implement, review, quality gate, done.
- Privacy first: documents go through the secret and personal-data scan before they are published. Sharing is always the owner's choice.

## Writing Rules
- Plain words, short sentences, specifics over adjectives.
- Planned or missing things stay in the backlog lane, never in the README or docs. Extend an existing track before opening a new one.
- The earlier code path (sync daemon, workers, database, cloud collector) is written and not in use. Describe it plainly ("nobody maintains it today"), not as "legacy", "planned" or "coming back".
- Errors and next steps are actionable: name the exact command to run.

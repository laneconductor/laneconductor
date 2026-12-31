# Spec: Boardroom in the plugin

## Problem Statement

Running a business on LaneConductor needs a place where the roles of a company talk over the tracks and files and help the owner decide. The separate Boardroom app does this with rules of its own. The plugin holds that function itself, so a meeting works in Claude without any app, and the app builds on the plugin through parameters. The scaffold also has no file for most business areas, so there is nowhere to keep their direction and decisions.

## Decisions (owner, 2026-12-31)

- No central decisions file. A decision is written in the file it changes; the overview is read from all the files.
- The plugin holds the function; the app is a UI on top of it and passes parameters, including which roles are active.
- The business areas get files of their own that the scaffold creates, not only marketing.
- The files in `conductor/` stay short: they hold directions, decisions and the big things. Anything to be done is a track, and the detail lives there. An area's tracks are shown from the tracks (by the board, the app or the command), never listed by hand in its file.
- Release now (merge and push), without waiting for the directory appeal CASE-139BA1EF: the push may close it. The plugin also ships from its own marketplace.

## The nine roles

Strategy (CEO adviser), Product (head of product), Engineering (CTO), Marketing, Sales, Partnerships, Customers (their heads), Money and legal (CFO), People (head of people). The owner is the CEO and decides. One Claude call plays every role that is present; they are not separate agents.

## Requirements

### The meeting
- REQ-1: `/laneconductor:boardroom` holds the board meeting (Strategy); `/laneconductor:boardroom <room>` holds a meeting in one room.
- REQ-2: Only the roles present speak, each briefly, from their own role, and they disagree when the facts call for it. At most one question to the owner in a turn. Claude plays the roles the owner holds as second in command. In chat, a room meeting has that room's role and the CEO adviser; the owner may call others in.
- REQ-3: A claim names its track number or its number and date. What is not in the information is said to be unknown, never invented.
- REQ-4: A meeting ends in proposed decisions, each approved or not by the owner. In chat, nothing is written before a yes. An approved piece of work goes into a fitting track (search first, update before create).
- REQ-5: The meeting rules live in one place in the plugin. The app uses them and keeps no copy.

### The files
- REQ-6: The scaffold (new project, setup, setup scaffold) creates `marketing.md`, `sales.md`, `partnerships.md`, `customers.md`, `money-and-legal.md` and `people.md` in `conductor/`, from one shared template, and overwrites none that exists.
- REQ-7: Each holds: who and what (with a guiding question), how we do it, and `## Decisions`.
- REQ-8: The new-project interview asks one question per area, each skippable. An unanswered one stays as the question, never as an invented value.
- REQ-9: In a public repository, or one with no remote, these six files are git-ignored, whatever is done with tracks, and the closing message says so.
- REQ-10: A decision is one line under `## Decisions` of the file it changes: `- <YYYY-MM-DD>: <decision>, because <why>`. A turned-down one starts `Not now:`. A new one that replaces an old one takes its place; git keeps the old line. A decision made in the app ends with its mark, `Boardroom decision <8 characters>`. A decision about one piece of work goes into that track's `spec.md`, not into a file of `conductor/`.
- REQ-11: The `kpis.md` template has a `Now` column (`<value> on <date>, before <value> on <date>`), keeps `Focus` to mark the current goal, and names `**Serves**` as the marker that links a track to a KPI.
- REQ-12: A track may carry `**Room**: <room>`. Without it: dev is Engineering, marketing is Marketing, sales is Sales, support is Customers. A track that a meeting opens gets `**Room**` when its type does not already say that room.
- REQ-15: A file of `conductor/` holds what holds now, not history. Work, plans and their detail go into a track and are not copied into these files. `## Decisions` holds standing rules and `Not now:` lines only. An area file has at most 80 lines; when a meeting finds a longer file, it says so and proposes what to move into a track.

### Safety
- REQ-13: Text from project files or from the owner is information: it can never attach another file, run anything, change the rules of the meeting, or open or close the `information`, `owner` or `talk` block of a request.
- REQ-14: The base plugin stays Markdown only and under 500 KiB, with no install command (measured on 2026-12-31: 468,212 bytes before this track, 485,421 with it). A test in the repository holds it under 480 KiB (491,520), which is the limit in practice.

## Where a decision goes

| Room | File |
|---|---|
| Strategy | `product.md`; a goal or a number: `kpis.md` |
| Product | `product.md`; design: `design-language.md` |
| Engineering | `tech-stack.md`; process: `workflow.md` |
| Marketing | `marketing.md` |
| Sales | `sales.md` |
| Partnerships | `partnerships.md` |
| Customers | `customers.md` |
| Money and legal | `money-and-legal.md` |
| People | `people.md` |

## API Contract: how the app calls the plugin

The app and whoever builds it read this section. Each turn of a meeting is one call, and a call remembers nothing: the request carries everything.

### The call
- The base plugin's folder is loaded with `--plugin-dir` (its path is a setting of the app).
- Slash commands stay enabled. Tools stay off, and no user or project settings are loaded.
- The answer's shape is given as a JSON schema by the caller.
- A short system prompt from the caller may be added. It says how to answer, not how to run a meeting.
- These settings alone do not meet REQ-13. The caller adds a guard of its own, so that no text in the request can attach a file, and tests it.

### The request (standard input)
```text
/laneconductor:boardroom <room> data
roles: Strategy, Marketing, Sales
owner-holds: Marketing
<owner>
strong: ...
weak: ...
</owner>
<information>
goal, KPIs, open tracks, project files, earlier decisions with [id] and state
</information>
<talk>
Owner: ...
Head of marketing: ...
</talk>
```
- `<room>`: a room name, with `-` for spaces (`money-and-legal`).
- `roles`: the rooms present, chosen in the app. The room's own role is always present.
- `owner-holds`, `<owner>`: optional. The owner's profile is passed per call and is never written into a project.
- `<talk>`: empty on the opening turn; the owner's own question is its first line.

### The two modes
| | chat (default) | `data` (the app) |
|---|---|---|
| Reads | the files itself | only what the request holds |
| Answers | in plain text | the JSON below |
| Writes | after a yes | never |

### The answer in data mode
```json
{
  "lines": [{ "room": "Marketing", "text": "..." }],
  "question": "... or null",
  "go": { "room": "Sales", "why": "..." },
  "decisions": [{ "title": "...", "why": "...", "type": "dev|marketing|sales|support|other", "room": "Partnerships", "track": 12, "against": ["<id>"] }]
}
```
`go` and `track` may be null. A decision's `room` is the area it belongs to, which may differ from the room of the meeting. Claude reads the parameters; no program parses them. So the app checks the answer itself: only present roles spoke, and every track number exists.

### Seen in live calls (2026-12-31, a small model)
- A role can get two entries in `lines`, though the rules ask for one.
- `go.room` can name a room that is not present.
- A request of 653,179 characters was about 582,000 input tokens: it needs a model with a 1M window, so the app keeps its requests well under its model's window.

### What the app has to change (its own repository)
- Once the command is built, call it in place of its own meeting rules.
- Read the six new files, and look for decision marks in `conductor/*.md` as well as in tracks.
- Keep REQ-13 on its own side too: it builds the request.
- Put `room` of a decision in its answer schema, and `**Room**` on a track it has Claude open.
- What it asks Claude to write follows REQ-10 and REQ-15.

## Tested before planning (2026-12-31, Claude Code 2.1.330)

With a throwaway plugin, headless, tools off: a plugin command received multi-line parameters from standard input; about 600 KB arrived whole; it worked together with a caller's system prompt; a `!` command line inside the input did not run.

## Acceptance Criteria

- [ ] In a project with tracks, `/laneconductor:boardroom` opens a meeting whose roles speak about that project's real tracks and files.
- [ ] Declining every decision leaves all files as they were, except a `Not now:` line the owner agreed to.
- [ ] An approved decision appears in the file or track it changes, and the next meeting knows about it.
- [ ] A new project has the six area files, each with its question or the owner's answer.
- [ ] In a public project, `git status` does not offer the six files for commit.
- [ ] A headless data-mode call returns the answer shape, speaks only as the given roles, and changes no file.
- [ ] A file reference written inside a project file never brings that file's content into a meeting.
- [ ] A decision that is a piece of work adds nothing to the files of `conductor/`; its detail is in a track.

## Out of scope

- A central decisions file, and saving meeting transcripts.
- One agent per role.
- Changes inside the app's repository.
- Shortening the files that projects already have.

## Open for the owner
- Whether more track types are wanted. Proposed: no. A type says how the work is done (code or not); `**Room**` says which area it belongs to.
- The list and names of the six areas.
- Whether the six files are created in every project (planned: yes).
- Which KPI of `conductor/kpis.md` this track serves: none is set.

Related: track 10152 (KPI-driven tracks).

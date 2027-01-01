# Spec: boardroom file, track dates and boardroom commands

Asked for by the owner on 2027-01-01, for an app that reads the track files and for use in Claude alone.

## Problem Statement
A meeting (track AM-10161) is not enough to run on: no file says what matters most now, days agreed in a meeting have nowhere to stand, long instruction texts have to be pasted to get ordinary things written, and trying it needs a real project.

## Requirements

- REQ-1, `**Dates**`: a header line of a track's `index.md`, `**Dates**: <YYYY-MM-DD> <what happens>; <YYYY-MM-DD> <what happens>`, the soonest first. It holds every day but the owner's own action (`Owner Action Due`) and the KPI check (`KPI Check After`); each day stands once. Documented with the other markers, kept by the tools that write tracks, shown on the board.
- REQ-2, data mode: each decision may carry `kpi` (a metric name of `kpis.md`, or null) and `day` (`YYYY-MM-DD`, or null): the day agreed in the talk, or one the team proposes, which the owner approves with the decision. "Next week" alone is null and the team asks for the day. Decisions come in order of importance. No other new field.
- REQ-3, the file `conductor/boardroom.md`: what matters now, in order. Work stays in tracks; the file holds order and links.

```
# Boardroom
Agreed on <YYYY-MM-DD>.

## Now
1. <what, starting with a verb> | KPI: <metric or none> | By: <YYYY-MM-DD or none> | Track: <number or none> | [Boardroom decision xxxxxxxx]

## Not now
- <what> | Track: <number or none>

## Meetings
- <YYYY-MM-DD> | <Board, or the room> | <n> agreed
```

  Now has three to five items; Meetings the newest first, the last ten. The mark stands only on a decision that came with one. In a public repository, or one with no remote, the file goes into `.gitignore`.
- REQ-4, `boardroom init [goal]`: if the file is there, say so and change nothing. Read the goal, the metrics and the open tracks; a goal given in the command goes into `kpis.md` after the yes; with no goal at all, ask for it. Propose the items with one line each why, make no tracks, write only after a yes.
- REQ-5, `boardroom write`: takes approved decisions, and changes to the list, as pasted. Each decision goes to one place: work into a track's `spec.md`, a standing rule into the file of its area. The mark stays exactly; a mark only in `boardroom.md` or in a log does not count. A day goes into the track's markers and into `By:`. Also: retired decisions are taken out, meeting lines added. What the text approves is committed by name (never pushed). It refuses a text that names another project folder, and says which decision it cannot write and why.
- REQ-6, every meeting reads the file first and says what became of each item; a board meeting in the chat ends with the list and writes it after a yes. Data mode reads the list from `<information>` and writes nothing.
- REQ-7, `comment <track> <answer>`: when the track waits (an Owner Action, a Waiting Reason or `Waiting for reply`) and the answer settles it, the track moves on. A part that stays open stays as the reason. `comment <track> --from-mail` looks with a mail tool only for what the track is about, shows what it found and would write, and writes after a yes.
- REQ-8: a track is `running` while it is worked on, and `waiting` with an `Owner Action` when a step needs the person.
- REQ-9, `boardroom practice <folder>`: makes a small made-up project in a new or empty folder the owner names, with tracks in every room, days close and past, and one decision not written down. It never touches an existing project.

## The contract with an app
An app writes nothing itself. It reads the track files and `conductor/boardroom.md`, asks meetings in data mode, and hands the owner one text to paste. Both sides now live in this repository, so this section and `ops/boardroom.md` are the one place the format is defined.

- The list: the line formats of REQ-3. A mark in the list does not make a decision written.
- The write text: `/laneconductor:boardroom write`, then `project: <name> (<absolute path>)` and blocks as `ops/boardroom.md` names them.
- A made-up project comes from `boardroom practice`; an app does not make its own.
- A day changed in the list updates the track's `Owner Action Due` or `Dates`; where the old day stands in neither, nothing is added. A new order alone changes no track.
- A missing area file is created from its template.
- A `running` track whose `Run Started` is over six hours old is stale, and the app brings it back to the owner.
- The goal an app keeps in its settings travels in the copied text, and `init` writes it after the yes.

## What must not change
The data-mode request and its JSON-only answer; new fields are optional. The mark `Boardroom decision <8 characters>`. `conductor/` files stay short. Data mode writes nothing and uses no tools. `next` stays as it is.

## Decisions
- 2027-01-01: no fixed practice meeting through Claude, because such a call is neither fixed nor free; an app's own stand-in does that better.
- 2027-01-01: `boardroom` takes `init`, `write` and `practice` as its first word (no room has those names).
- 2027-01-01: a new order alone changes no track; a decision that carries a day sets both `By:` and the track, which is the truth about the work.
- 2027-01-01: a decision that puts something off or leaves it out goes in its track and under `Not now`, never in `Now`.
- 2027-01-01: other commands only read `boardroom.md`, except to write a track's number into an item that had `Track: none`.
- 2027-01-01: this track takes item 1 of AM-10162 (git-ignore all area files together), since it changes the same sentence.
- 2027-01-01: the base plugin keeps its size limit; the comment command dropped a reference section it did not need, to make room.

## Acceptance Criteria
- [ ] A `**Dates**` line shows on the board and is still there after every tool that changes the track.
- [ ] In a meeting "on 12 January" gives a decision with that day; "next week" gives none and the team asks.
- [ ] Each command can be pasted alone into Claude Code and does its job.
- [ ] After `boardroom write` the decisions stand in their tracks, and the list in `conductor/boardroom.md`.
- [ ] `comment <track> --from-mail` writes nothing before the owner has seen what was found.
- [ ] A caller that knows none of this keeps working.

## Risks
- A session that closes leaves a track `running`; a reader can tell only by the age of `Run Started`.
- Text about reading mail in the base plugin may matter to the directory review.
- The commands are model instructions: each was tried once or twice on made-up projects, which is no proof for every run.

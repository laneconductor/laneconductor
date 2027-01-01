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
- REQ-4, `boardroom init`: if the file is there, say so and change nothing. Read the goal, the metrics and the open tracks; with no goal, ask for it. Propose the items with one line each why, make no tracks, write only after a yes.
- REQ-5, `boardroom write`: takes approved decisions, and changes to the list, as pasted. Each decision goes to one place: work into a track's `spec.md`, a standing rule into the file of its area. The mark stays exactly; a mark only in `boardroom.md` or in a log does not count. A day goes into the track's markers and into `By:`. Also: retired decisions are taken out, meeting lines added. It refuses a text that names another project folder, and says which decision it cannot write and why.
- REQ-6, every meeting reads the file first and says what became of each item; a board meeting in the chat ends with the list and writes it after a yes. Data mode reads the list from `<information>` and writes nothing.
- REQ-7, `comment <track> <answer>`: when the track waits (an Owner Action, a Waiting Reason or `Waiting for reply`) and the answer settles it, the track moves on. A part that stays open stays as the reason. `comment <track> --from-mail` looks with a mail tool only for what the track is about, shows what it found and would write, and writes after a yes.
- REQ-8: a track is `running` while it is worked on, and `waiting` with an `Owner Action` when it needs the owner.
- REQ-9, `boardroom practice <folder>`: makes a small made-up project in a new or empty folder the owner names, with tracks in every room, days close and past, and one decision not written down. It never touches an existing project.

## What must not change
The data-mode request and its JSON-only answer; new fields are optional. The mark `Boardroom decision <8 characters>`. `conductor/` files stay short. Data mode writes nothing and uses no tools. `next` stays as it is.

## Decisions
- 2027-01-01: no fixed practice meeting through Claude, because such a call is neither fixed nor free; an app's own stand-in does that better.
- 2027-01-01: `boardroom` takes `init`, `write` and `practice` as its first word (no room has those names).
- 2027-01-01: a change to the list alone changes no track; a decision that carries a day sets both `By:` and the track, which is the truth about the work.
- 2027-01-01: other commands only read `boardroom.md`, except to write a track's number into an item that had `Track: none`.
- 2027-01-01: this track takes item 1 of AM-10162 (git-ignore all area files together), since it changes the same sentence.
- 2027-01-01: the base plugin's size limit may be raised, only as far as needed and below the directory's 500 KiB.

## Acceptance Criteria
- [ ] A `**Dates**` line shows on the board and is still there after every tool that changes the track.
- [ ] In a meeting "on 12 January" gives a decision with that day; "next week" gives none and the team asks.
- [ ] Each command can be pasted alone into Claude Code and does its job.
- [ ] After `boardroom write` the decisions stand in their tracks, and the list in `conductor/boardroom.md`.
- [ ] `comment <track> --from-mail` writes nothing before the owner has seen what was found.
- [ ] A caller that knows none of this keeps working.

## Risks
- A session that closes leaves a track `running`; a reader cannot tell that from work in progress.
- A goal that an app keeps in its own settings is not visible to `init`.
- Text about reading mail in the base plugin may matter to the directory review.

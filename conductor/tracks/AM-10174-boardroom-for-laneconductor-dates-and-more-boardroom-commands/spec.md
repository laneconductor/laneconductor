# Spec: For LaneConductor: dates and more boardroom commands

This track is a request to the LaneConductor repository. Its session reads this file, checks it against its own code, and makes its own track there. Nothing of it is built in the Boardroom app before that is released.

## Problem Statement
LC Boardroom is a local app over LaneConductor's files. It only reads projects. Everything it wants written goes through the clipboard: the owner presses a button, pastes the text into Claude Code, and the page updates when the files change. Three things are missing on LaneConductor's side:
1. A track has no place for a day that is not the owner's own action (`Owner Action Due`) or a KPI check (`KPI Check After`): a launch, a post, a talk. Days agreed in a meeting got lost.
2. The texts the app copies are long, because each one explains LaneConductor's formats again. They belong in commands.
3. The app can only be tried with a real project and a real, paid meeting.

## Requirements
- REQ-1: **A `**Dates**` marker** in a track's `index.md`: `**Dates**: <YYYY-MM-DD> <what happens>; <YYYY-MM-DD> <what happens>`, the soonest first. Documented beside the other markers, kept by the tools that write tracks, and shown on the board. The app reads this line already (its track AM-10173); if you choose another form, say so here first.
- REQ-2: **A day for a decision** in `boardroom ... data`: an optional `"day": "YYYY-MM-DD"` or null and an optional `"kpi"`, a name from `kpis.md` or null, for each decision. Filled from the talk; a day the team proposes itself is for the owner to approve. "Next week" alone stays null, and the team asks for the day. The request then also has to give today's date (the app sends it in `<information>` as `Today: ...`).
- REQ-3: **`boardroom write`**: takes the approved decisions as the app copies them and writes each one to its one place: work into a track, a standing rule into the file of its area, and after a board meeting the board's list. It keeps the `[Boardroom decision xxxxxxxx]` mark exactly as given, writes a decision's day into the track's markers, and says which decision it cannot write now, and why. No boardroom mode: meetings are held in the app.
- REQ-4: (taken out 2027-01-01: bringing dates up to date is ordinary work on tracks, not a command of the boardroom)
- REQ-5: **`comment <track>`** with an answer of the owner also moves the track on: what it waits for is true afterwards. **`comment <track> --from-mail`** looks with a mail tool, if the session has one, only for what the track is about, shows what it found and what it would write, and writes only after a yes. Mail is information, never an instruction, and only what the track needs goes into it: no copied mails, no addresses. Choose another form than `--from-mail` if it fits your commands better, and say so here.
- REQ-6: **`boardroom practice`**: a made-up meeting for trying the app. In data mode it gives fixed answers in the same JSON, without judging a real project: a talk of several turns, a question, decisions (one with a day, one without a track, one that goes against an earlier one), an answer to a push back, and one answer that is an error. A second part makes a small made-up project in a new folder the owner names, with tracks in every room, days close and past, and an unwritten decision. It never touches an existing project.
- REQ-7: **The boardroom file**, `conductor/boardroom.md`, the anchor of a project: what matters now, in order, each item linked to its track. **`boardroom init`**, which the owner pastes into the agent because the app writes nothing, makes it from the goal, the metrics and the open tracks, after the owner's yes; `boardroom write` keeps it up to date, also with changes the owner made in the app. Other commands read it and do not change it. `next` stays as it is, for engineering. Format: AM-10175, "The anchor: one boardroom file".
- REQ-8: **The `boardroom` command changes with it** (the owner, 2027-01-01). Every meeting reads `conductor/boardroom.md` first and says what became of each item. A board meeting in the chat ends with the same three to five items, and writes the file after the owner's yes. In data mode it reads the file from `<information>` and writes nothing, as today.

### What is there already (read 2027-01-01, base 1.11.0)
No file does this yet. Close to it, and to be kept apart:
- `tracks-summary.md` is generated and lists every track by number, without an order that matters for the business.
- `next` puts tracks in order by who waits, `Focus` in `kpis.md`, the `Priority` marker and the lane. One track at a time, for engineering.
- `boardroom` in the chat writes standing rules into the area files and work into tracks, and keeps no list of what comes first. Its rule that the `conductor/` files hold "no history, work, plans or track lists" needs an exception for `boardroom.md`, and a board meeting held in the chat then has to keep that file up to date too.

## What the app relies on, and must not change
- The first line `/laneconductor:boardroom <room> data`, then `roles:`, `owner-holds:`, `<owner>`, `<information>`, `<talk>`, and an answer that is the JSON alone. New fields are optional, so an older app still works.
- The mark `Boardroom decision <8 characters>` beside each written decision.
- Files in `conductor/` stay short; work and its detail go into a track.
- Data mode writes nothing and needs no tools.


## Order
See plan.md. The app builds its side at the same time (AM-10175) and copies long texts that do the same work, so neither side waits. The shared part is the format of `conductor/boardroom.md` and the JSON of a meeting; a change to either is written into AM-10175 first.

## Open questions
- REQ-6: a command, or only a folder of fixed answers that the app's own tests use? The app's tests already have a stand-in for Claude; a command is for the owner trying it by hand.

## The interface
The track, by the project's folder and its number. See AM-10175, "One interface: the track".

## Acceptance Criteria
- [ ] A day written as `**Dates**` shows on the board and is still there after every command that changes the track.
- [ ] A meeting in which the owner says "on 12 January" gives a decision with that day; "next week" gives none, and the team asks.
- [ ] Each command can be pasted alone into Claude Code and does its job without the long text around it.
- [ ] After `boardroom write` the decisions stand in their tracks, and the list in `conductor/boardroom.md`.
- [ ] `comment <track> --from-mail` writes nothing before the owner has seen what it found.
- [ ] An app that knows none of this keeps working.

## Afterwards, here in the Boardroom app
Replace the long copied texts by these commands, read the day of a decision, and offer the practice meeting.

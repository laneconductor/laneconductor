# Spec: Build on the plugin: its files, its marks and its meeting command

## Problem Statement

LaneConductor track 10161 moves the meeting into the plugin and gives every business area a file of its own. The Boardroom has to read those files, find decisions that were written into them, and be able to call the plugin's meeting command in place of its own rules. The owner asked on 2026-12-31 to start on this side already while 10161 is being built.

## Requirements
- REQ-1: The six files of the business areas (marketing, sales, partnerships, customers, money-and-legal, people) are read like the other project files, in the page and in a meeting.
- REQ-2: A decision is found by its mark in a track or in a project file. A note that starts with "Not now:" does not count, with a day or without, in one line or several.
- REQ-3: The copied request says where a decision goes: work into a track's spec.md with all its detail and nothing of it into `conductor/`; a standing rule into the file it changes, as one short line. A file that is not there is not made; that is the plugin's work, which also keeps it out of a public repository.
- REQ-4: A track's `**Room**` comes before the room from the settings, and that before its type.
- REQ-5: Every turn is asked in the form of the contract in track 10161: roles, owner-holds, and the blocks owner, information and talk.
- REQ-6: With `"plugin"` (a full path) in the settings, the turn calls `/laneconductor:boardroom <room> data` of that plugin. Without it, a meeting says what to add to the settings; the app has no rules of its own.
- REQ-7: The text of a request is only text to Claude. The app checks the answer itself.
- REQ-8: A line in a file that does not hold any more is taken out, and one that replaces it takes its place. In a track, Claude writes that it does not hold (REQ-10 of 10161).
- REQ-9: A meeting is told when the file of an area has more than 80 lines, and proposes what to move into a track (REQ-15 of 10161).
- REQ-10: Each decision has a room of its own, shown to the owner. The copied request names it, and asks for `**Room**` on a new track whose type does not say it.
- REQ-11: All project files together get at most 200,000 bytes in a request; only the longest are cut. The largest project had about 93,000 on 2026-12-31.
- REQ-12: Two entries of one role in a turn become one.

## Decisions
- 2026-12-31: The app's own rules stayed until the command was released, and were then removed on the owner's yes.
- 2027-01-01: Only the project files have a limit in a request. About 600 open tracks with long summaries could pass Claude's window; no project is near that.
- 2026-12-31: the app makes project text safe before it goes to Claude.
- 2026-12-31: A decision in a file is a direction. It is shown, and not counted among the finished ones.

## Acceptance Criteria
- [x] The area files show in the page and are known in a meeting.
- [x] A decision written into an area file is seen there by itself.
- [x] A meeting works with the released command, and the app's own rules are removed.
- [x] A file named in a project file never reaches a meeting.

## Asked of track 10161
- Answered on 2026-12-31: a decision has a `room`.
- `track: null` can mean a new track or a line in a file. A field for that, or a rule, is missing.
- Answered by 10161 on 2026-12-31: a new line takes the place of the old one, so its mark goes too.
- "Git keeps the old line" does not hold where the file is git-ignored (its REQ-9): there the old line is gone.

## Out of scope
- Changes in LaneConductor's repository.

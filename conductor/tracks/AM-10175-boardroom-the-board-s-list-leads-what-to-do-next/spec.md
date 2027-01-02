# Spec: The board's list leads what to do next

## Problem Statement
A track says that it waits, not how much it matters for the business, and LaneConductor's `next` goes by lanes. There are KPIs, and no action items above the tracks. So "Do this next" follows whatever waits, and what the board decided does not lead.

## Three layers
1. The goal and the KPIs (`kpis.md`): what are we after?
2. The board's list (`conductor/boardroom.md`, new): what matters most now?
3. The tracks: who does it, and how far is it?

## Requirements
- REQ-1: "Ask for decisions" in a board meeting asks for three to five things to do, the most important first, each with the KPI it moves and its day. What is open on the old list and still matters is proposed again. The owner approves, pushes back or removes each one.
- REQ-2: The copied request makes Claude write "Now" in `conductor/boardroom.md` anew, in the order of the meeting, add the meeting's line, and keep "Not now" unless the meeting changed it. The app itself writes nothing into a project.
- REQ-3: One line for each item: `1. <what> | KPI: <metric or none> | By: <YYYY-MM-DD or none> | Track: <number or none> | [Boardroom decision xxxxxxxx]`, above them `Agreed on <YYYY-MM-DD>.` The app reads only lines that start with a number.
- REQ-4: "Do this next" follows the list from the top: what waits for the owner, or a text to paste into Claude when it is work for Claude or has no track yet. While Claude works on an item, the card moves on and says so in a small line. After the list come the other tracks, as before.
- REQ-5: Something late that is not on the list does not jump ahead. It shows under the card, in "Coming up", marked late.
- REQ-6: The office page shows the list, and how far each item is, read from its track.
- REQ-7: The app calls for a new board meeting seven days after the list was agreed, or sooner when every item is done.
- REQ-8: A list that was approved and not written yet is in sight, with its button to copy.
- REQ-9: A meeting is told the list and how far each item is.
- REQ-10: A project without the file is set up in one go (see "The start").
- REQ-11: The owner can move, change, put off, remove and add items between meetings.
- REQ-12: When the owner changes the day of an item, the copied request also changes that day in its track: where the old day stands in `Owner Action Due` or `Dates`, the new one takes its place. Nothing is added when the old day is not there. A new order alone changes no track.
- REQ-13: When the file of an area is missing, a standing rule makes it, with only a title, "## Decisions" and that line (the command can use LaneConductor's template; a copied text cannot, because reading the plugin's folder needs a permission), and `.gitignore` first in a public repository or one without a remote. The copied request says today to use a track instead; that changes.
- REQ-14: A track that is running with `Run Started` six hours ago or more, LaneConductor's own limit, does not count as "Claude is at work". It is a step for the owner again: "It has been running since ..., is Claude still at it?", with "Work on it with Claude". Without `Run Started` it cannot be judged and stays as it is.
- REQ-15: The request that sets the boardroom up names the goal the app shows, also one that stands only in the app's settings, and has Claude write it into `conductor/kpis.md` when it is not there, after the owner's yes. The app writes nothing itself.

## Design, shared by both repositories
Approved by the owner, 2027-01-01. AM-10174 asks LaneConductor for its part.

### What is new, and what is not
- The list is one file, `conductor/boardroom.md`. Work stays in ordinary tracks. No new type of track.
- The file is made at the start, or by the first board meeting.

### One interface: the track
Decided by the owner, 2027-01-01. The app and Claude meet in the track, and nowhere else.

- **The ID** is the project's folder and the track's number, such as `/work/shop`, track 12. Every text the app copies names both. It is LaneConductor's own number, so nothing new has to be kept.
- **The app reads** the track's `index.md`: what it waits for (`Owner Action`, `Waiting Reason`), its days (`Owner Action Due`, `Dates`), and how far it is (`Lane`, `Lane Status`).
- **Claude writes** the answer into the same track, and the page shows it by itself. What is said in Claude and not written into the track, the app cannot see.
- The list names tracks by number, and a decision keeps its mark, so both lead to a track as well.

### Meetings are held in the app
Decided by the owner, 2027-01-01, in place of a "boardroom mode" and a track for each meeting, which were written here for a short time and were too complicated. The owner talks, decides and finishes in the app, where there are buttons for it, and the talk stays there. Claude Code only does the work and writes down the result, so nobody has to ask whether the coding agent is in a meeting. `/laneconductor:boardroom` in the chat stays possible, and reads and keeps the same boardroom file, so both lead to one list.

### The anchor: one boardroom file
Decided by the owner, 2027-01-01: one file, `conductor/boardroom.md`, anchors everything, is made at the start, can be changed, and links to the tracks and meetings. It takes the place of two earlier ideas, `board.md` and a track for each meeting. The name keeps it apart from LaneConductor's board, which is a page. 

```markdown
# Boardroom
Agreed on 2027-01-12.

## Now
1. Ask five shop owners whether they would pay | KPI: paying customers | By: 2027-01-08 | Track: 12 | [Boardroom decision 1a2b3c4d]
2. Launch the price page | KPI: paying customers | By: 2027-01-12 | Track: 9 | [Boardroom decision 5e6f7a8b]
3. Post the first video | KPI: visitors | By: none | Track: none

## Not now
- The mobile app | Track: 31

## Meetings
- 2027-01-12 | Board | 3 agreed
- 2027-01-05 | Marketing | 2 agreed
```

- The goal and the numbers stay in `kpis.md`, and standing rules in the file of their area, so nothing is kept twice.
- **Now**: three to five action items. The number is the order. `KPI` is a name from `kpis.md`; `none` where there is nothing. The mark is the decision's, and stands only where a meeting in the app decided it.
- **Not now**: what the board put off on purpose, so that it does not come back by itself.
- **Meetings**: one line each, the newest first, the last ten. What was agreed stands in the tracks and files with its mark; the talk stays in the app.
- It holds the order and the links, and stays short. What to do and how far it is stand in the track, never here. git keeps older versions.
- In a public repository, or one without a remote, it goes into `.gitignore` first, like the files of the business areas.

**What it anchors.** "Do this next" follows Now, from the top. All other tracks are in the background: in their rooms, and late ones under "Coming up". A new track changes nothing until it is put on the list. When nothing on the list needs the owner, the page says so and offers the other tracks.

**The start.** A project without the file shows "Set up the boardroom". The copied request has Claude read the goal, the metrics and the open tracks, propose three to five of them, and write the file after the owner's yes. It makes no pile of new tracks. Without a goal it asks for that first. Until then the order of today stays, marked as a guess.

**Changing it.** Each item in the app can be moved up or down, changed, put to Not now, or removed, and an open track can be put on the list. The app collects the changes and copies one request at the end. Only a board meeting or the owner changes the list; Claude does not do it by itself while it works on a track.

### How an item finds its track, and its state
The number after `Track:` is the link. The reader looks at that track:

| The track | The item | In the app |
|---|---|---|
| done | done | crossed out |
| waits, with `Owner Action` or a reason that starts with the owner | waits for the owner | the next step |
| `Lane Status` is running | Claude is at work | a small line; the next item comes up |
| waits for somebody else, or failed | stuck | a small line with the reason |
| anything else | can go on | the next step: give it to Claude |
| none, or not there | has no track yet | the next step: let Claude make one |

So a track must tell the truth: set to running when work starts, and to waiting with `Owner Action` when it needs the owner.

### Who does what
| | The app | LaneConductor's plugin |
|---|---|---|
| Holds the meeting | shows it, keeps the talk private | `boardroom <room> data` answers |
| Proposes the list | asks for it | gives `decisions` in order, each with `kpi` and `day` |
| Decides | the owner approves, pushes back, removes | never |
| Writes files | never | `boardroom write`, when the owner pastes it |
| Reads the list | for "Do this next" and the office page | at the start of every meeting |

### Buttons and commands
| Button in the app | Today it copies | Later |
|---|---|---|
| Set up the boardroom | a long text | `boardroom init` |
| Copy my changes to the list | a short text | `boardroom write` |
| Copy all we agreed | a long text | `boardroom write`, with the decisions |
| Answer it, I've done it | a long text | `comment <track> <the answer>` |
| Find it in my mail | a long text | `comment <track> --from-mail` |
| Work on it with Claude | a long text | stays |
| Update the dates | a long text | stays: ordinary work on tracks |
| Give it to Claude | the command that fits the track's lane | the same: `plan <track>`, `implement <track>` |
| Set or type in numbers | a short text | stays |

### Agreed with the LaneConductor session, 2027-01-01
From its track 10163, built from AM-10174.
- **Practice:** `boardroom practice` only makes a made-up project. The fixed answers stay in the app's own stand-in (`test/fixtures/bin/claude`).
- **Days:** the day in the track and the day in the list are the same day. See REQ-12. Where they differ, the card shows the track's.
- **`boardroom write`:** the exact texts, and the short form proposed for the command, are in `boardroom-write-example.md` beside this file.
- **Missing area file:** make it (REQ-13). A rule with no work in it has no place in a track.
- **Old runs:** REQ-14. **A goal only in the settings:** REQ-15.

### The order of the work
1. The owner approves this design.
2. LaneConductor: the file, its reading and writing, `kpi` and `day`. Here: reading the list, the page and the card. Neither waits for the other, because both follow the file above, and the app copies its long texts until the commands are released.
3. Here, after that release: the app copies the commands.
4. Both are tried together on a made-up project, then on a real one.

A change to the file or the JSON is written here first, then built on both sides.

## Decisions
All by the owner, 2027-01-01.
- The board proposes the order and the owner answers each item. The owner can also change the list between meetings (changed from "does not sort by hand").
- The list stays first. If something late matters more, the board puts it on the list.
- Every item starts with the owner, because the app starts nothing.
- How far an item is stands only in its track, so nothing is kept twice. The day of an item stands in the list.

## Acceptance Criteria
- [ ] A project without the file can be set up in one go, with items from the tracks it already has.
- [ ] A new track, or one that starts to wait, does not change the next step while the list has one for the owner.
- [ ] An item that is moved, put off or removed in the app is so in the file, once Claude has written it.
- [ ] After a board meeting, real Claude writes a list that the page shows in the agreed order.
- [ ] The first item that needs the owner is the next step, also when something else is late.
- [ ] When Claude starts on it, the card moves on; when its track waits for the owner, it comes back.
- [ ] After seven days, or with every item done, the page calls for a meeting.

## Out of scope
- Writing the file from the page: a change is copied for Claude, as everything else.
- Lists for the single rooms: their decisions go into tracks as before.

## Closed 2027-01-02: left out

- The local app still copies long texts instead of `boardroom init` and `write`.
- "Change the list" (REQ-11) is not offered online.
- Closed without a review.

# Spec: Rooms with real numbers

## The living office (2027-01-01)
The owner: "everything should be gamified [...] we can either go into a meeting or see, push a note and see what needs to be
done [...] and not just a big list of text", and "yes, living office first, then one talking person". Where an older part below
says something else about the layout, this holds.

- REQ-13: The main screen is the office. Above it: the project, its goal and the next step in a few lines (heading, one line of
  what to do, its day, "Go to <room>", "Not this one"). No lists.
- REQ-14: A room with something only the owner can do shows how many. A room with nothing shows no number and stays still.
- REQ-15: The people in rooms that need the owner move, and the person in the next room says so in a bubble. Nothing moves
  without a real event (AM-10171), and nothing moves when the system asks for reduced motion.
- REQ-16: Pushing a room goes into it: its picture, a meeting, the full next step (how, why, "I've done it", texts to send) and
  its tracks.
- REQ-17: Under the office, one button for each thing in it, each with its count: Whiteboard (the board's list), Calendar
  (coming up), Score, Meetings (not written down yet, what became of decisions, past meetings) and Files (project files). Each
  opens alone, with a way back. The count of open tracks in all rooms stays as one folded line at the foot.
- REQ-18: Everything the page could do before it can still do.

## A board in each room (planned 2027-01-01)
The owner: "manage each one of the 8 rooms by a track type [...] a board which is agile, not Scrum, so we can move
things around", "we can pass to the agents in a copy-paste command", "everything should work together as one system",
"very similar [to the board in Claude], but with a graphical mode". Where an older part below says something else, this holds.

- REQ-19: A room shows its tracks as a board instead of the list. One column for each lane that work passes through (plan,
  implement, review, quality gate), in the project's own names and order, old names too (`planning`, `in-progress`); a
  name the project no longer has stands under its new lane. A move command uses the column's name. Backlog is folded.
  Done shows how many and the five newest. No sprints.
- REQ-20: A card shows the number, the title, how far it is, its status, its type when not `dev`, and "waits for you".
  Opening it gives everything the list line gave.
- REQ-21: A card's next step is the one the board in Claude shows: the reason and the command from the board script, so the
  two never differ. A card in the backlog keeps Plan and Run as the list has them today. Where the script gives no next
  step (a lane it does not know, or an older script), the card shows none.
- REQ-22: A card is moved by dragging it to a column, or with its Move button (keyboard, phone). Moving writes nothing: it
  offers `/laneconductor:move <number> <lane>:queue` to copy or open in Claude. The card stays where it is until the
  track's file says otherwise; then the page moves it by itself. Moving out of done, or a running track, says so first.
- REQ-23: A lane name from a project is shown and used only when it is a plain word (small letters and hyphens). A command
  that is copied or opened is put together by the app from its own list of commands, the number and the lane. Text from a
  project (titles, phases, reasons) is shown and never becomes part of a command.
- REQ-24: One system: what a meeting decides becomes a track in its room, and shows on that room's board.
- REQ-25: A track's room is its `**Room**` marker, else its type (as built today; Strategy when neither says).
- REQ-26, graphical mode: the board is a wall in the room, under the room's picture. Each lane is a marked part of the
  wall and each track a note pinned to it. A picked-up note lifts and the parts it can go to light up. A note that waits
  for the owner has the lamp colour of the room numbers. Nothing moves by itself. On a phone the parts stand under each
  other, with no sideways scrolling.

## More kinds of tracks (2027-01-01)
The owner: "we don't have all the type of different tracks [...] maybe we need more [...] it starts to really run a
business." A type says how a track is worked and, without a `**Room**` marker, where it stands. The owner confirmed this list on 2027-01-01:

| Room | Type | Code | Number to reach (KPI) needed |
|------|------|------|------------------------------|
| Engineering | `dev` | yes | no |
| Marketing | `marketing` | no | yes, as today |
| Sales | `sales` | no | yes, as today |
| Customers | `support` | no | no |
| Product | `product` (research, interviews, what to build; building it stays `dev`) | no | no |
| Strategy | `strategy` | no | no |
| Partnerships | `partnerships` | no | no |
| Money and legal | `finance`, `legal` | no | no |
| People | `people` | no | no |

- REQ-27: Each new type is worked like the other types without code: Claude drafts, the owner does the step, and no branch
  or sub-agent is made. `other` stays.
- REQ-28: Tracks are files in the project's repository. Creating a money, legal, people or partnerships track in a project
  whose tracks are committed says in one line that the track goes where the code goes.
- REQ-29: The types ship with the LaneConductor plugin. With older plugin parts a new type is only half known: the lane
  guides already work any type that is not `dev` without code, but the board in Claude shows it as `dev` and creating a
  track with it is refused. The new version shows and accepts it. The board of a room does not wait for the new types
  (the `**Room**` marker works now).

## What holds now (2026-12-31)
Where an older part below says something else, this holds. REQ-7 to REQ-12 are built; the numbers in the rooms (REQ-1 to REQ-6) are not.
- The card "Do this next, in <room>" shows the publish steps from the track's `## Draft`, the texts to send (from spec.md and the files that the draft names), and what the track waits for. Words around a text are shown as "Not copied". Where it is not clear what to send and what is a note, there is no copy button, and the card says to read it in the track.
- "I've done it" asks what happened and makes a request for Claude, who writes it into the track. The app itself writes nothing. "Get help from Claude" copies a request for help.
- A step that names another waiting track in brackets, like "(AM-10171)", as the place of the work comes after that track.
- Without a goal in the settings, the first metric with a target in kpis.md is the goal. With neither, the page says that the advice is weaker.
- Actions of a track show when it is opened. "All rooms" and "Project files" stay folded.

Notes from the design talk (owner's go, 2026-12-30). Not planned yet.

## Requirements
- REQ-1: Each room shows a small strip: what is running, what waits for the owner, what just finished.
- REQ-2 (replaced on 2027-01-01 by REQ-19 to REQ-26): The strip is all the app shows about ongoing work. For details the owner opens the LaneConductor board in Claude.

- REQ-3: These rooms, each answering one question:

| Room | Question |
|------|----------|
| Strategy (the middle, with the goal) | Are we working on the right thing? All the experts can meet here together. |
| Product (with design) | What should we build, and for whom? |
| Engineering | Does it work, and can it grow? |
| Marketing | How do people hear about us? |
| Sales | Who pays, and how much? |
| Partnerships | Who outside do we build or sell with, and what does each side wait for? |
| Customers | Do they stay, and what do they need? |
| Money and legal | Can we afford it, and are we allowed to? |
| People | What is stuck because nobody has time for it, and who could do it? |

- REQ-4: The People room lists work that waits for a person, so the owner can see when help is needed.
- REQ-5: The Partnerships room shows each partner: what was agreed, what they wait for from the owner, what the owner waits for
  from them, since when, and the next step. Its expert helps the owner prepare the talk, the agreement and the follow-up.
- REQ-6: A room with nothing to decide says so. It needs no meeting.

## The next step
The owner: "I need to know which room is the most relevant next [...] something I always find challenging."
- REQ-7: The entrance shows **one** recommended room, with the step to take, why, and a button that starts there. Never a list of
  equal choices. A lit path leads from the owner's chair to the room, and the other rooms are dimmed but open.
- REQ-8: The rule is simple and always shown as the "why". Only started tracks that wait for the owner count, not the backlog. Order:
  1. it serves the project's current goal;
  2. nothing else blocks it;
  3. more other open tracks wait for it.
- REQ-9: A tie goes to the newest track, and the page says how many tied. When AM-10168 exists, the CEO adviser picks. The owner can say "not this one" and gets the next.
- REQ-10: When the project has no goal with a target, the page says so, since the rule is weaker without one.
- REQ-11: The step is written as something to do today, from the track's own `**Waiting Reason**`. A track that waits without a
  reason cannot be recommended; the page says how many there are. The reason must start with the owner ("Owner: ...", "The
  owner's ..."): one that starts with somebody else waits for them. `**Owner Action**` counts too and comes first.
- REQ-12: The office is one painted picture (Blender shape, Gemini paint) without words or signs. Names, path and light are drawn
  over it by the page, so they stay sharp and move with the project.

Tried on 2026-12-30 with a throwaway script: it gave a sensible room for both of the owner's projects. In one, no track names a
goal and nearly all have type `dev`, so the room itself had to be chosen by hand. See Open.

## The first part: the office on the page
- Settings, per project and optional: `goal: { id, text }` (a track serves it when its `**Serves**`, `**Maps To**` or
  `**KPI Maps To**` starts with the id) and `rooms: { "<track number>": "<room>" }`.
- A track's room: the settings first, then the first word of its type (marketing, content, social: Marketing; sales: Sales; support:
  Customers; design: Product; dev, frontend, backend, bug: Engineering). Otherwise none, and the step points to Strategy.
- `GET /api/project` also gives `goal`, `steps` (in order), `waitingWithoutReason` and `tracks` (number, title, room, state).
- The button copies a request for Claude with the track in it, until the meeting (AM-10168) exists. No button that does nothing.
- A click on a room lists its started tracks and how many are in its backlog.

## Decisions
- 2027-01-01: Each room gets a board, like the board in Claude, drawn as part of the office. This replaces "The Boardroom is for
  deciding; the board is for following the work" (2026-12-30): the owner wants to move work from the room.
- 2027-01-01: The owner wants more types of tracks, so the rooms can run a whole business, and confirmed the list above,
  with `finance` and `legal` as two types.
- 2027-01-01: Living office first; one talking person comes after it (AM-10171). The painted people are part of the picture, so
  in this step only their heads move. People who walk need the office painted again without them.
- 2027-01-01: "Leave a note" is not in this step. What a note should do is not decided.
- 2026-12-30: The old LaneConductor web app is not reused. It is parked, needs its own database and background sync, and its
  server is experimental and currently unmaintained. The Boardroom is for deciding; the board is for following the work.
- 2026-12-30: The owner asked for business development, People (hiring) and Strategy. Seeing stuck work in front of them is
  what would make the owner act on it. Design stays inside Product.
- 2026-12-30: Partnerships (business development) get their own room. A partner is an outside person with a shared deal; the People room is
  about who does the owner's own work. A helper who becomes a partner moves rooms.

## Open
- After the structure (owner, 2027-01-01): work that should come from a project's KPIs is often missing. A KPI with no
  open track could offer one. Tracks already name their KPI (AM-10152); nothing creates tracks from KPIs yet.
- How a track is assigned to a room. the first product's `**Type**` says `dev` for most tracks, so it cannot tell Product from Engineering.
- Partners can belong to different projects, and version 1 shows one project. Does the Partnerships room show all
  projects together? It would need the project list from AM-10169.
- Agreements and what partners say are private. Decide what this room may read before it is planned.
- What "leave a note" does: kept for the next meeting, or written into the project now.

## Put in the backlog 2027-01-02

- The room boards and new track types are released. No room shows dated numbers, which is the title of this track; REQ-4 (people), REQ-5 (partnerships) and REQ-21 are not built.

# Spec: The meeting

## What holds now (2026-12-31)
Where an older part below says something else, this holds.
- Built. The owner held real meetings, and the advice helped.
- Claude has read the project's nine standard files, its open tracks, the numbers in kpis.md, what became of earlier decisions, and what was not approved. It gets no tools. One file counts up to 60,000 characters and the talk up to 80,000; the page says when a file is longer.
- The meeting stays in the game (owner, 2026-12-31): the goal and its targets on top, the table in the middle, the team's question with the answer under it, the talk and the decisions at the side. On a phone the table stays at the top, the talk moves under it, and the decisions are behind a button. On a wide screen all of it fits the window, and the project tabs are hidden until the owner is back in the office.
- What the owner typed and did not send stays while the page is open. Ending the meeting with it asks once.
- The Strategy room holds the board meeting. The owner says once which roles they hold and where they are strong and weak; it can be changed at the start of any meeting.
- A new meeting ends the open one, and says so before it starts. A meeting can be ended while the team thinks. After a stop in the middle of an answer the page offers to ask again.
- The last 30 meetings are kept, and older ones with a decision that is approved and not written down.
- REQ-8 is built in a smaller way: the owner picks who is there, and Claude says when somebody is missing. Whether Claude should propose the people before the meeting is the owner's choice.
- REQ-11: Claude is told to say so when the tracks show something else than the owner's own view.

Notes from the design talk (owner's go, 2026-12-30).

## Requirements
- REQ-1: In each room Claude takes that room's expert role, for example a marketing expert in the marketing room.
- REQ-2: The expert has read the project's tracks and numbers, gives its own opinion, and disagrees when it should.
- REQ-3: The meeting helps the owner arrive at the right tasks. It ends with a list of decisions (AM-10170 acts on them).

- REQ-4: Every room has a role, played by Claude: head of product, CTO, head of marketing, head of sales, head of partnerships,
  head of customers, CFO (money and legal), head of people, and CEO. The owner picks the role or roles they hold
  themselves, and can change that later. Claude plays the rest, and is second in command in the roles the owner holds: it
  advises, prepares and disagrees, and the owner decides.
- REQ-5: The owner starts with one short board meeting, in the Strategy room. Each role brings at most one urgent thing,
  with the track or number behind it, or says it has nothing.
- REQ-6: Claude, as CEO or as adviser to the CEO, leads that meeting and ends it with one recommendation: which room to go into first, and
  why. The owner can choose another room.
- REQ-7: The order comes from what blocks the goal now and what only the owner can unblock, never from how many tracks a room
  has. Most tracks are engineering, so counting them would always send the owner there.
- REQ-8: The owner can come with a question. Claude proposes which roles are needed for it, and the owner can add or remove some.
- REQ-9: Every role checks the project before a board meeting, but only those with something urgent speak.
- REQ-10: Whatever role the owner picks, approving a decision stays with the owner.
- REQ-11: At the start the app asks where the owner feels strong and where they feel weak. Claude keeps its advice short in the
  strong areas, and pushes and explains more in the weak ones. It also says when the tracks show something different.
- REQ-12: The CEO adviser asks of any new feature or project: what does it do for the goal, and what is it delaying?

## Decisions
- 2026-12-30: The owner is the CEO and wants an adviser in that role, not a replacement. The same holds for every role they take.
- 2026-12-30: The owner asked for roles and for an opening meeting that says where to start, because on their own they would
  always go to engineering.
- 2026-12-30: Start with one person and Claude on the owner's computer.

## Later: a web version for teams
- Several people meet together, and Claude is one more participant.
- The web app writes the resulting tracks to GitHub, ideally as a proposal somebody approves. The work itself runs on a
  developer's computer, which pulls the tracks. The web app never touches code.
- It needs sign-in, control over who sees which project, and probably paid API access for Claude.

## Closed 2027-01-02: left out

- REQ-8, Claude proposing who joins a meeting: still the owner's open choice.
- Online there is no meeting in the app; the button copies a short request.
- The Speak button was never tried with a real microphone; the last fixes were not reviewed again.

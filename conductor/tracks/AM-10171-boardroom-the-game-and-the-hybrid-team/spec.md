# Spec: The game, and a team of agents and people

Notes from the design talk (2026-12-30). Not planned yet. This is too large for one track: split it when it is planned.

## The owner's wish (2027-01-01)
- The main screen should be the game, not long lists of text: the office first, and each list inside the room it belongs to.
  This moves what AM-10173 and AM-10175 put at the top of the page.
- In a room: hold a meeting, leave something for the team, see what needs doing.
- More of a game than a plain floor plan: characters and people who talk are wanted. How far (a living picture, a talking
  person, full 3D) is not decided.

## The game
- REQ-1: The rooms become a 3D office in the browser. Blender makes the rooms and characters; three.js shows them live.
- REQ-2: Only real events move the game: a payment, a tester who joins, an offer that was sent, an agreement that was signed.
  Nothing is made up, as `product-guidelines.md` says.
- REQ-3: Finishing a feature counts for little. The risk is to keep building while nothing earns, so a game that
  rewards building would make it worse.

## A team of agents and people
- REQ-4: A role is a seat. An agent, the owner or another person can sit in it, and it can change.
- REQ-5: A person in a seat gets the same track an agent would get. The agent prepares the work; the person does what only a
  person can: sign, call, judge, take responsibility.
- REQ-6: The app is a hybrid manager: it hands out work from the tracks and collects input from everybody.
- REQ-7: There is a budget. Each job shows its expected cost (agent usage, a person's rate, the owner's time) before it starts.
  Nothing is spent without the owner's yes.

## Order (proposed)
1. The 3D office on real tracks.
2. Seats for people the owner already works with.
3. The budget.
4. An open pool of professionals, last. Finding, checking and paying strangers is a business of its own, with its own legal
   duties, above all for lawyers.

## Open
- What each person may see. A partner or a helper must not see every room.
- How a person without LaneConductor gets work and answers.

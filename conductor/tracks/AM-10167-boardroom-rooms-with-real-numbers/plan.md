# Track AM-10167: Rooms with real numbers

## Phase 1: The office with the next step

**Problem**: The owner does not know which room to go to next.
**Solution**: The painted office on the page, with one lit path, the step and why (REQ-7 to REQ-12).

- [x] Read a track's markers in one place
- [x] Settings: goal and rooms
- [x] The next-step rule
- [x] The office: picture, names, path, card, "not this one", copy for Claude
- [x] A room lists its tracks
- [x] Check on both of the owner's projects

## Phase 2: Rooms with numbers (not planned yet)

- [ ] Plan REQ-1 to REQ-6: numbers with dates, partners, people

## Phase 3: The living office

**Problem**: The page is lists and text, so it does not feel like a game.
**Solution**: The office is the main screen; lists live in the rooms and the things in the office (REQ-13 to REQ-18).

- [x] A few lines for the next step above the office; the full card inside the room
- [x] A room is its own view: picture, meeting, next step, tracks
- [x] Whiteboard, Calendar, Score, Meetings and Files as buttons with counts
- [x] A number on each room that needs the owner
- [x] Heads that move and a bubble where the owner is needed; still with reduced motion
- [x] Change the browser tests to the new layout

## Phase 4: A board in each room

**Problem**: A room shows its tracks as a list, so the work cannot be moved along from there.
**Solution**: A board on the wall of each room, by lane; moving a note gives the command for Claude (REQ-19 to REQ-26).

- [ ] The server reads lanes, progress and next step from the board script, and the newest done tracks; only plain-word
      lanes and known commands pass (REQ-19, REQ-21, REQ-23)
- [ ] The board in a room: columns, notes, folded backlog, done; an opened note has what the list had (REQ-19, REQ-20)
- [ ] The next step on a note, and no second answer anywhere on the room's page (REQ-21)
- [ ] Move by button: the command to copy or open, and the two warnings; nothing is written (REQ-22)
- [ ] Move by dragging, with the lit columns (REQ-22, REQ-26)
- [ ] The look of the wall, dark mode and phone width (REQ-26)
- [ ] Check on both of the owner's projects, one of them with the old lane names (REQ-19, REQ-24)

## Phase 5: More kinds of tracks (needs the owner's yes to the list)

**Problem**: Only building, marketing, sales and support have a type, so the other rooms get no work of their own.
**Solution**: A type for each room, worked like the other types without code (REQ-27 to REQ-29).

- [ ] The owner confirms the list of types
- [ ] The types in the board script, the board page and the connector's create_track
- [ ] The types in the skill text and the commands, and the line about public tracks; build the plugin
- [ ] The app: room of each new type, the meeting's types, and the instruction that writes `**Room**`
- [ ] Bump the plugin version and release it

# Tests: Track AM-10167 - Rooms with real numbers

## Test Commands
The commands in `conductor/quality-gate.md`. For the Boardroom, in `boardroom/`: `npm run typecheck`, `npm test`,
`npm run test:e2e`.

## Test Cases
### Phase 1: The office with the next step
- [x] TC-1: Who a waiting reason waits for - expected: only one that starts with the owner counts
- [x] TC-2: Order - expected: the goal, then not blocked, then most tracks behind it, then newest
- [x] TC-3: Backlog, done, archived and running tracks - expected: never recommended
- [x] TC-4: Waiting without a reason - expected: counted, not recommended
- [x] TC-5: Goal text - expected: "Goal 0, supporting" serves Goal 0; "Goal 01" and "after Goal 0" do not
- [x] TC-6: Rooms from settings, type, or none
- [x] TC-7: Wrong goal or room in the settings - expected: a message that names it
- [x] TC-8: In the browser: the card, the lit room, the reason, "not this one", a room's tracks, copy
- [x] TC-9: Nothing waits - expected: the page says so, no path is lit
- [x] TC-10: No goal in the settings - expected: the page says the advice is weaker
- [x] TC-11: Phone width and keyboard
- [x] TC-12: Both of the owner's projects - expected: the same rooms as in the picture they approved

### Phase 3: The living office
- [x] TC-13: The main screen - expected: the office and the next step in a few lines; no list of tracks, board items or dates
- [x] TC-14: Numbers on rooms - expected: each room that needs the owner says how many; the others say nothing
- [x] TC-15: Into a room and back, with mouse and keyboard - expected: picture, meeting, full card, tracks; focus follows
- [x] TC-16: Each thing under the office - expected: it opens alone and everything that was on the page before works in it
- [x] TC-17: Movement - expected: only in rooms that need the owner; none with reduced motion
- [x] TC-18: Phone width - expected: no sideways scrolling

### Phase 4: A board in each room
- [x] TC-19: A room with tracks in several lanes - expected: one column for each lane in the project's order; backlog folded; done with its count and five newest
- [x] TC-20: A project whose workflow uses the old lane names (`planning`, `in-progress`) - expected: columns with those names,
      the next step the script prints (plan, implement), and the move command with the old name
- [x] TC-21: A note's next step, for each lane and status - expected: the same reason and command as the board script prints; none in the backlog but Plan and Run as before
- [x] TC-22: A board script without lanes or next steps - expected: the room still shows its tracks, with no next step and no error
- [x] TC-23: A lane name or command that is not plain, in `workflow.json` or the script's answer - expected: never shown as a lane and never copied or opened
- [x] TC-24: Move by button, mouse and keyboard - expected: `/laneconductor:move N lane:queue` to copy or open; the note stays; no request that writes
- [x] TC-25: The track's file changes lane - expected: the note moves by itself
- [x] TC-26: Dragging a note onto a column, and onto nothing - expected: the command for that column; nothing happens
- [x] TC-27: Moving out of done, and a running track - expected: a warning before the command
- [x] TC-28: Phone width, dark mode, reduced motion - expected: columns under each other, no sideways scrolling, readable, nothing moves
- [x] TC-29: A meeting decision that became a track - expected: it is on that room's board

### Phase 5: More kinds of tracks
- [x] TC-30: Create a track of each new type - expected: accepted, shown with its type on the board in Claude and in its room
- [ ] TC-31: Implement a track of a new type - expected: no branch, no sub-agent, an owner action
- [ ] TC-32: A type that is in no list - expected: the lane guides work it without code; the board in Claude shows it as `dev`
- [x] TC-33: A money, legal, people or partnerships track where tracks are committed - expected: one line says it is published with the code

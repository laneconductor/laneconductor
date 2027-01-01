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
- [ ] TC-13: The main screen - expected: the office and the next step in a few lines; no list of tracks, board items or dates
- [ ] TC-14: Numbers on rooms - expected: each room that needs the owner says how many; the others say nothing
- [ ] TC-15: Into a room and back, with mouse and keyboard - expected: picture, meeting, full card, tracks; focus follows
- [ ] TC-16: Each thing under the office - expected: it opens alone and everything that was on the page before works in it
- [ ] TC-17: Movement - expected: only in rooms that need the owner; none with reduced motion
- [ ] TC-18: Phone width - expected: no sideways scrolling

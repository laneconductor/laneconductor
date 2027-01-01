# Tests: Track AM-10167 - Rooms with real numbers

## Test Commands
The commands in `conductor/quality-gate.md`.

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

# Tests: Track 10175

## Test Commands
```bash
npm run typecheck && npm test && npm run test:e2e
```

## Test Cases
- [x] TC-1: the lines of the list are read; what is no line of it is left out
- [x] TC-2: each state of an item, from its track
- [x] TC-3: the order of the next steps: the list first, late things of other tracks after it, Claude's running work skipped
- [x] TC-4: a meeting is due after seven days, or with everything done, and not before
- [x] TC-5: the meeting's answer keeps KPI and day; what comes after a push back takes the place of what it replaces
- [x] TC-6: the copied request holds the whole list in order, and is offered until the list is written
- [x] TC-7: the whole way in a real browser
- [x] TC-8: by hand: real Claude proposes and writes a list on a made-up project
- [x] TC-9: a project without the file offers to set it up; real Claude writes it and it is read back
- [x] TC-10: the list changed in the page becomes one text; real Claude writes exactly that
- [x] TC-11: a changed day is asked for in the track too; a new order alone asks for no change to a track
- [x] TC-12: running for five hours is Claude at work, for six it is a step for the owner; without a stamp it is Claude at work
- [x] TC-13: the set-up request holds the goal from the settings

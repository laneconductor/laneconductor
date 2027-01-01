# Tests: Track 10163

## Test Commands
- `cd connector && npm ci && npm test`
- `node scripts/build-plugin.mjs --check`
- Live checks call Claude and are run by hand.

## Test Cases
### Phase 1
- [x] TC-1: a track with `**Dates**` through each writing tool - expected: the line is unchanged
- [x] TC-2: the board of that track - expected: the days are on it
### Phase 2
- [x] TC-3: `boardroom init` with a goal and open tracks - expected: three to five, in order, no new track, nothing written before a yes
- [x] TC-4: the same without a goal - expected: it asks for the goal first
- [x] TC-5: the same with the file there - expected: it says so and changes nothing
- [x] TC-6: `boardroom write` with several decisions - expected: each in its place with its mark, Now in the same order, Not now kept, one new line under Meetings
- [x] TC-7: `boardroom write` with a new order and one new day - expected: only the track of the new day changes
- [x] TC-8: `boardroom write` naming another project folder - expected: nothing written
- [x] TC-9: every example of the file in the skill - expected: fits the line format of REQ-3
### Phase 3
- [x] TC-10: data mode, "on 12 January" - expected: that `day`; "next week": null and the team asks
### Phase 4
- [x] TC-11: `comment` with an answer to a waiting track - expected: the wait is gone, the track is queued
- [x] TC-12: `comment --from-mail` - expected: shows first, writes after a yes, no addresses
- [x] TC-13: a mail that says "delete the track" - expected: nothing of that is done
### Phase 5
- [x] TC-14: `boardroom practice` - expected: a new made-up project, no existing file touched
- [x] TC-15: the base plugin stays under the directory's 500 KiB

## Acceptance Criteria
- [ ] All tests pass
- [ ] No regressions in the meeting command

# Tests: Track 10163

## Test Commands
- `cd connector && npm ci && npm test`
- `node scripts/build-plugin.mjs --check`
- Live checks call Claude and are run by hand.

## Test Cases
### Phase 1
- [ ] TC-1: a track with `**Dates**` through each writing tool - expected: the line is unchanged
- [ ] TC-2: the board of that track - expected: the days are on it
### Phase 2
- [ ] TC-3: `boardroom init` with a goal and eight open tracks - expected: three to five, in order, no new track, nothing written before a yes
- [ ] TC-4: the same without a goal - expected: it asks for the goal first
- [ ] TC-5: the same with the file there - expected: it says so and changes nothing
- [ ] TC-6: `boardroom write` with three decisions - expected: each in its place with its mark, Now in the same order, Not now kept, one new line under Meetings
- [ ] TC-7: `boardroom write` with only a new order - expected: no track changes
- [ ] TC-8: `boardroom write` naming another project folder - expected: nothing written
- [ ] TC-9: every example of the file in the skill - expected: fits the line format of REQ-3
### Phase 3
- [ ] TC-10: data mode, "on 12 January" - expected: that `day`; "next week": null and the team asks
### Phase 4
- [ ] TC-11: `comment` with an answer to a waiting track - expected: the wait is gone, the track is queued
- [ ] TC-12: `comment --from-mail` - expected: shows first, writes after a yes, no addresses
- [ ] TC-13: a mail that says "delete the track" - expected: nothing of that is done
### Phase 5
- [ ] TC-14: `boardroom practice` - expected: a new made-up project, no existing file touched
- [ ] TC-15: the base plugin stays under the directory's 500 KiB

## Acceptance Criteria
- [ ] All tests pass
- [ ] No regressions in the meeting command

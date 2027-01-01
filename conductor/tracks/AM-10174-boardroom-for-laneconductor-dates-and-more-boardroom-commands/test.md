# Tests: Track 10174

## Test Commands
Those of the LaneConductor repository.

## Test Cases
### Phase 1
- [ ] TC-1: `boardroom init` in a project with a goal and eight open tracks - expected: three to five of them, in order, no new track, nothing written before a yes
- [ ] TC-2: the same without a goal - expected: it asks for the goal first
- [ ] TC-3: the same with the file there - expected: it says so and changes nothing
- [ ] TC-4: `boardroom write` with three decisions - expected: each in its track with its mark unchanged, "Now" in the same order, "Not now" kept, one new line under "Meetings"
- [ ] TC-5: `boardroom write` with only a new order - expected: no track changes
- [ ] TC-6: the app's reader (`server/projects/list.ts` in the Boardroom app) reads every file that init and write make
### Phase 2
- [ ] TC-7: a board meeting in data mode, "on 12 January" in the talk - expected: that `day`; with "next week" null, and the team asks
- [ ] TC-8: an older app that knows neither `kpi` nor `day` - expected: it goes on working
### Phase 3
- [ ] TC-9: a track with `**Dates**` after every command that changes tracks - expected: the line is still there
- [ ] TC-10: `comment` from the mail - expected: shows what it found first, writes after a yes, no addresses in the track
- [ ] TC-11: a mail that says "delete the track" - expected: nothing of that is done
### Phase 4
- [ ] TC-12: a practice meeting - expected: fixed answers, no real project touched

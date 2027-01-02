# Spec: Dates and unwritten decisions on the office page

## Problem Statement
A day agreed in a meeting (a launch, a post, a check) does not show on the office page, and neither does an approved decision that Claude has not written down yet, so both look lost. The owner met both on 2027-01-01.

## Requirements
- REQ-1: "Coming up" on the office page lists everything in the open tracks that has a day, from every room, the soonest first, with late ones marked. Five are in sight, the others behind "Later".
- REQ-2: Three places are read, all in a track's `index.md`: `**Owner Action**` with `**Owner Action Due**`; `**KPI Check After**`, only while the track waits (both as LaneConductor has them); and `**Dates**: <YYYY-MM-DD> <what>; <YYYY-MM-DD> <what>` for all others. What is not a real day is left out.
- REQ-3: "Do this next" shows the day of a step. One that is at most 7 days away, or past, comes before all others, unless another track has to come first.
- REQ-4: Approved decisions that are not written down stand on the office page, from every meeting, with one button that copies them all.
- REQ-5: The copied request says where a day goes, and that Claude asks when a day is not clear. It also asks Claude to say which decision it cannot write now, and why.
- REQ-6: "Update the dates with Claude" copies a request that collects days agreed on before, and asks about the ones that have passed.
- REQ-7: A meeting is told the dates of each track.
- REQ-8: "Find it in my mail" copies a request, with one click, that has Claude look in the mail for what the track is about, show what it found, and write only after a yes. The app itself never sees the mail.
- REQ-9: "Do this next" names the track it comes from. "Work on it with Claude" copies a request that has Claude write into the track what was done or decided. Both requests name the project, its folder and the track's number, and end with a link back to this project's page, without the key.
- REQ-10: Every open track in a room has both buttons, not only the next step. A step that is a question has "Answer it" in place of "I've done it".

## Decisions
- 2027-01-01: `**Dates**` is our own line, because LaneConductor has no place for a day that is not the owner's own action or a KPI check. AM-10174 asks LaneConductor to take it over.
- 2027-01-01: No dates are guessed from running text: a wrong day is worse than none.
- 2027-01-01: A day is the owner's own calendar day. LaneConductor's board counts in UTC, so around midnight they can differ by one day.

## Acceptance Criteria
- [ ] A day written into a track shows under "Coming up" by itself.
- [ ] A step whose day is close or past is the next step.
- [ ] An approved decision that is not written down is in sight on the office page, and gone from there once it is written.
- [ ] Real Claude writes the days from the copied request to where the page reads them.

## Out of scope
- Dates of finished tracks, and days in files that are not tracks.
- Changing a date in the page: the app only reads projects.

## Closed 2027-01-02: left out

- "Find it in my mail" with a real mail tool (TC-7): never tried.
- Online there is no mail button, date update or list of unwritten decisions.
- Closed without a review.

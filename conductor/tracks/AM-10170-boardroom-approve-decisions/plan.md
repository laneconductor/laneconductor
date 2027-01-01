# Track AM-10170: Approve decisions into tracks

## Phase 1

- [x] Approve or Not now for each decision; nothing is written before Approve
- [x] The app only reads: Claude writes approved decisions into the tracks from the copied request (replaced the connector, 2026-12-31)
- [x] The page finds the mark of each decision in the tracks, and reads the project again when its files change
- [x] Plan a track: opens Claude with the command typed in, like Run; this replaced planning inside the page
- [x] Run (implement) a planned track: a link that opens Claude in the project with the command typed in, and a button that copies it
- [x] Copy everything approved in a meeting, as one request for Claude
- [x] Decisions beside the talk, or in a pop-up on a small screen, not below it

## ⚠️ Gaps (review of 1c6d693, 2026-12-31)
- [x] The mark in the track the decision names wins, and a wrong track can be corrected
- [x] Look for the mark before accepting Not now
- [x] Offer Plan in the meeting only where the office does
- [x] Each decision stays on one line in the copied request
- [x] Two open pages; a longest wait while files keep changing; renamed folders and future dates
- [x] Say when the app has stopped
- [x] Phone button: say that copying is still to do
- [x] Focus and announcements; the right day after midnight
- [x] Tests for the cases above
- [x] Bring the spec up to date, with what holds now at the top
- [x] Owner: what to say when a decision taken back was written anyway

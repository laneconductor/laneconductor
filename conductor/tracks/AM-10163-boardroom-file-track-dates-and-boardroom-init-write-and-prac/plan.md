# Track 10163: boardroom file, track dates and boardroom commands

## Phase 1: Dates
- [ ] `Dates` known to the connector and documented with the markers (REQ-1)
- [ ] Shown on the board (REQ-1)

## Phase 2: The file, init and write
- [ ] The format in the skill, with the exception to "no work and no track lists" (REQ-3)
- [ ] `boardroom init` (REQ-4)
- [ ] `boardroom write` (REQ-5)
- [ ] The `.gitignore` rule for the file and all area files (REQ-3)

## Phase 3: The meeting
- [ ] Meetings read the file; a board meeting in the chat writes the list after a yes (REQ-6)
- [ ] Data mode: `kpi` and `day` (REQ-2)

## Phase 4: Tracks tell the truth
- [ ] `comment` with an answer moves a waiting track on (REQ-7)
- [ ] `comment --from-mail` (REQ-7)
- [ ] Running while worked on, waiting with Owner Action when it needs the owner (REQ-8)

## Phase 5: Practice and release
- [ ] `boardroom practice` (REQ-9)
- [ ] Size limit, versions, build check
- [ ] Live checks on made-up projects

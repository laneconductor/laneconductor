# Track 10174: For LaneConductor: the boardroom file, dates and commands

To be built in the LaneConductor repository, as a track of its own there. Read spec.md here first, then in AM-10175 the section "Design, shared by both repositories". Say what would not work before you build.

## Phase 1: The boardroom file
- [ ] Put the format of `conductor/boardroom.md` into the skill, beside the other files, with the exception to "no work and no track lists" (REQ-7)
- [ ] `boardroom init`: read the goal, `kpis.md` and the open tracks; propose three to five items; write after a yes; ask for a goal when there is none; change nothing when the file is there (REQ-7)
- [ ] `boardroom write`: the approved decisions into their places with their marks, "Now" in the given order, one line under "Meetings"; also only the owner's changes to the list (REQ-3, REQ-7)
- [ ] The `.gitignore` rule of the area files for this file too (REQ-7)

## Phase 2: The meeting
- [ ] Every meeting reads the file first; a board meeting in the chat ends with the list and writes it after a yes (REQ-8)
- [ ] Data mode: optional `kpi` and `day` for each decision; the order is the order of importance (REQ-2)

## Phase 3: Tracks tell the truth
- [ ] `**Dates**` as a marker of its own, kept by every command and shown on the board (REQ-1)
- [ ] `comment` with an answer of the owner moves the track on; and looks in the mail when asked to (REQ-5)
- [ ] A track is set to running when work starts, and to waiting with `Owner Action` when it needs the owner, by every lane command

## Phase 4: Practice
- [ ] `boardroom practice` (REQ-6)

## Together, after both sides are built
- [ ] The app copies the commands in place of its long texts
- [ ] Both tried on a made-up project: init, a meeting, write, a change to the list

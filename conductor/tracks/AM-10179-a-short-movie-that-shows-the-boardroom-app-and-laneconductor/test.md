# Tests: Track 10179 - A short movie that shows the Boardroom app and LaneConductor

## Test Commands

Run in this track's `video/` folder; the film is `film.mp4`.

- `ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of default=nw=1 film.mp4`
- Contact sheet, one frame a second: `ffmpeg -y -i film.mp4 -vf "fps=1,scale=320:-1,tile=5x10" -frames:v 1 sheet.png`

## Test Cases

### Phase 1: Footage
- [ ] TC-1: the recording script runs from a clean checkout - expected: one file for each shot of the storyboard, no error on the page
- [ ] TC-2: the Claude run's kept text - expected: the panel's lines all appear in it, word for word

### Phase 2: Cut
- [ ] TC-3: ffprobe - expected: h264, 1920x1080, 30 frames a second, 40 to 50 seconds, under 10 MB
- [ ] TC-4: the contact sheet - expected: every caption of the storyboard is there, readable, over the right shot; no sign-in, project list, private name or personal detail in any frame
- [ ] TC-5: watched once with the sound off - expected: the office is seen in the first 3 seconds and the last shot holds the address for 4 seconds or more

### Phase 3: Approval and posting
- [ ] TC-6: the owner's approval is on record before anything is posted or deployed

## Acceptance Criteria

- [ ] TC-1 to TC-6 pass

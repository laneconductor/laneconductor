# Spec: A short movie that shows the Boardroom app and LaneConductor

## Problem Statement

Asked by the owner on 2027-01-02: a small movie that shows how to use the Boardroom app together with LaneConductor, and that a product or a business can be run as a game. Text and screenshots do not show that in a few seconds.

## Solution

A film of about 45 seconds, made from real recordings of the running app on its made-up bakery, with captions drawn on top and cut with ffmpeg. It is shown on laneconductor.com and on the front page of the app.

## Requirements

- REQ-1: 40 to 50 seconds, 1920x1080, 30 frames a second, H.264 MP4, under 10 MB.
- REQ-2: understandable with the sound off: every step has a caption on screen.
- REQ-3: everything shown is real: the app as it runs, and one real Claude Code run. No generated video, no invented screens or output. A shortened output says that it is shortened.
- REQ-4: only made-up or public data is filmed. No sign-in, no My projects, no local project list, no private repository.
- REQ-5: no claim the app does not keep. The project is not called open source (its licence is Elastic 2.0).
- REQ-6: nothing is deployed without the owner's word.

## Decisions

- 2027-01-02: the footage is the made-up bakery (`app.laneconductor.com/?demo=bakery`), because it shows a business, holds no private data and does not change between recordings.
- 2027-01-02: the Claude part is one real run on the bakery's files in a temporary folder, its text shown in a plain panel, because the film is about using the two together.
- 2027-01-02: this track's implement step also writes the small recording and cutting scripts under its `video/` folder (no product code), because without them there is no film. The scripts hold no paths of one computer.

- 2027-01-02: the film goes on laneconductor.com and the app's front page, not into a post, and no number is measured for it, because there is no promotion for now. It is for people who work alone or in a small team: the office makes running the business a game, and the meeting's roles give opinions they would not have thought of.

## Open for the owner (the default holds if nothing is said)

- Sound. Default: none. Music only if the owner gives a track they may use.

## The film

| Time | On screen | Caption |
|------|-----------|---------|
| 0-5 s | The office | Run your business like a game. |
| 5-11 s | The "Do this next" card | It shows what needs you now. |
| 11-19 s | Into the Marketing room | Every room holds its own work. |
| 19-28 s | The button and the message it copies | One button writes the request for Claude. |
| 28-39 s | A real meeting: head of marketing and CEO adviser | Each role sees something else. You decide. Claude does the work. |
| 39-45 s | Logo and address | Try the demo: app.laneconductor.com |

## Acceptance Criteria

- [ ] Somebody who watches with the sound off can say what the app does and where the talking happens.
- [ ] The film meets REQ-1 and shows only what REQ-3 and REQ-4 allow.
- [ ] The owner has watched it and approved it.

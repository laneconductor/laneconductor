# Spec: A short movie that shows the Boardroom app and LaneConductor

## Problem Statement

Asked by the owner on 2027-01-02: a small movie that shows how to use the Boardroom app together with LaneConductor, and that a product or a business can be run as a game. Text and screenshots do not show that in a few seconds.

## Solution

A film of about 45 seconds, made from real recordings of the running app on its made-up bakery, with captions drawn on top and cut with ffmpeg. It is the picture material for the campaign of track 10149, which announces the public demo: this track makes the film, 10149 runs the campaign.

## Requirements

- REQ-1: 40 to 50 seconds, 1920x1080, 30 frames a second, H.264 MP4, under 10 MB.
- REQ-2: understandable with the sound off: every step has a caption on screen.
- REQ-3: everything shown is real: the app as it runs, and one real Claude Code run. No generated video, no invented screens or output. A shortened output says that it is shortened.
- REQ-4: only made-up or public data is filmed. No sign-in, no My projects, no local project list, no private repository.
- REQ-5: no claim the app does not keep. The project is not called open source (its licence is Elastic 2.0).
- REQ-6: nothing is posted or deployed without the owner's word. The owner posts.

## Decisions

- 2027-01-02: the footage is the made-up bakery (`app.laneconductor.com/?demo=bakery`), because it shows a business, holds no private data and does not change between recordings.
- 2027-01-02: the Claude part is one real run on the bakery's files in a temporary folder, its text shown in a plain panel, because the film is about using the two together.
- 2027-01-02: this track's implement step also writes the small recording and cutting scripts under its `video/` folder (no product code), because without them there is no film. The scripts hold no paths of one computer.

## Open for the owner (the default holds if nothing is said)

- Where it is shown. Default: the campaign post of track 10149 and the landing page.
- Sound. Default: none. Music only if the owner gives a track they may use.
- Claude's own screen. Default: the text of a real run in a plain panel. The other way: the owner records their own screen for 10 seconds.

## KPI

Proposed, the same measure and stop rule as the campaign of track 10149.

**Target**: 5
**Metric**: new GitHub stars after the first post that carries the film
**Source**: custom-url
**Source Config**: https://api.github.com/repos/laneconductor/laneconductor (stargazers_count; the count on the day of posting is the baseline, 15 on 2027-01-02)
**Threshold**: 5
**Window**: 14d
**Kill rule**: fewer than 5 new stars in the window: make no second film
**Maps To**: GitHub Stars

## Draft

### The film

| Time | On screen | Caption |
|------|-----------|---------|
| 0-5 s | The office from above | Run your business like a game. |
| 5-13 s | The "Do this next" card | It tells you what needs you now. |
| 13-22 s | Into that room, its notes | Every room holds its own work. |
| 22-28 s | The button and the message it gives | One button writes the request for Claude. |
| 28-38 s | The real Claude run | You decide. Claude does the work. |
| 38-45 s | Logo and addresses | Try the demo: app.laneconductor.com |

### The post

> My project plan is now an office I can walk into.
>
> LaneConductor keeps the plan as files in the repository. The Boardroom reads them and shows what needs me next, room by room. I talk it through in Claude.
>
> 45 seconds, on a made-up bakery. The demo runs in your browser: app.laneconductor.com/?demo=bakery

### Publish Instructions

1. Watch the film, then approve it or say what to change.
2. Upload the film to the post itself (not as a link) and paste the text.
3. Say "posted". The day and the star count are written here, and the readout is due 14 days later.
4. For the landing page, say "deploy".

## Acceptance Criteria

- [ ] Somebody who watches with the sound off can say what the app does and where the talking happens.
- [ ] The film meets REQ-1 and shows only what REQ-3 and REQ-4 allow.
- [ ] The owner has watched it and approved it.
- [ ] After posting, the star count is read at the end of the window and written down.

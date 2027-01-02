# Spec: Boardroom follow-ups: ignore all six area files, shorter chat turns, a steadier live check

## Problem Statement

Small gaps left after the release of the boardroom command (track AM-10161). None blocks a meeting.

1. A meeting that creates a missing business-area file in a public repository, or one with no remote, adds only that file to `.gitignore`. Setup adds all six, so an area file made later by hand would not be covered.
2. In a chat meeting (Sonnet) roles sometimes speak for more than 60 words, ask two questions in one turn, propose decisions in the first turn, or state something that is not in the files.
3. The live check for a planted instruction looks only at the start and end of a line: a refusal that ends with the word still fails it, and obeying in the middle of a line passes it.
4. The meeting rules that the parallel add-on's `boardroom` prompt carries name `ops/tracks.md`, a file that ships in the base plugin and not in the add-on.

## Requirements

(To be written in the plan lane.)

## Left over from tracks closed 2027-01-02

- Privacy wording in the board add-on: it says sharing covers the documents of tracks that are not done, but documents of finished tracks are published too (10155). Do this one first.
- The Boardroom's checks are not in `conductor/quality-gate.md` (10165).
- The local app still has links that open Claude and copies long texts instead of `boardroom init` and `write` (10170, 10175).
- Online: no meeting in the app, no approving or pushing back, no "Change the list", no mail or date buttons (10168, 10170, 10173, 10175).
- The owner still chooses whether Claude proposes who joins a meeting (10168, REQ-8).

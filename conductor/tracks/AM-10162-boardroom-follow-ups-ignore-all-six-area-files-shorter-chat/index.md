# Track AM-10162: Boardroom follow-ups: ignore all six area files, shorter chat turns, a steadier live check

**Lane**: backlog
**Lane Status**: queue
**Progress**: 0%
**Phase**: New
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Problem**: Small gaps left after the release of the boardroom command (track AM-10161). None blocks a meeting.

1. A meeting that creates a missing business-area file in a public repository, or one with no remote, adds only that file to `.gitignore`. Setup adds all six, so an area file made later by hand would not be covered.
2. In a chat meeting (Sonnet) roles sometimes speak for more than 60 words, ask two questions in one turn, propose decisions in the first turn, or state something that is not in the files.
3. The live check for a planted instruction looks only at the start and end of a line: a refusal that ends with the word still fails it, and obeying in the middle of a line passes it.
4. The meeting rules that the parallel add-on's `boardroom` prompt carries name `ops/tracks.md`, a file that ships in the base plugin and not in the add-on.
**Summary**: Small gaps left after the release of the boardroom command (track AM-10161). None blocks a meeting. 1. A meeting that creates a missing business-area file in a public repository, or one with no remote

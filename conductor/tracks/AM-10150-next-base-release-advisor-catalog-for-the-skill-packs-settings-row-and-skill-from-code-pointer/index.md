# Track AM-10150: Next base release: advisor catalog for the skill packs, the board.auto_update settings row, a skill-from-code pointer, and the after-release skill checks

**Lane**: quality-gate
**Lane Status**: running
**Progress**: 100%
**Phase**: Reviewed 2026-12-22: passed (1151 of 1152 connector tests, strict and directory validation). Quality gate pending: TC-8 and TC-9 (board command end to end) still open.
**Track Kind**: feature
**Type**: dev
**Priority**: low
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Owner Action**: Add the agent-skill topic to the GitHub repository meller/laneconductor, and say yes or no to the npx skills add check
**Owner Action Due**: 2026-11-27
**Depends On**: 10148
**Problem**: Four small changes to the base plugin were deliberately held back while its directory review runs, plus two small owner steps left over from the skills track (10129). Together they are the "next base release".
**Summary**: One base release after the directory decision: advisor catalog entries for the packs, the `board.auto_update` row, a `skill-from-code` pointer in `suggest-skills`, the board command creating a missing board without a second question, and the two after-release skill checks.
**Run Started**: 2026-12-22T10:36:03.289Z
**Run By**: unknown c_560da151ddcc

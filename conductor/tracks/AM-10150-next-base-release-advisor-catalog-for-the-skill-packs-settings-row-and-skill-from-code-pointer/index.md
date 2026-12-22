# Track AM-10150: Next base release: advisor catalog for the skill packs, the board.auto_update settings row, a skill-from-code pointer, and the after-release skill checks

**Lane**: quality-gate
**Lane Status**: waiting
**Progress**: 100%
**Phase**: Review passed and automated checks pass 2026-12-22. Waits for a human: TC-8 and TC-9 (board command end to end) were never run live, so the done-gate real-product check is open. Decide: run them, accept the evidence, or move them to the board add-on track.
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

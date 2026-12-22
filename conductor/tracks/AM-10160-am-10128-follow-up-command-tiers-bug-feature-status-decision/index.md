# Track AM-10160: AM-10128 follow-up: command tiers, bug/feature/status decisions, trim run.md, owner steps

**Lane**: plan
**Lane Status**: queue
**Progress**: 0%
**Phase**: New
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Depends On**: 10128
**Problem**: Follows AM-10128 (split the plugin in three: base, parallel, board), whose split is built and verified (build check clean, connector suite 1151 of 1152 passing with 1 skipped). These items were moved here on 2026-12-22 because they are command-catalog work or owner-only steps; AM-10128 closes on the split.

Moved from AM-10128 (wording is in that track's plan.md, spec.md and test.md; copy it verbatim when planning):
- 8.4 / AC-6 / TC-16: help.md grouped in three tiers (it still has Start here, Plan and deliver, Create and manage, Board, Setup and deploy).
- 8.5 / AC-7 / TC-17: fold bug and feature into new (bug.md and feature.md still exist as separate commands).
- 8.6 / AC-8 / TC-18: decide on status (status.md still exists and spec.md records no decision).
- 8.7 / AC-9 / TC-19: trim plugins/laneconductor-parallel/commands/run.md (now 66,193 bytes, was 51 KB when the track started) and add a size test.
- 8.8, and 8.9 (the portal blocks the `user-invocable` key).
- Owner steps: plan 5.4, TC-10 (local install of all three plugins) and TC-11 (portal Validate).
- The unticked spec criterion 'A release note was sent to existing 0.x users'.
- The 'wiki' part of Phase 6 Task 2.
**Summary**: Follows AM-10128 (split the plugin in three: base, parallel, board), whose split is built and verified (build check clean, connector suite 1151 of 1152 passing with 1 skipped). These items were moved 

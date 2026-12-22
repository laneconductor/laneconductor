# Spec: AM-10128 follow-up: command tiers, bug/feature/status decisions, trim run.md, owner steps

## Problem Statement

Follows AM-10128 (split the plugin in three: base, parallel, board), whose split is built and verified (build check clean, connector suite 1151 of 1152 passing with 1 skipped). These items were moved here on 2026-12-22 because they are command-catalog work or owner-only steps; AM-10128 closes on the split.

Moved from AM-10128 (wording is in that track's plan.md, spec.md and test.md; copy it verbatim when planning):
- 8.4 / AC-6 / TC-16: help.md grouped in three tiers (it still has Start here, Plan and deliver, Create and manage, Board, Setup and deploy).
- 8.5 / AC-7 / TC-17: fold bug and feature into new (bug.md and feature.md still exist as separate commands).
- 8.6 / AC-8 / TC-18: decide on status (status.md still exists and spec.md records no decision).
- 8.7 / AC-9 / TC-19: trim plugins/laneconductor-parallel/commands/run.md (now 66,193 bytes, was 51 KB when the track started) and add a size test.
- 8.8, and 8.9 (the portal blocks the `user-invocable` key).
- Owner steps: plan 5.4, TC-10 (local install of all three plugins) and TC-11 (portal Validate).
- The unticked spec criterion 'A release note was sent to existing 0.x users'.
- The 'wiki' part of Phase 6 Task 2.
- Two checks AM-10128 moved here instead of ticking (2026-12-22): running every base command by hand (second half of TC-4), and the try-local run (TC-14, `try-local.test.mjs`, not run under the no-worker-spawning rule).

## The need

(To be filled in.)

## Who it is for

(To be filled in.)

## Wanted outcome

(To be filled in.)

## Acceptance criteria

(To be filled in.)

## Out of scope

(To be filled in.)

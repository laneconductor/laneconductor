# Spec: a failing lane is not retried forever

## Problem Statement

From the audit (finding A2, severity medium): nothing read `max_retries` or counted attempts, so review fail to implement to review could loop without a bound. The daemon that used to count retries is experimental and unmaintained.

## Decision (owner, 2026-12-28)

Only Claude can act on a retry limit now, if anything does. So there is no `**Attempts**` marker and no counter in the connector. One rule in the run guide: after implement, review or the quality gate has failed twice on the same track, stop and ask. `max_retries` stays ignored, and new projects no longer get it (or `parallel_limit`) in `workflow.json`.

## Acceptance criteria

- [ ] The run guide, in the skill and in the built plugins, states the two-failure limit.
- [ ] A new project's `workflow.json` holds only lane transitions, the same in the scaffold generator and in `setup/templates.md`.
- [ ] The connector suite passes and the build check is clean.

## Out of scope

Enforcing the limit in code; reading a per-lane number; the old daemon.

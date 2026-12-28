# Spec: one writer for track files

## Problem Statement

From the audit (findings E1, E2, severity medium): the implement guide told a worktree agent to tick `plan.md` and commit there, while the merge guide said only the primary checkout's copy is written. The sub-agent also read its worktree copy, which may be old and has no `conversation.md`. Seen on AM-10155: the agent's ticks stayed on an unmerged branch and the board showed old progress.

## Decision (owner, 2026-12-28, option 1 of 3)

The session in the primary checkout is the only writer of `conductor/tracks/**`. A sub-agent commits code only and reports the tasks it finished, its commits, test results and any verdict; the session records them. Rejected: the agent writing the primary copy itself (no conflict check without the add-on); ticks travelling with the branch (the board lags, plan conflicts).

## Acceptance criteria

- [ ] The track-runner has no `update_track` or `append_conversation` tool, is told to write nothing under `conductor/tracks/`, and reads the track from the primary checkout.
- [ ] The implement and run dispatch prompts say the same, and the dispatching session is told to record the report.
- [ ] The implement guide states the rule; the merge guide checks that a branch carries no track files.
- [ ] The connector suite passes, the build check is clean and no lane command grew past its size limit.

## Out of scope

Merge handling of `tracks-summary.md` and the advice log; where a worktree is cut from.

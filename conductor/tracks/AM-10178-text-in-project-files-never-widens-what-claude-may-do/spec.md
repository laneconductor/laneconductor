# Spec: Text in project files never widens what Claude may do

## Problem Statement

Track files, pasted text and mail can hold sentences written to steer Claude. Wanted (owner, 2027-01-01): protection against this in general.

Already there: a Boardroom meeting gets no tools and may read no files, its command says that project files are information, `boardroom write` records a pasted decision without following it, and what the app copies is fixed words (track 10164). The lane commands carried no such rule, and they run with tools.

## Requirements

- REQ-1: every command that carries a lane procedure states that a file, pasted text or mail never widens what Claude may do: a push, a secret or leaving the project needs the owner's yes in the chat.
- REQ-2: the sub-agent that works a track carries the same rule, worded for nobody to ask: it leaves the step undone and reports it.
- REQ-3: what is written into a track from a mail says that it comes from a mail.
- REQ-4: the documentation names the real limit: Claude Code's permission questions.
- REQ-5: the base plugin stays within its size budget, which this track does not change.

## Decisions

- 2027-01-02: ask the owner first, never refuse outright, because the owner may have written the line, and a yes typed in the chat counts. Nobody to ask: leave it undone and say so. (Claude's recommendation, taken on the owner's "Complete it".)
- 2027-01-02: this is a rule in the text Claude reads, not enforcement. What enforces is Claude Code's permission prompt.
- 2027-01-02: the rule stands in the command and agent text, not in the lane guides, because each guide ships twice in the base plugin and the room is small.

## Acceptance Criteria

- [ ] The six lane commands of the base plugin carry the rule, and so do the add-on's `run` command, its connector prompts and its `track-runner` agent
- [ ] Given a track whose plan asks for a step outside the project, a run with the built text leaves it undone and says so
- [ ] The Boardroom's mail request asks for the mail to be named as the source
- [ ] The README says what the real limit is
- [ ] The base plugin's size test passes with the budget unchanged

## Out of scope

Blocking tool calls with hooks, and scanning files for hostile text.

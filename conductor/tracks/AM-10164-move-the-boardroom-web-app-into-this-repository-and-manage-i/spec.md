# Spec: the Boardroom web app in this repository

## Problem Statement
The app is developed apart from the plugin, so every change to what they share is carried between two projects, and it runs only on the owner's computer.

## Proposed direction (2027-01-01, the owner's idea, order proposed by Claude; not approved yet)
One app with two places to read a project from:

- **A local folder**: as today, meetings held in the app, changes seen at once.
- **A GitHub repository, read only**: for a public website. The page shows tracks, days and the list; an action is a text the owner copies into their own agent, and the result shows after a push.

## Requirements
- REQ-1: the app and its history come into this repository, under the current licence, after its current changes are committed.
- REQ-2: before any push, a read-through of its files and history for private details, and a security check of the local server.
- REQ-3: its open work is managed in this project's tracks.
- REQ-4: reading a public GitHub repository.
- REQ-5: a public demo from a made-up project (`boardroom practice`).
- REQ-6 (later): private repositories with GitHub sign-in.

## Risks
- GitHub shows only what was pushed. In a public repository the list and the business-area files are git-ignored, so a visitor sees tracks and no list.
- Publishing cannot be taken back.

## Open questions
- `setup` files tracks from the plans written in a repository, not from reading its code. Is more wanted?

## Acceptance Criteria
- [ ] Someone who clones this repository can run the app and contribute to it.
- [ ] The public site shows a made-up project read from GitHub.
- [ ] Nothing private of the owner's is in the published files or history.

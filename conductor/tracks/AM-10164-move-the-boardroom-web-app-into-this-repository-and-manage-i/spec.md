# Spec: the Boardroom web app in this repository

## Problem Statement
The app is developed apart from the plugin, so every change to what they share is carried between two projects, and it runs only on the owner's computer.

## Direction
One product, one repository (owner, 2027-01-01). The app lives in `boardroom/`, its work is in this project's tracks, and the old repository is retired once the app has run from here.

One app with two places to read a project from (proposed by Claude, not approved yet):

- **A local folder**: as today, meetings held in the app, changes seen at once. No GitHub login.
- **A GitHub repository, read only**: a deployed website, also for a phone. The page shows tracks, days and the list; an action is a text the owner copies into their own agent, and the result shows after a push.

## Requirements
- REQ-1: the app comes into this repository under the current licence.
- REQ-2: before any push, a read-through of what is published for private details, and a security check of the local server.
- REQ-3: its open work is managed in this project's tracks (AM-10165 to AM-10175 are the app's former tracks 1 to 11, in the same order).
- REQ-4: reading a public GitHub repository, with no login.
- REQ-5: a public demo from a made-up project (`boardroom practice`).
- REQ-6: in the deployed app, signing in to GitHub to read the owner's private repositories, read only (asked by the owner, 2027-01-01). A GitHub App with read-only contents on chosen repositories, not a classic OAuth app, whose private-repository scope also allows writing.

## Decisions
- 2027-01-01: the files were copied without their git history, which names the owner's businesses.
- 2027-01-01: the app's own project documents and the design mock-ups of the old track 3 were not copied, for the same reason. They are kept, with the history, in a private local backup that is never tracked.

## Risks
- GitHub shows only what was pushed. In a public repository the list and the business-area files are git-ignored, so a visitor sees tracks and no list.
- A deployed app has no Claude on the server, so it holds no meetings unless an API key is paid for.
- Publishing cannot be taken back.

## Open questions
- `setup` files tracks from the plans written in a repository, not from reading its code. Is more wanted?

## Acceptance Criteria
- [ ] Someone who clones this repository can run the app and contribute to it.
- [ ] The public site shows a made-up project read from GitHub.
- [ ] Nothing private of the owner's is in the published files or history.

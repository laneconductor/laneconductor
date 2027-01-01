# Spec: the Boardroom web app in this repository

## Problem Statement
The app is developed apart from the plugin, so every change to what they share is carried between two projects.

## Direction
One product, one repository (owner, 2027-01-01). The app lives in `boardroom/`, its work is in this project's tracks, and the old repository is retired once the app has run from here.

Reading projects from GitHub and an online version are their own tracks: AM-10176 and AM-10177.

## Requirements
- REQ-1: the app comes into this repository under the current licence.
- REQ-2: before any push, a read-through of what is published for private details, and a security check of the local server.
- REQ-3: its open work is managed in this project's tracks (AM-10165 to AM-10175 are the app's former tracks 1 to 11, in the same order).
- REQ-4 to REQ-6: moved to AM-10176 (GitHub reading, public demo) and AM-10177 (sign-in, deploy).

## Decisions
- 2027-01-01: the files were copied without their git history, which names the owner's businesses.
- 2027-01-01: the app's own project documents and the design mock-ups of the old track 3 were not copied, for the same reason. They are kept, with the history, in a private local backup that is never tracked.
- 2027-01-01: the owner said yes to the app's protection against injected text being part of the public code.
- 2027-01-01: after the security check, the app cleans the project text it reads and limits how much of it it reads, with tests. Its key is never a program's argument.
- 2027-01-01: the owner chose a new key at every start. The app keeps only the port, so the page stays at the same place and a bookmark works in a browser that the app has opened.
- 2027-01-01: the owner asked for the rest of the check to be fixed. The protection now also covers what the page copies, the page shows what it copied, and meetings and the one-instance lock use folders that other accounts cannot write into.

## Risks
- Publishing cannot be taken back.

## Acceptance Criteria
- [ ] Someone who clones this repository can run the app and contribute to it.
- [ ] Nothing private of the owner's is in the published files or history.

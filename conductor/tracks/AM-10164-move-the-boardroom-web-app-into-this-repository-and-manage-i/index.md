# Track AM-10164: Move the Boardroom web app into this repository and manage it here

**Lane**: implement
**Lane Status**: waiting
**Progress**: 50%
**Phase**: Moved on a branch; not merged
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Problem**: The Boardroom web app is developed in its own repository, so every change to what it shares with the plugin has to be carried between two projects.

Wanted (owner, 2027-01-01): the app lives in this repository under the current licence, its work is managed in this project's tracks, and other people can join in.

Before anything is pushed: a read-through of its files and history for private details, and a security check, because the app runs Claude against folders on the user's computer. Do the copy after the app's current changes are committed.
**Summary**: The Boardroom web app is developed in its own repository, so every change to what it shares with the plugin has to be carried between two projects. Wanted (owner, 2027-01-01): the app lives in this re
**Owner Action**: Before a push: decide whether the app's code may be public, and fix or accept two points of its security check. Later: delete the old repository?

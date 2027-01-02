# Track AM-10176: Boardroom online 1: read a project from GitHub, with a public demo

**Lane**: implement
**Lane Status**: waiting
**Progress**: 95%
**Phase**: Online; one test of the Claude link left
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Problem**: The Boardroom reads project folders on one computer, so it cannot be used from a phone or by somebody who has not installed it.

Wanted (owner, 2027-01-01): the app can read a project from its GitHub repository, read only, and show a made-up project as a public demo (from `boardroom practice`). This is the first step towards an online Boardroom, and needs no login.

To settle in planning: whether to fetch the repository's `conductor/` folder and run the same readers on it; what the online page offers where the local one runs Claude (no meetings without a paid API key: a text to copy into the person's own Claude instead); and that text from a repository the person does not control never goes into a copied request without being marked as such.

Limits to show honestly: only what was pushed is seen, and in a public repository the boardroom list is git-ignored.

Moved here from REQ-4 and REQ-5 of AM-10164.
**Summary**: The Boardroom reads project folders on one computer, so it cannot be used from a phone or by somebody who has not installed it. Wanted (owner, 2027-01-01): the app can read a project from its GitHub r
**Waiting for reply**: yes
**Waiting Reason**: Owner: try a button from your phone
**Owner Action**: Phone test: at app.laneconductor.com tap a meeting button. In Claude, is the message already sent, or waiting in the box for you to press send? Tell Claude which

# Track AM-10177: Boardroom online 2: sign in with GitHub and deploy to a laneconductor.com subdomain

**Lane**: implement
**Lane Status**: running
**Progress**: 0%
**Phase**: Phase 1: the app and the exchange
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Depends On**: 10176
**Problem**: The owner wants to open the Boardroom from anywhere, also from a phone: a website on a subdomain of laneconductor.com, signing in with GitHub and reading the owner's own repositories, private ones too (asked 2027-01-01).

Direction: a GitHub App with read-only contents on chosen repositories, not a classic OAuth app, whose private-repository scope also allows writing. A small server is needed for the sign-in. The old cloud API of this project was switched off because automated traffic ran up costs, so nothing costly may run before a sign-in.

To settle in planning: which subdomain; hosting (the site is on Firebase); who may sign in; how one person's data is kept from another's; what is stored; what it costs. The owner registers the GitHub App, sets up the domain, keeps the secrets and approves every deploy.

Related: AM-10121 (a connector that lets chat and the phone app write tracks through GitHub) shares the GitHub access and the sign-in. It is not needed for this.

Moved here from REQ-6 of AM-10164.
**Summary**: The owner wants to open the Boardroom from anywhere, also from a phone: a website on a subdomain of laneconductor.com, signing in with GitHub and reading the owner's own repositories, private ones too
**Run Started**: 2027-01-02T00:12:42.583Z
**Run By**: unknown c_782d6db049c5

# Tests: Track AM-10169: Add projects from folders and GitHub

## Test Commands

In `boardroom/`: `npm run typecheck`, `npm test`, `npm run test:emulators` (needs Java, the firebase CLI and a local Postgres), `npm run test:e2e`; see conductor/quality-gate.md.

## Test Cases

- [ ] TC-1: signed out, first visit - expected: the demo, with the bar: name, sign-in and menu
- [ ] TC-2: sign in from the start - expected: the active repositories
- [ ] TC-3: open the app with active repositories - expected: they show, not the last repository
- [ ] TC-4: make a repository active signed in, then open the app in another browser with the same account - expected: the same list
- [ ] TC-5: another account - expected: never sees that list; no token - refused
- [ ] TC-6: the function's log lines after a sign-in and a refused one - expected: an outcome and a reason, no code, token or name
- [ ] TC-7: a newer build is live - expected: a notice; its button loads the new one
- [ ] TC-8: the manifest and icons load under the content security policy - expected: no violation
- [ ] TC-9: on a phone, install and sign in from the installed app - expected: it comes back signed in (owner)
- [ ] TC-10: signed out, with names a browser kept from before - expected: none listed, none joins an account
- [ ] TC-11: signed in on a phone - expected: the first page lists the active ones only; a repository's page has the drop-down; the menu leads to managing; nothing scrolls sideways

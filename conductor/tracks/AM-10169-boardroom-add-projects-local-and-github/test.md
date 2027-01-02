# Tests: Track AM-10169: Add projects from folders and GitHub

## Test Commands

In `boardroom/`: `npm run typecheck`, `npm test`, `npm run test:emulators` (needs Java, the firebase CLI and a local Postgres), `npm run test:e2e`; see conductor/quality-gate.md.

## Test Cases

- [ ] TC-1: signed out, first visit - expected: the demo, with sign-in and My projects at the top
- [ ] TC-2: sign in from the start - expected: My projects
- [ ] TC-3: open the app with projects in the list - expected: My projects, not the last repository
- [ ] TC-4: add a project signed in, then open the app in another browser with the same account - expected: the same list
- [ ] TC-5: another account - expected: never sees that list; no token - refused
- [ ] TC-6: the function's log lines after a sign-in and a refused one - expected: an outcome and a reason, no code, token or name
- [ ] TC-7: a newer build is live - expected: a notice; its button loads the new one
- [ ] TC-8: the manifest and icons load under the content security policy - expected: no violation
- [ ] TC-9: on a phone, install and sign in from the installed app - expected: it comes back signed in (owner)

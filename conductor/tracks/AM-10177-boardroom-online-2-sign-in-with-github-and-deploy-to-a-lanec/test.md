# Tests: Track AM-10177 - Boardroom online 2

## Test Commands
In `boardroom/`: `npm run typecheck`, `npm test`, `npm run test:e2e`; the function's own `npm test`. The commands in
`conductor/quality-gate.md`. Tests use a fake GitHub and no real secret.

## Test Cases
### Phase 1
- [x] TC-1: A good code for a listed account - expected: an access token only; no refresh token
- [x] TC-2: An account that is not listed - expected: refused, and its token revoked; refused also when revoking fails
- [x] TC-3: Wrong method, path or origin, a large or badly shaped body - expected: refused before GitHub is called. A wrong or missing `state` - expected: the page does not call the function. A wrong verifier - expected: GitHub refuses, and so does the function
- [x] TC-4: The logs of all of the above - expected: no code, token or secret

### Phase 2
- [x] TC-5: Sign in and choose a repository - expected: only installed repositories are offered
- [x] TC-6: A private repository - expected: the same answer as the local app for the same files
- [x] TC-7: The token runs out - expected: a plain request to sign in again, then the same place
- [x] TC-8: Sign out - expected: no token and nothing read with it left in the browser

### Phase 3
- [x] TC-9: A branch that changes a track; the same after merging, also by squash - expected: listed, then gone
- [x] TC-10: A branch that changes only code; more than 20 branches - expected: not listed; the page says there are more

### Phase 4
- [ ] TC-11: Every public path requested without signing in - expected: no function runs except for `/api/token`
- [x] TC-12: The page's requests in a real browser - expected: only the three allowed addresses, the token only to `api.github.com`
- [ ] TC-13: The deploy command - expected: only this site and this function
- [ ] TC-14: On a phone, after a Claude session - expected: waiting to be merged, then on the board after merging

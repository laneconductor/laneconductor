# Track AM-10177: Boardroom online 2: sign in with GitHub and read private repositories

## Phase 1: The app and the exchange

**Problem**: A web page cannot keep the secret that signing in needs.
**Solution**: A GitHub App and one small function.

- [ ] The owner registers the GitHub App (Contents read, Metadata read) and stores the secret (REQ-2)
- [ ] The function in its own codebase: exact path, `state` and PKCE, allow list, revoke, no logging (REQ-2, REQ-3, REQ-6)

## Phase 2: Signed-in reading

**Problem**: The page reads only public repositories.
**Solution**: The GitHub source of AM-10176 with a token.

- [ ] Sign in, sign out, sign in again when the 8 hours end (REQ-1, REQ-4)
- [ ] Choose from the installed repositories (REQ-1)
- [ ] Read private files in batches; try first that GitHub's GraphQL accepts the browser's request (REQ-4)
- [ ] Clear the token and the cache on sign-out (REQ-4)

## Phase 3: Waiting to be merged

**Problem**: Claude's changes arrive on a separate branch, so the board looks unchanged.
**Solution**: List the branches with changed track files.

- [ ] Find the branches and their changed `conductor/` files (REQ-5)
- [ ] Show them on the front page and in the rooms, with the compare link (REQ-5)

## Phase 4: Safety and deploy

- [ ] The content security policy and a check that crawling wakes no function (REQ-6, REQ-7)
- [ ] The scoped deploy command; the owner sets a budget alert and approves the deploy (REQ-8)
- [ ] Update `conductor/deployment-stack.md` and the README

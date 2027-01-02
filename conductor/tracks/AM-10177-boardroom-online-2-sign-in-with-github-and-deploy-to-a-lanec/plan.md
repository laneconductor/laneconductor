# Track AM-10177: Boardroom online 2: sign in with GitHub and read private repositories

## Phase 1: The app and the exchange

**Problem**: A web page cannot keep the secret that signing in needs.
**Solution**: A GitHub App and one small function.

- [x] A script registers the app from a description and passes its secret to Secret Manager (REQ-2)
- [ ] The owner runs it: the GitHub App (Contents read, Metadata read) and the stored secret (REQ-2)
- [x] The function in its own codebase: exact path, `state` and PKCE, allow list, revoke, no logging (REQ-2, REQ-3, REQ-6)

## Phase 2: Signed-in reading

**Problem**: The page reads only public repositories.
**Solution**: The GitHub source of AM-10176 with a token.

- [x] Sign in, sign out, sign in again when the 8 hours end (REQ-1, REQ-4)
- [x] Choose from the installed repositories (REQ-1)
- [x] Read private files in batches; try first that GitHub's GraphQL accepts the browser's request (REQ-4)
- [x] Clear the token and what was read on sign-out (REQ-4)
- [ ] Check with a real sign-in that GitHub gives a private file's text (REQ-4)

## Phase 3: Waiting to be merged

**Problem**: Claude's changes arrive on a separate branch, so the board looks unchanged.
**Solution**: List the branches with changed track files.

- [x] Find the branches and their changed `conductor/` files (REQ-5)
- [x] Show them on the front page and in the rooms, with the compare link (REQ-5)

## Phase 4: Safety and deploy

- [x] The content security policy and a check that crawling wakes no function (REQ-6, REQ-7)
- [x] The scoped deploy command (REQ-8)
- [ ] The owner sets a budget alert and approves the deploy (REQ-8)
- [x] Update `conductor/deployment-stack.md` and the README
- [ ] After the deploy, the owner tries it from a phone (TC-14)

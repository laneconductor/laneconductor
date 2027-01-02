# Spec: Boardroom online 2: sign in with GitHub and read private repositories

## Problem Statement

The owner wants to open the Boardroom from anywhere, also from a phone, and see their own repositories, private ones too
(asked 2027-01-01). Builds on AM-10176: the hosted page that reads GitHub in the browser and hands conversations to
Claude.

## Decisions (2027-01-01)

- **A GitHub App**, not a classic OAuth app, whose private-repository scope also allows writing. Permissions: Contents
  read and Metadata read, nothing else. Google sign-in through Firebase is not enough: it gives no access to
  repositories.
- **The only server code is the token exchange.** GitHub requires the client secret for it. The browser then reads
  GitHub itself, so no repository content passes through us and there is nothing to separate between people.
- **Nothing is stored on a server.** The access token (8 hours) stays in the browser tab. The refresh token is dropped:
  it works only once, so two devices would knock each other out. After 8 hours the person signs in again.
- **Waiting changes are found from branches**, which needs no more permissions than Contents read.

## Decisions (2027-01-02)

- **Signed-in files come from GitHub's GraphQL API, by hash, in batches.** The file server used for public repositories
  refuses a request that carries a token from a web page (preflight answered 403, observed 2027-01-02). A file that a
  batch does not give is asked for on its own. That GraphQL gives a user token the text of a private file is still to be
  checked with a real sign-in.
- **Nothing read while signed in is written to the disk.** It is kept in the page's memory only, its requests are not
  cached by the browser, and the chosen repository stays in the tab. A reload downloads it again. This replaces removing
  a cache at sign-out.
- **The function stays.** GitHub's sign-in addresses refuse requests from web pages (preflight answered 404 for both the
  device flow and the token exchange, observed 2027-01-02).
- **Who checks what.** The page compares `state`. The function checks method, path, origin, size and shape before it
  calls GitHub. GitHub checks the PKCE verifier. The function stores nothing, so it cannot check `state` itself.
- **The list of who may sign in holds GitHub's numeric account ids**, not names, which can change and be taken over. It
  is set at deploy and is not in the repository.
- **A waiting change** is a file under `conductor/` that a branch changed since it left the default branch and that is not
  the same on the default branch now, so a change merged by squash is not listed and a branch that is only behind is not
  either.
- **Waiting changes are shown when signed in only**: without a sign-in GitHub allows 60 requests an hour.
- **GitHub lists branches by name only** (ordering by date is for tags), so all are listed, up to 1000, and the 20 with the
  newest commits are checked.
- **The sign-in button shows only at `https://app.laneconductor.com`**, the one address GitHub sends people back to.
- **The app is registered from a description** (GitHub's app manifest), by a script the owner runs: the owner did not
  want to make the secret by hand, and GitHub accepts only a secret it made. The script passes it straight to Secret
  Manager, without showing or storing it elsewhere, and drops the private key and webhook secret that come with it.

## Requirements

- REQ-1: "Sign in with GitHub" and "Sign out". After signing in, the person chooses among the repositories the app was
  installed on.
- REQ-2: One function at the exact path `/api/token` exchanges the code, with `state` and PKCE. It returns the access
  token only and logs neither code nor token. The client secret is in Secret Manager, never in the repository.
- REQ-3: Only listed GitHub accounts may sign in (at first the owner's). The function checks this and revokes the token
  of anyone else; if revoking fails, it still refuses.
- REQ-4: Private files are read in batches from the browser. Sign-out removes the token and everything read with it.
- REQ-5: A room, and the front page, show changes waiting to be merged: branches that changed files under `conductor/`
  which the default branch does not have, with a link to GitHub's compare page. At most 20 branches are checked, and the
  page says when there are more.
- REQ-6: Nothing costly runs before a sign-in: no database, no rewrite of other paths to the function, few instances,
  none kept warm. Visiting or crawling the site wakes no function. (The old cloud API was switched off because
  automated traffic ran up costs.)
- REQ-7: The content security policy lets the page talk only to itself, `api.github.com` and
  `raw.githubusercontent.com`. The token is sent to `api.github.com` only.
- REQ-8: Its own functions codebase and a deploy scoped to this site and function. It deploys neither the old cloud API
  nor the other sites. The owner approves every deploy.

## The owner's steps

Run `boardroom/scripts/register-github-app.ts` and confirm the app on GitHub, check the settings it names, set a budget
alert, approve each deploy, and install the app on the chosen repositories. Their order is in `boardroom/README.md`.
Claude does not handle the secret.

## Open, for the owner

- **Who may sign in.** A private GitHub App can be installed only on the account that owns it, so it would reach one
  account's repositories. The script registers a public app, with the sign-in list holding only the owner.

## Out of scope

Writing to repositories from the app. Meetings inside the online app. Teams and shared settings. AM-10121 (writing tracks
from the normal chat through GitHub) shares this sign-in but is not needed here.

## Risks

- The token is in the browser, so a script injected into the page could read it: read-only, chosen repositories only,
  gone after 8 hours; no HTML from repositories and a strict policy (REQ-7).
- A merged branch whose files changed again later on the default branch can still show as waiting.
- Signing out forgets the token in this tab; GitHub itself ends it only after its 8 hours.
- This adds a function after the cloud API was decommissioned: `conductor/deployment-stack.md` has to say so.

## Acceptance criteria

- [ ] From a phone, the owner signs in and sees a private repository's rooms and boards
- [ ] An account that is not listed cannot sign in
- [ ] Work done in a Claude session shows as waiting to be merged, and on the board after merging
- [ ] Signing out leaves no repository content in the browser

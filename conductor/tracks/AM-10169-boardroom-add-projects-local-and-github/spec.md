# Spec: Add projects, and the basic flow of the online app

## Problem Statement

Owner, 2027-01-02: before a movie is made, the basic flow must work: sign in with GitHub, add your project, see your projects and pick the one to use. Opening the app today shows the last repository or the demo; sign-in and My projects are at the foot of a page, and the list stays in one browser. Also asked: test locally with the emulators, logs, install on a phone, and a way to refresh the app.

## Requirements

- REQ-1: every page of the online app has, at the top, one bar with the name, a menu that leads to the active repositories, and sign-in or sign-out.
- REQ-2: after signing in the person lands on the active repositories, unless they signed in from a repository's page. Opening the app with no address of a repository shows them when there are any. They are on the first screen of a phone.
- REQ-3: the active repositories exist only after signing in. They are kept on our side under the GitHub account number, so a phone and a computer show the same list, and another GitHub account has its own.
- REQ-4: the app can be installed on a phone, and says when a newer version is live, with a button that reloads.
- REQ-5: the function writes structured logs with Pino: outcome and reason. Never a code, a token, a name of an account or of a repository, or file content.
- REQ-6: all of it runs and is tested on one computer with the Firebase emulators and a local Postgres, without production data. No mail tool: the app sends no mail.

## Decisions

- 2027-01-02: sign-in stays with the read-only GitHub App and the small function, not Firebase sign-in, because saving the list does not need it.
- 2027-01-02: the list is read and written through the function, which asks GitHub who the token belongs to. The page gets no database library.
- 2027-01-02: the list is a relational table in a Postgres database of its own at Neon, in the United States, not Firestore. Owner: prefers relational, and it is easier to query and look after. The database of the old worker tier stays as it is.
- 2027-01-02: install works without a caching service worker, so that no old copy can stick.
- 2027-01-02: (replaces the earlier rule) nothing is listed or added signed out, and names a browser kept from before join no account. Owner: first sign in, then each person chooses what is active for them.

- 2027-01-02: the two areas are called "Active repositories" (what the person works on now, public ones of others too, kept with the account) and "My repositories" (all the others the GitHub app was installed on) (since the same day on the "Manage repositories" page, not folded on the first one). Owner: installing the app on a private repository does not mean working on it; after signing in only the active ones should show.
- 2027-01-02: the signed-in first page lists the active repositories only; changing them is its own page, reached from the menu; a repository's page has a drop-down between them. The layout rules are in [design-language.md](../../design-language.md).
- 2027-01-02: the account is the GitHub account number, so two GitHub accounts have two lists (the owner asked to confirm this). No Google sign-in was added: it would give no access to GitHub, so it would be a second step on top.
- 2027-01-02: online, a project with no board's list gets the command that makes it (`/laneconductor:boardroom init`) where the next step would stand, and nothing is recommended before that (owner: it is part of the setup, done through the app). The button copies a request that names the command, so that the commit of the list is asked about.

## Open for the owner

- The functions run as the project's shared account. An account of their own, which can read only their own secrets, would be tighter.

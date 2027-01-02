# Spec: Add projects, and the basic flow of the online app

## Problem Statement

Owner, 2027-01-02: before a movie is made, the basic flow must work: sign in with GitHub, add your project, see your projects and pick the one to use. Opening the app today shows the last repository or the demo; sign-in and My projects are at the foot of a page, and the list stays in one browser. Also asked: test locally with the emulators, logs, install on a phone, and a way to refresh the app.

## Requirements

- REQ-1: every page of the online app has, at the top, a way to My projects and to sign in or out.
- REQ-2: after signing in the person lands on My projects, unless they signed in from a repository's page. Opening the app with no address of a repository shows My projects when the list is not empty. For a person who is signed in or has projects, they are on the first screen of a phone.
- REQ-3: signed in, My projects is kept on our side under the GitHub account, so a phone and a computer show the same list. Signed out it stays in the browser, as now.
- REQ-4: the app can be installed on a phone, and says when a newer version is live, with a button that reloads.
- REQ-5: the function writes structured logs with Pino: outcome and reason. Never a code, a token, a name of an account or of a repository, or file content.
- REQ-6: all of it runs and is tested on one computer with the Firebase emulators, without production data. No mail tool: the app sends no mail.

## Decisions

- 2027-01-02: sign-in stays with the read-only GitHub App and the small function, not Firebase sign-in, because saving the list does not need it.
- 2027-01-02: the list is read and written through the function, which asks GitHub who the token belongs to, and lies in Firestore closed to browsers. The page gets no database library.
- 2027-01-02: install works without a caching service worker, so that no old copy can stick.
- 2027-01-02: names added while signed out join the list of the next account that signs in on that browser (the Terms say so).

## Open for the owner

- Creating the database and deploying: only on the owner's yes. The Terms page changes with it.
- The database's location, which cannot be changed later. Built for us-central1, beside the functions; it is named in the create command, firebase.json and the Terms.

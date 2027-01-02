# Track AM-10169: Add projects from folders and GitHub

## Phase 1

- [x] Add a project from a folder beside a known one; remove one from the list only
- [ ] Projects from GitHub (the reading itself is built in AM-10176; here only adding such a project to the list)
- [ ] Show which tools are installed and signed in

## Phase 2: Online app (owner, 2027-01-02)

- [x] My projects: choose private and public repositories, kept in this browser (branch track-10169)
- [x] Merge and deploy (only on the owner's yes)
- [x] Keep the list across computers (built in Phase 4)

## Phase 3: A newer version, install, logs

- [x] A notice when a newer build is live, and a button that reloads (REQ-4)
- [x] Manifest, icons and an install button, with the steps for an iPhone (REQ-4)
- [x] Pino in the function (REQ-5)

## Phase 4: The basic flow

- [x] Top of every page: My projects, sign in or out (REQ-1)
- [x] Land on My projects after signing in and when opening the app, on the first screen (REQ-2)
- [x] The list kept under the account, through the function, in Postgres (REQ-3)
- [x] Emulator setup and tests against it; the Terms text (REQ-3, REQ-6)
- [x] Merge, create the database and deploy (only on the owner's yes)
- [x] Lists only after signing in; a top bar, a menu, list rows and a manage page (REQ-1, REQ-3; branch boardroom-signin-first)
- [x] Merge and deploy that (only on the owner's yes)
- [ ] Owner tries it: sign in, add a project, see it on a second device, install on a phone
- [ ] Give the functions their own account, which reads only their own secrets (only on the owner's yes)
- [x] A project with no list is shown the setup command before anything is recommended
- [ ] Merge and deploy that, on the owner's yes

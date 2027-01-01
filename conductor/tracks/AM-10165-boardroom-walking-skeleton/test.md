# Tests: Track AM-10165 - Walking skeleton

## Test Commands
These exist after Phase 1.
- `npm run typecheck`
- `npm test` (Vitest: reading and server)
- `npm run build`
- `npm run test:e2e` (Playwright: builds, starts the server with `--no-open` and the sample project, drives the page)

Automatic tests use the sample project and never read the first product. `LC_BOARDROOM_CONFIG` points them at a test settings file.
The tests marked (real script), and all of Phase 4, need a LaneConductor checkout, named in `LC_BOARD_SCRIPT`; without it they are reported as
skipped, and Phase 5 must run them.

## Sample project
| Track | Lane and status | Type line | Counts as |
|-------|-----------------|-----------|-----------|
| 1 | plan:queue | `dev` | open, dev |
| 2 | implement:running | `Dev` | open, dev |
| 3 | backlog:queue | `content` | open, content, backlog |
| 4 | backlog:waiting | `marketing + frontend` | open, marketing + frontend, backlog |
| 5 | review:queue | none | open, no type given |
| 6 | done:waiting | `marketing` | open, marketing |
| 7 | done:success | `dev` | finished |
| `_duplicate-1-...` | plan:queue | `dev` | archived |

Expected: 6 open, 2 in the backlog; dev 2, content 1, marketing 1, marketing + frontend 1, no type given 1.

## Test Cases
### Phase 1: Project setup
- [x] TC-1: Typecheck, test and build on a fresh install - expected: each ends with exit code 0
- [x] TC-2: Put a type error in `server/`, then in `web/` - expected: typecheck fails both times

### Phase 2: Read a project
- [x] TC-3: Read the sample project (real script) - expected: the counts above
- [x] TC-4: The counts by type - expected: they add up to the open total
- [x] TC-5: `**Type**` only below a `## ` heading - expected: no type given
- [x] TC-6: Project folder missing, and folder without `conductor/tracks` - expected: `project_missing`, not zero tracks
- [x] TC-7: `conductor/tracks` there but empty - expected: 0 open tracks, no error
- [x] TC-8: Script path wrong - expected: `script_missing`
- [x] TC-9: Script fails, is too slow, prints no JSON, or leaves out `lane` - expected: `script_failed` each time
- [x] TC-10: Script reports the folder `../../secret` - expected: `script_failed`, and no file outside the project is read
- [x] TC-11: Project path with spaces, `;` and `$(...)` - expected: read as an ordinary folder; nothing in it is run
- [x] TC-12: Compare names, contents and change times of the sample project before and after a read - expected: identical
- [x] TC-13: Settings missing, not JSON, or with a relative path - expected: exit code 1 and a message that names the file and shows an example

### Phase 3: The guarded server
- [x] TC-14: Correct Host and key - expected: 200 and the answer in `spec.md`
- [x] TC-15: No key, wrong key, key of another length - expected: 401 and no project data
- [x] TC-16: Host `evil.example`, `localhost:<port>`, or the wrong port, each with the right key - expected: 403, for the page files too
- [x] TC-17: Origin `https://evil.example` or `null`, with the right key - expected: 403
- [x] TC-18: Right key and no Origin - expected: 200
- [x] TC-19: PUT, DELETE and OPTIONS, and POST to a page file - expected: 405, and no CORS header on any answer
- [x] TC-20: The address the server listens on - expected: `127.0.0.1`, not `0.0.0.0` or `::`
- [x] TC-21: Connect through this computer's own network address - expected: connection refused
- [x] TC-22: Ask for `/../package.json`, also with encoded dots and slashes - expected: 404
- [x] TC-23: Start twice - expected: the same address, kept in a file of mode 600; with the port taken by another program, another port and key for that start
- [x] TC-24: Each error code - expected: the HTTP status in `spec.md`, a plain message, no stack trace
- [x] TC-25: No program to open a browser - expected: the server runs and the address is printed

### Phase 4: The page (Playwright)
- [x] TC-26: Open the printed address - expected: project name, "6 open tracks, 2 of them in the backlog", every type with its count
- [x] TC-27: After loading - expected: the key is no longer in the address bar, and a reload still works
- [x] TC-28: Add a track to a copy of the sample project and reload - expected: 7 open tracks and a later read time
- [x] TC-29: Open the address without a key in a new tab - expected: a message to use the printed address; no numbers
- [x] TC-30: Remove the project copy and reload - expected: a plain message that the folder is missing; no numbers, no "0"
- [x] TC-31: A page on another port requests the data - expected: that page cannot read it
- [x] TC-32: The browser console during TC-26 - expected: no errors

### Phase 5: By hand, on the first product
- [x] TC-33: `npm start` - expected: the browser opens on the first product's open tracks by type
- [x] TC-34: Count the open tracks and their `**Type**` lines with a separate shell command - expected: the same numbers as the page at that moment
- [x] TC-35: `git status --porcelain` in the first product and in LaneConductor, before and after - expected: no difference caused by the app (other sessions may be working there; repeat at a quiet moment if it differs)
- [x] TC-36: Open the address from a phone on the same network, using this computer's network address and the port - expected: it cannot connect
- [x] TC-37: Ctrl+C, then reload the page - expected: the server is gone and no process is left

### Added: several projects (REQ-7)
- [x] TC-38: List the projects - expected: names only, key needed
- [x] TC-39: Ask for a name that is not in the settings, or for a path - expected: 404 `unknown_project`
- [x] TC-40: Switch in the browser, reload, and remove one project's folder - expected: the choice stays, the other still works

## Acceptance Criteria
- [ ] All automatic tests pass, and none that needs the real script was skipped in Phase 5
- [ ] Every check by hand was run and its result seen

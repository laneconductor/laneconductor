# Spec: Walking skeleton

## What holds now (2026-12-31)
Where an older part below says something else, this holds.
- The settings hold `projects: [{ name, path }]` and `boardScript`. There is a switch between projects.
- `GET /api/projects` gives `projects` and `found` (folders beside them that could be added), names only. `GET /api/project?name=` also gives the folder's path, goal, next step, rooms, numbers and how far each track is.
- `GET /api/stamp?name=` gives a `stamp` made from the name, time and size of the project's track files and `workflow.json`, and `desk`, which counts the changes to the Boardroom's own notes. The page asks every 3 seconds while it is visible, and reads again when the files are quiet, or after 10 seconds when they are not.
- When a later read fails, the page keeps what it had and says above it that it is old, and why. The terminal tells the same trouble once.
- A file or folder that cannot be opened is `file_unreadable` (503) and is named. Links are never followed.
- One server per settings file. The lock is a socket that is removed at the end; one left by a crash is replaced.
- The files are now `server/routes.ts` (what the page can ask for), `server/http.ts` (the guarded server), `server/projects/markers.ts` (the lines of an index.md), `text.ts` (the only place that reads a project's text) and `watch.ts` (the stamp and the marks).

## Problem Statement
Nothing exists yet. The thinnest end-to-end slice proves the path from a project's track files to a page in the browser.

## In plain words
You run one command. A small program starts on your computer and opens a page. The page says "the first product", how many tracks
are open, how many of each type, and when they were read. The program reads the track files and changes nothing. Only the
page it opened can ask it for anything.

## Status of the decisions
The scope and the safety rules here and in `conductor/tech-stack.md` were explained to the owner in plain words on 2026-12-30.
The owner then said "you can go with all of this" and, later, "let's do everything". That is taken as the yes to build.

## Limits set by the owner (2026-12-30)
- The first product and LaneConductor folders are read only. No step of this track edits a file in either.
- LaneConductor's old web server is not started and none of its server code is copied: it is experimental and currently unmaintained.
- Nothing is committed without the owner's yes, and nothing is created on GitHub.

## Requirements
- REQ-1: A local Node server reads one project folder (the first product) with LaneConductor's board script.
- REQ-2: A page shows the project name and its open tracks counted by type, with the time they were read.
- REQ-3: The server listens on 127.0.0.1 only, asks for a secret key, and checks Host and Origin.
- REQ-4: The server changes nothing in the project it reads.
- REQ-5: The project has typecheck, test and build commands, listed in `conductor/quality-gate.md`.
- REQ-6: When the tracks cannot be read, the page says what is wrong in plain words and shows no numbers.

## Acceptance Criteria
- [ ] Starting one command (`npm start`) opens a page that shows the first product's open tracks by type
- [ ] The counts on the page match a separate count of the same track files
- [ ] The page shows when the tracks were read, and a reload reads them again
- [ ] A data request without the key, or any request with a foreign Host or Origin, is refused
- [ ] Another device on the network cannot reach the server
- [ ] The project folder is unchanged after use
- [ ] With a wrong project folder, the page or the start command says so; it never shows "0 open tracks"

## Decisions (2026-12-30, proposed in the plan lane)

**D1. Run the board script where it is; do not copy it or make it a package.**
The settings file names its location and the server starts it as a separate process. The script loads many neighbouring files,
so a copy would go stale, and it is not published as a package. Cost: the app needs a LaneConductor checkout on the same
computer. The app relies only on the fields under "What the board script gives" and checks them on every read.
The board script is not the old web server: it opens no port, and prints its result and exits.

**D2. Read a track's type here, from its `index.md`.**
The script gives a type only for marketing, sales, support and other, and treats everything else as `dev`. On 2026-12-30 that
hid the type of three open the first product tracks (types with a plus in them among them). Extending the script
would change LaneConductor, which is read only. So the server reads the `**Type**` line of each open track and shows it as
written (trimmed, lower case). A track with no such line counts as "no type given", never as `dev`.

**D3. KPI links are not part of this track.** AM-10167 reads `**KPI Maps To**`, `**Serves**` and `**Maps To**`, and can extend the reader from D2.

**D4. "Open" means not finished.** Every track except those at `done:success` and archived duplicates. A track in the done lane
with another status still needs someone, so it is open. The backlog counts as open; the page says how many of the total are in
it, because on 2026-12-30 it was most of them.

**D5. The key travels in the part of the address after `#`.** Browsers do not send that part to a server, so it reaches no log.
The page moves it to the browser's local storage (2027-01-01, before: the tab's session storage), removes it from the address bar and sends it as a header. A cookie was
rejected: on 127.0.0.1 every program's port shares cookies.

**D6. The port and the key stay the same between starts** (owner, 2027-01-01, so that a bookmark works; before, both were new at each start).
They are kept in `address.json` beside the settings, mode 600. When another program has the port, that start gets another port and a key of
its own, because a bookmark may have given the kept key to that program.

**D7. One server in development too.** `npm run dev` rebuilds the page on change and the same server serves it. Vite's own
development server is not used, because it would be a second listener without these checks.

**D8. Settings live outside the repository**, in `~/.config/lc-boardroom/config.json` (or the path in
`LC_BOARDROOM_CONFIG`), so no personal path is committed.

## Design

```
npm start -> build page -> server/main.ts -> 127.0.0.1:<kept port>
                                |-- GET /            page files (no project data in them)
                                |-- GET /api/project  key needed
                                        -> board script (separate process) -> open tracks
                                        -> each open track's index.md      -> its type
```

### Files
| File | Job |
|------|-----|
| `server/main.ts` | Start: read settings, make the key, listen, print and open the address |
| `server/config.ts` | Read and check the settings file |
| `server/guard.ts` | Decide whether a request is allowed (Host, Origin, method, key) |
| `server/http.ts` | The routes, and nothing else |
| `server/projects/board.ts` | Run the board script and check its output |
| `server/projects/trackType.ts` | Read `**Type**` from one `index.md` |
| `server/projects/summary.ts` | Turn tracks into the answer below |
| `shared/api.ts` | The types both sides use |
| `web/` | The page (React, Vite, Tailwind) |

`server/projects/` is the separate part for reading projects that `tech-stack.md` asks for.

### Settings file
```json
{ "project": "/path/to/project", "boardScript": "/path/to/laneconductor/connector/bin/lc-board.mjs" }
```
Both are absolute paths. A list of projects comes with AM-10169.

### What the board script gives
Run as `node <boardScript> --repo <project>`, with a fixed argument list, no shell, a 10 second limit and a 16 MB output limit.
It prints JSON. Used: `project`, `generated_at`, and for each of `tracks`: `folder`, `lane`, `lane_status`, `archived`.
For a folder that does not exist, it still succeeds and reports zero tracks. So the server first checks that
`conductor/tracks` exists in the project, and treats its absence as an error.

`folder` must be a plain folder name (no `/`, `\` or `..`) before it is used in a path.

### `GET /api/project`
Header: `X-Boardroom-Key: <key>`. Answer:
```json
{
  "project": "the first product",
  "readAt": "2026-12-30T20:37:00.973Z",
  "open": 6,
  "inBacklog": 2,
  "byType": [{ "type": "dev", "count": 5 }, { "type": null, "count": 1 }]
}
```
`type: null` is "no type given". Types are sorted by count, then name. Counts in `byType` add up to `open`.
Failure: `{ "error": { "code": "...", "message": "..." } }`, where `message` is plain words with no stack trace.

| Code | HTTP status | When |
|------|------|------|
| `project_missing` | 503 | The project folder or its `conductor/tracks` is not there |
| `script_missing` | 503 | The board script is not at the path in the settings |
| `script_failed` | 502 | It failed, took too long, or printed something unexpected |

### Which requests are allowed
Checked in this order, on every request:
1. `Host` is exactly `127.0.0.1:<port>`; otherwise 403. This stops a website whose name is pointed at this computer.
2. `Origin`, when present, is exactly `http://127.0.0.1:<port>`; otherwise 403. Browsers leave it out of ordinary same-page
   reads, so a missing one is allowed and the key decides.
3. The method is GET, or POST for `/api/*`; otherwise 405. A POST without an Origin gets 403. (Changed 2026-12-31: at first the
   app only read. It now also saves what the owner types, in its own notes and
   never in a project.)
4. For `/api/*`, the key matches, compared in constant time; otherwise 401.

The key is 32 random bytes, made at the first start and kept in `address.json` (D6). The page files are served without it: the browser
has to load the page before the page can send a key, and they hold no project data. There are no cross-site (CORS) headers.
Answers carry `Cache-Control: no-store`, a content policy that allows only the page's own files, and `nosniff`.
Page files are served only from the build folder; a path that leads out of it gets 404.

### The page
Plain, as `design-language.md` says for version 1. Project name; "6 open tracks, 2 of them in the backlog"; a table of types
and counts; "Read on 30 Dec 2026, 21:37". While loading it says so. With no key it says to use the address printed by
`npm start`. The look follows the picture the owner saw on 2026-12-30: Schibsted Grotesk, served by
the app itself, and dark blue on light grey, with a bar behind each count.

### Tools
Node 22.18 or later, which runs TypeScript files directly, so the server needs no build step. React, Vite, TypeScript and
Tailwind. Vitest must be a release that supports the chosen Vite (Vitest 5.1 supports Vite 6.4, 7 and 8).
Exact versions are picked and locked at install.

## Risks
- The board script's output may change. The check on every read turns that into `script_failed`, not wrong numbers.
- Opening the browser passes the address, with the key, to another program on this computer. Other programs run by the same
  user could see it. They can already read the project files, so this is accepted.
- `127.0.0.1` keeps other devices out, not other programs on this computer. The key is for those.

## Not in this track
Numbers other than track counts, rooms, meetings, choosing projects, GitHub, KPI links, the game look.

## Added 2026-12-30: more than one project
The owner wants the first product and the second product, with a switch. AM-10169 stays the track for picking projects in the app and from GitHub.
- REQ-7: The settings hold a list, `projects: [{ name, path }]`, in place of the single `project`. A switch shows them by name, the
  first one opens first, the choice stays on reload, and one missing project does not stop the others.
- `GET /api/projects` gives the names only. `GET /api/project?name=` reads a project by its name in the settings; any other name is
  404 `unknown_project`, so a request can never name a folder.

## Closed 2027-01-02: left out

- The Boardroom's checks are not in `conductor/quality-gate.md`.
- D6 and TC-23 say the local server's key stays the same between starts; the code makes a new one at each start.
- The fixes for the second review were not reviewed again.

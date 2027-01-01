# Track AM-10165: Walking skeleton

Test cases are in `test.md`. In each phase, write its tests first and see them fail.

## Phase 0: Owner's yes

**Problem**: The scope and safety rules are proposals, and the owner wants to understand them before anything is built.
**Solution**: Walk through `spec.md` in plain words, one question at a time.

- [x] The owner has read "In plain words", the decisions and "Which requests are allowed", and said yes or changed them
- [x] The owner has said yes to a first commit (the repository has none, and a separate work folder needs one)

**Impact**: The build starts from rules the owner knows.

## Phase 1: Project setup

**Problem**: There is no code, and no command to check it.
**Solution**: Add the tools and the three commands.

- [x] Add `package.json` (private, Node 22.18 or later), the lock file and TypeScript settings for `server/`, `shared/` and `web/` (REQ-5)
- [x] Add `npm run typecheck`, `npm test` (Vitest), `npm run build` (Vite) and `npm run test:e2e` (Playwright) (REQ-5)
- [x] Make a sample project in `test/fixtures/sample-project/` with the tracks listed in `test.md`
- [x] Make small stand-in board scripts in `test/fixtures/scripts/`: good, failing, slow, not JSON, wrong shape

**Impact**: Every later phase has a way to prove itself.

## Phase 2: Read a project

**Problem**: The board script hides some types and reports zero tracks for a folder that does not exist.
**Solution**: Run it, check its output, and read the type here.

- [x] `server/config.ts`: read and check the settings; a clear message with an example when they are missing or wrong (REQ-6)
- [x] `server/projects/board.ts`: check the folders, run the script with fixed arguments and limits, check the output (REQ-1, REQ-6)
- [x] `server/projects/trackType.ts`: read `**Type**` from the lines before the first `## ` heading (REQ-2)
- [x] `server/projects/summary.ts`: open tracks, backlog count, counts by type (REQ-2)
- [x] Test that the sample project is byte for byte the same after a read (REQ-4)

**Impact**: One function call gives the right numbers or a clear reason why not.

## Phase 3: The guarded server

**Problem**: Any website open in the browser can try to send requests to a program on this computer.
**Solution**: Listen on 127.0.0.1 only and check every request before any route sees it.

- [x] `server/guard.ts`: Host, Origin, method, then key, as in `spec.md` (REQ-3)
- [x] `server/http.ts`: `/api/project` and the page files, with the answer headers from `spec.md` (REQ-2, REQ-3)
- [x] `server/main.ts`: make the key, listen on 127.0.0.1 at a free port, print the address, open the browser; `--no-open` skips that (REQ-3)
- [x] Still print the address when no browser can be opened

**Impact**: Data goes only to the page this program opened.

## Phase 4: The page

**Problem**: The numbers are not visible to a person.
**Solution**: One plain page.

- [x] Take the key from the address, keep it in session storage, remove it from the address bar (REQ-3)
- [x] Show project name, open total, backlog count, types and read time (REQ-2)
- [x] Show loading, no-key and error messages in plain words, with no numbers on an error (REQ-6)
- [x] `npm start` builds and runs; `npm run dev` rebuilds on change with the same server

**Impact**: The first criterion in `spec.md` can be seen.

## Phase 5: Prove it on the first product

**Problem**: A sample project is not the real one.
**Solution**: Run the real thing, only reading, and write down how to use it.

- [x] Several projects with a switch (REQ-7)
- [x] Ask the owner before creating `~/.config/lc-boardroom/config.json`, then create it
- [x] Run the checks by hand in `test.md` against the first product (REQ-1 to REQ-4)
- [x] List the four commands in `conductor/quality-gate.md` (REQ-5)
- [x] Write in `README.md` how to set up, start and stop it

**Impact**: The path from track files to page is proven on the real product.

## ✅ COMPLETE

## ⚠️ Gaps (review of 1c6d693, 2026-12-31)
- [x] An open page says when the tracks cannot be read any more, or the app has stopped
- [x] A tracks folder that cannot be opened is an error, never 0 open tracks
- [x] The stamp notices renamed folders and files dated in the future (also in track 6)
- [x] Never read outside the project through a link (also in track 4)
- [x] Two servers cannot start on one settings file; lock files are removed
- [x] An unreadable index.md is named
- [x] Tests for the content policy header and for the first two
- [x] Bring the spec up to date: automatic re-read, /api/stamp, several projects

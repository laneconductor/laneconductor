# Track AM-10176: Boardroom online 1: read a project from GitHub, with a public demo

## Phase 0: Try the Claude link

**Problem**: The buttons depend on things the docs do not say.
**Solution**: One read-only test from a phone, before anything is built on the link.

- [ ] The owner opens the test link on a phone, sends it and reports: was the message filled in or sent, the branch named,
      and whether a LaneConductor command was available (before and after adding the plugin on claude.ai)
- [ ] Write the answers into the spec and adjust REQ-4

## Phase 1: One source of files under the readers

**Problem**: The readers open folders on this computer.
**Solution**: A small file-source interface (read a text, list track folders, a stamp for changes); local is today's code.

- [ ] Move how `lc-board.mjs` turns files into `buildBoard` input into a function both sources use (REQ-1)
- [ ] The app's readers take a source instead of a folder path; the local source keeps the link and file checks (REQ-8)
- [ ] A GitHub source with an injected `fetch`: commit, root tree, `conductor` tree, changed files only (REQ-2)
- [ ] One test: the same project through both sources gives the same answer (REQ-1)

## Phase 2: The app in the browser

**Problem**: The page only talks to the local server.
**Solution**: An online build where the page's data comes from the in-browser readers.

- [ ] Online build beside the local one, without desk, meetings or settings routes (REQ-3)
- [ ] Choose a repository by `owner/name`, remembered in the browser; address in the page's link (REQ-1)
- [ ] Cache files by their hash; refresh on button and on return (REQ-2)
- [ ] The limits on the page, and plain messages for the failures (REQ-3, REQ-7)

## Phase 3: Buttons that open Claude

**Problem**: Online there is no Claude on this computer to run.
**Solution**: Fixed messages, a link and a copy button.

- [ ] Build the messages (meeting, next step, move) from fixed words and checked values only (REQ-4)
- [ ] The buttons in the room, on the next-step card and on the notes, with the trust line (REQ-4, REQ-5)

## Phase 4: The demo

**Problem**: A visitor without a project sees nothing.
**Solution**: An invented business bundled with the page and read by the same readers.

- [ ] Write `boardroom/demo/` (about eight tracks across the rooms, invented; days counted from today) (REQ-6)
- [ ] The demo source and its entry on the first page (REQ-6)

## Phase 5: Put it online, without sign-in

**Problem**: The demo is public only once it is hosted.
**Solution**: Static files on the existing `laneconductor-app` site, which `app.laneconductor.com` already points to. No
function, so nothing can run up costs.

- [ ] Point the `app` hosting target at the Boardroom: its folder, a strict content security policy, none of the old
      rewrites to a function
- [ ] Remove the old dashboard's deploy step from `scripts/deploy.sh`
- [ ] A deploy command scoped to this site; deploy after the owner's yes; check the custom domain answers
- [ ] Update `conductor/deployment-stack.md` and `boardroom/README.md`

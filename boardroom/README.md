# LC Boardroom

See how a business is doing, and decide what happens next. LaneConductor track files are the engine underneath.

Today it is one page with a switch between your projects. Its front is an office: above it the one thing to do next, on each
room how much there needs you, and the people in those rooms move. Push a room to go in: a meeting, what to do there and why,
and its board on the wall: a column for each lane of the project, a note for each track with its next step, the backlog folded,
and what is done. Move a note, by dragging it or with its Move button, and the page gives the command for Claude; the note moves
when the track's file has changed. Under the office are the whiteboard (the board's list), the calendar, the score, the meetings and the files.
The score board shows the metrics and
targets of the current goal from the project's `conductor/kpis.md` (a table, or a heading for each metric), and where they stand, from a "Now" column
(`27% on 2026-12-31, before 20% on 2026-12-12`) or a line `**Now**: ...`. You type in new numbers, copy a text for Claude, and Claude writes them there. Under Meetings is
what became of the decisions you approved, from the lanes of their tracks. Each metric with a number to
reach has three stars to win, one for each third of the way; a number nobody has counted starts at 0 and says so. Without that file the
page helps you start one with a single number. You can call a board
meeting, or meet in one room: Claude plays the experts, asks you questions and proposes decisions. The app only reads
your projects. What you approve in a meeting stays in sight beside the talk, and one button copies it as a request for Claude. Paste it
in Claude: it writes the decisions into the tracks, with a short mark beside each, and the page finds the marks and shows the track by
itself. The page looks every 3 seconds whether the project's files changed, and reads them again when they are quiet. "Open in Claude"
on a note (in the backlog: "Plan in Claude" and "Run in Claude") opens a terminal with Claude in the project and LaneConductor's command typed in. Press
Enter to start it, then watch, answer and allow things there; the Boardroom takes no part in it. "Copy" copies the command instead, for
when the link does nothing (Claude's command line sets it up the first time you use it). All of this needs the `laneconductor` plugin in Claude.
It all runs on your own computer; a meeting sends the project's goal, open tracks, earlier decisions and LaneConductor files to
Claude: `product.md`, `tech-stack.md`, `workflow.md`, `quality-gate.md`, `kpis.md`, `product-guidelines.md`, `design-language.md`,
`user-stories.md`, the files of the business areas (`marketing.md`, `sales.md`, `partnerships.md`, `customers.md`,
`money-and-legal.md`, `people.md`) and `deployment-stack.md`. So keep passwords and keys out of them. The page shows the same files.
Its open work is in the tracks of this repository (`conductor/tracks/*-boardroom-*`).

## Set up

You need Node 22.18 or later, Claude's command line (`claude`, signed in) for the meetings, and this repository. Run the commands below in its `boardroom` folder.

1. Run `npm install`.
2. Create `~/.config/lc-boardroom/config.json` with your own full paths:

```json
{
  "projects": [
    { "name": "My project", "path": "/path/to/a/project/with/conductor/tracks" }
  ],
  "boardScript": "/path/to/laneconductor/connector/bin/lc-board.mjs",
  "plugin": "/path/to/laneconductor/plugins/laneconductor"
}
```

`plugin` is the folder of LaneConductor's plugin, version 1.12.0 or later. Meetings and the copied texts go by its `/laneconductor:boardroom` command; without this
line everything but the meetings works.

This is for the whole app, and you can leave it out:

- `"model": "opus"`: the Claude model for the meetings.

The page can add a project whose folder is beside one you already have, and remove one from the list. Scores and meetings are
kept in `state.json`, next to the settings file.

A project can also have these two:

- `"goal": { "id": "Goal 0", "text": "Prove people will pay" }`: what the project is about now. Tracks whose `**Serves**`,
  `**Maps To**` or `**KPI Maps To**` line starts with the id come first.
  The score board takes the table under the `kpis.md` heading that starts with the id, or else the first table.
- `"rooms": { "12": "Customers" }`: the room of a track, by its number, when its type does not tell.

A track can be the next step when it waits and its `**Waiting Reason**` starts with the owner, for example "Owner: pick the
testers", or when it has an `**Owner Action**`.

## Use

`npm start` builds the page, starts the server and opens your browser. Press Ctrl+C to stop it. The page is at the same
place each time, and you can bookmark it; it works while the Boardroom runs.

The page needs a secret key, which the app makes up itself. There is a new one at every start, and the app never stores
it for the next. The browser that `npm start` opens gets it, so a bookmark in that browser works. Any other browser needs
the whole address that the terminal shows. The port is kept in `address.json`, next to the settings file. The browser is
opened through `open.html`, in the same folder; a browser that cannot read that folder (some snap installs) shows no
page, and then you open the address that the terminal shows.

## Online

The same office is a web page at [app.laneconductor.com](https://app.laneconductor.com). It reads a GitHub repository that
has LaneConductor tracks, straight from your browser: its files never pass through a server of ours, and nothing is
written. It shows what is in the default branch, and none of what is kept on your computer (meetings, the goal and rooms
from the settings). The talking happens in Claude: a button opens Claude on the web with the repository and a fixed
message, and offers the same message to copy. A demo with a made-up bakery needs no repository.

A public repository needs no sign-in. For a private one you sign in with GitHub, through a GitHub app that can only read,
and only the repositories you install it on. The sign-in stays in the browser tab and ends after 8 hours; what is read
with it is not written to your disk. Signed in, the page also shows the branches whose tracks wait to be merged.

`npm run dev:online` runs that page here (without sign-in), `npm run build:online` builds it into `dist-online/`, and
`npm run deploy:online` puts it online. Its hosting, with the rules for what the page may load and talk to, is the `app`
target of [../firebase.json](../firebase.json).

The one server part is [function/](function/): it trades the code GitHub gives at sign-in for a token, which takes the
app's secret. It stores nothing and logs nothing.

### Setting up the sign-in (once)

In this order, before the first deploy:

1. Register a GitHub app (<https://github.com/settings/apps/new>):
   - Homepage URL `https://app.laneconductor.com`, callback URL `https://app.laneconductor.com/` (with the closing `/`).
   - "Expire user authorization tokens" on.
   - "Request user authorization (OAuth) during installation" **off**, and Setup URL `https://app.laneconductor.com/?choose`.
   - "Enable Device Flow" off, and the webhook's "Active" off.
   - Repository permissions: Contents read-only (Metadata read-only comes with it), nothing else.
   - "Where can this GitHub App be installed?": "Only on this account" reaches that account's repositories only; "Any
     account" also an organisation's. Who may sign in is step 4 either way.
2. Put its client id and slug, which are public, in [function/app.json](function/app.json). While the client id is empty
   the page has no sign-in button.
3. Generate a client secret and give it to Secret Manager yourself, never to a file of the repository:
   `firebase functions:secrets:set BOARDROOM_GITHUB_CLIENT_SECRET --project laneconductor-site`
4. Say who may sign in, in `function/.env.laneconductor-site` of the checkout that deploys (not in the repository):
   `BOARDROOM_ALLOWED_IDS=` and GitHub's numeric account ids with commas between them (`gh api user --jq .id` gives
   yours).
5. Set a budget alert in Google Cloud Billing, and after the deploy install the app on the repositories you want to see.

## Work on it

`npm run dev` rebuilds the page when a file in `web/` changes; reload to see it. Restart it after a change in `server/`.

The checks are in [conductor/quality-gate.md](conductor/quality-gate.md).

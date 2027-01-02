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

On a track's card, and on the next step, **Read the plan** shows that track's plan, spec and tests, here and online. They are
shown as text: nothing in them runs, and their links are not clickable.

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
from the settings). The talking happens in Claude: a button copies a fixed message, to paste in Claude where the
repository is open with your plugins; nothing opens by itself. The demo (`?demo`) is this project's own repository. If
GitHub does not answer, a made-up bakery (`?demo=bakery`) stands in.

On a phone it can be installed like an app: "Install the app" where the browser offers it, and on an iPhone Safari's Share button,
then "Add to Home Screen". There is no service worker, so no old copy can stick.

When a newer build is online, an open page says so and offers a Reload button. It never reloads by itself.

Every page has a menu at the top, and sign-in. A person has active repositories only after signing in: each GitHub account
has its own list, kept on our side, so a phone and a computer show the same one. Signed in, the first page shows the active
ones and nothing else, and a drop-down at the top goes from one to another. "Manage repositories" (`/?manage`) removes
them, and under "My repositories" holds every other repository the GitHub app was installed on, each with "Make active".
Signing in lands on the active repositories, unless you signed in from a repository's page. Opening the page without a
repository in the address shows the active ones when there are any, and otherwise the last one you opened.

A public repository needs no sign-in. For a private one you sign in with GitHub, through a GitHub app that can only read,
and only the repositories you install it on. The sign-in stays in the browser tab and ends after 8 hours; what is read
with it is not written to your disk. Signed in, the page also shows the branches whose tracks wait to be merged.

What a visitor agrees to is at `/?terms` ([web/src/online/Terms.tsx](web/src/online/Terms.tsx)). It says what the code does,
so change both together.

`npm run dev:online` runs that page here (without sign-in), `npm run build:online` builds it into `dist-online/`, and
`npm run deploy:online` puts it online. Its hosting, with the rules for what the page may load and talk to, is the `app`
target of [../firebase.json](../firebase.json).

The server part is [function/](function/), two small functions. One trades the code GitHub gives at sign-in for a
token, which takes the app's secret. The other keeps the active repositories: it asks GitHub whose token it was given, and keeps
the names of the account's repositories in one Postgres table ([function/schema.sql](function/schema.sql)), and nothing
else. Only that function has the database's address. Neither keeps the token. For each answer it writes one log line
with what happened and why, and never a code, a token, an account, a repository or a file
([function/log.js](function/log.js)).

### Setting up the sign-in (once)

Before the first deploy, signed in to `firebase`, run from `boardroom/`:

    node scripts/register-github-app.ts

It opens a page on your computer with one button. GitHub then shows the new app's name, which you confirm. GitHub makes
the client secret, and it goes straight into Secret Manager: it is not shown and not written to a file. The script also
fills [function/app.json](function/app.json) with the app's client id and slug, which are public, and starts the sign-in
list with your account in `function/.env.laneconductor-site` (not in the repository; the checkout that deploys needs it).
The app is public, so you can also install it on an organisation's repositories; who may sign in is the list.

Also once, before the first deploy that keeps that list on the server, make a Postgres database (ours is a project at
[Neon](https://neon.com), in the United States), run [function/schema.sql](function/schema.sql) on it, and put its
connection string into the secret the function reads:

    firebase functions:secrets:set BOARDROOM_DATABASE_URL --project laneconductor-site

It asks for the string, which is not written to a file.

Then:

- On the app's settings page check: "Expire user authorization tokens" on, "Enable Device Flow" off, the webhook's
  "Active" off. The first one is why a sign-in ends after 8 hours, so check it before deploying.
- Set a budget alert in Google Cloud Billing, and after the deploy install the app on the repositories you want to see.

To let someone else sign in, add their numeric GitHub account id to `BOARDROOM_ALLOWED_IDS`, with commas between ids
(`gh api user --jq .id` gives yours).

## Work on it

`npm run dev` rebuilds the page when a file in `web/` changes; reload to see it. Restart it after a change in `server/`.

`npm run emulators` runs the online page's two functions and its hosting on this computer with Firebase's emulators,
under the made-up project `demo-boardroom`, with a stand-in for GitHub
([scripts/stand-in-github.ts](scripts/stand-in-github.ts)) and a Postgres database of this computer,
`boardroom_test`, which it makes if needed; `BOARDROOM_TEST_DATABASE_URL` names another one, ending in `_test`. Nothing
real can be reached, and Ctrl+C stops them.
`npm run test:emulators` runs the functions' tests against them, and empties that table first. Both need Java, the
`firebase` command line tool and a Postgres server on this computer. Their
ports are in [firebase.emulators.json](firebase.emulators.json). Signing in from the page itself does not work there:
GitHub sends people back to the real address only.

The checks are in [conductor/quality-gate.md](conductor/quality-gate.md).

# Spec: Boardroom online 1: read a project from GitHub, with a public demo

## Problem Statement

The Boardroom reads project folders on one computer, so it cannot be used from a phone or by somebody who has not
installed it.

Wanted (owner, 2027-01-01): the app reads a project from its GitHub repository, read only, and shows a made-up project as
a public demo. No login. Sign-in and private repositories are AM-10177.

## Decisions (2027-01-01)

- **The conversation happens in Claude** (owner). The online app has the screens and buttons. It has no chat and no API
  key. A button opens Claude with a ready message; the person reads it and sends it. The local app keeps its own
  meetings.
- **The address is `app.laneconductor.com`** (owner: whatever is easiest to set up). Its CNAME already points to the
  Firebase site `laneconductor-app`, which serves nothing today ("Site Not Found", observed 2027-01-01). The Boardroom
  takes that site over from the old dashboard.
- **The browser reads GitHub itself.** No server takes part, so a visit costs nothing and no repository content passes
  through us. Observed by request on 2027-01-01, not documented by GitHub: `api.github.com` (also with an
  `Authorization` header) and `raw.githubusercontent.com` allow requests from other pages.
- **One app, two sources of files.** The same readers work from a folder (local) or from GitHub (online). The board data
  comes from the connector's `buildBoard`, bundled into the page (its only Node import is the hashing in `blob.mjs`).
- **No text from a repository goes into the message for Claude.** Only fixed words, a room from the app's list, a lane
  name that passes the existing check, a track number and a checked `owner/name`. Claude reads the files itself.

Weighed and not taken: a server that fetches the repository and runs today's readers (less code to change, but every
visit costs money and private files pass through it); a board snapshot committed by the repository (needs a step in
every project and goes stale).

## Decisions (2027-01-02, owner, by voice)

- **The home page is the demo, and the demo is this project's own repository** (changes REQ-6): it shows how the office
  works on a real project, and "Try it with your project" leads to the sign-in, the repository field and how to start.
  The made-up bakery stays at `?demo=bakery` for when GitHub does not answer. A first visit therefore reads a whole
  repository from GitHub, within the visitor's 60 requests an hour.
- **The page says what a repository still lacks** and what to do about it, from its file structure (REQ-9, REQ-10).

## Requirements

- REQ-1: The person types `owner/name` of a public repository and sees its rooms, next step, boards, dates, KPIs and
  files, as the local app shows them for the same files.
- REQ-2: Loading or refreshing a project makes at most 5 requests to `api.github.com` (60 an hour are allowed without
  login). File contents come from `raw.githubusercontent.com` at one commit, and only those that changed since the last
  load. Refresh is on a button and on returning to the page, never on a timer.
- REQ-3: The page says what it cannot show: only what is pushed to the default branch, no meetings of its own, no
  settings from the computer (goal, room choices), and the boardroom list only when the repository commits it.
- REQ-4: Buttons for a room meeting, the next step and a move copy their message to the clipboard; they open nothing
  (decision of 2027-01-02, below). The message follows the decision above, stays under 2,000 characters, and works
  without the LaneConductor plugin (it names the files to read and says to ask before writing).
- REQ-5: Beside the buttons: Claude will read this repository's files, so do this only for a repository you trust.
- REQ-6: A public demo shows this project's own repository, also as the first page. Its buttons copy their message
  like any other, open nothing, and it is not remembered.
- REQ-7: A repository without `conductor/tracks`, not found, or over the request limit gives a plain message.
- REQ-8: The local app behaves as before; its unit and browser tests stay green.
- REQ-9: A repository without `conductor` shows how to install LaneConductor and set it up in Claude Code on the
  computer; one with `conductor` and no committed tracks says to commit them. A plugin installed on a computer does not
  reach Claude's web sessions, so these two screens do not send the person there.
- REQ-10: A repository with tracks but no goal or no board list names what is missing, each with a fixed request for
  Claude that says the file has to be committed to show here, and asks first when the repository is public.

## Out of scope

Sign-in, private repositories, the list of changes waiting to be merged (AM-10177). Writing to a repository from the app.
The local app's desk: meetings, decisions to approve, the owner's profile, adding and removing projects.

## Decisions (2027-01-02, owner)

- **The buttons copy; they no longer open Claude** (replaces the link of 2027-01-01). A Claude opened from a link has
  none of the owner's plugins, and the message spread over the page looked like something to copy by hand. The owner
  pastes in a Claude session of their own, where the repository is open.

## The Claude link: what a test showed (2027-01-02, run by the owner on this repository)

- The link opened a Claude Code session on this repository; Claude read `conductor/workflow.json` and changed nothing.
- The session worked on its own branch, named `claude/<words>-<code>`.
- The `laneconductor` skill was available. This repository commits that skill in `.claude/skills/`, so the test does not
  show what a repository without it gets.

Still not known: whether the link sends the message or only fills it in; how long it may be; whether the plugin's
commands work in a repository that does not carry the skill (Anthropic's docs say a plugin added on claude.ai is
available in cloud sessions, and plugins installed on a computer are not; adding this marketplace there is not tested).
Building does not wait for these: the message works without the plugin (REQ-4).

## Risks

- A stranger's public repository is data we did not write: it is shown as text only, never as HTML or as a live link of
  another scheme than `https`.
- A large project means many small file downloads on the first visit (this repository has over 300 tracks).
- `scripts/deploy.sh prod` deploys the old dashboard to the same site, so it would replace the Boardroom until that step
  is removed.

## Acceptance criteria

- [ ] On a phone, `app.laneconductor.com` shows this project's office, its rooms and a board, and the way to one's own
- [ ] Typing a public repository shows its tracks in the same rooms and lanes as the local app
- [ ] A room's button puts its message in the clipboard, ready to paste in Claude
- [ ] The local app is unchanged

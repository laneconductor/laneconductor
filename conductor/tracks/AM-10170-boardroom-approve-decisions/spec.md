# Spec: Approve decisions into tracks

## What holds now (2026-12-31)
Where an older part below says something else, this holds.
- The app never writes to a project. Approve only marks a decision; "Copy all we agreed, for Claude" gives the text, and Claude in the project's folder writes it into tracks.
- Since track 8 a direction for a whole area can stand in the file of that area; work stands in a track.
- A decision is found by its mark. The track it names wins; else a track with the mark in index, spec or plan; else the newest. A wrong place is put right at the next look.
- "Push back" first looks whether Claude has written the decision. When one was taken back and Claude wrote it all the same, the page says in which track, with a text to have it taken out.
- A declined decision is crossed out, with only "Change my mind" (owner, 2026-12-31).
- A decision can go against earlier approved ones; Claude names them by their short id. The page warns before the owner approves. Once approved, the earlier one no longer holds: it is crossed out, not counted, and not copied. This is worked out from the later decision, so taking that one back brings the earlier one back.
- Of two approved decisions that contradict each other, the one approved last holds. "Go back to this one" turns it round.
- One that no longer holds and still stands in a track is listed, in the meeting and in the office, with a text for Claude: write there that it no longer holds, and remove its mark. When the mark is gone, it is off the list; when the decision holds again, it has to be written again.
- An old meeting stays as long as one of its decisions is not settled, and never without the one that its decisions replace or are replaced by.
- Plan is offered in a meeting only where the office offers it. Every decision is one line in the copied text.
- Two open pages see each other's answers.
- REQ-2, REQ-3 and REQ-4 and the part about planning from the page describe the first way, which is gone: the owner starts the work in Claude.

Notes from the design talk (owner's go, 2026-12-30).

## Requirements
- REQ-1: The owner approves each decision, or pushes back (2027-01-01, before: "Not now"). Pushing back asks why, takes the decision off the list and puts it into the talk with the reason; while the meeting is open the team answers. Or removes it (2027-01-01): no reason asked, nothing in the talk, the team does not answer or propose it again, and "Put back" undoes it. Nothing starts without that click.
- REQ-2: An approved decision becomes a track, or updates one that already fits. The server runs Claude's command line in the
  project's folder with `/laneconductor:new`.
- REQ-3: The owner can also start the work: `/laneconductor:plan` or `/laneconductor:implement`.
- REQ-4: When a command stops to ask something, the app shows that question to the owner.

## Decisions
- 2026-12-30: Use Claude's command line, not `lc`, which LaneConductor's own documents call deprecated.
- 2026-12-30: This track comes right after the meeting (AM-10168), because it is where the app starts to move the work forward.
- The server keeps a fixed set of actions. The text of a decision is passed as data, never as a command.

## Open
- Running these commands from a server has not been tried yet.
- This is the first part of the app that writes to a project. The read-only rule for version 1 ends here, on the owner's click.

## Planning from the page (owner's yes, 2026-12-30)
- The server runs `/laneconductor:plan N` with Claude's command line in the project's folder, one track at a time per project.
- Claude may read the project (not `.env`, token files or test accounts) and write only in the track's folder. No terminal, no
  network, no connectors, none of the owner's settings. Checked with real Claude: all other writes were refused.
- So it cannot commit: the owner sees the plan as uncommitted files in Git.
- A question comes back with the result. The owner's answer goes into conversation.md through the connector, and the command runs
  again. LaneConductor's files hold the talk, not the Boardroom.
- Only tracks in the backlog or plan lane can be planned, so a click never moves work back.

## Running from the page (owner's choice, 2026-12-30)

A planned code track gets "Run in Claude", a `claude-cli://open` link with the project folder and `/laneconductor:implement N`, and "Copy". The owner starts it, watches it and answers in Claude, under Claude's own permission questions. The Boardroom does not show its progress.

- Shown when: type dev, an open step in plan.md, not running, not waiting.
- Not chosen: the server builds the track itself in a fenced copy (bubblewrap) and shows the changes. It worked in tests, but it is far more code, and the owner prefers to see the work in Claude.

Later the same night the owner chose the same for Plan. "Planning from the page" above no longer holds: that code is removed (last in commit 6958da7).

## Decisions in a meeting (owner, 2026-12-31)

They were below the talk, where the owner lost them. Now they stay in sight: a panel beside the talk from 1024 pixels wide, else a button that opens a pop-up. "Copy all we agreed" takes only approved decisions, with reason and track, and asks Claude for an order first and to build nothing yet.

## The app only reads (owner, 2026-12-31)

"The app is read only and all writes happen through the clipboard and we refresh when Claude finishes the update."

- Approve only notes the answer, and can be taken back until it is written. The server's call to LaneConductor's connector is removed (last in commit 1f96757).
- The copied request names each decision with "Boardroom decision" and 8 letters of its id. The server looks for these words in the tracks' text files; that is how it knows the track.
- `GET /api/stamp` gives the number and newest time of the project's text files. The page asks every 3 seconds while it is visible, and reads again when the stamp changed and stayed the same for one look.
- What the owner types in the app (numbers, meetings) stays in the app's own notes, not in the project.

## What became of them (owner, 2026-12-31)
The office shows the approved decisions by track, with how far the track is: not started (backlog, or planning not running), in progress, stuck (waiting or
failed, with the reason the track gives), done. It comes from the tracks; nothing new is stored. The next meeting gets the same list and starts from it.
The talk of a meeting stays private in the app. Only the track tells how far a decision is: one decision in a large track can be done before the track is.

## Closed 2027-01-02: left out

- The local app still has links that open Claude, against the later decision to copy.
- Online there is no approving or pushing back.
- No review after the second round of fixes.

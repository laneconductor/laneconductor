---
description: Explain where an agent run's time and tokens went for one track, or give a project summary of the tracks already explained (the argument statistics), like an SQL EXPLAIN
argument-hint: "[track number | statistics]"
---
Explain: `$ARGUMENTS`. This command ships in the laneconductor-board add-on as `/laneconductor-board:explain`; here it only checks for that add-on. Run no script, build nothing by hand and publish nothing.

1. If `/laneconductor-board:explain` is among the commands or skills this session lists, the add-on is installed: tell me in one line to type `/laneconductor-board:explain $ARGUMENTS` instead, and stop.

2. Otherwise run `claude plugin list` once (read only, as a command of its own). If it lists `laneconductor-board`, that version is older than 1.11.0, which brought the command: say so in one sentence, and that the steps for a newer version are on its own page, <https://github.com/laneconductor/laneconductor>. Show no command and change nothing.

3. If it is not installed, say so in one sentence, with what it installs and where it comes from, as the two notes below say. Show no command and install nothing: I install it myself from there.

It installs a script (a Node.js program, no packages) and its page on your computer, from the owner's marketplace (`laneconductor/laneconductor`), not from Anthropic's directory.

`laneconductor-board` is a separate plugin from the LaneConductor marketplace that adds a script (a Node.js program, no packages) and its page; its own page has the install steps: <https://github.com/laneconductor/laneconductor>.

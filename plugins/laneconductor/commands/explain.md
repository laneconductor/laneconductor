---
description: Explain where an agent run's time and tokens went for one track, or give a project summary of the tracks already explained (the argument statistics), like an SQL EXPLAIN
argument-hint: "[track number | statistics]"
---
Explain: `$ARGUMENTS`. This command ships in the laneconductor-board add-on as `/laneconductor-board:explain`; here it only checks for that add-on. Run no script, build nothing by hand and publish nothing.

1. If `/laneconductor-board:explain` is among the commands or skills this session lists, the add-on is installed: tell me in one line to type `/laneconductor-board:explain $ARGUMENTS` instead, and stop.

2. Otherwise run `claude plugin list` once (read only, as a command of its own). If it lists `laneconductor-board`, that version is older than 1.11.0, which brought the command: say so and show me these as written (I run them, never you), then `/reload-plugins`:

```bash
claude plugin marketplace update laneconductor
```

```bash
claude plugin update laneconductor-board@laneconductor
```

3. If it is not installed, say so in one sentence and show me these as written (I run them; never run an install command yourself). It installs a script (a Node.js program, no packages) and its page on your computer, from the owner's marketplace (`laneconductor/laneconductor`), not from Anthropic's directory.

```bash
claude plugin marketplace add laneconductor/laneconductor
```

```bash
claude plugin install laneconductor-board@laneconductor
```

Then run `/reload-plugins` in the session. Inside a session you can type `/plugin marketplace add laneconductor/laneconductor` and `/plugin install laneconductor-board@laneconductor` instead (that opens the plugin's details for review).

# LaneConductor Deploy

LaneConductor Deploy adds the deploy command to a LaneConductor project, whose plans are plain files in git (one folder per track
under `conductor/tracks/`). It sets up, runs, checks and rolls back a deployment, and keeps a record of each run in git.

Version 0.1.0. It is distributed from the marketplace `laneconductor/laneconductor`. It is Markdown only: no script, hook, MCP server
or package file, and it sends nothing anywhere. It has no dependency on the base plugin `laneconductor` or on the add-ons.

## What is in it

- the command `/laneconductor-deploy:deploy`: with no argument it runs the deployment; `setup` writes the deploy configuration,
  `status` compares the local, recorded and live versions, `history` lists the versions deployed and `rollback` goes back to one you
  choose. It runs only because you named it, shows each deploy command first and runs nothing until you say yes.
- the deploy guides it follows, `skills/laneconductor/deploy/deploy.md` and `setup-deploy.md`; the command carries their text, so
  nothing is read from the plugin's install folder.

Before version 1.10.0 of the base plugin this command was `/laneconductor:deploy`; it moved here so the base stays small.

## Install

```bash
claude plugin marketplace add laneconductor/laneconductor
```

```bash
claude plugin install laneconductor-deploy@laneconductor
```

Then run `/reload-plugins` in the session. Inside a session you can type `/plugin marketplace add laneconductor/laneconductor` and `/plugin install laneconductor-deploy@laneconductor` instead (that opens the plugin's details for review).

Add `--scope local` to install it for one project only, or `--scope user` for all. Update with
`claude plugin marketplace update laneconductor`, then `claude plugin update laneconductor-deploy@laneconductor`.

## What it reads and writes

The command asks Claude to read your deploy configuration and the deploy records under `conductor/`, and to run the deploy commands
you configured, under your normal Claude Code permission prompts. It never stores a secret, and it never deploys or rolls back
without your yes. Privacy policy: https://github.com/laneconductor/laneconductor/blob/main/docs/privacy.md

## License and support

Elastic License 2.0; see [LICENSE](LICENSE). Questions and bugs: https://github.com/laneconductor/laneconductor/issues

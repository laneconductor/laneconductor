# suggest-skills: recommend the right skill at the right moment

`suggest-skills` is the second opinion about skills. A skill is a set of instructions Claude loads when the work calls for it, and Claude
only sees the skills that are installed, so it cannot tell you about one that is missing. LaneConductor knows the lanes, so it
can: it names a skill that fits this lane, this kind of track and this stack, and says why and where it comes from. It is not an
installer and not a registry: the catalog below is small, dated and checked. This plugin installs nothing; the person installs a
skill themselves, from the source it names.

## When to use it

- The person types `/laneconductor:suggest-skills`, or asks "which skills would help here", "is there a skill for this", "what should I
  install".
- At the start of a lane (plan, brainstorm, implement, review, quality gate, merge) and before a deploy: each lane guide carries
  the entries that fit it ("Offer a missing skill").
- When the situation matches: a failing test or a bug track (a debugging skill), a review comment to answer, a plan that is
  stuck, a UI, a track that needs an isolated checkout, a request to deploy.
- When a track whose `**Type**` is `marketing`, `sales` or `support` is created, planned or implemented.
- At the end of new-project: a starter set of at most four (see below).
- In `next`: one line, as a tip.

The arguments (all optional):

- nothing: what fits the work in front of you now (the lane and Type of the track in focus, or the project's stack when there is
  none), only what is missing.
- `all`: the whole catalog, grouped by lane, with what is installed marked.
- `dry-run`: the same as nothing, but a rehearsal: print the offer and change nothing, ask nothing and write
  nothing (no declined entry). Use it to see what would be offered.
- a lane name (`plan`, `implement`, `review`, `quality-gate`, `merge`, `deploy`): what fits that lane.

## How it works

1. **Detect what is installed.** See rule 1 below. One look, not a hunt.
2. **Read the stack.** Read `conductor/tech-stack.md` (when it exists) and look for the marker files named under "Stack tags"
   (`firebase.json`, a Vite config, `wrangler.toml` and the like). Read the track's `index.md` for its `**Type**` (`dev` when it has
   none) and its lane, and for a UI track also the plan (screens or pages).
3. **Compare with the catalog** for the lane, the Type and the stack: keep the entries that fit and whose skills are not all
   installed. Read the declined list first (`skills.declined` in `.laneconductor.json` and the
   older `.git/skill-advisor-declined.txt`, each with the Read tool, if present): leave out those entries and any you already offered in this session.
4. **Offer at most two**, with the reason and the source, as the rules say. When nothing is missing, say nothing (for the command
   itself: say in one line that nothing is missing).

### The current track

<!-- generated: current track -->

<!-- generated: skill offer rules -->

## After the person says yes

Say plainly that nothing has been installed yet, and that they install it themselves from the source you named. When they come back,
check that it loaded (the skill is in the skills list, or `claude plugin list` shows the plugin) and say so; if it did not load, say
that, and never retry on your own. Then start the step again from the top, now with the skill present.

## The starter set

At the end of new-project, offer three or four from the catalog that fit the project's stack and Type, none already
installed: the core process skills, a design skill when the project has a UI, the stack's pack. Offer them once, each with a one-line
reason and where it comes from. The person installs them themselves, now or later; on "later" nothing is recorded and each
one is offered again at its own moment. The text is in `ops/new-project.md`.

## The add-ons are entries like any other

`laneconductor-parallel` and `laneconductor-board` are in the catalog with the same fields and the same offer pattern as the
rest: when the person asks for parallel work, worktrees or a board, offer the add-on the way any entry is offered.

## The catalog

Entries are public sources only; each was checked to exist and to hold the skills it names on the date shown. A skill listed under an
older name still counts as installed. A catalog goes stale, so when the person finds that a source has moved, say so and name the
fallback below rather than guessing another source.

<!-- generated: skill catalog -->

## Rules

- A second opinion, never an order: every offer says why, and the work goes on whatever the answer.
- Never install anything and show no install command: name the skill and where it comes from.
- Nothing private in an offer: only the catalog's public sources.

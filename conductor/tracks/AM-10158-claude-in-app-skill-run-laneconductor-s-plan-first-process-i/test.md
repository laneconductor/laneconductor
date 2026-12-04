# Tests: Track AM-10158 - Claude in-app skill: run LaneConductor's plan-first process inside a Claude app Project

## Test Commands

```bash
node scripts/build-app-skill.mjs --check
```

```bash
node --test conductor/tests/app-skill-build.test.mjs conductor/tests/app-skill-board.test.mjs conductor/tests/app-skill-export.test.mjs
```

```bash
python3 -I plugins/laneconductor-app/skills/laneconductor-app/scripts/export_conductor.py conductor/tests/fixtures/app-skill/project.json "$(mktemp -d)/out.zip"
```

## Test Cases

### Phase 1: Spike (owner, in the app)
- [ ] TC-1: The spike skill quotes the first line of its bundled reference file - expected: the exact line.
- [ ] TC-2: The spike publishes `LaneConductor spike` with the page and `project.json` - expected: the artifact opens and shows the JSON value.
- [ ] TC-3: The spike's script writes a ZIP - expected: a download link; the ZIP opens on the computer.
- [ ] TC-4: A second fresh chat finds the artifact by title, reads `project.json` and changes one value - expected: the new value and `rev` + 1 in the live file, nothing else changed.
- [ ] TC-5: The upload with a 200-character description - expected: accepted (else note the limit seen).

### Phase 2: Package and build
- [ ] TC-6: `build-app-skill.mjs` writes `dist/laneconductor-app.zip` - expected: every entry under `laneconductor-app/`, `SKILL.md` at `laneconductor-app/SKILL.md`.
- [ ] TC-7: Frontmatter - expected: `name` equals the folder name, lowercase, at most 64 characters; `description` at most 200 characters.
- [ ] TC-8: Size - expected: text files in the package total at most 150 KiB; the test prints the total.
- [ ] TC-9: Drift - expected: `--check` passes after a build and fails after one character is changed in a copied reference or in the source section.
- [ ] TC-10: Content - expected: no `~/.claude/plugins` path; `/laneconductor:` appears only in the hand-off section.
- [ ] TC-11: Marketplace - expected: `.claude-plugin/marketplace.json` lists `laneconductor-app` with source `./plugins/laneconductor-app`; `claude plugin validate plugins/laneconductor-app` passes.
- [ ] TC-12: The base plugin's size is unchanged by this track (compare with the AM-10148 budget test).

### Phase 3: The skill text
- [ ] TC-13: SKILL.md names the exact artifact title pattern, the `project.json` format with `rev`, the re-read before every publish, the read-back path check and UTC timestamps - expected: each present (a text check in the build test).
- [ ] TC-14: The project-instructions template has the pointer to the artifact and no copy of the conductor files - expected: present and absent.

### Phase 4: The board page
- [ ] TC-15: `parseProject` on the fixture (three tracks in plan, implement and backlog, one with no Progress) - expected: three cards in the right lanes, progress 0 where missing, documents per track.
- [ ] TC-16: `parseProject` on a `project.json` with no `workflow.json` - expected: the standard lanes.
- [ ] TC-17: `parseProject` on a broken `index.md` (no Lane) - expected: the card in backlog with a warning, no exception.
- [ ] TC-18: The page in a browser with the fixture, light and dark, at 375 px - expected: lanes render, no horizontal scroll (Playwright or a manual screenshot recorded in `history.md`).

### Phase 5: Hand-off
- [ ] TC-19: `export_conductor.py` on the fixture - expected: a ZIP whose entries equal the `files` keys, contents byte for byte.
- [ ] TC-20: A key with `..` or outside `conductor/` - expected: exit code 1 and a message naming the key; no ZIP written.
- [ ] TC-21: The exported tree in a temp git repository - expected: the board script (`lc-board.mjs --repo <tmp> --site <tmp2> --json`) exits 0 and lists the three tracks.
- [ ] TC-22: The same tree - expected: the parallel add-on's `list_tracks` (or its library function) returns the three tracks with their lanes.

### Phase 7: Live check (owner)
- [ ] TC-23: Each acceptance criterion in `spec.md`, run in the app and in Claude Code - expected: as written there; results in `history.md`.

## Acceptance Criteria
- [ ] All unit tests pass
- [ ] No regressions in related features (the base plugin's build and its drift check still pass)

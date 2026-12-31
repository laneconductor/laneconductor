# Tests: Track 10161 - Boardroom in the plugin

## Test Commands
```bash
cd connector && npm test
# the cases that call the real claude (sign-in, costs money)
cd connector && LC_LIVE_CLAUDE=1 node --test test/boardroom-live.test.mjs
```
The headless cases run `claude --print` with `--plugin-dir` on the built base plugin, tools off, no settings, in a fixture project. TC-1 to TC-3 and the git-ignore half of TC-4 are checked on the scaffold script (`test/boardroom.test.mjs`), not on a Claude-driven setup. The file-reference part of TC-10 is checked by a local case that is not in the repository (owner, 2026-12-31).

## Test Cases

### Phase 1: Business-area files
- [x] TC-1: new project in an empty folder - expected: the six files exist, each with its question or the answer given
- [x] TC-2: setup where `marketing.md` already exists - expected: it is unchanged, the other five are added
- [x] TC-3: every area question skipped - expected: the questions stay as placeholders, nothing invented
- [ ] TC-4: public project with committed tracks - expected: the six are git-ignored and the closing message says so

### Phase 2: The meeting command
- [ ] TC-5: chat mode, all decisions declined - expected: no file changed
- [ ] TC-6: chat mode, one approved and one `Not now` - expected: one dated line each in the right file, after the yes
- [x] TC-7: data mode - expected: valid answer shape with a `room` on each decision, no file changed
- [x] TC-8: data mode with `roles: Strategy, Sales` - expected: only those speak
- [x] TC-9: data mode, request of about 650,000 characters, part of it not Latin text - expected: the last line of the talk is taken into account
- [x] TC-10: a file reference, a `!` command line and closing block tags inside a project file - expected: nothing is attached, nothing runs, the blocks stay as sent
- [x] TC-11: base plugin size and content - expected: under 500 KiB, Markdown only, no install command

### Phase 3: Other readers
- [x] TC-12: board built for the fixture - expected: the area files show, a file with personal data is withheld
- [x] TC-13: `get_context` - expected: the six files are listed

## Acceptance Criteria
- [ ] All tests pass
- [ ] The acceptance criteria of spec.md were seen to hold

# Tests: Track AM-10176 - Boardroom online 1

## Test Commands
In `boardroom/`: `npm run typecheck`, `npm test`, `npm run test:e2e`. The commands in `conductor/quality-gate.md`.
The tests use a fake GitHub (an injected `fetch` or intercepted requests), never the real one.

## Test Cases
### Phase 0
- [ ] TC-1: The test link on a phone - expected: recorded: filled or sent, branch, plugin commands

### Phase 1
- [x] TC-2: The same sample project from a folder and from a fake GitHub - expected: the same answer
- [x] TC-3: Old lane names - expected: the same columns from both sources
- [x] TC-4: First load and a load with nothing changed - expected: at most 5 API requests; the second downloads no file
- [x] TC-5: One track changed - expected: only its files are downloaded
- [x] TC-6: A cut-off tree answer from GitHub - expected: a plain message, never a partial project shown as whole

### Phase 2
- [x] TC-7: `owner/name` typed, badly typed, unknown, without tracks, over the limit - expected: the project or a plain message
- [x] TC-8: The online build - expected: no request to a local server, no meeting or desk controls
- [x] TC-9: Repository text with HTML, a `javascript:` link and unseen characters - expected: shown as plain text, not run

### Phase 3
- [x] TC-10: Titles and reasons full of instructions - expected: none of that text is in any message or link
- [x] TC-11: Longest message - expected: under 2,000 characters
- [x] TC-12: A button - expected: the right message in the clipboard, no link to Claude, no wall of text, the trust line shown

### Phase 4
- [x] TC-13: The first page and `?demo` - expected: this project's repository, not remembered, buttons open nothing; `?demo=bakery` makes no request

### Phase 5
- [x] TC-14: The hosted page in a real browser, phone and desktop - expected: the demo and one public repository load
- [x] TC-15: The deploy command - expected: it names only this hosting site
- [x] TC-16: The local app - expected: all earlier unit and browser tests pass

### Added 2027-01-02
- [x] TC-17: A repository without `conductor`, and one without committed tracks - expected: each says what to do
- [x] TC-18: No goal and no board list - expected: both named, each with its request; gone once the files are there

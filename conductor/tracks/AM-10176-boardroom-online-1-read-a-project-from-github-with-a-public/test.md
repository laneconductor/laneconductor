# Tests: Track AM-10176 - Boardroom online 1

## Test Commands
In `boardroom/`: `npm run typecheck`, `npm test`, `npm run test:e2e`. The commands in `conductor/quality-gate.md`.
The tests use a fake GitHub (an injected `fetch` or intercepted requests), never the real one.

## Test Cases
### Phase 0
- [ ] TC-1: The test link on a phone - expected: recorded: filled or sent, branch, plugin commands

### Phase 1
- [ ] TC-2: The same sample project from a folder and from a fake GitHub - expected: the same answer
- [ ] TC-3: Old lane names - expected: the same columns from both sources
- [ ] TC-4: First load and a load with nothing changed - expected: at most 5 API requests; the second downloads no file
- [ ] TC-5: One track changed - expected: only its files are downloaded
- [ ] TC-6: A cut-off tree answer from GitHub - expected: a plain message, never a partial project shown as whole

### Phase 2
- [ ] TC-7: `owner/name` typed, badly typed, unknown, without tracks, over the limit - expected: the project or a plain message
- [ ] TC-8: The online build - expected: no request to a local server, no meeting or desk controls
- [ ] TC-9: Repository text with HTML, a `javascript:` link and unseen characters - expected: shown as plain text, not run

### Phase 3
- [ ] TC-10: Titles and reasons full of instructions - expected: none of that text is in any message or link
- [ ] TC-11: Longest message - expected: under 2,000 characters
- [ ] TC-12: A button - expected: the right repository and message in the link, the same text copied, the trust line shown

### Phase 4
- [ ] TC-13: The demo - expected: rooms, a next step and boards; no request leaves the page; buttons open nothing

### Phase 5
- [ ] TC-14: The hosted page in a real browser, phone and desktop - expected: the demo and one public repository load
- [ ] TC-15: The deploy command - expected: it names only this hosting site
- [ ] TC-16: The local app - expected: all earlier unit and browser tests pass

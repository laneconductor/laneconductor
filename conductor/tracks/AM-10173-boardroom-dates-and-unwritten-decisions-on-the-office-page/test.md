# Tests: Track 10173

## Test Commands
```bash
npm run typecheck && npm test && npm run test:e2e
```

## Test Cases
- [x] TC-1: every kind of day is read; what is no day is left out (steps.test.ts)
- [x] TC-2: a close or past day comes first, unless another track has to come before it (steps.test.ts)
- [x] TC-3: the list, its order, "late", "tomorrow" and "Later" in a real browser (page.spec.ts)
- [x] TC-4: unwritten decisions near the top, copied there, gone once written (page.spec.ts)
- [x] TC-5: by hand: real Claude wrote two dated decisions where the page reads them, and asked for the day of a third that said "next week"
- [x] TC-6: the request with and without the mail (desk.test.ts, page.spec.ts)
- [ ] TC-7: by hand: pasted into a Claude that has a mail tool

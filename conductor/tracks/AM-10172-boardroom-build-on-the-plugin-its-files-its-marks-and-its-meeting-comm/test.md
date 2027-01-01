# Tests: Track 10172

## Test Commands
```bash
npm run typecheck && npm test && npm run test:e2e
```

## Test Cases
- [x] TC-1: 15 files are read, a missing one is named (desk.test.ts)
- [x] TC-2: a mark in sales.md is found, one in a "Not now:" line is not (desk.test.ts, page.spec.ts)
- [x] TC-3: `**Room**` wins (steps.test.ts)
- [x] TC-4: the form of the request, with and without the plugin; a plugin without the command (desk.test.ts)
- [x] TC-5: project text goes to Claude as plain text, and comes back as it was (desk.test.ts)
- [x] TC-7: an area file of 81 lines is named as too long, one of 80 is not; an old line is taken out of a file (desk.test.ts)
- [x] TC-6: a real meeting with the built command, on a throwaway project
- [x] TC-8: a real meeting with the released command (its files are identical to the branch copy of TC-6, so the planted reference was not tried again)

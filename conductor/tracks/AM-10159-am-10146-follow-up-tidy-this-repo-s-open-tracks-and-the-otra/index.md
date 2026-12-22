# Track AM-10159: AM-10146 follow-up: tidy this repo's open tracks and the otralingo AM-1259 pilot

**Lane**: plan
**Lane Status**: queue
**Progress**: 0%
**Phase**: New
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Depends On**: 10146
**Problem**: Follows AM-10146 (track file roles, tracked history.md), whose contract text, history.md and connector work shipped and passed review. These items were moved here on 2026-12-22 because they are owner steps or a live pilot that cannot run in the plan or implement lanes.

Acceptance criteria moved from AM-10146:
- AC-8: this repo's open tracks have no '(To be filled in.)' template text, no placeholder plan or test.md, and no repeated headers.
- AC-9: otralingo's AM-1259 is restructured by its own agent as the pilot and the owner has seen the result.

Tasks moved from AM-10146 Phase 6:
- Task 2: The remaining open tracks of this repo: no '(To be filled in.)' text in specs, no placeholder plan or test.md, no repeated headers (repair_index where needed), dated status moved to history.md with a yes per track (AC-8).
- Task 3: otralingo AM-1259 pilot: restructured by otralingo's own agent with the contract and the splitting procedure; the owner has the text and sends it; this repo's tooling never edits otralingo's files; one yes per track before any plan is split (AC-9).
- Task 4: The owner has seen the AM-1259 result before the other otralingo plans with a log (AM-1289, 1216, 1219, 1290) are split.

Test cases moved from AM-10146:
- TC-15 (HUMAN): this repo's open tracks: no '(To be filled in.)' text, no placeholder plan or test.md, no repeated headers, no plan_has_log warning left in list_tracks (AC-8).
- TC-16 (HUMAN): otralingo AM-1259 after its own agent restructured it: plan.md holds phases and checkboxes only, the dated sections are in history.md, the design is in spec.md, nothing was deleted, and the owner has seen it (AC-9).
**Summary**: Follows AM-10146 (track file roles, tracked history.md), whose contract text, history.md and connector work shipped and passed review. These items were moved here on 2026-12-22 because they are owner 

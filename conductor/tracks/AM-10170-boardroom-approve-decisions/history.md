# History: Track AM-10170

- 2026-12-30 20:31Z ℹ️ Created at project setup.
- 2026-12-30 20:53Z ℹ️ Notes from the design talk written to spec.md.
- 2026-12-30 21:58Z ℹ️ Built Approve. Decision: the connector writes the track, not a Claude run with /laneconductor:new; it is a fixed action, faster, and gives no agent write access. Checked with the real connector in a throwaway copy.
- 2026-12-30 22:27Z ℹ️ Owner asked to plan or run tracks from the page. Proposed: a Plan button first; Run later, in its own worktree, no push or merge. Waiting for the owner's yes.
- 2026-12-30 22:41Z ✅ Plan button built on the owner's yes. Real Claude planned a throwaway track through the page, asked a question and used the answer (45 and 59 seconds). Fixed on the way: a leftover plugin of another folder was picked, and history times were made up.
- 2026-12-30 23:00Z ✅ Run built as a link that opens Claude with the command, plus Copy, by the owner's choice; a server-side run in a fence was tried first and dropped. The link was followed with a stand-in terminal: right folder, command typed in, not sent.
- 2026-12-30 23:05Z ✅ Plan opens Claude too, and planning inside the page is removed. Added: copy all that was approved, and decisions beside the talk or in a pop-up. 107 unit and 17 browser tests pass.
- 2026-12-30 23:30Z ✅ The app only reads projects now; Claude writes from the copied request. Tried with the real claude on a throwaway project: both decisions were on the page by themselves about 30 seconds after the paste. 123 unit and 17 browser tests pass.
- 2026-12-31 00:10Z ✅ The office and the next meeting follow the approved decisions through their tracks. Built after the review of 1c6d693 started, so that review does not cover it.
- 2026-12-31 00:11Z ⚠️ REVIEW FAILED: four defects to fix (wrong track, Not now after the write, Plan on a track being built, line breaks in the copied request).
- 2026-12-31 00:28Z ✅ All findings of the review of 1c6d693 fixed, with tests (commit fcdbd0c). Moved to review.
- 2026-12-31 09:17Z ✅ A decision can take the place of an earlier one. A real board meeting found the two that contradict each other.
- 2026-12-31 09:17Z ⚠️ REVIEW FAILED at 2719d14: a decision never approved was shown as replaced, and the old track was often not told.
- 2026-12-31 09:17Z ✅ Findings fixed, with tests. The fixes have not been reviewed again.
- 2027-01-01 18:42Z ✅ Owner's wish: "Push back" with a reason in place of "Not now" (bc72b14). 184 unit and 26 browser tests pass; real Opus answered to the reason in 4 of 4 calls on a made-up project. Not reviewed, not pushed.
- 2027-01-01 19:01Z ✅ "Push back" (bc72b14) passed a review, with small findings fixed in c8d8790: old "Not now" answers stand in the talk, and speaking and pushing back at one moment gets an answer.
- 2027-01-01 19:30Z ✅ "Remove" beside "Push back" (ae33b4d), asked by the owner. 201 unit and 27 browser tests pass. Not pushed.
- 2027-01-02 20:06Z ✅ Closed on the owner's yes, after a check against main by reading the code; no further review or quality-gate run. What was left out is in spec.md.

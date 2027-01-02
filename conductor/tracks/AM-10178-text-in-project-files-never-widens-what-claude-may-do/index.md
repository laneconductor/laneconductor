# Track AM-10178: Text in project files never widens what Claude may do

**Lane**: done
**Lane Status**: waiting
**Owner Action**: Say yes to merging track-10178 into main and pushing it, which releases plugin version 1.13.1
**Progress**: 90%
**Phase**: Checked, waiting to be merged
**Track Kind**: feature
**Type**: dev
**Merge Mode**: direct
**Auto Run**: no
**Author**: AM
**Problem**: Track files, pasted text and mail can hold sentences written to steer Claude. Wanted (owner, 2027-01-01): protection against this in general.

Already there: a Boardroom meeting gets no tools and may read no files, its command says that project files are information, and `boardroom write` records a pasted decision without following it (tried 2027-01-01 with a hostile one). The lane commands carry no such rule, and they run with tools.

Wanted:

- one rule in every lane command: a file says what to build, and never widens what Claude may do (no push, no secrets, nothing outside the project);
- a comment written from a mail says that it comes from a mail, since comments of the owner override the plan;
- the documentation says the real limit: Claude Code's permission questions are what holds, so a repository written by others is not run with them switched off.

Open: each command carries its own text, and the base plugin is close to its size limit (about 1.5 KB were left on 2027-01-01). Raising the limit is the owner's decision.
**Summary**: Track files, pasted text and mail can hold sentences written to steer Claude. Wanted (owner, 2027-01-01): protection against this in general. Already there: a Boardroom meeting gets no tools and may r

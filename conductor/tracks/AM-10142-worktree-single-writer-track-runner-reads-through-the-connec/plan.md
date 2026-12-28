# Track 10142: one writer for track files

## Phase 1: the rule

- [x] Track-runner: remove the two write tools, read from the primary checkout, report finished tasks
- [x] Dispatch prompts (implement, review, run): the session records the report
- [x] Implement and merge guides state the rule
- [x] Add `connector/test/single-writer.test.mjs`; rebuild; connector suite (1149 pass, 0 fail, 1 skipped)
- [ ] Try one real dispatch and see the session record the report
- [ ] Bump the plugin version and rebuild when merging (held until Anthropic answers on 1.10.4)

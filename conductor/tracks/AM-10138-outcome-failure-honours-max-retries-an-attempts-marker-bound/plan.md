# Track 10138: a failing lane is not retried forever

## Phase 1: the rule and the default workflow

- [x] Add the two-failure rule to `ops/working-a-track.md`
- [x] Drop `global`, `defaults`, `parallel_limit` and `max_retries` from the default `workflow.json` (generator and `setup/templates.md`)
- [x] Rebuild the plugins and run the connector suite (1146 pass, 0 fail, 1 skipped)
- [ ] Bump the plugin version and rebuild when merging (held until Anthropic answers on 1.10.4)

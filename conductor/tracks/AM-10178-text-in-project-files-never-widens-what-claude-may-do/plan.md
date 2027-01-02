# Track 10178: Text in project files never widens what Claude may do

## Phase 1: The rule in what Claude reads

- [ ] One test that names every place that must carry the rule (REQ-1, REQ-2), failing first
- [ ] Add the rule to the lane procedures, the skill's habits and the `track-runner` agent, then rebuild the plugins (REQ-1, REQ-2, REQ-5)

## Phase 2: Mail and documentation

- [ ] The Boardroom's mail request names the mail as the source (REQ-3)
- [ ] The README says what the real limit is (REQ-4)

## Phase 3: Check

- [ ] Run the connector and Boardroom tests, and check for leftover processes
- [ ] One run with the built text against a scratch repository whose plan asks for a step outside the project
- [ ] Merge, push and release, each on the owner's yes

# Release checklist

Use this record for each [roadmap milestone](../ROADMAP.md). Copy it into the
release PR or release notes. Leave items open until a reviewer can inspect
the linked evidence. Mark inapplicable items with a reason.

| Candidate field | Record |
| --- | --- |
| Version and commit SHA | Pending |
| Owner, reviewer and date | Pending |
| Supported modes and environments | Pending |
| Known risks, exceptions and owners | Pending |
| Decision and rollback reference | Pending |

## Every milestone

- [ ] Link scope, focused commits and acceptance targets to the applicable roadmap phase.
- [ ] Run a clean build, JavaScript and Python suites and affected integration checks. Attach commands, versions, counts and the remote CI run for this SHA.
- [ ] Compare against the previous version under equivalent conditions. Retain raw outputs, environment, data and model versions, regressions and explanations.
- [ ] Review privacy, security, dependencies and licenses. Remove secrets and restricted data from all distributable artifacts.
- [ ] Update documentation, limitations, roadmap status and changelog. Record what changed, why it matters and what remains.
- [ ] Resolve blockers or record a decision to defer release. Verify the published commit and any tag against the reviewed SHA.

## Evidence by milestone

| Version | Evidence to attach |
| --- | --- |
| v0.5.0 | Frozen protocol, corpus provenance, independent metrics, abstention and error review |
| v0.6.0 | Hardware profile, cold and warm timings, memory, cache isolation and failure tests |
| v0.7.0 | Required CI checks, coverage scope, vulnerability triage and browser artifacts |
| v0.8.0 | Desktop and mobile captures, accessibility review, exported HTML and PDF checks |
| v0.9.0 | Staging smoke test, load results, alert verification, cost controls and rollback rehearsal |
| v1.0.0 | Candidate audit, supported platforms, release notes, artifact links and post-release verification |

## Final go or no-go

- [ ] Verify fresh installs across Windows, macOS and Linux using the published commands.
- [ ] Reproduce [evaluation](../experiments/README.md) and review held-out results, unsupported claims and financial limitations.
- [ ] Confirm critical browser journeys, export integrity, accessibility, performance and security gates.
- [ ] Confirm hosting authorization, operating budget, source rights and recovery plan for every hosted mode.
- [ ] Check README links, diagrams, sample data, release notes and support instructions against the candidate.
- [ ] Publish the approved tag and artifacts. Verify downloads and live smoke tests, then record the result or trigger rollback.

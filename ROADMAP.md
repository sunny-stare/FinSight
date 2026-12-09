# FinSight roadmap to v1.0

**Planning baseline · 9 December 2026 · package v0.4.0**

Phases 1–3 established [local setup](README.md#run-from-a-fresh-clone), the
[architecture and demo](README.md#from-question-to-report) and
[reproducible evaluation](experiments/README.md). Phase 4 is next.
All milestones below are proposed. No production deployment or release tag is implied.

| Phase | Milestone | Outcome | Estimate | Status |
| --- | --- | --- | ---: | --- |
| [4](#phase-4) | v0.5.0 | Retrieval and verification | 20–35 h | Next |
| [5](#phase-5) | v0.6.0 | Performance and backend | 15–25 h | Planned |
| [6](#phase-6) | v0.7.0 | Testing, security and CI/CD | 18–30 h | Planned |
| [7](#phase-7) | v0.8.0 | Product experience | 20–35 h | Planned |
| [8](#phase-8) | v0.9.0 | Deployment and release candidate | 15–30 h | Planned |
| [9](#phase-9) | v1.0.0 | Final audit and release | 8–15 h | Planned |

Estimated effort totals **96–170 engineering hours**. Labeling independent data
and provisioning infrastructure may extend this range. Update this table and
the [release checklist](docs/release-checklist.md) when evidence is available.

## Phase 4

**Retrieval and financial reliability.** Start by freezing the evaluation protocol.
The [v1 datasets](datasets/README.md) have already informed development.

- [ ] Preserve both synthetic suites for regression checks. Create separate development, validation and sealed test sets from dated, permitted filings and earnings releases. Record rights, source offsets, relevance labels and review disagreements. Split by issuer and period to reduce leakage.
- [ ] Include ambiguous, unanswerable and hard negative examples. Define answerability, abstention, claim scoring, sample sizes and uncertainty reporting before tuning.
- [ ] Compare normalized queries, financial synonyms and abbreviations, issuer and fiscal-period matching, fusion weights and cross-encoder reranking against the unchanged baseline. Measure each change separately.
- [ ] Calibrate abstention on validation data. Verify that browser fallback and generation cannot silently turn an unsupported query into a confident answer.
- [ ] Check aliases, tickers, multiword issuers, currencies, units, percentage points, quarterly and annual comparisons, conflicting documents and citation completeness across lead and supporting claims.
- [ ] Freeze the candidate before opening the independent test set. Publish paired results, raw outputs where permitted, error analysis and remaining limitations.

| Measure | Phase 3 diagnostic | Proposed independent target |
| --- | ---: | ---: |
| Hybrid Top-1 | 28/48 (58.33%) | ≥85% |
| Hybrid Top-3 | 43/48 (89.58%) | ≥95% |
| Mean reciprocal rank | 0.735 | ≥0.90 |
| Unsupported-query abstention | 0/8 empty rankings, end-to-end unmeasured | ≥90% |
| Citation correctness | Three lead insights only | ≥95% |
| Numerical accuracy | Three lead insights only | ≥98% |

Report answer coverage and false refusals alongside abstention. Score citation
support against the source passage and numerical claims against labeled values,
units, signs and periods. The synthetic and independent scores use different
corpora. Compare candidates on the same examples before claiming improvement.

## Phase 5

**Performance and backend engineering.** Preserve Phase 4 quality while reducing latency.

- [ ] Profile cold start, warm queries, concurrency, CPU and memory. Batch embeddings and cache unchanged documents with bounded storage, tenant isolation and invalidation on content or model changes.
- [ ] Separate configuration, retrieval, inference and verification where useful. Lock dependencies, document API schemas and errors, and add cancellation, bounded retries, readiness and health checks.
- [ ] Add structured logs that exclude credentials and source text. Compare local models, prompt budgets, streaming, token use and graceful fallback without silently changing data destinations.
- [ ] Publish reproducible before-and-after profiles on fixed hardware with competing workloads controlled.

| Measure | Prior observation | Proposed target |
| --- | ---: | ---: |
| Combined ranking median | 639 ms | <300 ms |
| Combined ranking p95 | 1,177 ms | <600 ms |
| Repeated query | Unmeasured | <100 ms |
| Local two-pass generation median | 43.62 s over three cases | <20 s |

The original ranking run overlapped inference. Repeat the baseline under the
new protocol and distinguish ranking time from full request latency.

## Phase 6

**Testing, security and CI/CD.**

- [ ] Expand unit, API and Playwright coverage for ingestion, retrieval, analysis, downloaded contents, provider failures, timeouts and concurrent requests.
- [ ] Threat-model untrusted documents and URLs. Test prompt injection, input validation, XSS, SSRF, redirects, limits, security headers and logging. Document retention and deletion.
- [ ] Add dependency and secret scanning, core coverage reports, benchmark regression checks and browser runs. Separate optional live inference from deterministic pull request checks.
- [ ] Organize build, security, evaluation, browser and release workflows. Verify required checks on GitHub and confirm that a deliberately failing fixture blocks the affected check.

Exit targets are all required checks passing, ≥85% core coverage with scope
documented, no unresolved high or critical vulnerabilities, clean secret scans
and no material regressions against predefined tolerances.

## Phase 7

**Product experience and reporting.**

- [ ] Refine typography, responsive layouts, themes, loading progress, empty states and actionable errors. Test keyboard navigation, focus, contrast and screen readers.
- [ ] Add side-by-side evidence, passage highlights, discrepancy indicators, source metadata and clear distinctions between generated and extracted findings. Explain confidence limits.
- [ ] Provide a sample workspace. Improve HTML and add PDF export with references, source dates, timestamps, model and retrieval metadata and financial research limitations.
- [ ] Verify desktop and mobile workflows, refresh screenshots and GIF, and publish a 60–90 second walkthrough. Measure p75 LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 by device where field data exists.

## Phase 8

**Deployment and release candidate.**

- [ ] Keep local Evidence-only and optional Ollama paths usable. Provide Dockerfiles, Compose, model-cache configuration, environment checks, container scans and a documented one-command startup.
- [ ] Select hosting from measured demand. Stage behind HTTPS with authenticated private workspaces, isolated data, quotas, import limits, secret management and spending caps.
- [ ] Monitor latency, retrieval quality, provider failures, resource usage, error rates and cost without storing private source material. Test load, alerts, rollback and recovery.
- [ ] Record explicit decisions on paid services, public exposure and data persistence before enabling them. Restrict any public demo to cleared examples and bounded usage.

A hosted release candidate requires a successful staging smoke test and rollback
rehearsal. See [hosting and scaling options](docs/hosting.md).

## Phase 9

**Final audit and release.**

- [ ] Execute the [release checklist](docs/release-checklist.md) on the exact candidate. Verify fresh installs on Windows, macOS and Linux and rerun independent evaluation under the frozen protocol.
- [ ] Review security, performance, accessibility, licensing, dependency inventory, documentation links, supported configurations and known limitations.
- [ ] Finalize API, deployment, evaluation and security docs, contribution guide, changelog, issue and PR templates. Keep existing paths where restructuring would add migration risk.
- [ ] Publish release notes, approved artifacts, final diagrams, demo and repository metadata. Tag the verified commit v1.0.0, confirm remote publication and run production smoke checks.

## Deferred scope

Defer trading, stock prediction, personalized advice, multi-agent advisory
features, foundation model training, enterprise collaboration, billing and
complex distributed infrastructure until the research workflow is validated.

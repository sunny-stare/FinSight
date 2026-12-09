# Hosting and scaling options

These are design options for [Phase 8](../ROADMAP.md#phase-8) and later growth. Hosting, spending and public access remain undecided.

Serve the application and API under a custom domain with an authenticated gateway. Run a licensed checkpoint or our fine-tuned weights on a private GPU service using [vLLM](https://docs.vllm.ai/en/latest/serving/online_serving/). Point MODEL_URL at its protected /v1/chat/completions route. Inject credentials through the deployment secret manager. Keep inference private, disable local Ollama in production and require user quotas, request limits and billing alerts before exposing the application. Start with one measured replica, then scale on queue delay and GPU utilization. This repository does not include trained weights or provision cloud infrastructure.

Tests exercise the built application, evidence ranking and simulated provider responses. Real provider calls are opt-in. The local server is for development only.

## Scaling decisions

| Stage | Trigger | Implementation |
| --- | --- | --- |
| Local desk (today) | Small, temporary collections | One stateless Worker, local ranking, optional inference. Scale requests independently of user document storage. |
| Public beta | Before opening access | Add identity, per-user quotas and import rate limits, publisher policy review, abuse monitoring, data deletion, accessible keyboard and screen-reader tests. Add hashed CDN assets, Playwright critical paths and Lighthouse budgets. |
| Saved research | Cross-device history or teams | Put FastAPI on Cloud Run behind authenticated HTTPS. Use managed PostgreSQL with tenant-scoped RLS, membership checks and isolation tests. Store document versions and source offsets. Encrypt uploads, expire originals and test backup restoration. |
| Verified AI answers | Evaluation beats keyword baseline | Combine PostgreSQL full-text search and pgvector with rank fusion and reranking. Send bounded passages through a server-side model adapter. Treat documents as untrusted data. Require citations, verify units, fiscal periods and currencies, surface conflict and abstain on unsupported claims. Stream answers and keep extractive fallback. |
| Sustained ingestion | Import latency exceeds request budget | Use Cloud Tasks, idempotent document hashes, bounded retries, dead-letter review and queue-based worker scaling. Add Redis only after measuring hot reads. Keep private results out of shared caches. |
| Enterprise | Contract or sustained load warrants it | SSO/SCIM, auditable access, private connectivity, managed keys, regional residency and tested recovery. Temporal for durable approval workflows, Kafka for multi-consumer replay, Kubernetes for dedicated compute pools when service economics justify it. |

## Acceptance targets, not measured results

Track p75 LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 by device. Trace imports, queue age, errors and cost per completed research session without recording source text. Load-test concurrent imports before setting a public service objective. For AI releases version the corpus, model and prompt. Evaluate retrieval recall, citation support, numerical accuracy, abstention and latency against a held-out financial dataset with licensed examples. Block regressions in CI and canary model changes.

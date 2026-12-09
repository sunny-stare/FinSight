# How a FinSight report is built

[Project overview](../README.md) · [Data sources](../DATA_SOURCES.md)

## Request boundaries

| Component | Responsibility |
| --- | --- |
| [Browser controller](../app.js) | Holds the workspace in tab memory, merges search results and cancels stale work when the selection changes. |
| [Node server](../serve.js) and [worker](../worker.js) | Serve the built assets, proxy news and supported article requests, and route model calls. The local server binds to 127.0.0.1:4173. |
| [Python service](../backend.py) | Accepts document bodies at a random loopback port protected by a per-process token. Loads the pinned BGE model from local storage. |
| [Model adapter](../models.js) | Routes the question and numbered excerpts to the selected provider for drafting and review. |
| [Report](../report.js), [checks](../verify.js) and [view](../view.js) | Combine findings and source references, flag possible inconsistencies and serialize the rendered report as HTML. |

## Why rank within each document?

A long filing could crowd a short release out of a shared result list. FinSight gives each selected document its own passage budget. A single chunk bypasses ranking. For longer inputs the service removes duplicate chunks, uses BM25 to narrow large candidate sets to 96 chunks, then combines lexical and BGE rankings using reciprocal rank fusion.

The service selects up to five passages within 1,580 characters per document. The browser caps each formatted source at 1,800 characters. This bounds inference input, but information outside the selected passages can be lost. BGE alone achieved higher mean reciprocal rank than hybrid retrieval on the [small diagnostic](../README.md#retrieval-diagnostic). The current design still needs evaluation on held-out filings.

## Trace a request

~~~mermaid
sequenceDiagram
    participant B as Browser
    participant N as Node
    participant P as Python
    participant M as Model provider
    opt Model mode with full documents
        B->>N: POST /api/retrieve
        N->>P: Documents and internal token
        P-->>N: Passages per document
        N-->>B: Passages or error
    end
    opt Model mode
        B->>N: POST /api/analyze with bounded sources
        N->>M: Draft
        M-->>N: Proposed findings
        N->>M: Review against excerpts
        M-->>N: Reviewed answer
        N-->>B: Answer
    end
    B->>B: Compare citations and build HTML
~~~

Evidence-only mode skips both optional blocks. Search still sends the query to the news service. A URL import contacts the publisher through the server. Treat exported HTML as a copy of the selected evidence, even after closing the tab.

## What happens when a dependency fails?

| Condition | User-visible behavior |
| --- | --- |
| News feed fails | Workspace documents remain selectable. |
| A selected Federal Reserve release cannot be imported | Its headline is retained and the import failure is labeled. |
| Local retrieval is unavailable or busy | [Browser search](../research.js) selects keyword matches. If none match, the document text is used within the excerpt budget. This fallback can still feed a remote model. |
| A returned answer fails validation | The report can show excerpts with a warning. A failed network request can instead stop analysis. |
| Two excerpts suggest opposite trends | Compare entities and periods manually. A warning alone cannot establish a contradiction. |

The review pass uses the same provider as the draft. Both passes can repeat an error. Inspect the original document before relying on a claim.

## Release planning

See the [production roadmap](../ROADMAP.md) for proposed changes and
[hosting options](hosting.md) for deployment trade-offs.

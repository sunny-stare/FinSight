# FinSight evaluation · 9 December 2026

**Hybrid retrieved the intended passage in the first three results for 43 of 48 contrast questions.** Its first choice was correct for 28. A reviewer who checks only the first result would miss 20 intended passages.

![Mean reciprocal rank for four methods across two datasets](run-v1/ranking.svg)

| Contrast method | First | First three | MRR | Empty on absent topics |
| --- | ---: | ---: | ---: | ---: |
| Keyword | 21/48 | 30/48 | .539 | 8/8 |
| BM25 | 23/48 | 33/48 | .630 | 0/8 |
| BGE | 25/48 | 40/48 | .684 | 0/8 |
| Hybrid | 28/48 | 43/48 | .735 | 0/8 |

[Metrics CSV](run-v1/metrics.csv) · [Original rankings](run-v1/original-v1.jsonl) · [Contrast rankings](run-v1/contrast-v1.jsonl) · [Environment](run-v1/environment.json) · [Dataset design](../datasets/README.md)

## Interpreting the numbers

Each query competes against its entire dataset. First and first-three count hits.
MRR averages the reciprocal of the one-based relevant rank, with zero for a miss.
Null targets are excluded and scored separately for empty output. Keyword search
returns at most six sentence matches, deduplicated by document. Other methods
rank every candidate by design. Empty retrieval measures ranking behavior only.
The app may fall back to document text. No score here establishes safe abstention.

The original 12-case scores reproduced to three decimals. BGE led there.
Hybrid led on contrast, with 16/16 direct, 5/16 alias and 7/16 paraphrase questions
correct at rank one. For q14, the machinery question retrieved Orchid revenue
(d02) ahead of capital expenditure (d14). In q23, payouts to shareholders
retrieved revenue (d05) ahead of dividends (d23). Matching issuer and year can
mask a metric error. Test metric expansion and abstention thresholds on a
separate validation set before changing ranking defaults.

## Observed latency

| Corpus | Browser search code in Node, median / p95 | Combined Python ranking, median / p95 |
| --- | ---: | ---: |
| Original | 1.16 / 81.19 ms | 268.93 / 374.77 ms |
| Contrast | 3.66 / 10.08 ms | 638.98 / 1177.13 ms |

One observation per query including negatives, nearest-rank p95. Node startup
is excluded. Python uses four Torch threads after model warm-up and re-encodes
the corpus per query. Combined time covers BM25, BGE and fusion together.
Local generation overlapped part of the run. The small samples, initialization
and machine load limit timing comparisons. Production ranks within each
document, so this is a diagnostic rather than a request latency guarantee.

## Two-pass generation

[Raw drafts and reviews](generation.jsonl) use local Llama 3 and the real
model adapter. Three fixed questions (q01, q10, q29) received the correct
passage and the adjacent year's distractor directly. Retrieval was bypassed.
All three accepted lead insights contained the single expected dollar amount
and cited exactly the target ID. They took 48.654, 43.620 and 22.707 seconds.

The checks score literal amounts and reference IDs only. In q01 the reviewed
supporting point describes a decrease despite rising revenue and cites just
one year. A correct lead can coexist with misleading supporting prose.
Three examples cannot estimate hallucination frequency or broad accuracy.

## Controlled validation

[Baseline](probes.jsonl) · [After the subject check](after.jsonl) · [Probe code](probe.mjs)

Each of 48 passages supplies a supported control and four isolated mutations.
The scorer checks whether report() accepts the submitted insight before fallback.
Both runs accepted 48/48 controls and rejected all 48 wrong amounts, 48 wrong
scales and 48 alternate-year citations in each category. The baseline accepted
48/48 swapped names. The new check rejected all 48 on the same development
examples. It covers near-verbatim single-token reporting subjects, including
table-like rows. Aliases, multiword names, rewritten claims and coincident
figures still need independent tests. These are regression probes, not LLM outputs.

## Reproduce from the repository root

Follow [Python setup](../README.md#local-retrieval-setup) first. Use a fresh
output directory each time. Set PYTHONHASHSEED to 0 before starting Python
with `$env:PYTHONHASHSEED='0'` in PowerShell or `export PYTHONHASHSEED=0` in Bash.

~~~sh
python experiments/check.py
python benchmark.py
python evaluate.py experiments/local-run
node experiments/probe.mjs > experiments/local-run/probes.jsonl
node experiments/generate.mjs experiments/local-run/generation.jsonl
~~~

Only the final command needs a running Ollama service with llama3 installed.
Compare the recorded digest before interpreting changes. Generation and timings
can vary. The baseline probe implementation is available at commit a0a7d8e.
The checker recomputes the committed summaries from raw orders without inference.
Dataset hashes accept Windows or Unix line endings.

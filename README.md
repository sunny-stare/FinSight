# FinSight

[![CI](https://github.com/sunny-stare/FinSight/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/sunny-stare/FinSight/actions/workflows/checks.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-17634d)](LICENSE)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-356845)
![Python 3.11](https://img.shields.io/badge/Python-3.11-35618d)

**Compare financial claims with the passages behind them.** FinSight lets you ask a question across selected documents, inspect numbered citations and export a standalone HTML report.

A headline may omit the reporting period. A summary can confuse subscription revenue with total revenue. FinSight keeps each source alongside the findings so you can check the figure, entity and period before quoting a claim.

[Roadmap](ROADMAP.md) · [Quick start](#run-from-a-fresh-clone) · [Architecture](docs/architecture.md) · [Retrieval results](#retrieval-diagnostic) · [Limitations](#limitations) · [Data sources](DATA_SOURCES.md)

## From question to report

![Orchid walkthrough showing document entry, search, source selection, analysis, comparison and HTML export](assets/demo.gif)

The fictional Orchid example uses **Evidence only**. The 2024 document reports $35 million in revenue. The 2025 document reports $42 million, up 20%. Open citations 1 and 2 to check both amounts. Live headlines vary and are left unselected.

| Follow the workflow | What to check |
| --- | --- |
| [Add documents](assets/screenshots/workspace.png) → [Ask a question](assets/screenshots/dashboard.png) | Give each period a distinct title. |
| [Select sources](assets/screenshots/source-selection.png) → [Read the analysis](assets/screenshots/analysis.png) | Distinguish full documents from headlines and check the retrieval mode. |
| [Compare passages](assets/screenshots/verification.png) → [Open the export](assets/screenshots/report.png) | Follow the numbered references and inspect the excerpts before sharing. |

## Architecture

~~~mermaid
flowchart TD
    A[Workspace documents and search results] --> B[Selected sources]
    B -->|Evidence only| C[Browser keyword search]
    B -->|Model mode with documents| D[Local FastAPI retrieval]
    D -->|Unavailable| C
    D -->|Ranked passages| E[Bounded excerpts]
    C --> E
    B -->|Headline only| E
    E -->|Model mode| F[Draft and review]
    E -->|Evidence only| G[Browser report and citation checks]
    F --> G
    G --> H[Standalone HTML export]
~~~

The browser can produce an extractive report with Node.js alone. Python adds local passage ranking. Ollama, Groq or a configured endpoint can draft and review findings. See the [component map and failure paths](docs/architecture.md).


## Run from a fresh clone

Install Git and [Node.js](https://nodejs.org/) 22 or newer with npm. Use
PowerShell on Windows or a terminal on macOS and Linux. No npm packages
are required. Run each command from the same terminal.

~~~sh
git clone https://github.com/sunny-stare/FinSight.git
cd FinSight
node --version
npm run build
npm test
npm start
~~~

Open http://127.0.0.1:4173 and choose **Evidence only**. Start a new
workspace, paste “Orchid revenue rose from $35 million to $42 million.”
and ask “How did Orchid revenue change?” Select the document and analyze.
Check that the excerpt contains both amounts. This path needs no API key,
Python or model. News search and URL imports still need a network connection.

Stop the server with Ctrl+C before changing setup. Rebuild and restart
after editing application files.

### Optional model configuration

Defaults work without a file. To customize them, copy [.env.example](.env.example)
to a new .env file using `Copy-Item .env.example .env` on Windows or
`cp .env.example .env` on macOS/Linux. Keep an existing .env if present.
Edit the copy and run `node --env-file=.env serve.js` instead of
`npm start`. The npm command only inherits exported shell variables.

Leave the three cloud fields blank for local use. Use a deployment secret
manager for MODEL_TOKEN. Enter personal Groq keys only in the app.
Never commit credentials or include request bodies in logs. Rotate exposed
keys immediately. The retrieval token is generated automatically.

### Optional local generation

Install [Ollama](https://ollama.com/download) for your OS. Start its desktop
app or run `ollama serve` in a separate terminal if no service is running.

~~~sh
ollama pull llama3
ollama list
ollama run llama3 "Reply with OK"
~~~

Start FinSight and select **Local**. For another model, pull its exact tag
and set LOCAL_MODEL to that tag. If the connection fails, check that Ollama
is running locally and the tag appears in `ollama list`.

## License and data

FinSight is distributed under the [MIT license](LICENSE). See
[Data sources and attribution](DATA_SOURCES.md) for benchmark provenance,
external content and model terms.

Search sends keywords to Google News RSS (US English). Choose up to ten results and click **Analyze selected**. Google results contain headlines and links only. Matching Federal Reserve press releases are fetched when analyzed. Failed imports retain headline labels. For full text, use **New workspace** to paste documents or import supported publisher URLs before searching. URL extraction is best effort and rejects redirects. Review licensing and replace the feed with a contracted provider before commercial launch.

The tab holds up to ten documents of 60,000 characters each. Refreshing clears the workspace. For each selected document, the local retrieval service ranks passages and sends up to 1,800 characters to the chosen model. Export includes excerpts and links. Generated citations are unverified. Check the source before relying on a claim.

## Local retrieval setup

Install Python 3.11 for optional semantic ranking. From the repository root
create and activate a fresh environment.

**Windows PowerShell**

~~~powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
~~~

**macOS and Linux**

~~~sh
python3.11 -m venv .venv
source .venv/bin/activate
~~~

**All platforms** — keep Node on PATH for the benchmark. The first setup
needs internet access for dependencies and the pinned embedding model.

~~~sh
python -m pip install -r requirements.txt
python -c "from backend import MODEL,REVISION; from huggingface_hub import snapshot_download; snapshot_download(MODEL,revision=REVISION,ignore_patterns=['onnx/*','openvino/*','*.bin'])"
python -m unittest test_backend
python benchmark.py
npm start
~~~

If PowerShell blocks activation, skip activation and replace each Python
command's leading `python` with `.venv\Scripts\python.exe`. If model loading
fails, repeat the download under the account running the app. If port 4173
is busy, stop the previous server before restarting. A missing build requires
`npm run build` from the project root.

The server launches FastAPI on a random loopback port with a per-process token. Model weights load offline. In model modes, selected document bodies go to the local service. It chunks paragraphs, removes exact repeats within each document, prefilters long inputs to 96 chunks using BM25 and combines lexical and BGE ranks through reciprocal rank fusion. Up to five passages per document fit in 1,580 characters. Single chunks bypass ranking. Browser keyword retrieval remains available if the service is missing or busy. Evidence-only mode skips Python and generation.

## Retrieval diagnostic

**Expanded evaluation** · On 48 synthetic questions spanning three companies and two periods, hybrid retrieval placed the intended passage first 28 times and in the first three 43 times. All eight absent topics still received ranked results from hybrid retrieval. Inspect the evidence before accepting the first match.

![Retrieval comparison across the original and contrast datasets](experiments/run-v1/ranking.svg)

[Evaluation report and reproduction commands](experiments/README.md) · [Metrics CSV](experiments/run-v1/metrics.csv) · [Raw rankings](experiments/run-v1/contrast-v1.jsonl) · [Local model outputs](experiments/generation.jsonl)

### Original diagnostic

The 12 synthetic questions in [original-v1](datasets/original-v1.json) each have one relevant passage in a shared corpus. Results measure passage ranking only. An absent result contributes zero reciprocal rank. Ties depend on corpus order.

| Retriever | Top 1 | Top 3 | Mean reciprocal rank |
| --- | ---: | ---: | ---: |
| Original keyword search | 5/12 | 5/12 | 0.417 |
| BM25 | 7/12 | 10/12 | 0.712 |
| BGE | 10/12 | 12/12 | 0.903 |
| Hybrid | 10/12 | 11/12 | 0.882 |

BGE alone led this diagnostic. Evaluate on held-out, dated financial filings before selecting a production retriever. The benchmark does not measure generation accuracy, latency, calibration or hallucinations.

## Verification and reporting

Each successful model analysis uses two calls to the same provider. The second reviews the draft against numbered excerpts. Both calls may incur charges. Deterministic rules then screen common English financial signs, scales, currencies, periods and trend directions. They can miss complex comparisons and confuse entities. Opposite trends are prompts for manual review. Citation scores measure wording overlap and cannot establish truth. Export report saves the insight, explanation and source comparison as standalone HTML.

## Model routes

- **Local** uses Ollama with llama3 on CPU. Set LOCAL_MODEL for another installed model. The loopback server enables this route. Search still uses the network.
- **Evidence only** returns selected excerpts without sending them to inference.
- **Personal key** uses Groq. The key lives in tab memory and passes through the application server to Groq only on analysis. Set GROQ_MODEL to change the model. Keep request headers and bodies out of logs.
- **FinSight Cloud** stays unavailable until the operator configures MODEL_URL (full HTTPS chat completions URL), MODEL_NAME (served model ID) and MODEL_TOKEN (server secret). The browser sees only availability. A configured endpoint must still pass an inference smoke test.

## Limitations

- A high citation score indicates word overlap. Verify the company, period, currency and scale in the original source.
- Headline-only results lack article context. The same provider drafts and reviews, so errors can survive both passes.
- The workspace is temporary. Refreshing clears documents. The exported file includes source excerpts.
- The retrieval benchmark has only 12 synthetic cases. It cannot establish accuracy on real filings.

## Testing

Run `npm run build` before `npm test`. With the Python environment active, run `python -m unittest test_backend` and `python benchmark.py`. The [CI workflow](.github/workflows/checks.yml) runs the build and test suites. The embedding benchmark runs separately.

On 9 December 2026, a browser check downloaded and reopened the Evidence-only Orchid report and confirmed two source cards and both revenue figures. This was a one-time check.

## Release checks · 8 December 2026

All 17 JavaScript tests and 3 Python tests passed locally. A live Federal Reserve release returned 1,308 characters of extracted text. In a separate two-document test using fictional Orchid data, the FastAPI service ranked the revenue passage first. Local Llama 3 completed the draft and review passes and reported a 20% increase from $35 million to $42 million with four supporting points.

The first integrated run encountered an Ollama server error during review. The final run passed after adding one bounded retry for local server errors. Paid providers were tested with simulated responses. Automated tests checked the exported HTML content. That run did not check download completion.

## Release plan

The current package is **v0.4.0**. The next proposed milestone is **v0.5.0**.
Phase 4 starts with independent financial evaluation, better matching of issuers
and periods, and abstention when the selected evidence cannot answer a question.

[Phases 4–9 and targets](ROADMAP.md) · [Release checklist](docs/release-checklist.md) · [Hosting options](docs/hosting.md)

The local server is for development. Real provider tests are opt-in.

## Local commit checks

Run `npm run hooks:install` once per clone to set this repository's Git hooks directory to `.githooks`. Check for an existing custom hooks path first. The hook checks staged whitespace and runs `npm run check:repo`. CI also runs the repository check on pushes and pull requests.

Keep personal notes in `scratch/` and add local exclusions to `.git/info/exclude`. Use dummy values in `.env.example`. The scanner flags common credential formats in tracked text files. It cannot detect every secret.

Local builds need no hosting configuration. For an existing hosted project, keep its project-specific `.openai/hosting.json` outside version control. The build copies it into `dist` when present.

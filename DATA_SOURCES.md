# Data sources and attribution

## Included examples

The 12 synthetic question and passage pairs in [original-v1](datasets/original-v1.json) are
part of this repository under the [MIT license](LICENSE). Each question is
paired with its intended answer passage by position. All passages compete in
one corpus. The examples illustrate ranking behavior and do not represent
verified financial disclosures. The Orchid release check also uses fictional
figures and is separate from this benchmark.

See [dataset design](datasets/README.md) for the additional 56 synthetic contrast and absent-topic questions, also under MIT.

## External inputs

| Source | Use | Reuse considerations |
| --- | --- | --- |
| [Google News RSS](https://news.google.com/rss) | US English headline and link discovery | Preserve publisher links. Check feed and publisher terms before redistributing results. |
| [Federal Reserve Board](https://www.federalreserve.gov/newsevents/pressreleases.htm) | Matching press release text | Retain the release date, title and original URL. Check notices for third-party material. |
| Other supported URLs and pasted documents | User-selected evidence | Use material you may process and share. Exported reports can include excerpts. |

## Models and services

- Retrieval uses [BAAI BGE small English v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5/tree/5c38ec7c405ec4b44b94cc5a9bb96e735b38267a), downloaded separately at the revision pinned in backend.py.
- Local generation defaults to [Meta Llama 3 through Ollama](https://ollama.com/library/llama3). Review the license for the selected model before deployment.
- [Groq](https://console.groq.com/docs/overview) and operator-configured endpoints receive selected evidence when used. Check provider terms and document permissions before sending sensitive text.

The repository license grants no additional rights to third-party content,
model weights or hosted services. Record the source URL, access date, applicable
terms and any transformations before adding external evaluation data.

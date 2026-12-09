# Synthetic evaluation data

Both JSON files are original synthetic examples under the [project license](../LICENSE).
No publisher text or real issuer data was used. IDs are scoped to each file.
Each question has one intended passage ID or a null target for an absent topic.

- **original-v1** preserves all 12 question/passage pairs and their order from
  benchmark.py at 2472428. The original diagnostic remains runnable.
- **contrast-v1** was written separately before scoring. It crosses three fictional
  companies, two years and eight metrics. Each combination has one relevant
  passage. The amounts start at $17 million and increase by $3 million per
  combination. Document order uses Python random.Random(42).shuffle.
  The 48 questions use direct wording, aliases and paraphrases in equal numbers.
  Eight unrelated topics test empty retrieval. These are easy negatives.
  Every amount is unique, which simplifies attribution and makes wrong-source
  probes easier than filings where amounts recur.

The question templates and labels are author-defined. Some aliases are approximate
(equipment investment can be narrower than capital expenditure). The corpus is
a development diagnostic after inspection and tuning. Reserve separate dated,
independently labeled filings for future generalization claims. Keep v1 immutable
and add a new version when changing labels or text.

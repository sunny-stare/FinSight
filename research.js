const stop = new Set(
  'what which where who when why how was were is are does did do had has have in for of and the its to by on from with a an this that about tell me much company report reported quarter'.split(
    ' ',
  ),
)
function terms(text) {
  return [
    ...new Set(
      text
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu)
        ?.filter((t) => !stop.has(t))
        .map((t) => t.replace(/s$/, '')) || [],
    ),
  ]
}

// Rank complete sentences. Keep each passage attached to its document.
export function search(docs, question) {
  const keys = terms(question)
  if (!keys.length) return []
  const rows = docs.flatMap((doc, index) =>
    Array.from(
      new Intl.Segmenter('en', { granularity: 'sentence' }).segment(doc.text),
      ({ segment }) => ({ index, quote: segment.trim(), words: new Set(terms(segment)) }),
    ),
  )
  const weights = keys.map(
    (k) => 1 + Math.log((rows.length + 1) / (1 + rows.filter((r) => r.words.has(k)).length)),
  )
  return rows
    .map(({ index, quote, words }) => {
      const hits = keys.filter((k) => words.has(k)).length
      const score = weights.reduce((sum, w, i) => sum + (words.has(keys[i]) ? w : 0), 0)
      return { index, quote, hits, score }
    })
    .filter((r) => r.hits >= Math.ceil(keys.length / 2))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
}

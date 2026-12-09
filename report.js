import { checkClaim, conflict } from './verify.js'
const sentences = (text) =>
  Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text), (part) =>
    part.segment.trim(),
  ).filter(Boolean)
const words = (text) =>
  new Set(
    text
      .toLowerCase()
      .match(/[\p{L}]{3,}|\d+(?:[.,]\d+)*%?/gu)
      ?.filter(
        (w) =>
          ![
            'the',
            'and',
            'for',
            'was',
            'are',
            'from',
            'that',
            'with',
            'this',
            'has',
            'were',
            'its',
            'what',
            'how',
            'did',
          ].includes(w),
      ),
  )
const numbers = (text) => text.match(/\d+(?:[.,]\d+)*%?/g) || []
const clean = (text) => text.replace(/\s+/g, ' ').trim()
function overlap(text, evidence) {
  const keys = words(text),
    found = words(evidence)
  return [...keys].filter((k) => found.has(k)).length / Math.max(keys.size, 1)
}
function claim(raw, documents, short = false) {
  if (typeof raw?.text !== 'string' || !Array.isArray(raw.refs)) return null
  let text = clean(raw.text.replace(/\[\d+\]/g, ''))
  if (short) text = sentences(text)[0]
  if (!text || text.length > 400) return null
  const refs = [...new Set(raw.refs)].filter(
    (n) => Number.isInteger(n) && n > 0 && n <= documents.length,
  )
  if (!refs.length) return null
  const cited = refs.map((n) => documents[n - 1].body).join(' ')
  if (checkClaim(text, sentences(cited))) return null
  if (!/[.!?]$/.test(text)) text += '.'
  return { text, refs }
}

export const method =
  'Citation confidence estimates text overlap with the cited claims, not factual accuracy. Each score averages the share of claim terms found in the best matching passage. Missing figures halve the match. Headlines are capped at 50. Uncited sources score 0.'
function compare(doc, index, claims) {
  const linked = claims.flatMap((c, i) =>
    c.refs.includes(index + 1) ? [{ ...c, label: i ? 'Point ' + i : 'Insight' }] : [],
  )
  const passages = sentences(doc.body)
  const matches = linked.map((c) => {
    const ranked = passages
      .map((quote) => {
        const mismatch = numbers(c.text).some((n) => !numbers(quote).includes(n))
        return { quote, value: overlap(c.text, quote) * (mismatch ? 0.5 : 1), mismatch }
      })
      .sort((a, b) => b.value - a.value)
    return { ...ranked[0], label: c.label }
  })
  const score = Math.min(
    doc.headline ? 50 : 100,
    Math.round((100 * matches.reduce((s, m) => s + m.value, 0)) / Math.max(matches.length, 1)),
  )
  const quotes = [...new Set(matches.map((m) => m.quote))]
  if (!quotes.length) quotes.push(passages[0] || doc.body)
  return {
    ...doc,
    score,
    quotes,
    links: matches.map((m) => m.label),
    warning: matches.some((m) => m.mismatch)
      ? 'Check the figures against the original.'
      : !linked.length
        ? 'Selected but not cited.'
        : score < 35
          ? 'Limited wording overlap. Review manually.'
          : '',
  }
}

export function report(query, chosen, excerpts, raw) {
  const documents = chosen.map((s, i) => ({
    ...s,
    body: (s.headline
      ? excerpts[i].replace(/^Headline: /, '')
      : excerpts[i].slice(excerpts[i].indexOf('\n') + 1)
    ).trim(),
  }))
  let parsed
  try {
    parsed = JSON.parse(raw?.trim().replace(/^```(?:json)?\s*|```$/gi, ''))
  } catch {}
  let insight = claim(parsed?.insight, documents, true)
  const generated = Boolean(insight)
  const points = []
  const seen = new Set()
  function add(c) {
    if (!c || points.length >= 5 || seen.has(c.text.toLowerCase())) return
    seen.add(c.text.toLowerCase())
    points.push(c)
  }
  const evidence = documents
    .flatMap((doc, i) =>
      sentences(doc.body).map((text) => ({ text, refs: [i + 1], rank: overlap(query, text) })),
    )
    .sort((a, b) => b.rank - a.rank)
  if (!insight) {
    const best = evidence[0]
    insight =
      best?.rank > 0 && best.text.length <= 400
        ? { text: best.text + (/[.!?]$/.test(best.text) ? '' : '.'), refs: best.refs }
        : { text: 'The selected excerpts do not establish a direct answer.', refs: [] }
  }
  seen.add(insight.text.toLowerCase())
  if (generated && Array.isArray(parsed.points))
    for (const p of parsed.points) add(claim(p, documents))
  const supplemented = points.length < 4
  if (supplemented)
    for (const e of evidence) {
      if (points.length >= 4) break
      if (e.text.length <= 400 && e.rank > 0) add(claim(e, documents))
    }
  if (points.length < 4) {
    const count = documents.filter((d) => d.headline).length
    const notes = [
      count
        ? count + ' of ' + documents.length + ' selected sources provide headlines only.'
        : 'The analysis is limited to the selected document excerpts.',
      documents.length === 1
        ? 'A second independent source is needed to corroborate this finding.'
        : 'Multiple sources may repeat the same original report.',
      'The available evidence is too limited for four distinct findings.',
      'Check the original publication for additional context before drawing conclusions.',
    ]
    for (const text of notes) if (points.length < 4) add({ text, refs: [], limit: true })
  }
  const sources = documents.map((d, i) => compare(d, i, [insight, ...points]))
  for (const s of sources) {
    const others = sources.filter(
      (other) =>
        other !== s &&
        sentences(s.body).some((a) => sentences(other.body).some((b) => conflict(a, b))),
    )
    if (others.length) {
      s.warning = [
        s.warning,
        'Possible opposing trend in ' +
          others.map((o) => '[' + (sources.indexOf(o) + 1) + ']').join(', ') +
          '. Compare entities and periods.',
      ]
        .filter(Boolean)
        .join(' ')
    }
  }
  return { query, insight, points, generated, supplemented, sources }
}

// Conservative English-language checks. A match is not proof of entailment.
const units =
  /([+-]?)\s*(USD|EUR|GBP|INR|[$€£₹])?\s*([+-]?)\s*(\d[\d,]*(?:\.\d+)?)\s*(%|percent(?:age points?)?|basis points?|bps|million|billion|trillion|thousand|crore|lakh|mn|bn|[kmb])?(?![a-z\d])/gi
const aliases = {
  $: 'usd',
  '€': 'eur',
  '£': 'gbp',
  '₹': 'inr',
  percent: '%',
  mn: 'million',
  m: 'million',
  bn: 'billion',
  b: 'billion',
  k: 'thousand',
  'basis points': 'bps',
}
const norm = (s) => aliases[s?.toLowerCase()] || s?.toLowerCase() || ''
function values(text) {
  return [...text.matchAll(units)].map(([, sign, currency, after, value, unit]) => ({
    sign: sign || after,
    currency: norm(currency),
    value: value.replaceAll(',', ''),
    unit: norm(unit),
  }))
}
const up = /\b(rose|rises?|increas(?:e|ed|es)|up|grew|growth|gained|higher|climbed)\b/i
const down = /\b(fell|falls?|decreas(?:e|ed|es)|down|declin(?:e|ed|es)|dropped|lower|shrank)\b/i
const neg = /\b(no|never|not|didn't|hasn't|without)\b/i
const metric = /\b(revenue|profit|margin|expenses|earnings|sales|dividends?|costs?|debt)\b/gi
const periods = /\b(?:Q[1-4]|FY\s?\d{2,4}|20\d{2})\b/gi
const tags = (s, re) => (s.match(re) || []).map((x) => x.toLowerCase().replace(/\s/g, ''))
function related(a, b) {
  const x = tags(a, metric),
    y = tags(b, metric)
  return !x.length || !y.length || x.some((i) => y.includes(i))
}
function direction(s) {
  return (Number(up.test(s)) - Number(down.test(s))) * (neg.test(s) ? -1 : 1)
}
// A near-verbatim financial sentence can retain every figure but swap its subject.
// Only compare explicit single-token subjects in matching reporting clauses.
function changedSubject(text, passages) {
  const clause = /(?:^|,\s+)([A-Z][\p{L}&-]+)(?=\s+(?:reported\b|recorded\b|\|))/u
  const name = text.match(clause)?.[1]
  if (!name || !/[0-9]/.test(text)) return false
  const shape = (s, n) =>
    s
      .replace(n, '#')
      .toLowerCase()
      .replace(/[.!?]$/, '')
  let mismatch = false
  for (const p of passages) {
    const other = p.match(clause)?.[1]
    if (!other || shape(text, name) !== shape(p, other)) continue
    if (name.toLowerCase() === other.toLowerCase()) return false
    mismatch = true
  }
  return mismatch
}
export function checkClaim(text, passages) {
  if (changedSubject(text, passages)) return 'Reporting subject mismatch'
  const relevant = passages.filter((p) => related(text, p))
  if (!relevant.length) return 'Metric mismatch'
  const periodsClaimed = tags(text, periods)
  if (periodsClaimed.some((t) => !relevant.some((p) => tags(p, periods).includes(t))))
    return 'Period mismatch'
  for (const amount of values(text)) {
    const found = relevant.filter((p) =>
      values(p).some(
        (v) =>
          v.value === amount.value &&
          (v.sign === '-') === (amount.sign === '-') &&
          (!amount.currency || amount.currency === v.currency) &&
          v.unit === amount.unit,
      ),
    )
    if (!found.length) return 'Figure, sign, currency or scale mismatch'
    if (direction(text) && found.every((p) => direction(p) === -direction(text)))
      return 'Opposite direction'
  }
  if (direction(text) && relevant.every((p) => direction(p) === -direction(text)))
    return 'Opposite direction'
  return ''
}
export function conflict(a, b) {
  if (!direction(a) || direction(a) !== -direction(b)) return false
  if (!tags(a, metric).some((x) => tags(b, metric).includes(x))) return false
  const x = tags(a, periods),
    y = tags(b, periods)
  return !x.length || !y.length || x.every((t) => y.includes(t))
}

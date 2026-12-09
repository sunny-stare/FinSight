import { method } from './report.js'

function element(tag, text, cls) {
  const item = document.createElement(tag)
  if (text) item.textContent = text
  if (cls) item.className = cls
  return item
}
function finding(tag, data) {
  const block = element(tag, data.text)
  if (data.limit) block.prepend(element('b', 'Limitation · '))
  for (const n of data.refs) {
    const ref = element('a', '[' + n + ']', 'ref')
    ref.href = '#citation-' + n
    block.append(' ', ref)
  }
  return block
}

export function renderReport(container, data) {
  const lead = element('section')
  lead.append(element('h2', '01   Insight'), finding('p', data.insight))
  const details = element('section')
  const list = element('ol')
  for (const point of data.points) list.append(finding('li', point))
  details.append(element('h2', '02   Explanation'), list)
  const citations = element('section')
  citations.append(element('h2', '03   Source comparison'), element('p', method, 'method'))
  data.sources.forEach((s, i) => {
    const card = element('article')
    card.id = 'citation-' + (i + 1)
    const heading = element('h3', '[' + (i + 1) + '] ' + s.title)
    const rating = element('b', 'Citation confidence · ' + s.score + '/100', 'score')
    card.append(
      heading,
      element('small', s.origin + ' · ' + (s.headline ? 'Headline only' : 'Document excerpt')),
      rating,
    )
    if (s.links.length) card.append(element('p', 'Cited in ' + s.links.join(', ')))
    if (s.warning) card.append(element('p', s.warning, 'warning'))
    for (const text of s.quotes) card.append(element('blockquote', text))
    if (s.url && s.url.startsWith('https://')) {
      const original = element('a', 'Open original source')
      original.href = s.url
      original.target = '_blank'
      original.rel = 'noopener noreferrer'
      card.append(original)
    }
    citations.append(card)
  })
  container.replaceChildren(element('h1', data.query), lead, details, citations)
}

export function download(container, notice) {
  const heading = element('p', 'FinSight · ' + notice)
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FinSight research report</title><style>body{font:16px/1.6 system-ui;color:#153b34;max-width:780px;margin:4% auto;padding:20px;overflow-wrap:anywhere}section{margin:28px 0}h1{font:32px Georgia}h2,a{color:#115e4d}h2{font-size:18px}article{border:1px solid #ccd6cf;border-radius:12px;padding:18px;margin:16px 0;break-inside:avoid}small,.score{display:block}li{padding:5px}blockquote{border-left:3px solid #397b65;padding-left:14px;margin:16px 0}a{font-weight:bold}.warning{color:#934c19}</style></head><body>' +
    heading.outerHTML +
    container.outerHTML +
    '</body></html>'
  const a = element('a')
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  a.download = 'finsight-report.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

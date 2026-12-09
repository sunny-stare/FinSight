import { report } from './report.js'
import { renderReport, download } from './view.js'
import { search } from './research.js'

const $ = (id) => document.getElementById(id)
function node(tag, text) {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
let docs = [],
  draft = [],
  sources = [],
  question = '',
  mode = 'extract',
  secret = '',
  fresh = false,
  job
const config = await fetch('/api/config')
  .then((r) => r.json())
  .catch(() => ({}))
mode = config.cloud ? 'cloud' : config.local ? 'local' : 'extract'
const names = {
  local: 'Local Ollama',
  cloud: 'FinSight Cloud',
  key: 'Groq',
  extract: 'Evidence only',
}
function modelHint() {
  const choice = $('mode').value
  $('keybox').hidden = choice !== 'key'
  $('hint').textContent = {
    local: config.local
      ? 'Uses Ollama on this computer. No API key required.'
      : 'Local inference is unavailable on this server.',
    cloud: config.cloud
      ? 'Sends selected excerpts to the workspace operator’s model.'
      : 'Cloud is not connected. The operator must configure the model endpoint first.',
    key: 'Your key stays in tab memory and passes through this server to Groq at analysis time. Each analysis makes two requests and may incur charges.',
    extract: 'Shows matching excerpts locally without generating a summary.',
  }[choice]
  $('save').disabled =
    (choice === 'cloud' && !config.cloud) || (choice === 'local' && !config.local)
}
function drawDocs() {
  $('docs').replaceChildren()
  draft.forEach((d, i) => {
    const button = node('button', d.title + ' ×')
    button.type = 'button'
    button.setAttribute('aria-label', 'Remove ' + d.title)
    button.onclick = () => {
      draft.splice(i, 1)
      drawDocs()
    }
    $('docs').append(button)
  })
}
function setup(isNew) {
  fresh = isNew
  $('setup').reset()
  $('heading').textContent = fresh ? 'New workspace' : 'Workspace settings'
  $('save').textContent = fresh ? 'Create workspace' : 'Save changes'
  $('mode').value = fresh ? (config.cloud ? 'cloud' : config.local ? 'local' : 'extract') : mode
  $('key').placeholder =
    !fresh && secret ? 'Leave blank to keep current key' : 'Enter your Groq key'
  draft = fresh ? [] : [...docs]
  $('error').textContent = ''
  drawDocs()
  modelHint()
  $('modal').showModal()
}
const sourceLimit = 10

function canAdd(text) {
  let error = ''
  if (!text) error = 'Paste the document text before adding it.'
  else if (draft.some((doc) => doc.text === text))
    error = 'This document is already in the workspace.'
  else if (draft.length >= sourceLimit)
    error = 'Remove a document to add another. The workspace holds ' + sourceLimit + '.'
  $('error').textContent = error
  return !error
}

function ingest() {
  const text = $('body').value.trim()
  if (!canAdd(text)) return false
  draft.push({
    title: $('name').value.trim() || 'Document ' + (draft.length + 1),
    text,
    origin: 'Workspace document',
  })
  $('name').value = $('body').value = $('error').textContent = ''
  drawDocs()
  return true
}
$('new').onclick = () => setup(true)
$('settings').onclick = () => setup(false)
$('close').onclick = () => $('modal').close()
$('modal').onclose = () => {
  $('key').value = ''
  draft = []
}
$('mode').onchange = modelHint
$('add').onclick = ingest
$('import').onclick = async () => {
  const current = draft
  $('import').disabled = true
  try {
    const r = await fetch('/api/article', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: $('url').value.trim(),
    })
    const doc = await r.json()
    if (current !== draft) return
    if (!r.ok) throw Error()
    if (!canAdd(doc.text)) return
    draft.push({ ...doc, origin: 'Imported document' })
    $('url').value = $('error').textContent = ''
    drawDocs()
  } catch {
    if (current === draft) $('error').textContent = 'Import failed. Paste the article text instead.'
  } finally {
    $('import').disabled = false
  }
}
$('setup').onsubmit = (e) => {
  e.preventDefault()
  const next = $('mode').value
  const key = $('key').value.trim() || (!fresh && secret)
  if (next === 'key' && !key) {
    $('error').textContent = 'Enter a Groq API key.'
    return
  }
  if (($('body').value || $('name').value) && !ingest()) return
  if (fresh && docs.length && !confirm('Replace this workspace and its documents?')) return
  secret = next === 'key' ? key : ''
  mode = next
  docs = draft
  $('modal').close()
  if (fresh) {
    question = ''
    $('q').value = ''
    clear()
    $('q').focus()
  } else $('search').requestSubmit()
}
function clear() {
  job?.abort()
  $('results').hidden = $('output').hidden = true
  $('list').replaceChildren()
  $('answer').replaceChildren()
  $('status').textContent = ''
  document.body.classList.remove('active')
}
$('q').oninput = () => {
  if ($('q').value.trim() !== question) clear()
}
function selection() {
  return sources.filter((s, i) => $('source' + i).checked)
}
function update() {
  job?.abort()
  $('output').hidden = true
  $('status').textContent = ''
  const n = selection().length
  sources.forEach((_, i) => {
    const box = $('source' + i)
    box.disabled = n >= sourceLimit && !box.checked
  })
  $('analyze').disabled = !n || n > sourceLimit
  $('count').textContent = n + ' selected · ' + names[mode]
}
function parseFeed(xml, releases = false) {
  const feed = new DOMParser().parseFromString(xml, 'application/xml')
  if (!feed.querySelector('rss')) throw Error()
  return [...feed.querySelectorAll('item')]
    .slice(0, 25)
    .map((item) => {
      const read = (tag) => item.querySelector(tag)?.textContent.trim() || ''
      return {
        title: read('title'),
        url: read('link'),
        origin:
          (releases ? 'Federal Reserve' : read('source')) + ' · ' + read('pubDate').slice(0, 16),
        headline: true,
        direct: releases,
      }
    })
    .filter(
      (d) =>
        d.title &&
        d.url.startsWith(releases ? 'https://www.federalreserve.gov/' : 'https://news.google.com/'),
    )
}
$('search').onsubmit = async (e) => {
  e.preventDefault()
  clear()
  question = $('q').value.trim()
  if (!question) return
  document.body.classList.add('active')
  const task = (job = new AbortController())
  $('status').textContent = 'Searching…'
  sources = [...docs].sort((a, b) => search([b], question).length - search([a], question).length)
  const releases = fetch('/api/releases', { signal: task.signal })
    .then((r) => r.text())
    .then((xml) =>
      parseFeed(xml, true)
        .filter((d) => search([{ text: d.title }], question).length)
        .slice(0, 5),
    )
    .catch(() => [])
  let failed = false
  try {
    const r = await fetch('/api/news?q=' + encodeURIComponent(question), { signal: task.signal })
    if (!r.ok) throw Error()
    const hits = parseFeed(await r.text())
    if (task.signal.aborted) return
    sources.push(...hits)
  } catch {
    failed = true
  }
  if (task.signal.aborted) return
  const direct = await releases
  if (task.signal.aborted) return
  sources.splice(docs.length, 0, ...direct)
  sources = sources.filter((s, i, all) => !s.url || all.findIndex((d) => d.url === s.url) === i)
  $('results').hidden = false
  $('scope').textContent =
    (failed ? 'News feed unavailable. ' : '') +
    (sources.length
      ? sources.length +
        (sources.length === 1 ? ' source.' : ' sources.') +
        ' Select up to ' +
        sourceLimit +
        '.'
      : 'No matches. Try another keyword or add a document.')
  sources.forEach((s, i) => {
    const row = node('div', '')
    row.className = 'item'
    const check = node('input', '')
    check.type = 'checkbox'
    check.id = 'source' + i
    check.onchange = update
    const label = node('label', s.title)
    label.htmlFor = check.id
    const span = node('span', '')
    span.append(
      label,
      node(
        'small',
        s.origin +
          (s.direct
            ? ' · Full text fetched during analysis'
            : s.headline
              ? ' · Headline only'
              : ''),
      ),
    )
    row.append(check, span)
    if (s.url) {
      const link = node('a', 'Open')
      link.setAttribute('aria-label', 'Open ' + s.title + ' in a new tab')
      link.href = s.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      row.append(link)
    }
    row.onclick = (e) => {
      if (e.target === row || e.target === span) check.click()
    }
    $('list').append(row)
  })
  update()
}
$('analyze').onclick = async () => {
  let chosen = selection()
  if (!chosen.length || chosen.length > sourceLimit) return
  const task = (job = new AbortController())
  $('analyze').disabled = true
  $('count').textContent = 'Retrieving evidence…'
  $('output').hidden = true
  $('export').hidden = true
  let answer = ''
  try {
    chosen = await Promise.all(
      chosen.map(async (s) => {
        if (!s.direct) return s
        try {
          const r = await fetch('/api/article', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: s.url,
            signal: task.signal,
          })
          if (!r.ok) throw Error()
          return { ...s, text: (await r.json()).text, headline: false }
        } catch {
          return { ...s, origin: s.origin + ' · Import failed' }
        }
      }),
    )
    if (task.signal.aborted) return
    const documents = chosen.filter((d) => !d.headline)
    let passages = [],
      route = 'Headlines only'
    if (documents.length) {
      try {
        if (mode === 'extract') throw Error()
        const r = await fetch('/api/retrieve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: task.signal,
          body: JSON.stringify({ query: question, documents: documents.map((d) => d.text) }),
        })
        if (!r.ok) throw Error()
        passages = (await r.json()).passages
        route = 'Local retrieval · BM25 + BGE for multi-chunk documents'
      } catch {
        route = 'Browser keyword retrieval'
        passages = documents.map(
          (d) =>
            search([d], question)
              .map((x) => x.quote)
              .join(' ') || d.text,
        )
      }
    }
    if (task.signal.aborted) return
    const excerpts = chosen.map((s) =>
      (s.headline
        ? 'Headline: ' + s.title
        : 'Document: ' + s.title + '\n' + passages.shift()
      ).slice(0, 1800),
    )
    $('count').textContent = 'Analyzing and checking claims…'
    if (mode !== 'extract') {
      const headers = { 'Content-Type': 'application/json' }
      if (mode === 'key') headers['X-Provider-Key'] = secret
      const r = await fetch('/api/analyze', {
        method: 'POST',
        headers,
        signal: task.signal,
        body: JSON.stringify({ mode, query: question, sources: excerpts }),
      })
      if (!r.ok) throw Error()
      answer = (await r.json()).answer
    }
    if (task.signal.aborted) return
    const data = report(question, chosen, excerpts, answer)
    $('notice').textContent = data.generated
      ? names[mode] + (data.supplemented ? ' · Includes extracted evidence or limitations' : '')
      : mode === 'extract'
        ? 'Evidence only'
        : 'Model output could not be validated · Showing excerpts only'
    $('notice').textContent += ' · ' + route + (mode === 'extract' ? '' : ' · Two model passes')
    renderReport($('answer'), data)
    $('export').hidden = false
  } catch {
    if (task.signal.aborted) return
    $('answer').replaceChildren()
    $('notice').textContent = 'Analysis failed'
    $('answer').textContent =
      'Check your model or key in workspace settings, or choose Evidence only.'
  }
  $('count').textContent = chosen.length + ' selected · ' + names[mode]
  $('analyze').disabled = false
  $('output').hidden = false
  $('output').scrollIntoView({ block: 'start' })
}
$('export').onclick = () => download($('answer'), $('notice').textContent)

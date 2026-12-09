import { analyze, cloudReady, news } from './models.js'
export const publishers = [
  'www.sec.gov',
  'www.federalreserve.gov',
  'www.apple.com',
  'blogs.microsoft.com',
  'nvidianews.nvidia.com',
]
export function allowed(raw) {
  const u = new URL(raw)
  if (
    u.protocol !== 'https:' ||
    u.port ||
    u.username ||
    u.password ||
    !publishers.includes(u.hostname)
  )
    throw Error('Unsupported publisher. Paste the article text instead.')
  return u
}
export async function article(raw, fetcher = fetch) {
  const url = allowed(raw)
  const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(9000) })
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
    throw Error('Publisher unavailable. Paste article text instead.')
  let html = '',
    size = 0
  const decoder = new TextDecoder()
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > 1500000) throw Error('Page too large. Paste an excerpt instead.')
    html += decoder.decode(chunk, { stream: true })
  }
  html += decoder.decode()
  const clean = (s) =>
    s
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
  const paragraphs =
    html
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || []
  const text = paragraphs
    .map(clean)
    .filter((s) => s.length > 45)
    .join('\n')
  if (text.length < 100 || text.length > 60000)
    throw Error('Could not isolate an article. Paste an excerpt instead.')
  return {
    title: clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || url.hostname).slice(0, 150),
    text,
    url: url.href,
  }
}
export default {
  async fetch(req, env = {}) {
    const path = new URL(req.url).pathname
    const headers = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'",
    }
    if (path === '/api/config')
      return Response.json({ cloud: cloudReady(env), local: env.LOCAL_OLLAMA === '1' }, { headers })
    if (path === '/api/releases' && req.method === 'GET') {
      try {
        const r = await fetch('https://www.federalreserve.gov/feeds/press_all.xml', {
          redirect: 'error',
          signal: AbortSignal.timeout(6000),
        })
        if (!r.ok) throw Error()
        return new Response(await r.text(), {
          headers: { ...headers, 'Content-Type': 'application/xml' },
        })
      } catch {
        return new Response(null, { status: 502 })
      }
    }
    if (path === '/api/news' && req.method === 'GET') {
      try {
        return new Response(await news(new URL(req.url).searchParams.get('q')), {
          headers: { ...headers, 'Content-Type': 'application/xml' },
        })
      } catch {
        return Response.json({ error: 'Feed unavailable' }, { status: 502, headers })
      }
    }
    if (path === '/api/analyze' && req.method === 'POST') {
      if (
        req.headers.get('content-type') !== 'application/json' ||
        Number(req.headers.get('content-length') || Infinity) > 120000 ||
        (req.headers.has('origin') && req.headers.get('origin') !== new URL(req.url).origin)
      )
        return new Response(null, { status: 400, headers })
      try {
        const answer = await analyze(
          await req.json(),
          env,
          fetch,
          req.headers.get('X-Provider-Key') || '',
        )
        return Response.json({ answer }, { headers })
      } catch {
        return Response.json(
          { error: 'Model unavailable. Check workspace settings or choose Evidence only.' },
          { status: 502, headers },
        )
      }
    }
    if (path === '/api/article' && req.method === 'POST') {
      try {
        if (
          req.headers.get('content-type') !== 'text/plain' ||
          Number(req.headers.get('content-length') || Infinity) > 2048
        )
          throw Error('Invalid URL request')
        return Response.json(await article(await req.text()), { headers })
      } catch (e) {
        return Response.json(
          { error: 'Import failed. Check the publisher and URL, or paste the article text.' },
          { status: 422, headers },
        )
      }
    }
    const file = Object.hasOwn(assets, path) && assets[path]
    return file && req.method === 'GET'
      ? new Response(file[1], {
          headers: { ...headers, 'Content-Type': file[0] + '; charset=utf-8' },
        })
      : new Response('Not found', { status: 404, headers })
  },
}

import { createServer } from 'node:http'
import worker from './dist/server/index.js'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline'
const python = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
const token = randomUUID()
let port
if (existsSync(python)) {
  const child = spawn(python, ['backend.py'], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, RETRIEVAL_TOKEN: token, HF_HUB_OFFLINE: '1' },
  })
  createInterface({ input: child.stdout }).once('line', (line) => {
    if (/^\d+$/.test(line)) port = Number(line)
  })
  child.on('exit', () => {
    port = undefined
  })
  child.on('error', () => console.warn('Python retrieval unavailable'))
  process.on('exit', () => child.kill())
}
createServer(async (req, res) => {
  try {
    const request = new Request('http://' + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'POST' ? req : undefined,
      duplex: 'half',
    })
    if (!['127.0.0.1:4173', 'localhost:4173'].includes(req.headers.host))
      return res.writeHead(403).end()
    if (req.url === '/api/retrieve') {
      if (!port) return res.writeHead(503).end()
      if (
        req.method !== 'POST' ||
        req.headers['content-type'] !== 'application/json' ||
        !Number(req.headers['content-length']) ||
        Number(req.headers['content-length']) > 2500000 ||
        (req.headers.origin && req.headers.origin !== new URL(request.url).origin)
      )
        return res.writeHead(400).end()
      const response = await fetch('http://127.0.0.1:' + port + '/retrieve', {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'X-Internal': token },
        body: await request.text(),
        signal: AbortSignal.timeout(120000),
      })
      res.writeHead(response.status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      return res.end(response.ok ? await response.text() : '{}')
    }
    const result = await worker.fetch(request, { ...process.env, LOCAL_OLLAMA: '1' })
    res.writeHead(result.status, Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {
    res.writeHead(400).end()
  }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))

import { execFileSync } from 'node:child_process'

// Read the index so partially staged files are checked exactly as committed.
const git = (...args) => execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 })
const entries = git('ls-files', '--stage', '-z').toString().split('\0').filter(Boolean)
const local = /^(?:AGENTS\.md|CLAUDE\.md|GEMINI\.md|TASKS\.md|\.cursorrules|\.cursor|\.antigravity|\.openai|\.env.*|\.dev\.vars.*|\.venv|__pycache__|node_modules|dist|coverage|\.pytest_cache|\.coverage|.*\.(?:pem|key|p12|pfx|pkl|pyc|log))$/i
const secret = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|\b(?:sk-(?:proj-|ant-)?[\w-]{32,}|gh[pousr]_[\w]{30,}|github_pat_[\w]{40,}|AKIA[A-Z0-9]{16}|AIza[\w-]{35})|\b(?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*["'][^"'\s]{16,}["']/i

function reject(path, reason) {
  console.error(`${JSON.stringify(path)}: ${reason}`)
  process.exitCode = 1
}

for (const entry of entries) {
  const tab = entry.indexOf('\t')
  const [mode, hash] = entry.slice(0, tab).split(' ')
  const path = entry.slice(tab + 1)
  if (/^(?:ARCHITECTURE\.md$|scratch(?:-prompts)?\/)/i.test(path) ||
      path.split('/').some(part => local.test(part) && part !== '.env.example')) {
    reject(path, 'local or generated file')
    continue
  }
  if (mode === '160000') continue
  const content = git('cat-file', 'blob', hash)
  if (!content.includes(0) && secret.test(content.toString())) {
    reject(path, 'possible credential in staged content')
  }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('portable builds remove hosted metadata and preserve local settings', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'finsight-build-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const file of [
    'index.html',
    'style.css',
    'app.js',
    'report.js',
    'research.js',
    'verify.js',
    'view.js',
    'worker.js',
    'models.js',
  ]) {
    copyFileSync(file, join(cwd, file))
  }
  const build = (...args) => execFileSync(process.execPath, [resolve('build.js'), ...args], { cwd })
  const local = join(cwd, '.openai', 'hosting.json')
  const output = join(cwd, 'dist', '.openai', 'hosting.json')
  build()
  assert.equal(existsSync(output), false)
  mkdirSync(join(cwd, '.openai'))
  const settings = JSON.stringify({ project_id: 'test' })
  writeFileSync(local, settings)
  build('--hosted')
  assert.equal(readFileSync(output, 'utf8'), settings)
  build()
  assert.equal(existsSync(output), false)
  assert.equal(readFileSync(local, 'utf8'), settings)
})

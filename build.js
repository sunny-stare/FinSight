import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const assets = {
  '/': ['text/html', read('index.html')],
  '/style.css': ['text/css', read('style.css')],
}
for (const name of ['app', 'report', 'research', 'verify', 'view']) {
  assets['/' + name + '.js'] = ['text/javascript', read(name + '.js')]
}

// Inline the provider module so the worker remains a single deployable file.
const worker = read('worker.js')
const providerImport = /^import\s*\{[^}]+\}\s*from\s*['"]\.\/models\.js['"];?/m
if (!providerImport.test(worker)) throw new Error('Expected worker to import models.js')
const bundle = [
  'const assets=' + JSON.stringify(assets) + ';',
  read('models.js'),
  worker.replace(providerImport, ''),
].join('\n')

mkdirSync('dist/server', { recursive: true })
const config = 'dist/.openai/hosting.json'
rmSync(config, { force: true })
if (process.argv.includes('--hosted')) {
  mkdirSync('dist/.openai', { recursive: true })
  copyFileSync('.openai/hosting.json', config)
}
writeFileSync('dist/server/index.js', bundle)

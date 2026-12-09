import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search} from '../research.js'
import {article,allowed} from '../worker.js'
import worker from '../dist/server/index.js'
const docs=[{text:'Orchid Robotics reported annual revenue of $42 million in 2025. Costs fell.'},{text:'Operating margin rose.'}]
test('quote stays attached to the correct source',()=>{
 const [result]=search(docs,'What was the annual revenue of Orchid Robotics in 2025?')
 assert.equal(result.index,0)
 assert.equal(result.quote,'Orchid Robotics reported annual revenue of $42 million in 2025.')
 assert.equal(search(docs,'Operating margin')[0].index,1)
})
test('abstain on unrelated questions and empty input',()=>{
 for(const q of ['','what is the','dividends'])assert.deepEqual(search(docs,q),[])
})
test('only supported HTTPS publishers',()=>{
 for(const u of ['http://www.sec.gov','https://example.org','https://www.sec.gov:444'])assert.throws(()=>allowed(u))
})
test('bounded import with mocked publisher',async()=>{
 const url='https://www.sec.gov/news'
 const mock=async(u,opts)=>{
  assert.equal(opts.redirect,'error')
  return new Response('<title>Results</title><p>'+docs[0].text.repeat(2)+'</p>',{headers:{'Content-Type':'text/html'}})
 }
 assert.equal((await article(url,mock)).title,'Results')
 await assert.rejects(article(url,async()=>new Response('',{status:403})))
})
test('built worker serves the desk and handles bad requests',async()=>{
 for(const path of ['/','/app.js','/research.js','/style.css','/unknown']){
 const r=await worker.fetch(new Request('https://example.org'+path))
 assert.equal(r.status,path==='/unknown'?404:200)
 assert.ok(r.headers.has('Content-Security-Policy'))
 }
 const bad=await worker.fetch(new Request('https://example.org/api/article',{method:'POST',body:'invalid'}))
 assert.equal(bad.status,422)
})

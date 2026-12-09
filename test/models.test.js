import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,cloudReady,news} from '../models.js'
const selection={query:'Revenue',sources:['Document: Revenue rose 5%.']}
const env={MODEL_URL:'https://inference.example/v1/chat/completions',MODEL_TOKEN:'operator-test',MODEL_NAME:'custom'}
for(const mode of ['key','cloud','local']){
 test(mode+' sends only selected evidence to the configured route',async()=>{
   let calls=0
   const fake=async(url,options)=>{
     const data=JSON.parse(options.body)
     if(++calls===2){
       assert.equal(data.messages[2].content,'5% [1]')
       assert.match(data.messages[3].content,/Audit/)
     }
     assert.equal(url,{key:'https://api.groq.com/openai/v1/chat/completions',cloud:env.MODEL_URL,local:'http://127.0.0.1:11434/api/chat'}[mode])
     assert.equal(options.headers.Authorization,{key:'Bearer user-test',cloud:'Bearer operator-test',local:undefined}[mode])
     assert.equal(JSON.parse(data.messages[1].content).sources[0].text,selection.sources[0])
     assert.equal(options.redirect,'error')
     const message={content:'5% [1]'}
     return Response.json(mode==='local'?{message}:{choices:[{message}]})
   }
   assert.equal(await analyze({...selection,mode},{...env,LOCAL_OLLAMA:'1'},fake,'user-test'),'5% [1]')
   assert.equal(calls,2)
 })
}
test('no silent provider fallback or empty analysis',async()=>{
 assert.equal(cloudReady({}),false)
 for(const mode of ['key','cloud','local'])await assert.rejects(analyze({...selection,mode},{}),/Unavailable/)
 await assert.rejects(analyze({...selection,mode:'cloud',sources:[]},env),/Invalid/)
})
test('keyword stays within the feed query parameter',async()=>{
 await news('bank & energy',async url=>{
   assert.equal(url.searchParams.get('q'),'bank & energy')
   return new Response('<rss></rss>')
 })
})
test('only local inference retries a server error and stops after one retry',async()=>{
 for(const mode of ['local','cloud','key']){
   let calls=0
   const fail=async()=>{calls++;return new Response(null,{status:500})}
   await assert.rejects(analyze({...selection,mode},{...env,LOCAL_OLLAMA:'1'},fail,'test'),/Provider failed/)
   assert.equal(calls,mode==='local'?2:1)
 }
})

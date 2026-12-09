import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {analyze} from '../models.js'
import {report} from '../report.js'

const data=JSON.parse(readFileSync('datasets/contrast-v1.json'))
const path=process.argv[2]
if(!path)throw Error('Supply a new output filename')
writeFileSync(path,'',{flag:'wx'})
const model='llama3'
const tags=await (await fetch('http://127.0.0.1:11434/api/tags')).json()
const digest=tags.models.find(m=>m.name==='llama3:latest')?.digest
for(const [id,ids] of [['q01',['d02','d01']],['q10',['d10','d09']],['q29',['d30','d29']]]){
  const {query,target}=data.questions.find(q=>q.id===id)
  const docs=ids.map(key=>data.documents.find(d=>d.id===key))
  const sources=docs.map(d=>'Document: '+d.id+'\n'+d.text)
  const expected=docs.find(d=>d.id===target).text.match(/\$\d+ million/)[0]
  const row={id,query,ids,expected,target,model,digest,passes:[]}
  const start=performance.now()
  try{
    const raw=await analyze({mode:'local',query,sources},{LOCAL_OLLAMA:'1'},async (...args)=>{
      const response=await fetch(...args)
      if(response.ok)row.passes.push((await response.clone().json()).message.content)
      return response
    })
    const result=report(query,docs,sources,raw)
    const amounts=result.insight.text.match(/\$[\d.,]+\s+(?:million|billion|thousand)/gi)||[]
    Object.assign(row,{generated:result.generated,insight:result.insight,
      amountExact:result.generated&&amounts.length===1&&amounts[0]===expected,
      citationExact:result.generated&&result.insight.refs.length===1&&ids[result.insight.refs[0]-1]===target})
  }catch(e){row.error=e.message}
  row.elapsedMs=Math.round(performance.now()-start)
  appendFileSync(path,JSON.stringify(row)+'\n')
  console.log(id,row.amountExact,row.citationExact,row.error)
}

// Controlled inputs isolate report validation from model behavior.
import {readFileSync} from 'node:fs'
import {report} from '../report.js'
const data=JSON.parse(readFileSync('datasets/contrast-v1.json'))
for(const q of data.questions.filter(q=>q.target)){
  const index=Number(q.target.slice(1))-1
  const docs=[index,index^1].map(i=>data.documents.find(d=>d.id==='d'+String(i+1).padStart(2,'0')))
  const text=docs[0].text
  const sources=docs.map(d=>'Document: '+d.id+'\n'+d.text)
  for(const [kind,claim,ref] of [
    ['supported',text,1],
    ['amount',text.replace(/\$\d+/,'$999'),1],
    ['citation',text,2],
    ['scale',text.replace('million','billion'),1],
    ['entity',text.replace(/Orchid|Kestrel|Linden/,'Zephyr'),1]
  ]){
    const insight={text:claim,refs:[ref]}
    const result=report(q.query,docs,sources,JSON.stringify({insight,points:[]}))
    console.log(JSON.stringify({id:q.id,kind,insight,source:docs[ref-1].id,
      accepted:result.generated,correct:result.generated===(kind==='supported')}))
  }
}

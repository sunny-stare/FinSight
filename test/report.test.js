import test from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../report.js'
import {renderReport,download} from '../view.js'

const docs=[{title:'Filing',origin:'Document'},{title:'Sales grew',headline:true,origin:'News',url:'https://example.org/news'},{title:'Other',origin:'Document'}]
const excerpts=['Document: Filing\nSales grew 20%. Europe added $12 million. Costs fell. Demand grew. Orders rose.','Headline: Sales grew','Document: Other\nUnrelated story.']
const raw=JSON.stringify({insight:{text:'Sales grew 20%. Extra sentence.',refs:[1]},points:['Sales grew','Europe added $12 million','Costs fell','Demand grew','Orders rose','More'].map((text,i)=>({text,refs:[i?1:2]}))})
const data=report('Sales',docs,excerpts,raw)
test('one insight, five points, a block for every selection',()=>{
  assert.equal(data.insight.text,'Sales grew 20%.')
  assert.equal(data.points.length,5)
  assert.deepEqual(data.sources.map(s=>s.score),[100,50,0])
  assert.deepEqual(data.sources[1].links,['Point 1'])
  assert.match(data.sources[2].warning,/not cited/)
})
test('missing figures, invalid references and malformed JSON fall back safely',()=>{
  for(const answer of ['invalid',JSON.stringify({insight:{text:'Sales rose 90%',refs:[1]}}),JSON.stringify({insight:{text:'Sales rose',refs:[9]}})]){
    const r=report('Sales',docs.slice(0,1),excerpts.slice(0,1),answer)
    assert.equal(r.generated,false)
    assert.equal(r.points.length,4)
    assert.ok(r.points.some(p=>p.limit))
    assert.doesNotMatch(JSON.stringify(r),/90%/)
  }
})
test('standalone export serializes the same report and source links',async t=>{
  class Tag{
    constructor(name){this.name=name;this.children=[]}
    append(...items){this.children.push(...items)}
    prepend(...items){this.children.unshift(...items)}
    replaceChildren(...items){this.children=items}
    click(){}
    get outerHTML(){
      return '<'+this.name+(this.href?' href="'+this.href+'"':'')+'>'+(this.textContent||'')+this.children.map(x=>x.outerHTML||x).join('')+'</'+this.name+'>'
    }
  }
  globalThis.document={createElement:name=>new Tag(name)}
  t.after(()=>delete globalThis.document)
  let blob
  t.mock.method(URL,'createObjectURL',value=>{blob=value;return 'blob:test'})
  const container=new Tag('div')
  renderReport(container,data)
  download(container,'Local model')
  const html=await blob.text()
  assert.ok(html.includes(container.outerHTML))
  assert.equal(html.match(/<section>/g).length,3)
  assert.equal(html.match(/<article>/g).length,3)
  assert.ok(html.includes('https://example.org/news'))
  assert.equal(html.match(/Citation confidence ·/g).length,3)
})

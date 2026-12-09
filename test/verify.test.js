import test from 'node:test'
import assert from 'node:assert/strict'
import {checkClaim,conflict} from '../verify.js'
import {report} from '../report.js'

test('reject reversed trends, changed signs, scale, currency, period and metric',()=>{
 const evidence=['Q2 revenue increased by $20 million.']
 for(const text of ['Q2 revenue decreased by $20 million.', 'Q2 revenue did not increase by $20 million.',
  'Q2 revenue increased by €20 million.', 'Q2 revenue increased by $20 billion.',
  'Q1 revenue increased by $20 million.', 'Q2 profit increased by $20 million.',
  'Q2 revenue increased by -$20 million.'])assert.ok(checkClaim(text,evidence),text)
 assert.equal(checkClaim('Q2 revenue grew by USD 20 million.',evidence),'')
 assert.ok(checkClaim('Margin rose 20%.',['Margin rose 20 basis points.']))
})
test('surface possible contradictions for the same metric and period',()=>{
 assert.equal(conflict('Q2 revenue grew.','Q1 revenue fell.'),false)
 const docs=[{title:'A'},{title:'B'}]
 const result=report('Revenue',docs,['Document: A\nQ2 revenue grew 5%.','Document: B\nQ2 revenue fell 5%.'],'')
 for(const s of result.sources)assert.match(s.warning,/opposing trend/)
})
test('unsupported reversal is not published as a generated answer',()=>{
 const r=report('Revenue',[{title:'A'}],['Document: A\nRevenue fell 20%.'],JSON.stringify({insight:{text:'Revenue grew 20%.',refs:[1]}}))
 assert.equal(r.generated,false)
 assert.equal(r.insight.text,'Revenue fell 20%.')
})

test('guard near-verbatim reporting subjects without requiring verbatim prose',()=>{
 const a='Juniper reported sales of $12 million.'
 const b='Cedar reported sales of $12 million.'
 assert.equal(checkClaim(a,[b]),'Reporting subject mismatch')
 assert.equal(checkClaim(a,[b,a]),'')
 assert.equal(checkClaim('Juniper recorded $12 million in sales.',[a]),'')
 assert.equal(checkClaim('Cedar reported sales of $12 million.',[a,b]),'')
})

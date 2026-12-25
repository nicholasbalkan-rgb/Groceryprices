import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSearch,search,sweep,terms} from '../backend/shelf.mjs'

test('search keeps priced grocery listings and drops the rest',()=>{
  const until='2026-12-30T04:59:59+00:00'
  const {online,flyers}=parseSearch({
    ecom_items:[
      {merchant:'Walmart',name:'Milk 2 L',sku:'1',current_price:4.97,original_price:5.97,image_url:'https://f.wishabi.net/milk.jpg'},
      {merchant:'Walmart',name:'No price',sku:'2',current_price:null},
      {merchant:'RONA & RONA +',name:'Bar fridge',sku:'3',current_price:99}],
    items:[
      {id:9,merchant_name:'Safeway',name:'Apples',current_price:1.99,original_price:null,post_price_text:'lb',valid_from:until,valid_to:until},
      {id:10,merchant_name:'Safeway',name:'No date',current_price:1}]})
  assert.deepEqual(online,[{store:'Walmart',name:'Milk 2 L',sku:'1',current:497,regular:597,photo:'https://f.wishabi.net/milk.jpg'}])
  assert.equal(flyers.length,1)
  assert.deepEqual([flyers[0].current,flyers[0].regular,flyers[0].terms],[199,null,'lb'])
  assert.equal(flyers[0].photo,null)
  assert.deepEqual(parseSearch({}),{online:[],flyers:[]})
})
test('a multi-buy flyer price keeps its quantity',()=>{
  const deal=pre=>parseSearch({items:[{id:1,merchant_name:'Safeway',name:'Pepsi',current_price:16,pre_price_text:pre,valid_to:'2026-12-30'}]}).flyers[0].count
  assert.deepEqual(['2/','3 for','2 FOR','only',null,'50% off'].map(deal),[2,3,2,1,1,1])
})
test('search reports refusals instead of empty results',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:403}))
  await assert.rejects(search('milk','T2G0G1'),/403/)
})
test('sweep checks every term, merges repeats and stops when nothing works',async()=>{
  const seen=[]
  const ok=await sweep(async term=>{seen.push(term);return {online:[{store:'Walmart',sku:'1',name:term,current:1}]}},0)
  assert.deepEqual(seen.sort(),terms.slice().sort())
  assert.equal(new Set(terms).size,terms.length)
  assert.equal(ok.rows.length,1)
  let calls=0
  await sweep(async()=>{calls++;throw Error()},0)
  assert.ok(calls<20)
})
test('Worker code never imports Node modules',async()=>{
  const {readFileSync}=await import('node:fs')
  const seen=new Set()
  const walk=file=>{
    if(seen.has(file.href))return
    seen.add(file.href)
    for(const [,path] of readFileSync(file,'utf8').matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)){
      assert.ok(!path.startsWith('node:'),file.pathname+' imports '+path)
      if(path.endsWith('.mjs'))walk(new URL(path,file))
    }
  }
  walk(new URL('../backend/worker.mjs',import.meta.url))
  assert.ok(seen.size>=5)
})
test('flyer wording says what one price buys',async()=>{
  const {soldBy}=await import('../backend/shelf.mjs')
  for(const [after,unit] of [['LB','lb'],['/lb $14.31/kg','lb'],['EA.','each'],['/100 g','100g'],['OVER LIMIT PAY 13 EA','each'],['PK','pack'],['*and under',null],['700 ml',null],[null,null]])
    assert.equal(soldBy(after,null),unit,String(after))
  assert.equal(soldBy('or 3.55 ea','2/'),null)
})

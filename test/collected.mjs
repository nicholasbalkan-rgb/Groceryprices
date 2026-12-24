import test from 'node:test'
import assert from 'node:assert/strict'
import {collected,priceRow} from '../backend/collected.mjs'
const secret='x'.repeat(40)
const row={name:'Apples',sku:'123',store:'Local Grocer',area:'Calgary',at:new Date().toISOString(),current:399,regular:null}
const reply=(body,status=200)=>({body,status})
const post=(token,rows=[row])=>({method:'POST',headers:new Headers({'Authorization':'Bearer '+token,'content-length':'200'}),json:async()=>({rows})})
test('public writes fail closed before using D1',async()=>{
  assert.equal((await collected(post(secret),{},reply)).status,503)
  const env={MARKET_LIST_PUBLISH_KEY:secret}
  assert.equal((await collected(post('wrong'),env,reply)).status,401)
  assert.equal((await collected(post(secret,[{...row,current:-1}]),env,reply)).status,400)
  assert.equal((await collected(post(secret,Array(41).fill(row)),env,reply)).status,400)
})
test('only product fields reach the public database',async()=>{
  assert.deepEqual(priceRow({...row,privateValue:'test'}),row)
  let saved=[]
  const DB={exec:async()=>{},prepare:()=>({bind:(...args)=>args}),batch:async data=>{saved=data}}
  assert.equal((await collected(post(secret),{DB,MARKET_LIST_PUBLISH_KEY:secret},reply)).status,200)
  assert.deepEqual(JSON.parse(saved[0][2]),row)
})

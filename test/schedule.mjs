import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {runBatch,catalogue,total,batchSize,month} from '../backend/schedule.mjs'

function database(){
  const sql=new DatabaseSync(':memory:')
  return {
    exec:s=>sql.exec(s),
    prepare:s=>({bind:(...args)=>({
      run:()=>sql.prepare(s).run(...args),
      all:()=>({results:sql.prepare(s).all(...args)})
    })}),
    batch:commands=>commands.forEach(x=>x.run())
  }
}
test('initial sweep covers all URLs once, waits, then restarts on the first',async t=>{
  const db=database(),start=Date.UTC(2026,10,10,15)
  const visited=[],flyers=[]
  const tick=time=>runBatch(db,time,city=>flyers.push(city))
  t.mock.method(globalThis,'fetch',async input=>{
    const url=String(input)
    if(url.includes('openfoodfacts.org'))return Response.json({items:[]})
    visited.push(url)
    return new Response('<script type="application/ld+json">{"@type":"Product","name":"Test","offers":{"priceCurrency":"CAD","price":4.15}}</script>')
  })
  const n=4+Math.ceil(total/batchSize)
  for(let i=0;i<n;i++)await tick(start+i*60000)
  assert.deepEqual(flyers,['T2G0G1','V1Y1A1'])
  assert.equal(new Set(visited).size,total)
  assert.equal(visited.length,total)
  const data=await catalogue(db,start+n*60000)
  assert.equal(data.checked,total)
  assert.equal(data.successful,total)
  assert.equal(data.regular,0)
  assert.deepEqual(data.nearby.V1Y1A1.rows,[])
  const next=Date.UTC(2026,11,1,9)
  await tick(next-60000)
  assert.equal(visited.length,total)
  assert.equal(month(next-1),'2026-11')
  assert.equal(month(next),'2026-12')
  await tick(next)
  await tick(next+60000)
  await tick(next+120000)
  await tick(next+120000)
  assert.equal(visited.length,total+batchSize)
  assert.equal(flyers.length,2)
  const partial=await catalogue(db,next+120000)
  assert.equal(partial.checked,batchSize)
  assert.equal(partial.rows.length,total)
})
test('failed checks are counted separately and never produce prices',async t=>{
  const db=database(),start=Date.UTC(2026,10,10)
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:403}))
  for(let i=0;i<5;i++)await runBatch(db,start+i*60000,()=>{})
  const data=await catalogue(db,start+300000)
  assert.equal(data.checked,batchSize)
  assert.equal(data.rows.length,0)
  assert.equal(data.nearby.T2G0G1.rows,null)
})

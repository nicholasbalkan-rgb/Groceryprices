import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {refresh,catalogue,target} from '../backend/schedule.mjs'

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
test('96 daily slots cover four chains with 24 distinct products each',()=>{
  const urls=Array.from({length:96},(_,i)=>target(420000+i*900000).url)
  assert.equal(new Set(urls).size,96)
  const counts=Object.values(Object.groupBy(urls,x=>new URL(x).hostname)).map(a=>a.length)
  assert.deepEqual(counts,[24,24,24,24])
})
test('scheduled prices preserve history and failures never become fresh prices',async t=>{
  const db=database(),time=Date.UTC(2026,10,1,0,7)
  const fn=t.mock.method(globalThis,'fetch',async()=>new Response(
    '<script type="application/ld+json">{"@type":"Product","name":"Milk","offers":{"priceCurrency":"CAD","price":4.15}}</script>'))
  await refresh(db,time)
  fn.mock.mockImplementation(async()=>new Response('',{status:403}))
  await refresh(db,time+900000)
  const data=await catalogue(db,time+910000)
  assert.equal(data.checked,2)
  assert.equal(data.rows.length,1)
  assert.equal(data.rows[0].current,415)
  assert.equal(data.rows[0].regular,null)
  await refresh(db,time+86400000)
  assert.equal((await catalogue(db,time+86400001)).rows.length,0)
  fn.mock.mockImplementation(async()=>Response.json({items:[]}))
  await refresh(db,time,'V1Y1A1')
  assert.deepEqual((await catalogue(db,time+1)).nearby.V1Y1A1.rows,[])
})

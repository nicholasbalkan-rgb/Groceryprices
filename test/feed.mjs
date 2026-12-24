import test from 'node:test'
import assert from 'node:assert/strict'
import {recipe,flyers} from '../backend/feed.mjs'

test('recipe from JSON-LD graph', async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(
    '<script type="application/ld+json">{"@graph":[{"@type":["Recipe"],"name":"Soup","recipeIngredient":["1 onion"]}]}</script>'))
  assert.deepEqual(await recipe('https://www.allrecipes.com/soup'),{title:'Soup',ingredients:['1 onion']})
})
test('only supported HTTPS recipe sites, including after redirects',async t=>{
  const fn=t.mock.method(globalThis,'fetch',async()=>Response.redirect('https://example.com'))
  await assert.rejects(recipe('http://allrecipes.com'))
  await assert.rejects(recipe('https://allrecipes.com.example.com'))
  await assert.rejects(recipe('https://allrecipes.com'))
  assert.equal(fn.mock.callCount(),1)
})
test('market separates upcoming offers and drops expired or unpriced items',async t=>{
  const flyer={id:123,merchant:'Market',categories:['Groceries'],valid_to:'2099-09-01'}
  const item={name:'Milk',current_price:'3.45'}
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/postal_code=T2G0G1/)
    return Response.json(url.includes('/123?')?{items:[item,{...item,valid_from:'2099-01-01'},
      {...item,valid_to:'2001-01-01'},{name:'Eggs'}]}:{flyers:[flyer]})
  })
  const result=await flyers('T2G0G1')
  assert.equal(result.offers.length,1)
  assert.equal(result.upcoming.length,1)
  assert.equal(result.offers[0][2],3.45)
})
test('empty data never becomes a successful refresh',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({flyers:[]}))
  await assert.rejects(flyers('V1Y1A1'))
})

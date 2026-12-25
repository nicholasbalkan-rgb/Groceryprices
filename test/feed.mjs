import test from 'node:test'
import assert from 'node:assert/strict'
import {recipe,flyers,productPrice} from '../backend/feed.mjs'

test('recipe from JSON-LD graph', async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(
    '<script type="application/ld+json">{"@graph":[{"@type":["Recipe"],"name":"Soup","recipeIngredient":["1 onion"]}]}</script>'))
  assert.deepEqual(await recipe('https://www.allrecipes.com/soup'),{title:'Soup',ingredients:['1 onion']})
})
test('a site that turns apps away is reported as refused',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('no',{status:403}))
  await assert.rejects(recipe('https://www.allrecipes.com/soup'),{refused:true})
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
  const item={name:'Milk',current_price:'3.45',regular_price:'4.50'}
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/postal_code=T2G0G1/)
    return Response.json(url.includes('/123?')?{items:[item,{...item,valid_from:'2099-01-01'},
      {...item,valid_to:'2001-01-01'},{name:'Eggs'}]}:{flyers:[flyer]})
  })
  const result=await flyers('T2G0G1')
  assert.equal(result.offers.length,1)
  assert.equal(result.upcoming.length,1)
  assert.equal(result.offers[0][2],3.45)
  assert.equal(result.offers[0][6],450)
  assert.equal(result.upcoming[0][6],450)
})
test('market reads the price field Flipp uses today',async t=>{
  t.mock.method(globalThis,'fetch',async url=>Response.json(url.includes('/9?')
    ?{items:[{name:'Pepsi',price:'1.99',valid_to:'2099-09-01'},{name:'No price',price:'',valid_to:'2099-09-01'}]}
    :{flyers:[{id:9,merchant:'Market',categories:['Groceries'],valid_to:'2099-09-01'}]}))
  const result=await flyers('T2G0G1')
  assert.deepEqual(result.offers.map(x=>[x[1],x[2]]),[['Pepsi',1.99]])
})
test('empty data never becomes a successful refresh',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({flyers:[]}))
  await assert.rejects(flyers('V1Y1A1'))
})
test('product lookup preserves explicit CAD regular price, never assumes one',async t=>{
  const offer={priceCurrency:'CAD',price:4.99,regularPrice:6.99}
  const url='https://www.walmart.ca/en/ip/product/123'
  const product={'@type':'Product',name:'Milk',offers:[offer]}
  const fn=t.mock.method(globalThis,'fetch',async()=>new Response(
    '<script type="application/ld+json">'+JSON.stringify(product)+'</script>'))
  await assert.rejects(productPrice('https://www.walmart.ca.example.org/ip/product'))
  assert.equal(fn.mock.callCount(),0)
  const result=await productPrice(url)
  assert.equal(result.current,499)
  assert.equal(result.regular,699)
  delete offer.regularPrice
  assert.equal((await productPrice(url)).regular,null)
  offer.priceCurrency='USD'
  await assert.rejects(productPrice(url))
  offer.priceCurrency='CAD'
  product.offers.push(offer)
  await assert.rejects(productPrice(url))
})
test('nearby prices exclude discounts, unidentified locations and non-CAD reports',async t=>{
  const {communityPrices}=await import('../backend/feed.mjs')
  const x={product_name:'Milk',price:'4.29',currency:'CAD',date:new Date().toISOString().slice(0,10),
    price_is_discounted:false,location:{osm_name:'Example'},price_per:'LITER'}
  const fn=t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.includes('radius_km=25'))
    return Response.json({items:[x,{...x,price_is_discounted:true},{...x,currency:'USD'},{...x,location:null}]})
  })
  await assert.rejects(communityPrices('Z1Z1Z1'))
  assert.equal(fn.mock.callCount(),0)
  const results=await communityPrices('T2G0G1')
  assert.equal(results.length,1)
  assert.equal(results[0].current,429)
  assert.equal(results[0].size,'per litre')
})

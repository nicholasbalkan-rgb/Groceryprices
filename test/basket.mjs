import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const page=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('// Basket start.','// Basket end.')+
 ';({brands:n=>[...brandsIn(n)],plain:plainSearch,diets:(t,w)=>[...dietsFor(t,w)],ok:dietOk,cost:offerCost,cheap:planCheapest,stores:planStores,stops:bestStops})')
const plainObject=x=>JSON.parse(JSON.stringify(x))

test('brands are found in product names, and everyday words are not brands',()=>{
 for(const [name,want] of [["Lay's Classic Potato Chips 235 G",["Lay's"]],['LAYS KETCHUP',["Lay's"]],['Natrel 2% Milk',['Natrel']],['Old Dutch or Lay\'s Potato Chips',['Old Dutch',"Lay's"]],
  ['PC® COFFEE PODS',["President's Choice"]],['Organic silk tofu',[]],['Bananas',[]],['Coke Zero',['Coca-Cola']],['Free from secret spices',[]]])
  assert.deepEqual([...page.brands(name)].sort(),[...want].sort(),name)
})
test('switching a brand off searches for the kind of food',()=>{
 assert.equal(page.plain('Lays'),'potato chips');assert.equal(page.plain('Natrel milk'),'milk');assert.equal(page.plain('Doritos'),'tortilla chips');assert.equal(page.plain('eggs'),'eggs')
})
test('food preferences only touch foods they matter for',()=>{
 assert.ok(page.diets('Eggs').includes('range'));assert.ok(!page.diets('Toilet paper').length);assert.ok(!page.diets('Fruit').includes('halal'))
 assert.ok(page.ok('Free Range Large Brown Eggs',['range','run']));assert.ok(!page.ok('Free Run Eggs',['range']));assert.ok(page.ok('Free-Run Eggs',['run']))
 assert.ok(!page.ok('Large White Eggs',['organic']));assert.ok(page.ok('Anything',[]))
})
test('prices are for the amount needed',()=>{
 const need={unit:'mL',one:2000,packs:1},m=(size,container=size)=>({unit:'mL',size,container})
 assert.deepEqual(plainObject(page.cost(m(2000),500,need)),{cost:500,k:1,exact:true})
 assert.equal(page.cost(m(1000),300,need).cost,600)
 assert.equal(page.cost(m(1890),500,need).k,1)
 assert.equal(page.cost(m(2000),500,need,3).cost,1500)
 assert.equal(page.cost(m(4000),600,need),null);assert.equal(page.cost(m(355),100,need),null)
 assert.equal(page.cost({unit:'g',size:2000},500,need),null)
 assert.equal(page.cost({unit:'g',rate:500/453.59237},500,{unit:'g',one:907.18474,packs:1}).cost,1000)
})
const row=(store,cost,more)=>({store,cost,...more})
test('cheapest overall takes the best price anywhere, one store ranks by coverage then total',()=>{
 const lines=[[row('A',100),row('B',200)],[row('B',300),row('A',500)],[row('A',400),row('C',90,{skip:true}),row('D',null)]]
 const cheap=page.cheap(lines),stores=page.stores(lines)
 assert.equal(cheap.total,800);assert.deepEqual([...cheap.stops],['A','B'])
 assert.deepEqual(plainObject(stores.map(s=>[s.store,s.found,s.total])),[['A',3,1000],['B',2,500]])
 assert.ok(cheap.total<=stores[0].total)
 assert.equal(page.cheap([[]]).found,0)
})
test('any size counts what each store has, without letting a tiny pack win',()=>{
 const from=html.indexOf('function anySizeCost('),anySizeCost=runInNewContext(html.slice(from,html.indexOf('\n}',from)+2)+';anySizeCost')
 const need={unit:'mL',one:355,packs:12},at=(size,price)=>anySizeCost({unit:'mL',size,rate:price/size},price,need)
 const big=at(2000,169),cans=at(4260,747),one=at(355,125)
 assert.equal(big.cost,169);assert.equal(big.tier,0);assert.ok(big.rank<cans.rank)
 assert.equal(one.tier,2)
 assert.ok(anySizeCost({unit:'g',size:450,rate:1},250,{unit:'g',one:900,packs:1}).rank>327)
 assert.equal(anySizeCost(null,250,need).cost,250)
})
test('multi-buy deals and limits set the price of several packages',()=>{
 const from=html.indexOf('function dealCost('),dealCost=runInNewContext(html.slice(from,html.indexOf('\n}',from)+2)+';dealCost')
 assert.equal(dealCost('2 for $6.00',349,2),600);assert.equal(dealCost('2 for $6.00',349,3),949);assert.equal(dealCost('2 for $6.00',349,1),349)
 assert.equal(dealCost('limit 2, then $3.29',169,3),667);assert.equal(dealCost('limit 2, then $3.29',169,2),338)
 assert.equal(dealCost('$4.00 each if you buy 2',499,2),800);assert.equal(dealCost('about $2.78 for one',150,2),300);assert.equal(dealCost(undefined,150,2),300)
})
test('the best stores are found for each number of stops',()=>{
 const item=(costs,none=1e9)=>({costs:new Map(Object.entries(costs)),none})
 const items=[item({A:100,B:300,C:500}),item({A:900,B:300,C:200}),item({A:900,B:300,D:100}),item({B:400,D:350})]
 const sets=[...page.stops(items)].map(s=>[...s].sort().join(''))
 assert.deepEqual(sets,['B','BD','ACD','ACD','ACD'])
 const many=Array.from({length:9},(_,i)=>item(Object.fromEntries('ABCDEFGHI'.split('').map((s,j)=>[s,i===j?100:200+(i*7+j*3)%5]))))
 const total=set=>many.reduce((n,x)=>n+Math.min(...[...set].map(s=>x.costs.get(s))),0)
 const totals=[...page.stops(many)].map(total)
 assert.ok(totals.every((t,i)=>!i||t<totals[i-1]))
})

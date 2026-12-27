import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const page=runInNewContext(html.slice(html.indexOf('// Top 30 start.'),html.indexOf('// Top 30 end.'))+';({items:topItems,headToHead,basketTotals,cartTotals,storePair,evenPrice})')
const row=(store,cost)=>({store,cost})

test('the home screen compares thirty different items',()=>{
 assert.equal(page.items.length,30)
 assert.equal(new Set([...page.items].map(t=>t.name+t.amount)).size,30)
 const fits=(name,amount,product)=>{const t=[...page.items].find(t=>t.name===name&&(!amount||t.amount===amount));return t.must.test(product.toLowerCase())&&!t.not?.test(product.toLowerCase())}
 assert.ok(fits('Milk, 2%','2 L','Natrel Fine-Filtered 2% Milk 2 L')||fits('Milk, 2%','2 L','Dairyland 2% Milk, 2 L'))
 assert.ok(!fits('Milk, 2%','2 L','Yin On Sweetened Black Bean Milk, 2 L'))
 assert.ok(fits('Salted butter','','Gay Lea Salted Butter, 454 g'));assert.ok(!fits('Salted butter','','Becel Salted Plant Butter, 454 g'))
 assert.ok(fits('All-purpose flour','','Robin Hood All-Purpose Flour, 2.5 kg'))
})
test('each store keeps its lowest price and a percent above the cheapest',()=>{
 const rows=page.headToHead([row('A',500),row('A',400),row('B',500),row('C',600),row('D',90)])
 assert.deepEqual([...rows].map(r=>[r.store,r.cost,Math.round(r.over*100)]),[['A',400,0],['B',500,25],['C',600,50]])
 assert.equal(page.headToHead([]).length,0)
})
test('stores are ranked on one basket that all of them have',()=>{
 const lists=[page.headToHead([row('A',400),row('B',500)]),page.headToHead([row('A',200),row('B',220),row('C',300)]),page.headToHead([row('A',100),row('B',90)])]
 const {n,stores}=page.basketTotals(lists)
 assert.equal(n,3);assert.deepEqual([...stores].map(s=>[s.store,s.total,Math.round(s.over*1000)]),[['A',700,0],['B',810,157]])
 assert.equal(page.basketTotals([]).stores.length,0)
 const pair=page.storePair(lists,'A','B')
 assert.deepEqual([pair.n,pair.one,pair.two],[3,700,810])
})
test('Instacart is compared with the cheapest price and with the same store',()=>{
 const lists=Array.from({length:8},()=>Object.assign(page.headToHead([{...row('A',400),twin:row('A',440)},row('B',500)]),{cart:[row('A',440),row('C',600)]}))
 const out=page.cartTotals([...lists,page.headToHead([row('A',100)])])
 assert.deepEqual([out.n,out.cart,out.cheap,Math.round(out.over*100)],[8,3520,3200,10])
 assert.deepEqual([...out.same].map(s=>[s.store,s.n,Math.round(s.over*100)]),[['A',8,10]])
})
test('near sizes are evened out and far ones are left out',()=>{
 const need={unit:'g',one:675,packs:1}
 assert.equal(page.evenPrice({unit:'g',size:570,container:570},285,need),338)
 assert.equal(page.evenPrice({unit:'g',size:1350,container:675},600,need),null)
 assert.equal(page.evenPrice({unit:'g',rate:1},100,{lb:true}),454)
 assert.equal(page.evenPrice(null,199,{unit:'each',one:1,packs:1}),199);assert.equal(page.evenPrice(null,199,need),null)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const cut=name=>{const at=html.indexOf('function '+name+'(');return html.slice(at,html.indexOf('\n}',at)+2)}
const {scrapedPrices,validatedPrices}=runInNewContext(cut('scrapedPrices')+cut('pastPrices')+cut('validatedPrices')+';({scrapedPrices,validatedPrices})')
const row=o=>JSON.stringify({store:'calgary',product_id:'1',brand:'No Name',name:'Salted Butter',package_size:'454 g',unit_price:'$0.44/100g',price:'1.99',was_price:'2.49',scraped_at:'2026-12-25T20:00:00Z',...o})
test('a Superstore file becomes valid prices',()=>{
 const [x]=validatedPrices({marketList:1,rows:scrapedPrices(row({}))})
 assert.equal(x.name,'No Name Salted Butter, 454 g');assert.equal(x.current,199);assert.equal(x.regular,249);assert.equal(x.area,'Calgary, AB')
})
test('weighed food uses its price per pound',()=>{
 const [x]=validatedPrices({marketList:1,rows:scrapedPrices(row({name:'Bananas',brand:'',package_size:'',unit_price:'$1.52/1kg $0.69/1lb',price:0.31,was_price:null}))})
 assert.equal(x.current,69);assert.equal(x.sold,'lb')
})
test('broken rows and unknown stores are skipped',()=>assert.equal(scrapedPrices(['nope',row({price:null}),row({store:'mars'}),row({scraped_at:'x'})].join('\n')).length,0))
test('a pasted list drops bullets but keeps sizes',()=>{
 const strip=runInNewContext('s=>s'+html.match(/=part(\.replace\(.*?,''\))\.replace/)[1])
 for(const [a,b] of [['- 2l pepsi','2l pepsi'],['• Bananas','Bananas'],['3. rice','rice'],['[ ] eggs','eggs'],['7up','7up'],['12 eggs','12 eggs']])assert.equal(strip(a),b)
})

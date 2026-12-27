import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {historyText,recordHistory} from '../backend/history.mjs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const cut=name=>{const at=html.indexOf('function '+name+'(');return html.slice(at,html.indexOf('\n}',at)+2)}
const page=runInNewContext(['csvRows','tablePrices','pastPrices','validatedPrices','checkedPoints'].map(cut).join('\n')+';({tablePrices,validatedPrices,checkedPoints})')
const plain=x=>JSON.parse(JSON.stringify(x))
const head='retailer,store_label,province,sku,product_name,brand,size,department,price,regular_price,unit_price,unit_price_per,comparison_unit_price,price_captured_at\n'
const table=(...lines)=>page.tablePrices('\ufeff'+head+lines.join('\r\n'))

test('a price spreadsheet is read with its branch, size and price per pound',()=>{
 const [soup,beef,apples,chips]=table('Safeway,"Safeway Main Street, Edmonton #12",AB,1,"Soup, ""Tomato""",Acme,284 ml,DEPT_PANTRY,1.99,2.49,,,"{""price"": ""0.70""}",2026-12-20T10:00:00Z',
  'Safeway,"Safeway Main Street, Edmonton #12",AB,2,Lean Ground Beef,,1 KG,DEPT_MEAT,22.05,,,,,2026-12-20T10:00:00Z','No Frills,No Frills Smalltown #3,AB,3_KG,Apples,,,DEPT_PRODUCE,1.45,,6.59,kg,,2026-12-20T10:00:00Z',
  'Walmart,Calgary postal-code reference (branch not verified),AB,4,Corn Chips,,,DEPT_SNACKS,4.47,,1.12,100g,,2026-12-20T10:00:00Z')
 assert.deepEqual([soup.name,soup.area,soup.current,soup.regular],['Acme Soup, "Tomato", 284 mL','Main Street, Edmonton, AB',199,249])
 assert.deepEqual([beef.current,beef.sold,apples.current,apples.sold,apples.area],[1000,'lb',299,'lb','Smalltown, AB'])
 assert.equal(chips.name,'Corn Chips, about 400 g');assert.equal(chips.area,'Calgary (branch not verified), AB')
 assert.equal(page.tablePrices('a,b\n1,2').length,0)
})
test('importing a later file keeps the earlier price for the graph',()=>{
 const row=(at,current)=>({store:'Safeway',area:'Edmonton, AB',name:'Soup',sku:'1',at,current,regular:null}),load=(rows,old)=>page.validatedPrices({marketList:1,rows},old)
 const first=load([row('2026-12-01T10:00:00Z',199)]),second=load([row('2026-12-08T10:00:00Z',249)],first),third=load([row('2026-12-15T10:00:00Z',179)],second)
 assert.equal(first[0].past,undefined)
 assert.equal(third[0].current,179);assert.deepEqual(plain(third[0].past),[['2026-12-01T10:00:00Z',199],['2026-12-08T10:00:00Z',249]])
 // An older file imported afterwards joins the history without replacing today's price.
 const late=load([row('2026-12-10T10:00:00Z',229)],third)
 assert.equal(late[0].current,179);assert.equal(late[0].past.length,3)
 assert.equal(load([row('2026-12-15T10:00:00Z',179)],third)[0].past.length,2)
})
test('scheduled checks log only the prices that moved',()=>{
 const rows=(...p)=>p.map(([sku,current])=>({store:'Walmart',sku,current})),h={sources:{}}
 recordHistory(h,'Canada',[],rows(['a',100],['b',200]),'2026-12-25')
 recordHistory(h,'Canada',rows(['a',100],['b',200]),rows(['a',100],['b',150],['c',300]),'2026-12-28')
 recordHistory(h,'Canada',rows(['a',100],['b',150],['c',300]),rows(['a',100],['b',220]),'2026-12-31')
 const s=JSON.parse(historyText(h)).sources['Walmart|Canada']
 assert.deepEqual(s,{days:['2026-12-25','2026-12-28','2026-12-31'],changed:{b:[['2026-12-25',200],['2026-12-28',150],['2026-12-31',220]],c:[['2026-12-28',300]]}})
 const at='2026-12-31T14:00:00Z'
 assert.deepEqual(plain(page.checkedPoints(s,'a',at,100)).map(p=>p[1]),[100,100,100])
 assert.deepEqual(plain(page.checkedPoints(s,'b',at,220)).map(p=>p[1]),[200,150,220])
 assert.deepEqual(plain(page.checkedPoints(s,'c',at,300)),[['2026-12-28',300],['2026-12-31',300]])
})
test('the published history file is readable',()=>assert.ok(Object.keys(JSON.parse(readFileSync(new URL('../price-history.json',import.meta.url))).sources).length>=5))

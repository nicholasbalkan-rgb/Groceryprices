import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {placeListing} from '../backend/place-products.mjs'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const cut=name=>{const from=html.indexOf('function '+name+'(');return html.slice(from,html.indexOf('\n}',from)+2)}
const page=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('function baseWord(','const otherUses=')+between('// Aisles start.','// Aisles end.')+cut('instacartRows')+cut('instacartHits')+';({rows:instacartRows,hits:instacartHits,tokens,aisleOf})')
const plain=x=>JSON.parse(JSON.stringify(x))
const files=['calgary','vancouver'].map(c=>JSON.parse(readFileSync(new URL('../instacart-'+c+'.json',import.meta.url))))

test('the published Instacart lists are complete and readable',()=>{
 for(const data of files){
  assert.ok(data.rows.length>40000&&data.stores.length>10)
  let bad=0
  for(const r of data.rows){
   const list=page.rows(data,r)
   if(!list.length||list.some(x=>!x.store||!x.name||!Number.isSafeInteger(x.current)||x.current<=0||x.regular&&x.regular<=x.current||!x.kind))bad++
  }
  assert.equal(bad,0)
  for(const k of data.kinds){const [aisle,type]=k.split('|');assert.notEqual(aisle,'Not groceries');if(aisle!=='Frozen'&&aisle!=='Other')assert.equal(page.aisleOf.get(type),aisle,k)}
 }
 // Superstore's own Calgary prices are used instead of Instacart's higher ones.
 assert.ok(!files[0].stores.includes('Real Canadian Superstore'))
 assert.ok(!files.some(f=>f.stores.includes('T&T Supermarket')))
})
test('one product keeps the price of every store that sells it',()=>{
 const data={stores:['A','B'],kinds:['Dairy & eggs|Milk','Produce|Fruit'],city:'Calgary',province:'AB',at:'2026-12-27T12:00:00Z',rows:[['Milk, 4 L','1',0,0,0,599,1,[550,600]],['Banana','2',1,2,1,41]]}
 assert.deepEqual(plain(page.rows(data,data.rows[0])).map(x=>[x.store,x.current,x.regular,x.sold]),[['A',599,null,undefined],['B',550,600,undefined]])
 assert.equal(page.rows(data,data.rows[1])[0].sold,'each')
 data.words=data.rows.map(r=>' '+page.tokens(r[0]).join(' ')+' ')
 assert.deepEqual([...page.hits(data,{texts:['bananas']})],[1])
 assert.deepEqual([...page.hits(data,{texts:['mil']})],[])
 assert.deepEqual([...page.hits(data,{types:['Milk']})],[0])
 assert.deepEqual([...page.hits(data,{store:'B'})],[0,1])
})
test('the shelf keeps products out of the wrong aisle',()=>{
 for(const [name,shelf,kind] of [["Amy's Kitchen Cheese Enchilada, 255 g",'frozen','Frozen|Meals & entrees'],['Olympic Organic Milk 2% Jug, 4 L','dairy','Dairy & eggs|Milk'],['Thai Kitchen Unsweetened Coconut Milk, 750 mL','dairy','Pantry|Canned fruit & coconut milk'],['Maison Riviera Plain Coconut Milk Kefir, 946 mL','dairy','Dairy & eggs|Yogurt'],
  ['Lucerne 18% Coffee Cream, 1 L','dairy','Dairy & eggs|Cream & coffee creamer'],['Hot White Cheddar Cheese Mashed Potatoes','3095-prepared-foods','Deli & prepared|Party trays & ready meals'],
  ['Hot White Cheddar Cheese','dairy','Dairy & eggs|Cheese'],['Non-Stick Frying Pan','kitchen-supplies',null]])assert.equal(placeListing([name,shelf]),kind,name)
})
test('unit prices reveal the packs Instacart leaves out',t=>{
 const code=`import json,sys
sys.path.insert(0,'backend')
try: import openpyxl
except ImportError: print('none');sys.exit()
from import_instacart import *
x=lambda size,price,unit,coll='beverages',full=None:{'Size':size,'Price (CAD)':price,'Unit price':unit,'Collection':coll,'Full price':full}
sticks=[x('454 g',4.70,'$0.01/g','dairy')]
print(json.dumps([believed_pack(sticks,(454,'g'),4),too_cheap((264,'g'),8,4.99,.012),too_cheap((500,'ml'),12,2.6,.012),too_cheap((213,'g'),4,9.99,.012),pack_votes([x('355 ml',17.40,'$0.20/100ml')]).most_common(1)[0][0],pack_in_link('aw-root-beer-24-355ml',(355,'ml')),pack_in_link('cola-diet-4260-ml',(355,'ml')),
 sold_as(x('355 ml',17.40,'$0.20/100ml'),24),sold_as(x('per kg',22.05,'$0.02/g','meat-and-seafood'),None)[1],sold_as(x('1 kg',1.19,'About $1.19 each','produce'),None),
 sold_as(x('355 ml',17.40,'<$0.01/ml'),None),sold_as(x('4 L',7.48,'$1.87/L','dairy'),1)]))`
 const out=execFileSync('python3',['-B','-c',code],{cwd:new URL('..',import.meta.url),encoding:'utf8'}).trim()
 if(out==='none')return t.skip('openpyxl is not installed')
 const [sticks,oats,water,tins,votes,link,total,cans,beef,piece,unknown,milk]=JSON.parse(out)
 assert.equal(sticks,null);assert.deepEqual([oats,water,tins],[true,false,false])
 assert.deepEqual([votes,link,total],[24,24,12]);assert.deepEqual(cans,['24x355 mL',null]);assert.ok(Math.abs(beef-10)<.01)
 assert.deepEqual(piece,['',null]);assert.deepEqual(unknown,['',null]);assert.deepEqual(milk,['4 L',null])
})

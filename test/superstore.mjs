import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const cut=name=>{const from=html.indexOf('function '+name+'(');return html.slice(from,html.indexOf('\n}',from)+2)}
const {place,rows}=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('function baseWord(','const otherUses=')+between('// Aisles start.','// Aisles end.')+
 html.match(/const superstorePhotos=.*/)[0]+'\n'+cut('superstoreRows')+';({place:shelfPlace,rows:superstoreRows})')
const data=JSON.parse(readFileSync(new URL('../superstore-prices.json',import.meta.url)))

test('the store category keeps products out of the wrong aisle',()=>{
 for(const [kind,name,type] of [['drinks/soft-drinks','FANTA Soda Zero Sugar Orange Fridge Pack, 12x355 mL','Pop'],['frozen/fruit-vegetables','No Name Green Peas, 750 g','Fruit & vegetables'],
  ['drinks/coffee','Nabob Breakfast Blend Coffee 100% Compostable Pods','Coffee'],['fish-seafood/fish','High Liner Sole Fillets','Fish & seafood'],
  ['fruits-vegetables/fresh-vegetables','Baking Russet Potato','Potatoes, onions & roots'],['snacks-chips-candy/crackers-cookies','Christie Chips Ahoy! Mini','Cookies & biscuits'],
  ['pantry/condiments',"Hellmann's Real Mayonnaise Olive Oil, 750 mL",'Sauces & condiments'],['pantry/oils-vinegar','Gallo Olive Oil, 1 L','Oils & vinegar']])assert.equal(place(kind,name).type,type,name)
 assert.equal(place('frozen/fruit-vegetables','No Name Green Peas').aisle,'Frozen')
})
test('the published Superstore list is complete and readable',()=>{
 for(const store of data.stores){
  const list=rows(store)
  assert.equal(list.length,store.rows.length)
  assert.ok(list.length>10000)
  assert.equal(new Set(list.map(x=>x.sku)).size,list.length)
  assert.ok(list.every(x=>x.current<=1000000&&(!x.regular||x.regular>x.current)&&x.kind&&(!x.photo||new URL(x.photo).hostname==='digital.loblaws.ca')))
  const aisles=list.map(x=>place(x.kind,x.name).aisle)
  assert.ok(!aisles.some(a=>!a||['Household','Not groceries','Pets','Other'].includes(a)))
 }
})

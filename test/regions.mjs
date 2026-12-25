import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cities,readFlyer,gatherFlyers,gatherReports,gatherUnits} from '../backend/regions.mjs'

const now=Date.parse('2026-01-02T12:00:00Z')
const flyer={id:'7',merchant:'Save-On-Foods',categories:['Groceries'],valid_from:'2026-01-01T00:00:00Z',valid_to:'2099-01-08T00:00:00Z'}
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')

test('the area menu offers every collected city',()=>{
  assert.equal(new Set(cities.map(c=>c.postal)).size,cities.length)
  for(const c of cities)assert.match(html,new RegExp('<option value='+c.postal+'[^>]*>'+c.name.replace('.','\\.')+'</option>'))
  assert.equal(cities.find(c=>c.name==='Lloydminster').province,'AB')
  assert.equal(cities.find(c=>c.name==='Terrace').province,'BC')
})
test('flyer rows keep a price, a genuine regular price and only unusual dates',()=>{
  const out=readFlyer(flyer,{items:[
    {name:'Milk',price:'4.99',original_price:'5.99',valid_from:flyer.valid_from,valid_to:flyer.valid_to},
    {name:'Milk',price:'4.99',valid_from:flyer.valid_from,valid_to:flyer.valid_to},
    {name:'Eggs',price:3,original_price:2,valid_to:'2099-01-03T00:00:00Z'},
    {name:'Old',price:3,valid_to:'2025-01-03T00:00:00Z'},{name:'No price'}]},[0,2],now)
  assert.deepEqual(out.rows,[['Milk',499,599],['Eggs',300,0,flyer.valid_from,'2099-01-03T00:00:00Z']])
  assert.equal(out.drug,undefined)
})
test('a flyer shared by cities is read once, and alcohol stores are skipped',async()=>{
  let reads=0
  const get=async url=>{
    if(!/flyers\/\d/.test(url))return {flyers:[flyer,{...flyer,id:'8',merchant:'Ace Liquor'},{...flyer,id:'9',merchant:'Rexall',categories:['Pharmacy']},{...flyer,id:'10',merchant:'RONA',categories:['Hardware']}]}
    reads++
    return {items:[{name:'Milk',price:4}]}
  }
  const {flyers,failed}=await gatherFlyers(get,0)
  assert.equal(reads,2);assert.deepEqual(failed,[])
  assert.deepEqual(flyers.map(f=>[f.store,!!f.drug,f.cities.length]),[['Rexall',true,cities.length],['Save-On-Foods',false,cities.length]])
})
test('units from the search feed join flyer rows by item id',async()=>{
  const {units,failed}=await gatherUnits(async url=>{
    if(/q=apples/.test(url))throw Error()
    return {items:[{id:5,merchant_name:'Save-On-Foods',name:'Pears',current_price:2.49,post_price_text:'lb',valid_to:flyer.valid_to},
      {id:6,merchant_name:'Save-On-Foods',name:'Lays',current_price:7,pre_price_text:'2/',valid_to:flyer.valid_to}]}
  },0)
  assert.equal(failed,6)
  const out=readFlyer(flyer,{items:[{id:4,name:'Milk',price:4},{id:5,name:'Pears',price:2.49},{id:6,name:'Lays',price:7}]},[0],now,units)
  assert.deepEqual(out.sold,{1:['lb',1],2:[null,2]})
})
test('shopper reports keep their province, city, unit and date',async()=>{
  const item={price:1.72,currency:'CAD',price_per:'KILOGRAM',price_is_discounted:false,date:'2026-01-01',product_name:'Banana',location:{osm_name:'IGA',osm_address_city:'Burnaby',osm_address_state:'British Columbia',osm_lon:-123}}
  const rows=await gatherReports(async()=>({items:[item,{...item,price_is_discounted:true}],pages:1}),now)
  assert.deepEqual(rows,[['BC','IGA','Burnaby','Banana',172,'per kg','2026-01-01']])
})
const code=html.slice(html.indexOf('const provinces='),html.indexOf('async function loadRegional('))
const regionalMarket=new Function('$',code+'\nreturn regionalMarket')(()=>({options:[]}))
test('a province view joins cities and names where a local deal applies',()=>{
  const list=[{id:1,store:'A',from:flyer.valid_from,until:flyer.valid_to,cities:[0,1,2],rows:[['Milk',400,0]]},
    {id:2,store:'A',from:flyer.valid_from,until:flyer.valid_to,cities:[0],rows:[['Eggs',300,0]]},
    {id:3,store:'B',from:flyer.valid_from,until:flyer.valid_to,cities:[3],rows:[['Rice',900,1000]]}]
  const data={at:'2026-01-01',list,cities:[['X','AB'],['Y','AB'],['W','AB'],['Z','BC']].map(([name,province],i)=>({name,province,postal:'P'+i}))}
  const all=regionalMarket(data,'AB')
  assert.deepEqual(all.offers.map(x=>[x[1],x[2],x[7]]),[['Milk',4,''],['Eggs',3,'X']])
  assert.equal(all.place,'All of Alberta')
  assert.deepEqual(regionalMarket(data,'P3').offers.map(x=>[x[1],x[6],x[7]]),[['Rice',1000,'']])
  assert.equal(regionalMarket(data,'nowhere'),null)
})
test('the online sweep leaves out furniture and clothing but keeps food',async()=>{
  const {isGrocery}=await import('../backend/shelf.mjs')
  for(const x of ['Winsome Walnut Bar Stool','Duck Brand Duct Tape','Tough Duck Safety Vest L'])assert.equal(isGrocery(x),false,x)
  for(const x of ['Jewels Under The Kilt Walnuts 250g','Frozen Whole Duck','Pull-Ups Training Pants','Carefree Pantyliners','Sugar Free Pancake Syrup'])assert.equal(isGrocery(x),true,x)
})

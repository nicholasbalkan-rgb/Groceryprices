import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cities} from '../backend/regions.mjs'
const load=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url),'utf8'))
const data=load('places.json'),shapes=load('postal-shapes.json'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8')

test('every stored place is in Alberta or BC with a name, a kind and a position',()=>{
  assert.ok(data.stores.length>3000)
  for(const [name,,,province,,lat,lng,kind] of data.stores){
    assert.ok(name&&/^(AB|BC)$/.test(province)&&/^(chain|local|market|drug)$/.test(kind),name)
    assert.ok(lat>48.2&&lat<60.1&&lng>-139.1&&lng<-109.9,name)
  }
})
test('postal areas cover every flyer city and match their outlines',()=>{
  for(const c of cities)assert.ok(data.areas[c.postal.slice(0,3)],c.name)
  for(const code of Object.keys(data.areas))assert.match(code,/^[TV]\d[A-Z]$/)
  for(const code of Object.keys(shapes.areas))assert.ok(data.areas[code],code)
  assert.ok(Object.keys(shapes.areas).length>=Object.keys(data.areas).length-5)
})
const code=html.slice(html.indexOf('function kmBetween('),html.indexOf('function distances('))
const make=new Function('places','const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();'+code+';return {kmBetween,storeKey,kmText,postalArea}')
const {kmBetween,storeKey,kmText,postalArea}=make(data)
test('a postal code is read by its first three characters',()=>{
  assert.equal(postalArea('t2g 0g1'),'T2G');assert.equal(postalArea('V6B'),'V6B')
  assert.equal(postalArea('M5V 1A1'),'');assert.equal(postalArea(''),'')
})
test('distances are in kilometres and flyer names match mapped stores',()=>{
  assert.ok(Math.abs(kmBetween([51.0447,-114.0719],[53.5461,-113.4938])-281)<5)
  assert.equal(kmText(.4),'under 1 km');assert.equal(kmText(23.4),'23 km')
  assert.equal(storeKey('PriceSmart Foods'),storeKey('PriceSmart foods'))
  const mapped=new Set(data.stores.map(x=>storeKey(x[0])))
  for(const s of ['Save-On-Foods','Safeway','T&T Supermarket','Walmart','Costco','Giant Tiger','Calgary Co-op','Thrifty Foods'])assert.ok(mapped.has(storeKey(s)),s)
})

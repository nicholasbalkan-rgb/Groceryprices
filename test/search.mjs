import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const {ask,fix,close,edits}=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('function baseWord(','const otherUses=')+
 between('// Search start.','// Search end.')+between('// Basket start.','// Basket end.')+
 ';({ask:readQuery,fix:fixSpelling,edits,close:(name,q)=>closeness({name,words:new Set(tokens(name))},[q])})')
const known=new Map(Object.entries({chicken:90,banana:20,spaghetti:9,bread:80,milk:70,bull:20,care:50,mozzarella:30}))

test('plain-language searches keep only the product',()=>{
 for(const [typed,text] of [['cheap toilet paper','toilet paper'],['something for tacos','tacos'],['bread no gluten','gluten free bread'],
  ['milk without lactose','lactose free milk'],['No Frills milk','No Frills milk'],['no sugar added jam','no sugar added jam'],['7up','7up']])
  assert.equal(ask(typed).text,text,typed)
 assert.equal(ask('eggs under $5').cap,500)
 assert.equal(ask('eggs under $5').text,'eggs')
 assert.deepEqual([...ask('chips without salt').without],['salt'])
 assert.equal(ask('ice cream on sale').sale,true)
})
test('sizes and counts are read as amounts',()=>{
 for(const [typed,text,n] of [['milk 2 litres','milk',2000],['5 lb potatoes','potatoes',2267.96],['4l milk','milk',4000]]){
  assert.equal(ask(typed).text,text,typed);assert.ok(Math.abs(ask(typed).size.n-n)<1,typed)
 }
 assert.equal(ask('2% milk').size,undefined)
 assert.equal(ask('a dozen eggs').count,12)
 assert.equal(ask('12 pack coke').text,'coke')
})
test('typos are fixed and real words are left alone',()=>{
 for(const [typed,want] of [['chiken','chicken'],['banannas','banana'],['sphagetti','spaghetti'],['mozzerella','mozzarella'],['bred','bread'],
  ['light bulbs',null],['birthday card',null],['milk',null],['hicken',null]])assert.equal(fix(typed,known),want,typed)
 assert.equal(edits('mlik','milk',1),1)
})
test('the food itself ranks above things made with it',()=>{
 for(const [q,first,later] of [['olive oil','Extra Virgin Olive Oil 1L','Mayonnaise With Olive Oil 750 mL'],
  ['frozen pizza','Rising Crust Frozen Pizza','Frozen Pizza Pops Pepperoni'],['tea','Green Tea 48 g','Lemon Iced Tea 2 L'],
  ['chicken breast','Chicken Breast','Broccoli & Cheese Stuffed Breaded Chicken Breast'],['honey','Liquid Honey 1 kg','Honey Mustard Sauce']])
  assert.ok(close(first,q)<close(later,q),q)
})
test('no two page functions share a name',()=>{
 const names=[...html.matchAll(/^(?:async )?function (\w+)/gm)].map(m=>m[1])
 assert.deepEqual(names.filter((n,i)=>names.indexOf(n)!==i),[])
})
test('white eggs count as plain eggs',()=>assert.equal(close('Gray Ridge Medium White 60 Eggs','eggs'),0))
test('a search for only a brand keeps every way a flyer names it',()=>{
 for(const [q,name] of [['pepsi','COCA-COLA or PEPSI SOFT DRINKS, 2 L'],['pepsi','PEPSI BEVERAGES 12 x 355mL'],['coke','Coca-Cola or Pepsi 2 Litre Soft Drinks'],['quaker','Quaker Instant Oatmeal'],['kraft','Kraft Peanut Butter'],['nestle','NESTLÉ CHOCOLATE BAR, 33-60 G']])assert.equal(close(name,q),0,q+': '+name)
 assert.equal(close('Coca-Cola Pop','pepsi'),1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const logic=html.slice(html.indexOf('function packageMeasure('),html.indexOf('function rawFits('))
const {measure,sort,info}=runInNewContext(logic+';({measure:packageMeasure,sort:sortOffers,info:unitInfoFor})')

test('price uses all containers but size sort uses one',()=>{
 const cans={name:'Pop 6 × 355 mL',price:399}
 const bottle={name:'Pop 2 L',price:429}
 assert.equal(info(cans).rate,399/2130)
 assert.equal(info(cans).container,355)
 assert.equal(sort([bottle,cans],'unit')[0],cans)
 assert.equal(sort([bottle,cans],'small')[0],cans)
 assert.equal(sort([cans,bottle],'large')[0],bottle)
})
test('comparable products use cents per gram or item and unknowns sort last',()=>{
 assert.equal(info({name:'Rice 1.5 kg',price:450}).rate,0.3)
 assert.equal(info({name:'Eggs 12 count',price:360}).rate,30)
 assert.equal(info({name:'Milk',size:'2 L',current:400}).rate,0.2)
 const small={name:'Beans 100 g',price:99},big={name:'Beans 500 g',price:199}
 const unknown={name:'Beans',price:50}
 assert.equal(sort([unknown,small,big],'unit')[0],big)
 assert.equal(sort([unknown,small,big],'unit')[2],unknown)
 assert.equal(sort([small,big],'price')[0],small)
 assert.equal(measure('Chicken 1-2 kg'),null)
 assert.equal(measure('Juice 500 mL or 1 L'),null)
})

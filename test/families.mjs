import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const code=html.slice(html.indexOf('// Families start.'),html.indexOf('// Families end.'))
const {reaches,family}=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+code+';({reaches:dealReaches,family:saleFamily})')

test('a brand-wide deal covers the other brands in the same size',()=>{
 for(const [deal,wanted,yes] of [
  ['PEPSI SOFT DRINKS, 2 L','7up',true],
  ['PEPSI SOFT DRINKS, 2 L','7UP 2L',true],
  ['PEPSI SOFT DRINKS, 2 L','Mountain Dew 12 x 355 ml',false],
  ['PEPSI SOFT DRINKS, 12 X 355 ML','Crush Orange 12x355ml',true],
  ['PEPSI SOFT DRINKS, 12 X 355 ML','Crush Orange 6x355ml',false],
  ['PEPSI SOFT DRINKS, 2 L','sprite',false],
  ['Pepsi 6 Pack Soft Drinks','7up 2l',false],
  ['COCA-COLA® BEVERAGES, 2 L','sprite',true],
  ['COCA-COLA or PEPSI SOFT DRINKS, 2 L','7up',true],
  ['COCA-COLA or PEPSI SOFT DRINKS, 2 L','A&W Root Beer 2 L',true],
  ["LAY'S POTATO CHIPS, 177-235 G",'lays dill pickle',true],
  ["LAY'S POTATO CHIPS, 177-235 G","Lay's Potato Chips - Ketchup - 235g",true],
  ["LAY'S POTATO CHIPS, 177-235 G","Lay's Potato Chips - Dill Pickle - 66g",false],
  ["LAY'S POTATO CHIPS, 177-235 G",'doritos',false]
 ])assert.equal(reaches(deal,wanted),yes,deal+' / '+wanted)
})
test('a deal on one named flavour stays on that flavour',()=>{
 for(const name of ["Lay's Classic Potato Chips, 620 g",'Doritos Nacho Cheese Tortilla Chips, 730 g','PC® SOFT DRINKS, 2 L','Soft Drinks'])assert.equal(family(name),null,name)
})
test('pop is priced by size, not by diet, zero or regular',()=>{
 assert.equal(reaches('COCA-COLA or PEPSI Regular or Diet, 2 L','7up'),true)
 assert.equal(reaches('DIET PEPSI, 12 X 355 ML','Crush Orange 12x355ml'),true)
 assert.equal(reaches('DIET PEPSI, 12 X 355 ML','Crush Orange 6x355ml'),false)
})

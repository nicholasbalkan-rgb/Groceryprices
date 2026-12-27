import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const from=html.indexOf('function tntRows('),rows=runInNewContext(html.match(/const tntPhotos=.*/)[0]+'\n'+html.slice(from,html.indexOf('\n}',from)+2)+';tntRows')
const data=JSON.parse(readFileSync(new URL('../tnt-prices.json',import.meta.url)))

test('the published T&T list is complete and readable',()=>{
 const list=rows(data)
 assert.equal(list.length,data.rows.length);assert.ok(list.length>7000)
 assert.equal(new Set(list.map(x=>x.sku)).size,list.length)
 assert.ok(list.every(x=>x.store==='T&T Supermarket'&&!x.instacart&&(!x.regular||x.regular>x.current)&&x.place.type&&(!x.photo||new URL(x.photo).hostname==='www.tntsupermarket.com')))
 // A pound of bananas, never a three pound bunch, for this price.
 const banana=list.find(x=>x.name==='Fresh Banana')
 assert.equal(banana.sold,'lb');assert.equal(banana.place.type,'Fruit')
 assert.ok(!list.some(x=>x.place.type==='Eggs'&&/salted|preserved|quail|duck/i.test(x.name)))
})
test('T&T names give the size and how the price is counted',t=>{
 const code=`import json,sys
sys.path.insert(0,'backend')
try: import openpyxl
except ImportError: print('none');sys.exit()
from import_tnt import read_product as r
fruit,pork,pantry='Product Categories > Fruits & Vegetables > Fresh Fruits','Product Categories > Meat & Seafood > Pork','Product Categories > Pantry & Sauce > Rice'
print(json.dumps([r('Fresh Banana (~3lbs)',fruit),r('Pork Back Ribs (~5.5lb)',pork),r('Bagged Orange (10lb)',fruit),r('Mini Seedless Watermelon (~2lb)',fruit),r('Lemon (1pc)',fruit),
 r('T&T Scallion Puff Pastries (6x85g)',pantry),r('San Pellegrino Orange (330mlx6)',pantry),r('Nishiki Premium Rice (6.8kg / 15lb)',pantry),r('Wu-Mu Shanghai Noodles 2.5lb',pantry),r('GOLDEN BUFFALO SESAME OIL (217ml)',pantry),r('Samyang Spicy Chiken Noodle (140g)',pantry)]))`
 const out=execFileSync('python3',['-B','-c',code],{cwd:new URL('..',import.meta.url),encoding:'utf8'}).trim()
 if(out==='none')return t.skip('openpyxl is not installed')
 assert.deepEqual(JSON.parse(out),[['Fresh Banana',1],['Pork Back Ribs',1],['Bagged Orange, 10 lb',0],['Mini Seedless Watermelon',2],['Lemon (1pc)',2],
  ['T&T Scallion Puff Pastries, 6x85 g',0],['San Pellegrino Orange, 6x330 mL',0],['Nishiki Premium Rice, 6.8 kg',0],['Wu-Mu Shanghai Noodles, 2.5 lb',0],['Golden Buffalo Sesame Oil, 217 mL',0],['Samyang Spicy Chicken Noodle, 140 g',0]])
})

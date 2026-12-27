import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const {place,rules,order}=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+
  between('function baseWord(','const otherUses=')+between('// Aisles start.','// Aisles end.')+
  ';({place:placeProduct,rules:aisleRules,order:aisleOrder})')

test('products land in the right aisle and type',()=>{
 for(const [name,aisle,type] of [
  ['Dairyland 2% Partly Skimmed Milk (2L)','Dairy & eggs','Milk'],
  ['Great Value large white eggs','Dairy & eggs','Eggs'],
  ['Cracker Barrel Cheese Old Cheddar 400 g','Dairy & eggs','Cheese'],
  ['KRAFT PEANUT BUTTER, 750 G','Pantry','Nut butters & spreads'],
  ['Great Value butter','Dairy & eggs','Butter & margarine'],
  ['Silk Coconut Yogurt','Dairy & eggs','Yogurt'],
  ['Campbell\'s Chicken Broth 900 mL','Pantry','Soup, broth & gravy'],
  ['Boneless Skinless Chicken Breasts','Meat & seafood','Chicken'],
  ['Prime Rib Roast','Meat & seafood','Beef'],
  ['Chicken Pad Thai','Pantry','Pasta, rice & noodles'],
  ['Royal Gala apples','Produce','Fruit'],
  ['BLUEBERRIES, 551 mL','Produce','Fruit'],
  ['Sparkling Ice Kiwi Strawberry 503ml 503 Ml','Drinks','Juice'],
  ['Mezzetta Roasted Red Bell Peppers 296mL','Pantry','Canned vegetables & beans'],
  ['Minute Maid apple juice','Drinks','Juice'],
  ['Lay\'s Potato Chips','Snacks & sweets','Chips, popcorn & pretzels'],
  ['Earth Fresh russet potatoes','Produce','Potatoes, onions & roots'],
  ['McCain Superfries','Frozen','Fries & potatoes'],
  ['Tide Pods laundry detergent','Household','Laundry'],
  ['Whiskas Cat Food','Pets','Pet food & supplies'],
  ['Huggies Little Movers Diapers','Baby','Diapers & wipes'],
  ['LEGO ARCANINE','Not groceries','Toys & games'],
  ['Beyond Grain Free Farm-Raised Chicken & Egg Recipe, Dry Dog Food 1.36kg','Pets','Pet food & supplies'],
  ['Naturegg Simply Egg Whites™ Free Run Burnbrae Farms 500 G','Dairy & eggs','Egg whites & liquid eggs'],
  ['egg whites','Dairy & eggs','Egg whites & liquid eggs'],
  ['Great Value Omega-3 Large White 12 Eggs L','Dairy & eggs','Eggs'],
  ['eggs','Dairy & eggs','Eggs'],
  ['Great Value Hot Dog Buns','Bakery','Buns, rolls & bagels'],
  ['Eat Just Plant Egg 227g','Deli & prepared','Plant-based & tofu'],
  ['El Monterey Egg, Sausage & Cheese Frozen Breakfast Burrito','Frozen','Meals & entrees'],
  ['pop','Drinks','Pop'],
  ['Coca-Cola Mini Cans, 6X222 mL','Drinks','Pop'],
  ['Canada Dry Ginger Ale 2 L','Drinks','Pop'],
  ['Red Bull Energy Drink','Drinks','Energy & sports drinks'],
  ['apple','Produce','Fruit'],
  ['Barbican Apple Malt 330 Ml','Drinks','Malt drinks'],
  ['Minute Maid apple juice','Drinks','Juice'],
  ['Lactantia Ultrapur Chocolate Milk 1% 1.5l','Dairy & eggs','Milk'],
  ['Lactantia Salted Butter 454 g','Dairy & eggs','Butter & margarine'],
  ['Triple A Cheese Sour Cream 14% 454mL','Dairy & eggs','Sour cream'],
  ['LACTANTIA LACTOSE FREE MILK, 2 L','Dairy & eggs','Milk'],
  ['Yin On Sweetened Black Bean Milk, 2 L','Dairy & eggs','Plant-based milk'],['Ripple Pea Milk Original Unsweetened, 1.42 L','Dairy & eggs','Plant-based milk'],
  ['Valley Selections Cheddar Pasta With Vegetables','Pantry','Pasta, rice & noodles'],
  ['zzyzx','Other','Unsorted']
 ])assert.deepEqual({...place(name)},{aisle,type},name)
})
test('a known ingredient decides when the label is vague',()=>{
 assert.equal(place('Bunch, Fresh','Cilantro').aisle,'Produce')
 assert.equal(place('Pearl, Bulk','Pearl barley').aisle,'Pantry')
})
test('every rule uses a listed aisle and each type has one aisle',()=>{
 const owner=new Map()
 for(const {aisle,type} of rules){
  assert.ok(order.includes(aisle),aisle)
  assert.equal(owner.get(type)??aisle,aisle,type)
  owner.set(type,aisle)
 }
})
test('every quick button names a real product type',()=>{
 const labels=JSON.parse(html.match(/const popular=(\[.*?\])/)[1].replaceAll("'",'"'))
 assert.ok(labels.includes('Pop')&&!labels.includes('Pepsi')&&!labels.includes('No Frills'))
 for(const label of labels)assert.notEqual(place(label).aisle,'Other',label)
})

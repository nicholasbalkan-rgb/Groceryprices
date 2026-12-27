import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const page=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('function baseWord(','const otherUses=')+
 between('// Search start.','// Search end.')+between('// Families start.','// Families end.')+between('// Flavours start.','// Flavours end.')+between('// Ingredient start.','// Ingredient end.')+
 ';({q:ingredientQuery,split:splitIngredient,tap:fromTap,staple:stapleFor,flavours:(n,g)=>[...flavoursIn(n,g)],group:flavourGroup,splitFlavour})')

test('recipe lines become the thing to buy',()=>{
 for(const [line,want] of [['3 ½ cups all-purpose flour, or more as needed','all-purpose flour'],['1 (.25 ounce) package active dry yeast','active dry yeast'],
  ['1 cup packed brown sugar','brown sugar'],['1/2 tsp. freshly ground black pepper','ground black pepper'],['1 pinch ground nutmeg','ground nutmeg'],
  ['1 teaspoon dried thyme leaves','dried thyme'],['1 stick unsalted butter, softened','unsalted butter'],['2 cups sugar','white sugar'],['1 1/2 cups flour','all purpose flour'],
  ['1 (14.5 ounce) can diced tomatoes','diced tomatoes'],['2 cloves garlic, minced','garlic'],['2 large eggs','eggs'],['1 to 2 tablespoons olive oil','olive oil'],
  ['100g butter','butter'],['Ground beef','Ground beef'],['graham crackers','graham crackers'],['2 lbs. ground beef','ground beef'],['1 can (400 ml) coconut milk','coconut milk'],['4 tomatoes','tomatoes'],['corn tortillas','corn tortillas']])
  assert.equal(page.q(line),want,line)
 assert.deepEqual([...page.split('salt and pepper to taste')].map(x=>x.q),['table salt','black pepper'])
 assert.equal(page.split('1 cup milk').length,1)
 assert.ok(page.tap('warm water')&&!page.tap('coconut water'))
})
test('staples accept the names stores use',()=>{
 const ok=(q,name)=>page.staple(q).test({name,type:page.staple(q).types[0]})
 assert.ok(ok('white sugar','Redpath Special Fine Granulated Sugar 2 Kg'));assert.ok(!ok('white sugar','Rogers Brown Sugar 1 kg'))
 assert.ok(ok('active dry yeast',"Fleischmann's Traditional Yeast Jar 113 G"));assert.ok(!ok('yeast','Nutritional Yeast 140g'))
 assert.ok(ok('dried basil','Great Value Basil Leaves 50 G'));assert.ok(ok('bay leaves','Great Value Bay Leaves 15 G'))
 assert.ok(ok('red pepper flakes','Great Value Crushed Chili Peppers 100 G'))
 for(const q of ['garlic','ginger','red pepper','pepper','milk','basil pesto'])assert.equal(page.staple(q),null,q)
})
test('a percent is not mistaken for a size',()=>{
 for(const [name,want] of [['Yin On Sweetened Black Bean Milk, 2 L',[]],['Natrel Fine Filtered 2% Milk 2 L',['2%']],['Beatrice Homogenized Milk 3.25%, 1 L',['Homo 3.25%']],['Neilson 2% Fresh Partly Skimmed Milk, 1 L',['2%']],
  ['Beatrice Skim Milk 0%, 1 L',['Skim']],['Beatrice Milk 1%, 2 L',['1%']],['Lucerne Milk Skim, 1% or 2%, 4 L',['2%','1%','Skim']],['DAIRYLAND MILK 1%, 2%, 3.25%, 4 L',['2%','1%','Homo 3.25%']]])
  assert.deepEqual([...page.flavours(name,'milk')].sort(),[...want].sort(),name)
})
test('honey, olive oil and corn starch are not foods that only mention them',()=>{
 const ok=(q,name)=>page.staple(q).test({name,type:page.staple(q).types[0]})
 assert.ok(ok('honey','Billybee Pure Natural Honey, 1 kg'));assert.ok(!ok('honey','Great Value Honey Graham Crumbs 1 Kg'))
 assert.ok(ok('olive oil','Gallo Extra Virgin Olive Oil, 750 mL'));assert.ok(!ok('olive oil','Stewed Tomatoes Garlic & Olive Oil, 540 mL'))
 assert.ok(ok('cornstarch','Kingsford Corn Starch, 454 g'));assert.ok(!ok('cornstarch','Super Q Golden Bihon Cornstarch Sticks, 454 g'))
 assert.ok(!ok('yeast','Panda Wine Yeast, 142 g'))
})
test('flavours are read from product names',()=>{
 for(const [name,group,want] of [["Lay's Potato Chips - Salt & Vinegar - 235g",'chips',['Salt & vinegar']],["Lay's Sour Cream and Onion Flavoured Potato Chips",'chips',['Sour cream & onion']],
  ["Lay's Classic Potato Chips 235 G",'chips',['Original']],['Doritos Cool Ranch Tortilla Chips','chips',['Ranch']],["LAY'S POTATO CHIPS, 177-235 G",'chips',[]],
  ['Oikos Greek Yogurt, Strawberry, 4x100g','sweet',['Strawberry']],['Canada Dry Ginger Ale 2 L','pop',['Ginger ale']],['Philadelphia Cream Cheese Any Variety','spread',['all']]])
  assert.deepEqual([...page.flavours(name,group)],want,name)
 for(const [want,type] of [['Eggs','Eggs'],['Apples','Fruit'],['Butter','Butter & margarine']])assert.equal(page.group(want,type),'',want)
 assert.deepEqual({...page.splitFlavour('Lays Ketchup','chips')},{want:'lays',flavour:'Ketchup'})
})

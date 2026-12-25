import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const read=runInNewContext(html.slice(html.indexOf('// Recipe start.'),html.indexOf('// Recipe end.'))+';pastedIngredients')

test('a pasted recipe page keeps only its ingredients',()=>{
 const page=`Recipes
Ingredients
Kitchen Tips
Dr Pepper Chili
Jump to recipe
Prep Time:
15 mins
Ingredients
1/2x
1x
2x
Oops! Something went wrong.
Cook Mode
(Keep screen awake)
Original recipe (1X) yields 8 servings
2 pounds ground beef
1 onion, chopped
▢ 1 (12 ounce) can Dr Pepper
salt to taste
Directions
Brown 2 pounds of beef.`
 assert.deepEqual([...read(page)],['2 pounds ground beef','1 onion, chopped','1 (12 ounce) can Dr Pepper','salt to taste'])
})
test('plain ingredient lines still work',()=>{
 assert.deepEqual([...read('2 eggs\n1 cup milk')],['2 eggs','1 cup milk'])
 assert.deepEqual([...read('Ingredients:\n2 eggs\nMethod\nMix')],['2 eggs'])
})

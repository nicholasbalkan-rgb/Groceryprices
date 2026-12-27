import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {readLine,readItems} from '../backend/foods.mjs'
import {serves,minutes,readRecipe} from '../backend/refresh-recipes.mjs'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const page=runInNewContext(html.slice(html.indexOf('// Meals start.'),html.indexOf('// Meals end.'))+';({packFor,mealCost,rankMeals,toBuy,buyTotal,planMeals,mealScore,pantryCuts})')
const plain=x=>JSON.parse(JSON.stringify(x))
const line=(text,key,grams)=>{const r=readLine(text);assert.equal(r?.key,key,text);assert.ok(Math.abs(r.grams-grams)<=grams*.03+.5,text+' '+r.grams)}

test('recipe lines become a food and a weight',()=>{
 line('1 (15-ounce/425g) can black beans, drained and rinsed','black-beans',425)
 line('2 (14.5-ounce) cans petite diced tomatoes','tomatoes-can',822)
 line('2 large skinless boneless chicken breasts (about 1.5 lbs/680g)','chicken-breast',680)
 line('1 ½ cups uncooked long grain rice','rice',278)
 line('3 cups cooked rice','rice',198)
 line('2 tablespoons lemon juice','lemon',60)
 line('4 cloves garlic, minced','garlic',16)
 line('2 cups chicken broth','broth-chicken',480)
 line('1 pound green beans','green-beans',454)
 line('4 ribs celery, sliced','celery',160)
 assert.equal(readLine('2 cups unicorn dust'),null)
 assert.ok(readLine('½ cup red wine (optional)').optional)
})
test('a needed ingredient that cannot be read is reported, not dropped',()=>{
 const r=readItems(['1 pound ground beef','2 cups unicorn dust','salt and pepper to taste','1 cup water','parsley for garnish'])
 assert.deepEqual(r.missed,['2 cups unicorn dust'])
 assert.deepEqual(r.uses.map(u=>u[0]),['beef-ground','salt','pepper'])
})
test('servings, times and ratings are read from the page',()=>{
 assert.deepEqual([serves('4 to 6 servings'),serves(['6','6 servings']),serves('24 cookies'),serves('Serves 4')],[4,6,null,4])
 assert.deepEqual([minutes('PT1H30M'),minutes('PT45M'),minutes('')],[90,45,null])
 const r=readRecipe('<script type="application/ld+json">{"@graph":[{"@type":"Recipe","name":"Beef &amp; Rice","recipeYield":"4","totalTime":"PT30M","aggregateRating":{"ratingValue":"4.812","ratingCount":"90"},"recipeIngredient":["1 pound ground beef"]}]}</script>')
 assert.deepEqual([r.title,r.rating,r.votes,r.serves,r.minutes],['Beef & Rice',4.81,90,4,30])
})
const offers=new Map(Object.entries({rice:[{price:400,grams:1000,rate:.4}],beef:[{loose:true,rate:1.5,price:680}],beans:[{price:100,grams:400,rate:.25}],lobster:[{price:6000,grams:500,rate:12}]}))
const meal=(url,uses,rating=4.5,votes=500)=>({url,uses,rating,votes,serves:4})
test('a meal costs what it uses, and the week costs whole packs',()=>{
 const m=meal('a',[['rice',250],['beef',400]])
 assert.equal(page.mealCost(m,offers,4),700)
 assert.equal(page.mealCost(m,offers,8),1400)
 assert.equal(page.mealCost(meal('b',[['gold',1]]),offers,4),null)
 const buy=page.toBuy(new Map([['rice',1500],['beans',300]]),offers,new Map([['beans',100]]))
 assert.deepEqual(plain(buy).map(b=>[b.key,b.short,b.k,b.cost]),[['rice',1500,2,800],['beans',200,1,100]])
 assert.equal(page.toBuy(new Map([['rice',1500]]),offers,new Map([['rice',Infinity]])).length,0)
})
test('each price has its own best-rated meal',()=>{
 const out=page.rankMeals([{r:meal('few',[],5,12),cost:900},{r:meal('many',[],4.9,900),cost:800},{r:meal('mid',[],4.7,900),cost:2000},{r:meal('none',[]),cost:null}])
 assert.deepEqual(plain(out).map(b=>[b.top,b.list.map(m=>m.r.url)]),[[1000,['many','few']],[1500,[]],[2500,['mid']],[4000,[]]])
})
test('a week fits the budget, or says it does not',()=>{
 const recipes=[meal('lobster',[['lobster',500]],5),meal('beans',[['beans',400],['rice',200]],4.4),meal('beef',[['beef',400],['rice',200]],4.6)]
 const go=(budget,pantry=new Map(),keep=[])=>page.planMeals({recipes,keep,count:2,people:4,budget,offers,pantry,tags:new Map([['beef','beef'],['lobster','fish']])})
 // Money to spare is not a reason to buy the dear meal, but ratings decide between meals that cost the same.
 assert.deepEqual([...go(100000).picks].map(r=>r.url).sort(),['beans','beef'])
 const same=[meal('fair',[['beef',400]],4.4),meal('good',[['beef',400]],4.9)]
 assert.equal(page.planMeals({recipes:same,count:1,people:4,budget:100000,offers,pantry:new Map(),tags:new Map()}).picks[0].url,'good')
 const tight=go(1200)
 assert.deepEqual([tight.fits,[...tight.picks].map(r=>r.url).sort()],[true,['beans','beef']])
 const poor=go(500)
 assert.deepEqual([poor.fits,poor.total],[false,1100])
 assert.equal(go(700,new Map([['rice',Infinity]])).total,700)
 assert.equal(go(1200,new Map(),[recipes[0]]).picks[0].url,'lobster')
})
test('meals that share a package are preferred even with money to spare',()=>{
 const packs=new Map([...offers,['saffron',[{x:{name:'Saffron'},store:'A',price:900,grams:100,rate:9}]],['leek',[{x:{name:'Leek'},store:'A',price:900,grams:1000,rate:.9}]]])
 const recipes=[meal('alone',[['saffron',90]],4.9),meal('one',[['leek',400]],4.8),meal('two',[['leek',400]],4.8)]
 const out=page.planMeals({recipes,count:2,people:4,budget:100000,offers:packs,pantry:new Map(),tags:new Map()})
 assert.deepEqual([[...out.picks].map(r=>r.url).sort(),out.total],[['one','two'],900])
})
test('the pantry takes meal and recipe items off the list, never ones typed by hand',()=>{
 const rice={want:'Rice',food:'rice',need:500,full:500,n:1},beef={want:'Beef',food:'beef',need:800,full:800,n:1},typed={want:'Rice',n:1},recipe={want:'Eggs',recipe:'egg',n:1},kept={want:'Milk',food:'milk',need:200,full:200,n:1,kept:true}
 const {gone,less}=page.pantryCuts([rice,beef,typed,recipe,kept],new Map([['rice',Infinity],['beef',300],['milk',900]]),l=>l.recipe==='egg')
 assert.ok(gone.length===2&&gone[0]===rice&&gone[1]===recipe)
 assert.ok(less.size===1&&less.get(beef)===500)
 // Taking the beef back out of the pantry puts the amount back.
 beef.need=500
 assert.equal(page.pantryCuts([beef],new Map(),()=>false).less.get(beef),800)
})

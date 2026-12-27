// Reads [[name, Instacart collection], ...] and writes ["aisle|type", ...], with null for anything that is not a grocery.
// It runs the page's own aisle rules, so the two never disagree. Used by import_instacart.py.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b))
const {guess,aisleOf}=runInNewContext(html.match(/const norm=.*/)[0]+'\n'+between('function baseWord(','const otherUses=')+between('// Aisles start.','// Aisles end.')+';({guess:placeProduct,aisleOf})')
const meat='Meat & seafood',deli='Deli & prepared',dairy='Dairy & eggs',meal='Party trays & ready meals'
// The shelf rules out a wrong guess: a frozen cheese enchilada is a meal, not cheese.
// Each shelf lists the aisles and types a name may put a product in, then where the rest go.
const frozen=[['Frozen','Chicken','Fish & seafood','Beef','Pork','Turkey & other poultry','Lamb, goat & other','Bacon, ham & sausage','Plant-based & tofu','Cakes, pies & pastries','Juice','Tortillas & flatbread'],g=>g.aisle==='Produce'?'Frozen/Fruit & vegetables':'Meals & entrees']
const snacks=[['Snacks & sweets','Bakery','Breakfast','Pantry','Dips & spreads','Vitamins & nutrition','Ice cream & desserts','Deli meats'],(g,n)=>/cracker/i.test(n)?'Crackers':/almond|cashew|pistachio|peanut|pecan|walnut|mixed nuts/i.test(n)?'Nuts & dried fruit':/chips|popcorn|pretzel|puffs/i.test(n)?'Chips, popcorn & pretzels':/chocolate/i.test(n)?'Chocolate':/candy|gumm|lollipop|licorice/i.test(n)?'Candy & gum':/cookie|biscuit/i.test(n)?'Cookies & biscuits':'Other snacks']
const ready=[[deli,'Soup, broth & gravy','Pizza','Cheese','Salads & herbs','Pasta, rice & noodles','Sauces & condiments','Bacon, ham & sausage','Bakery','Ice cream & desserts','Eggs'],()=>meal]
const shelves={
 frozen,'3210-frozen-food':frozen,'snacks-and-candy':snacks,'3218-snacks-candy':snacks,'3095-prepared-foods':ready,'3253-prepared-foods':ready,
 produce:[['Produce','Plant-based & tofu','Juice','Dips & spreads','Nuts & dried fruit','Fruit & vegetables','Sauces & condiments','Pasta, rice & noodles','Spices & seasoning',meal],()=>'Vegetables'],
 dairy:[[dairy,deli,'Waffles & dough','Juice','Ice cream & desserts','Coffee','Tea & hot chocolate','Tortillas & flatbread'],(g,n)=>/^natur-?a|\b(?:soya?|almond|oat|cashew)\b/i.test(n)?'Plant-based milk':/yog|kefir|skyr|riviera.*coconut/i.test(n)?'Yogurt':/coconut milk/i.test(n)?'Canned fruit & coconut milk':/\beggs?\b/i.test(n)?'Eggs':/milk|lait/i.test(n)?'Milk':/cheese|cheddar|gouda|brie|feta/i.test(n)?'Cheese':g.type],
 beverages:[['Drinks','Milk','Plant-based milk','Cream & coffee creamer','Vitamins & nutrition','Yogurt','Honey & syrup','Soup, broth & gravy'],(g,n)=>/\b(?:oat|soy|almond|cashew|coconut)\b.*\b(?:drink|beverage|milk|barista)\b/i.test(n)?'Plant-based milk':/juice|nectar|cider/i.test(n)?'Juice':'Other drinks'],
 'meat-and-seafood':[[meat,deli,'Appetizers & dumplings','Canned fish & meat'],(g,n)=>/salmon|cod|tuna|shrimp|haddock|tilapia|sole|trout|halibut|fish/i.test(n)&&!/cake|burger|stick|bread/i.test(n)?'Fish & seafood':meal],
 '3089-deli':[[deli,'Cheese','Bacon, ham & sausage','Salads & herbs','Pasta, rice & noodles','Sauces & condiments','Soup, broth & gravy','Crackers','Pizza','Fish & seafood'],g=>g.aisle===meat?'Deli meats':meal],
 'baked-goods':[['Bakery','Cookies & biscuits','Crackers','Waffles & dough','Pizza','Oats & granola','Bars & snack packs'],(g,n)=>/bun|roll|bagel|croissant|scone|muffin/i.test(n)?'Buns, rolls & bagels':/bread|loaf|baguette|toast/i.test(n)?'Bread':'Cakes, pies & pastries'],
 'canned-goods':[['Pantry','Baking supplies','Plant-based & tofu','Dips & spreads','Pop','Water & sparkling','Juice'],g=>g.type==='Fruit'?'Canned fruit & coconut milk':g.aisle===meat||g.type==='Deli meats'?'Canned fish & meat':g.aisle==='Produce'?'Canned vegetables & beans':'Other pantry'],
 'dry-goods-pasta':[['Pantry','Baking & spices','Breakfast','Snacks & sweets','Tortillas & flatbread'],()=>'Pasta, rice & noodles'],'3228-dry-goods':[['Pantry','Baking & spices','Breakfast','Snacks & sweets'],()=>'Other pantry'],'3206-instant-food':[['Pantry','Meals & entrees'],()=>'Pasta, rice & noodles'],
 'condiments-sauces':[['Pantry','Baking & spices','Dips & spreads'],()=>'Sauces & condiments'],'3238-seasoning-sauces':[['Pantry','Baking & spices'],()=>'Sauces & condiments'],
 'oils-vinegars-spices':[['Pantry','Baking & spices'],()=>'Spices & seasoning'],
 'baking-essentials':[['Baking & spices','Pantry','Chocolate','Candy & gum','Nuts & dried fruit','Cream & coffee creamer','Oats & granola'],()=>'Baking supplies'],
 'breakfast-foods':[['Breakfast','Pantry','Bars & snack packs','Bakery','Waffles & dough','Baking supplies','Snacks & sweets'],()=>'Oats & granola']}
// These shelves mix food with candles, gift cards and pans, so only a name the rules know counts.
const mixed=/^(?:kitchen-supplies|857-|1365-|9)/
export function placeListing([name,collection]){
 const g=guess(name),shelf=shelves[collection]
 // Prepared food that only contains cheese is not cheese.
 if(/3089|3095|3253/.test(collection)&&g.type==='Cheese'&&/salad|potato|sandwich|chicken|burger|wrap|penne|mac\b|macaroni|pasta|lasagna|ravioli|quiche|soup|cauliflower|broccoli|pizza|panini|dip\b/i.test(name))return deli+'|'+meal
 if(!shelf)return g.aisle==='Not groceries'||mixed.test(collection)&&g.type==='Unsorted'?null:g.aisle+'|'+g.type
 if(shelf[0].includes(g.aisle)||shelf[0].includes(g.type))return g.aisle+'|'+g.type
 const to=shelf[1](g,name)
 if(to==='Home & kitchen'||to==='Office, crafts & party')return null
 if(to==='Unsorted')return 'Other|Unsorted'
 if(to==='Frozen/Fruit & vegetables')return 'Frozen|Fruit & vegetables'
 return (to===g.type?g.aisle:aisleOf.get(to))+'|'+to
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(placeListing)))

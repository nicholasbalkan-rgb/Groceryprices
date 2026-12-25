// Online shelf prices and flyer deals for any product, from Flipp's search feed.
// Run `node backend/shelf.mjs` to refresh shelf-prices.json for every term below.
import {pathToFileURL} from 'node:url'

export const terms=`apples,bananas,oranges,mandarins,grapes,strawberries,blueberries,raspberries,lemons,limes,mango,pineapple,melon,pears,peaches,avocado,kiwi,pomegranate,
potatoes,sweet potato,onions,garlic,ginger,carrots,beets,tomatoes,cucumber,peppers,broccoli,cauliflower,celery,cabbage,asparagus,zucchini,squash,mushrooms,corn,green beans,brussels sprouts,eggplant,lettuce,spinach,kale,salad kit,cilantro,fresh herbs,
chicken breast,chicken thighs,chicken wings,whole chicken,ground chicken,ground beef,steak,beef roast,stewing beef,pork chops,pork tenderloin,ribs,ground pork,ham,bacon,sausage,hot dogs,turkey,ground turkey,lamb,salmon,tuna,cod,shrimp,fish fillets,deli meat,pepperoni,
milk,lactose free milk,almond milk,oat milk,soy milk,eggs,butter,margarine,cheddar,mozzarella,parmesan,feta,cream cheese,cheese slices,cottage cheese,yogurt,greek yogurt,sour cream,whipping cream,coffee creamer,
bread,bagels,buns,english muffins,tortillas,naan,pita,croissants,muffins,cake,
hummus,tofu,veggie burger,kimchi,sushi,
frozen pizza,ice cream,frozen fruit,frozen vegetables,french fries,perogies,frozen dumplings,chicken nuggets,frozen meals,waffles,
rice,pasta,spaghetti,macaroni and cheese,noodles,quinoa,couscous,lentils,chickpeas,black beans,kidney beans,baked beans,canned tomatoes,tomato paste,canned corn,canned tuna,canned fruit,coconut milk,soup,broth,pasta sauce,salsa,ketchup,mustard,mayonnaise,salad dressing,bbq sauce,soy sauce,hot sauce,curry paste,pickles,olives,olive oil,canola oil,vinegar,peanut butter,jam,honey,maple syrup,
flour,sugar,brown sugar,baking powder,yeast,chocolate chips,cake mix,pancake mix,evaporated milk,cornstarch,salt,pepper,cinnamon,spices,seasoning,
cereal,oatmeal,granola,granola bars,
potato chips,tortilla chips,popcorn,pretzels,crackers,cookies,chocolate,candy,gum,almonds,cashews,mixed nuts,peanuts,raisins,dried fruit,jerky,fruit snacks,
coffee,k cups,instant coffee,tea,hot chocolate,orange juice,apple juice,cranberry juice,sparkling water,bottled water,cola,ginger ale,energy drink,sports drink,iced tea,
toilet paper,paper towels,facial tissue,laundry detergent,fabric softener,dish soap,dishwasher detergent,all purpose cleaner,bleach,garbage bags,aluminum foil,freezer bags,batteries,
shampoo,conditioner,body wash,hand soap,deodorant,toothpaste,toothbrush,razors,lotion,sunscreen,pads,tampons,pain relief,cold medicine,vitamins,protein powder,
diapers,baby wipes,infant formula,baby food,dog food,cat food,cat litter,dog treats`
  .split(',').map(x=>x.trim())

const notGrocers=/^(?:staples|bureau en gros|rona\b.*|the lego store|ashley|best buy)$/i
const cents=n=>{const c=Math.round(Number(n)*100);return n!==null&&c>0&&c<=1000000?c:null}
const clean=(s,max)=>String(s??'').replace(/[\x00-\x1f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max)

export function parseSearch(data){
  const online=[],flyers=[]
  for(const x of data?.ecom_items||[]){
    const store=clean(x.merchant,70),name=clean(x.name,180),current=cents(x.current_price),was=cents(x.original_price)
    if(!store||notGrocers.test(store)||!name||!current)continue
    online.push({store,name,sku:clean(x.sku||x.item_id||name,200),current,regular:was>current?was:null})
  }
  for(const x of data?.items||[]){
    const store=clean(x.merchant_name,70),name=clean(x.name,180),current=cents(x.current_price),was=cents(x.original_price)
    if(!store||!name||!current||!Number.isFinite(Date.parse(x.valid_to)))continue
    flyers.push({store,name,sku:String(x.id),current,regular:was>current?was:null,
      terms:clean([x.pre_price_text,x.post_price_text].filter(Boolean).join(' '),80),from:x.valid_from,until:x.valid_to})
  }
  return {online,flyers}
}

export async function search(q,postal){
  const params=new URLSearchParams({locale:'en-ca',postal_code:postal,q})
  const response=await fetch('https://backflipp.wishabi.com/flipp/items/search?'+params,
    {redirect:'manual',signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('Search unavailable: '+response.status)
  const text=await response.text()
  if(text.length>4000000)throw Error('Response too large')
  return parseSearch(JSON.parse(text))
}

// Online listings are the same across Canada, so one postal code covers both cities.
export async function sweep(find=search,wait=250){
  const rows=new Map(),failed=[],queue=terms.slice()
  let worked=0
  async function run(){
    while(queue.length){
      const term=queue.shift()
      try{
        for(const x of (await find(term,'T2G0G1')).online)rows.set(x.store+'\n'+x.sku,x)
        worked++
      }catch{
        failed.push(term)
        if(!worked&&failed.length>=8)queue.length=0
      }
      if(wait)await new Promise(done=>setTimeout(done,wait))
    }
  }
  await Promise.all(Array.from({length:4},run))
  return {rows:[...rows.values()],failed}
}

if(globalThis.process?.argv?.[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {writeFile}=await import('node:fs/promises')
  const {rows,failed}=await sweep()
  // Keep the last good file rather than publishing a broken run.
  if(failed.length>terms.length/10||rows.length<2000)throw Error('Incomplete sweep: '+rows.length+' prices, '+failed.length+' failed terms')
  rows.sort((a,b)=>a.store.localeCompare(b.store)||a.name.localeCompare(b.name)||a.sku.localeCompare(b.sku))
  const lines=rows.map(x=>JSON.stringify([x.store,x.name,x.sku,x.current,x.regular]))
  await writeFile(new URL('../shelf-prices.json',import.meta.url),
    '{"shelf":1,"at":"'+new Date().toISOString()+'","rows":[\n'+lines.join(',\n')+'\n]}\n')
  console.log(rows.length+' prices saved. Failed terms: '+(failed.join(', ')||'none'))
}

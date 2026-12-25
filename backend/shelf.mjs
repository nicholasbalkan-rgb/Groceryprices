// Online shelf prices and flyer deals for any product, from Flipp's search feed.
// The Worker imports this file, so keep Node modules out. refresh-shelf.mjs runs the sweep.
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
diapers,baby wipes,infant formula,baby food,dog food,cat food,cat litter,dog treats,
apple sauce,cherries,plums,watermelon,cantaloupe,grapefruit,dates,cranberries,radish,leeks,snap peas,bok choy,arugula,romaine,coleslaw,bean sprouts,parsley,basil,
pork roast,pork belly,chicken drumsticks,rotisserie chicken,duck,meatballs,breakfast sausage,italian sausage,burgers,beef brisket,crab,lobster,scallops,tilapia,haddock,smoked salmon,sardines,salami,prosciutto,sliced turkey,
chocolate milk,buttermilk,kefir,swiss cheese,brie,goat cheese,gouda,shredded cheese,string cheese,egg whites,ricotta,paneer,plant based cheese,
rye bread,sourdough bread,gluten free bread,wraps,donuts,pie,garlic bread,breadcrumbs,pizza dough,
popsicles,frozen berries,frozen fish,frozen shrimp,hash browns,frozen burritos,lasagna,onion rings,
basmati rice,jasmine rice,brown rice,ramen,egg noodles,rice noodles,chow mein,barley,split peas,refried beans,diced tomatoes,canned peas,canned salmon,chicken broth,tomato soup,mushroom soup,chili,gravy,
alfredo sauce,pesto,teriyaki sauce,fish sauce,oyster sauce,worcestershire sauce,ranch dressing,relish,horseradish,tahini,sesame oil,avocado oil,coconut oil,balsamic vinegar,apple cider vinegar,nutella,almond butter,syrup,
icing sugar,baking soda,vanilla extract,cocoa powder,condensed milk,almond flour,coconut,icing,jello,pudding,garlic powder,paprika,cumin,turmeric,garam masala,oregano,chili powder,black pepper,stevia,
corn flakes,cheerios,muesli,protein bars,rice cakes,trail mix,pistachios,walnuts,sunflower seeds,chia seeds,seaweed,chocolate bars,gummies,mints,marshmallows,nachos,cheese puffs,
decaf coffee,espresso,green tea,herbal tea,lemonade,kombucha,coconut water,tomato juice,grape juice,root beer,diet pop,tonic water,drink mix,protein shake,
napkins,plastic wrap,parchment paper,paper plates,sandwich bags,dishwasher pods,dryer sheets,stain remover,glass cleaner,toilet cleaner,disinfecting wipes,sponges,air freshener,light bulbs,
bar soap,shaving cream,floss,mouthwash,lip balm,hair dye,body lotion,face wash,cotton swabs,bandages,allergy relief,antacid,cough syrup,melatonin,vitamin c,vitamin d,probiotics,fish oil,
training pants,baby cereal,baby snacks,wet cat food,wet dog food,cat treats,bird seed,
club house spice,mccormick spice,watkins spice,simply organic spice,splendor garden,great value spice,ground spice,dried herbs,ground cinnamon,cinnamon sticks,nutmeg,cloves,ground cloves,allspice,cardamom,ground ginger,star anise,
dried oregano,dried basil,dried thyme,dried rosemary,dried parsley,dried dill,sage leaves,ground sage,bay leaves,marjoram,tarragon,mint leaves,fennel seed,cumin seed,coriander seed,ground coriander,mustard seed,ground mustard,celery seed,celery salt,caraway seed,poppy seed,sesame seeds,
smoked paprika,cayenne pepper,crushed red pepper,chili flakes,white pepper,peppercorns,lemon pepper,seasoning salt,garlic salt,onion powder,minced onion,granulated garlic,curry powder,tandoori masala,five spice,italian seasoning,herbes de provence,poultry seasoning,cajun seasoning,old bay,everything bagel seasoning,steak spice,montreal steak spice,chicken seasoning,taco seasoning,chili seasoning,ranch seasoning,pumpkin pie spice,apple pie spice,saffron,sumac,zaatar,fenugreek,msg,kosher salt,sea salt,himalayan salt,pickling salt,
all purpose flour,bread flour,whole wheat flour,cake flour,self rising flour,rice flour,tapioca starch,white sugar,granulated sugar,cane sugar,coconut sugar,active dry yeast,instant yeast,quick rise yeast,cream of tartar,gelatin,shortening,lard,molasses,corn syrup,powdered milk,coconut flakes,sprinkles,food colouring,graham crumbs,almond extract,
beef broth,vegetable broth,bouillon cubes,chicken bouillon,tomato sauce,crushed tomatoes,tomato puree,cooking wine,rice vinegar,white vinegar,red wine vinegar,capers,sun dried tomatoes,sriracha,hoisin sauce,dijon mustard,panko,vegetable oil,cooking spray,half and half,lemon juice,lime juice,pecans,sliced almonds,shallots,jalapeno,green onions`
  .split(',').map(x=>x.trim())

const notGrocers=/^(?:staples|bureau en gros|rona\b.*|the lego store|ashley|best buy|sharkninja canada|lcbo)$/i
// Broad words such as "duck" and "walnut" also find furniture, tape and clothing.
const notGroceries=/\b(?:furniture|duck brand|electronic arcade|toymendous|sofas?|ottoman|cabinet|headboard|night ?stand|vanity|chandelier|seat|stool|tv stand|desk|dresser|bookcase|rug|curtains?|pillows?|throw|bedding|jackets?|pants?(?! liner)|shirt|tee|sleeve|sleeper|sweater|hoodie|socks|vest|pajamas?|romper|onesie|shoes|boots|duct tape|duck tape|painter'?s tape|packing tape|contact paper|easyliner|yarn|cricut|vinyl|playset|playcentre|play-doh|leapfrog|puzzle|costume|headphones?|phone case|frost case|cordless phone|air filter|canon|insta360|kontrolfreek|dinner plate|salad plate|dinner bowl|wine glass|ornament|figurine|poster|necklace|earrings|eyeshadow|lipstick|lip butter balm)\b/i
const babyPants=/training pants?|pull-?ups|incontinence|diaper/i
export const isGrocery=name=>!notGroceries.test(name)||babyPants.test(name)
const cents=n=>{const c=Math.round(Number(n)*100);return n!==null&&c>0&&c<=1000000?c:null}
const photo=s=>typeof s==='string'&&s.length<2000&&/^https:\/\//.test(s)?s:null
// "2/" or "3 for" ahead of a price means the total for that many.
const bundle=s=>{const n=Number(String(s??'').match(/^\s*(\d{1,2})\s*(?:\/|for\b)/i)?.[1]);return n>1?n:1}
// What one price buys: "LB", "/100 g", "EA." and so on. Null when the flyer does not say.
export function soldBy(after,before){
  if(bundle(before)>1)return null
  const s=String(after??'').toLowerCase().replace(/^\W+/,'').replace(/^over limit pay [\d.]+ /,'').replace(/^per /,'')
  const unit=s.match(/^(lbs?|pound|kg|100 ?g|each|ea|bag|box|pk|pack)\b/)?.[1].replace(' ','')
  return unit?({lbs:'lb',pound:'lb',ea:'each',pk:'pack'}[unit]||unit):null
}
const clean=(s,max)=>String(s??'').replace(/[\x00-\x1f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max)

export function parseSearch(data){
  const online=[],flyers=[]
  for(const x of data?.ecom_items||[]){
    const store=clean(x.merchant,70),name=clean(x.name,180),current=cents(x.current_price),was=cents(x.original_price)
    if(!store||notGrocers.test(store)||!name||!current)continue
    online.push({store,name,sku:clean(x.sku||x.item_id||name,200),current,regular:was>current?was:null,photo:photo(x.image_url)})
  }
  for(const x of data?.items||[]){
    const store=clean(x.merchant_name,70),name=clean(x.name,180),current=cents(x.current_price),was=cents(x.original_price)
    if(!store||!name||!current||!Number.isFinite(Date.parse(x.valid_to)))continue
    flyers.push({store,name,sku:String(x.id),current,regular:was>current?was:null,photo:photo(x.clean_image_url),
      count:bundle(x.pre_price_text),sold:soldBy(x.post_price_text,x.pre_price_text),terms:clean([x.pre_price_text,x.post_price_text].filter(Boolean).join(' '),80),from:x.valid_from,until:x.valid_to})
  }
  return {online,flyers}
}

export async function search(q,postal){
  // 200 is the most the feed returns at once.
  const params=new URLSearchParams({locale:'en-ca',postal_code:postal,q,limit:200})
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
        for(const x of (await find(term,'T2G0G1')).online)if(isGrocery(x.name))rows.set(x.store+'\n'+x.sku,x)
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

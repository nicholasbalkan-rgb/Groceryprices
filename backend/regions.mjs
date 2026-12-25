// Flyer deals and shopper reports across Alberta and British Columbia.
// Keep Node modules out so tests can import this. refresh-flyers.mjs saves the result.
import {parseSearch} from './shelf.mjs'
export const cities=`Calgary T2G0G1,Edmonton T5J0N3,Red Deer T4N1X5,Lethbridge T1J0P6,Medicine Hat T1A0E1,Grande Prairie T8V0Y1,Fort McMurray T9H2K4,Banff T1L1A1,Canmore T1W1P2,Camrose T4V1X4,Lloydminster T9V0N6,Airdrie T4B0R3,
Vancouver V6B1A1,Surrey V3T1V8,Burnaby V5H1Z1,Richmond V6X1Z1,Langley V3A4E6,Abbotsford V2S2E8,Chilliwack V2P1K1,Whistler V8E0A1,Victoria V8W1J5,Nanaimo V9R5B6,Courtenay V9N2K3,Kelowna V1Y1A1,Vernon V1T5B8,Penticton V2A5B1,Kamloops V2C2A1,Cranbrook V1C2A1,Prince George V2L3H9,Fort St. John V1J1Y1,Terrace V8G1K1`
  .split(',').map(x=>x.trim()).map(x=>({name:x.slice(0,-7),postal:x.slice(-6),province:x.at(-6)==='T'?'AB':'BC'}))

const base='https://backflipp.wishabi.com/flipp/flyers'
const clean=(s,max)=>String(s??'').replace(/[\x00-\x1f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max)
const cents=n=>{const c=Math.round(Number(n)*100);return n!==null&&c>0&&c<10000000?c:null}
const kinds=f=>[f.categories,f.merchant_category,f.category].join(' ')
const grocer=f=>/grocer|food|supermarket/i.test(kinds(f))
const drugstore=f=>/pharmacy/i.test(kinds(f))||/^(london drugs|shoppers drug mart|rexall|pharmasave)$/i.test(f.merchant)
// Alcohol stores, and listings that name no Western store.
const skip=/liquor|wine|spirits|^pharmaprix$|^president's choice$/i

async function json(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error('Unavailable: '+response.status)
  return response.json()
}

// One flyer: store, when it runs, whether it is a drugstore, the cities that get it and its prices.
// A row is [name, cents, regular cents or 0] and its own dates when they differ from the flyer's.
// "sold" holds what one price buys, by row number: ["lb",1], or [null,2] for "2 for".
export function readFlyer(f,detail,cityNumbers,now=Date.now(),units=new Map()){
  const store=clean(f.merchant||detail.merchant,100),items=detail.items||detail.flyer_items
  if(!store||!Array.isArray(items))throw Error('Unreadable flyer')
  const seen=new Set(),rows=[],sold={}
  for(const x of items){
    const name=clean(x.name,180),price=cents(x.current_price??x.price),was=cents(x.original_price??x.regular_price??null)
    const from=x.valid_from||f.valid_from,until=x.valid_to||f.valid_to
    if(!name||!price||!(Date.parse(until)>=now))continue
    const key=name+'|'+price+'|'+from+'|'+until
    if(seen.has(key))continue
    seen.add(key)
    const row=[name,price,was>price?was:0]
    if(from!==f.valid_from||until!==f.valid_to)row.push(from,until)
    const unit=units.get(String(x.id))
    if(unit)sold[rows.length]=unit
    rows.push(row)
  }
  return {id:Number(f.id),store,from:f.valid_from,until:f.valid_to,...(grocer(f)?{}:{drug:1}),cities:cityNumbers,rows,...(Object.keys(sold).length&&{sold})}
}

// A flyer lists "Ambrosia Apples 2.49" without saying per lb. The search feed does say, under the same item id.
const unitTerms=`apples,oranges,mandarins,bananas,grapes,berries,lemons,avocado,mango,melon,pears,peaches,pineapple,tomatoes,potatoes,onions,carrots,peppers,broccoli,cauliflower,cabbage,celery,cucumber,lettuce,squash,mushrooms,asparagus,beans,corn,ginger,garlic,yams,chicken,chicken breast,chicken thighs,turkey,ground beef,beef,steak,roast,pork,pork chops,ribs,ham,bacon,sausage,lamb,salmon,fish,shrimp,cheese,deli,milk,eggs,bread,butter,yogurt,juice,pop,chips,crackers,cookies,cereal,pasta,rice,soup,sauce,coffee,toilet paper,frozen`.split(',')
export async function gatherUnits(get=json,wait=120){
  const units=new Map(),queue=['T2G0G1','T5J0N3','V6B1A1','V8W1J5','V1Y1A1','V2L3H9'].flatMap(postal=>unitTerms.map(q=>[postal,q]))
  let failed=0
  async function run(){
    while(queue.length){
      const [postal_code,q]=queue.shift()
      try{
        const data=await get('https://backflipp.wishabi.com/flipp/items/search?'+new URLSearchParams({locale:'en-ca',postal_code,q,limit:200}))
        for(const x of parseSearch({items:data.items}).flyers)if(x.sold||x.count>1)units.set(x.sku,[x.sold,x.count])
      }catch{failed++}
      if(wait)await new Promise(done=>setTimeout(done,wait))
    }
  }
  await Promise.all(Array.from({length:4},run))
  return {units,failed}
}

export async function gatherFlyers(get=json,wait=120,units=new Map()){
  const found=new Map(),failed=[]
  for(const [i,city] of cities.entries()){
    try{
      const {flyers}=await get(base+'?locale=en-ca&postal_code='+city.postal)
      for(const f of flyers){
        if(!/^\d+$/.test(f.id)||!(grocer(f)||drugstore(f))||skip.test(f.merchant))continue
        if(!found.has(f.id))found.set(f.id,{f,at:[]})
        found.get(f.id).at.push(i)
      }
    }catch{failed.push(city.name)}
  }
  const queue=[...found.values()],flyers=[]
  async function run(){
    while(queue.length){
      const {f,at}=queue.shift()
      try{
        const flyer=readFlyer(f,await get(base+'/'+f.id+'?locale=en-ca&postal_code='+cities[at[0]].postal),at,Date.now(),units)
        if(flyer.rows.length)flyers.push(flyer)
      }catch{failed.push(f.merchant+' '+f.id)}
      if(wait)await new Promise(done=>setTimeout(done,wait))
    }
  }
  await Promise.all(Array.from({length:4},run))
  return {flyers:flyers.sort((a,b)=>a.store.localeCompare(b.store)||a.id-b.id),failed}
}

// Prices shoppers reported to Open Food Facts in the last 90 days.
export async function gatherReports(get=json,now=Date.now()){
  const rows=[],since=new Date(now-90*86400000).toISOString().slice(0,10)
  for(const [province,lat,lon,km] of [['AB',53.5,-114,560],['BC',49.8,-121.5,560]]){
    for(let page=1;page<=5;page++){
      const params=new URLSearchParams({lat,lon,radius_km:km,currency:'CAD',price_is_discounted:'false',date__gte:since,size:100,page})
      const {items,pages}=await get('https://prices.openfoodfacts.org/api/v1/prices?'+params)
      for(const x of items||[]){
        const name=clean(x.product?.product_name||x.product_name,180),store=clean(x.location?.osm_name,100),current=cents(x.price)
        const region=x.location?.osm_address_state||'',lon=Number(x.location?.osm_lon)
        const actual=region==='Alberta'||region==='British Columbia'?(region==='Alberta'?'AB':'BC'):lon<-120?'BC':province
        if(!name||!store||!current||x.price_is_discounted!==false||x.currency!=='CAD'||actual!==province)continue
        const amount=x.product?.product_quantity&&x.product?.product_quantity_unit?x.product.product_quantity+' '+x.product.product_quantity_unit:''
        const size=x.price_per==='KILOGRAM'?'per kg':x.price_per==='LITER'?'per litre':clean(x.product?.quantity,40)||amount||'Check unit'
        rows.push([province,store,clean(x.location.osm_address_city,60)||'Nearby',name,current,size,x.date])
      }
      if(!(page<pages))break
    }
  }
  return rows
}

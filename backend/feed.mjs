const hosts = new Set([
  'allrecipes.com','budgetbytes.com','spendwithpennies.com','recipetineats.com',
  'loveandlemons.com','simplyrecipes.com','foodnetwork.com','sallysbakingaddiction.com',
  'cookieandkate.com','ricardocuisine.com'
])

// Limit decompressed response sizes, even when the server omits Content-Length.
async function read(response, limit = 4000000) {
  if (!response.ok || !response.body) throw Error('Unavailable')
  const decoder = new TextDecoder()
  let text = ''
  for await (const chunk of response.body) {
    limit -= chunk.byteLength
    if (limit < 0) throw Error('Response too large')
    text += decoder.decode(chunk, {stream:true})
  }
  return text + decoder.decode()
}

export async function recipe(input) {
  let url = new URL(input)
  for (let i = 0; i < 4; i++) {
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
        !hosts.has(url.hostname.replace(/^www\./,''))) throw Error('Unsupported site')
    const response = await fetch(url, {redirect:'manual', signal:AbortSignal.timeout(6000)})
    const next = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && next) {
      await response.body?.cancel()
      url = new URL(next,url)
      continue
    }
    // Say so when a site turns apps away. The page then asks for pasted text instead.
    if ([401,402,403,429].includes(response.status)) {
      await response.body?.cancel()
      throw Object.assign(Error('Refused'),{refused:true})
    }
    const html = await read(response)
    for (const [,body] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      let root
      try { root = JSON.parse(body) } catch { continue }
      const nodes = [root].flat()
      for (const node of nodes.slice()) {
        if (node?.['@graph']) nodes.push(...[node['@graph']].flat())
      }
      for (const node of nodes) {
        if (![node?.['@type']].flat().includes('Recipe') || !Array.isArray(node.recipeIngredient)) continue
        const ingredients = node.recipeIngredient.filter(x=>typeof x==='string' && x.trim())
          .slice(0,100).map(x=>x.trim().slice(0,400))
        if (ingredients.length) return {title:String(node.name || 'Recipe').slice(0,150),ingredients}
      }
    }
    break
  }
  throw Error('No recipe')
}

async function feed(path, query='') {
  const response = await fetch('https://backflipp.wishabi.com/flipp/flyers'+path+'?locale=en-ca'+query,
    {redirect:'manual',signal:AbortSignal.timeout(6000)})
  return JSON.parse(await read(response))
}

export async function flyers(postal) {
  const {flyers} = await feed('', '&postal_code='+postal)
  const at = new Date().toISOString()
  const offers = [], upcoming = [], failed = []
  const banners = new Set()
  const queue = flyers.filter(f=>/^\d+$/.test(f.id) &&
    /grocer|food|supermarket/i.test([f.categories,f.merchant_category,f.category].join(' ')))
  if (!queue.length) throw Error('No grocery flyers')
  // Leave room for database operations under the free subrequest limit.
  const selected = queue.slice(0,32)
  async function load() {
    while (selected.length) {
      const f = selected.shift()
      try {
        const detail = await feed('/'+f.id,'&postal_code='+postal)
        const store = String(f.merchant || detail.merchant || f.merchant_name || '').trim().slice(0,100)
        const items = detail.items || detail.flyer_items
        if (!store || !Array.isArray(items)) throw Error()
        for (const item of items) {
          const end = Date.parse(item.valid_to || f.valid_to)
          const start = Date.parse(item.valid_from || f.valid_from)
          // Flipp now calls this price; older flyers used current_price.
          const price = Number(item.current_price ?? item.price)
          if (!item.name || !(price>0 && price<100000) || !(end>=Date.parse(at))) continue
          const row = [store,String(item.name).slice(0,180),price,new Date(end).toISOString(),Number(f.id)]
          if (start>Date.parse(at)) upcoming.push([...row,new Date(start).toISOString(),regular(item)])
          else offers.push([...row,null,regular(item)])
          banners.add(store)
          if (offers.length+upcoming.length>=6000) { selected.length=0; break }
        }
      } catch { failed.push(Number(f.id)) }
    }
  }
  await Promise.all(Array.from({length:4},load))
  if (!offers.length) throw Error('No current prices')
  return {postal,at,offers,upcoming,banners:[...banners].sort(),failed,live:true}
}

const retailers = new Map([
  ['walmart.ca','Walmart'], ['nofrills.ca','No Frills'],
  ['realcanadiansuperstore.ca','Real Canadian Superstore'], ['saveonfoods.com','Save-On-Foods'],
  ['safeway.ca','Safeway'], ['tntsupermarket.com','T&T Supermarket'], ['pricesmartfoods.com','PriceSmart Foods']
])

function cents(value) {
  const text = String(value).trim().replace(/^\$\s*/, '')
  const n = Math.round(Number(text)*100)
  return /^\d+(\.\d{1,2})?$/.test(text) && n>0 && n<=1000000 ? n : null
}

// Only accept a regular price explicitly attached to this exact offer.
function regular(offer) {
  const specs = [offer.priceSpecification].flat()
  const marked = specs.find(s=>s?.priceType?.toString().split('/').pop()==='RegularPrice'
    && (!s.priceCurrency || s.priceCurrency==='CAD'))
  return cents(offer.regular_price ?? offer.regularPrice ?? marked?.price)
}

export async function productPrice(input) {
  const url = new URL(input)
  const store = retailers.get(url.hostname.replace(/^www\./,''))
  if (!store || url.protocol!=='https:' || url.port || url.username || url.password ||
      !/\/(ip|p|product|products)\/|^\/eng\/\d+-[^/]+\.html$/i.test(url.pathname)) throw Error('Unsupported product')
  url.search = url.hash = ''
  const response = await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(8000)})
  const html = await read(response,6000000)
  const prices = []
  for (const [,body] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    let data
    try { data=JSON.parse(body) } catch { continue }
    for (const root of [data].flat()) {
      for (const product of [root?.['@graph'] ?? root].flat()) {
        if (![product?.['@type']].flat().includes('Product') || !product.name) continue
        for (const offer of [product.offers].flat()) {
          if (offer?.priceCurrency!=='CAD' || !cents(offer.price)) continue
          if (offer.priceValidUntil && String(offer.priceValidUntil).slice(0,10)<new Date().toISOString().slice(0,10)) continue
          prices.push({store,name:String(product.name).slice(0,180),current:cents(offer.price),
            regular:regular(offer),at:new Date().toISOString()})
        }
      }
    }
  }
  if (prices.length!==1) throw Error('No unambiguous CAD offer')
  return prices[0]
}

// City centres only. No shopper coordinates or postal codes leave the Worker.
export async function communityPrices(area) {
  const center = new Map([['T2G0G1',[51.045,-114.057]],['V1Y1A1',[49.888,-119.496]]]).get(area)
  if (!center) throw Error('Unsupported area')
  const since = new Date(Date.now()-90*86400000).toISOString().slice(0,10)
  const params = new URLSearchParams({lat:center[0],lon:center[1],radius_km:25,
    currency:'CAD',price_is_discounted:'false',date__gte:since,ordering:'-date',size:100})
  const response = await fetch('https://prices.openfoodfacts.org/api/v1/prices?'+params,{
    signal:AbortSignal.timeout(10000),headers:{'User-Agent':'MarketList/1.0 (https://github.com/nicholasbalkan-rgb/Groceryprices)'}})
  const {items}=JSON.parse(await read(response))
  const prices=[]
  for(const x of items){
    const current=cents(x.price)
    const name=x.product?.product_name || x.product_name
    if(!current || !name || x.price_is_discounted!==false || x.currency!=='CAD' ||
       !x.location?.osm_name || !x.date || x.date<since)continue
    const size=x.price_per==='KILOGRAM'?'per kg':x.price_per==='LITER'?'per litre':x.product?.quantity||'Check unit'
    prices.push({name,store:x.location.osm_name,area:x.location.osm_address_city||'Nearby',
      current,regular:current,at:x.date,size})
  }
  return prices
}

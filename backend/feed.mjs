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
    {redirect:'error',signal:AbortSignal.timeout(6000)})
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
          const price = Number(item.current_price)
          if (!item.name || !(price>0 && price<100000) || !(end>=Date.parse(at))) continue
          const row = [store,String(item.name).slice(0,180),price,new Date(end).toISOString(),Number(f.id)]
          if (start>Date.parse(at)) upcoming.push([...row,new Date(start).toISOString()])
          else offers.push(row)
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

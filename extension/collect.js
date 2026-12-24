// Injected only after the shopper clicks Capture. Return product fields only.
function collectPrices(){
  const host=location.hostname.replace(/^www\./,'')
  const store=host==='walmart.ca'?'Walmart':host==='realcanadiansuperstore.ca'?'Real Canadian Superstore':null
  if(!store)return null
  const products=new Map()
  const path=store==='Walmart'?/\/ip\/(?:[^/]+\/)?([\w-]+)\/?$/i:/\/p\/([\w-]+)\/?$/i
  const id=link=>{
    const u=new URL(link.href)
    return u.hostname===location.hostname && u.pathname.match(path)?.[1]
  }
  const selectors='[data-item-id],[data-testid="product-tile"],[data-testid="product-card"],[data-testid="productTile"],[data-testid="product-tile-wrapper"],.product-tile,.css-product-tile,article'
  function read(card,sku,link){
    const text=card.innerText || ''
    const name=(card.querySelector('[data-automation-id="product-title"],[data-testid="product-title"],[data-testid="product-name"],h1,h2,h3')?.innerText ||
      link?.getAttribute('aria-label') || link?.innerText || link?.querySelector('img')?.alt || '').trim().split('\n')[0]
    if(!name || name.length>200 || !text || /\d+\s*(?:for|\/)\s*\$/i.test(text))return
    const prices=[...text.matchAll(/\$\s*(\d{1,4})(?:[.,]\s*(\d{2})|\s+(\d{2}))?(?!\d)/g)]
    let current=null,regular=null
    for(const match of prices){
      const before=text.slice(Math.max(0,match.index-32),match.index)
      const after=text.slice(match.index+match[0].length)
      if(/(?:save|off|was|list price|before|original)\s*:?\s*$/i.test(before))continue
      if(/^\s*(?:\/|per\b)\s*(?!ea\b|each\b)/i.test(after.trimStart().replace(/^\/\s*/,'/')))continue
      const amount=Number(match[1])*100+Number(match[2]||match[3]||0)
      if(!amount)continue
      if(/\breg(?:ular)?\.?\s*(?:price)?\s*:?\s*$/i.test(before))regular=amount
      else if(current && current!==amount)return
      else current=amount
    }
    if(!current)return
    products.set(sku,{store,sku,name,current,regular,at:new Date().toISOString()})
  }
  for(const link of document.querySelectorAll('a[href*="/ip/"],a[href*="/p/"]')){
    const sku=id(link)
    if(!sku || products.has(sku))continue
    let card=link.closest(selectors)
    if(!card){
      card=link
      for(let n=0;n<7 && card && !card.innerText?.includes('$');n++)card=card.parentElement
    }
    if(!card || card===document.body || !card.getClientRects().length)continue
    const ids=new Set([...card.querySelectorAll('a[href*="/ip/"],a[href*="/p/"]')].map(id).filter(Boolean))
    if(ids.size>1)continue
    read(card,sku,link)
  }
  const sku=location.pathname.match(path)?.[1]
  if(sku){
    let node=document.querySelector('main h1')
    while(node && node.tagName!=='BODY' && !node.innerText.includes('$'))node=node.parentElement
    if(node && node.tagName!=='BODY' && !node.querySelector('a[href*="/ip/"],a[href*="/p/"]'))read(node,sku)
  }
  return [...products.values()]
}

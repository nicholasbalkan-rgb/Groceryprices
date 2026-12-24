// Read product cards on the selected page only, never cookies or account fields.
function collectPrices(store){
  const products=new Map()
  const selectors='[data-item-id],[data-testid="product-tile"],[data-testid="product-card"],[data-testid="productTile"],[data-testid="product-tile-wrapper"],.product-tile,.product-card,.product-item,.css-product-tile,[itemtype$="/Product"],li.product,article'
  const titleSelector='[data-automation-id="product-title"],[data-testid="product-title"],[data-testid="product-name"],[itemprop="name"],.product-title,.product-name,h1,h2,h3'
  const links='a[href*="/ip/"],a[href*="/p/"],a[href*="/product/"],a[href*="/products/"]'
  function productId(link){
    if(!link)return ''
    const u=new URL(link.href)
    if(u.origin!==location.origin)return ''
    return u.pathname.match(/\/(?:ip|p|products?)\/(?:[^/]+\/)*([\w-]+)\/?$/i)?.[1]||''
  }
  function read(card,link){
    if(!card.getClientRects().length)return
    const ids=new Set([...card.querySelectorAll(links)].map(productId).filter(Boolean))
    if(ids.size>1)return
    const name=(card.querySelector(titleSelector)?.innerText||link?.getAttribute('aria-label')||
      link?.innerText||link?.querySelector('img')?.alt||'').trim().split('\n')[0]
    const text=card.innerText||''
    if(!name||name.length>180||!text||text.length>1800||/\d+\s*(?:for|\/)\s*\$|USD|US\s*\$|out of stock|sold out/i.test(text))return
    let current=null,regular=null
    for(const match of text.matchAll(/\$\s*(\d{1,4})(?:[.,]\s*(\d{2})|\s+(\d{2}))?(?![\d.,])/g)){
      const before=text.slice(Math.max(0,match.index-32),match.index)
      const after=text.slice(match.index+match[0].length).trimStart()
      if(/(?:save|off|was|list price|before|original)\s*:?\s*$/i.test(before))continue
      if(/^(?:\/|per\b)/i.test(after)&&! /^(?:\/|per\b)\s*(?:ea|each)\b/i.test(after))continue
      const amount=Number(match[1])*100+Number(match[2]||match[3]||0)
      if(!amount)continue
      if(/\breg(?:ular)?\.?\s*(?:price)?\s*:?\s*$/i.test(before))regular=amount
      else if(current && current!==amount)return
      else current=amount
    }
    if(!current)return
    const sku=productId(link)||[...ids][0]||card.getAttribute('data-item-id')||'name:'+name.toLowerCase()
    if(sku.length<=200)products.set(sku,{store,sku,name,current,regular,at:new Date().toISOString()})
  }
  for(const card of document.querySelectorAll(selectors)){
    if(!card.querySelector(selectors))read(card,card.querySelector(links))
  }
  for(const link of document.querySelectorAll(links)){
    if(!productId(link)||products.has(productId(link)))continue
    let card=link.closest(selectors)
    if(!card){
      card=link
      for(let n=0;n<7&&card&&!card.innerText?.includes('$');n++)card=card.parentElement
    }
    if(card&&card!==document.body)read(card,link)
  }
  if(!products.size && /\/(ip|p|products?)\//i.test(location.pathname)){
    let node=document.querySelector('main h1')
    while(node&&node.tagName!=='BODY'&&!node.innerText.includes('$'))node=node.parentElement
    if(node&&node.tagName!=='BODY'&&!node.querySelector(links))read(node)
  }
  return [...products.values()]
}

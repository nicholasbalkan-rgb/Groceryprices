const el=id=>document.getElementById(id)
const say=text=>el('status').textContent=text
let rows=[],tab,host,active=false
async function render(){
  const data=await chrome.storage.local.get(['rows','syncStatus','publishKey'])
  rows=data.rows||[]
  el('save').disabled=!rows.length
  el('count').textContent=rows.length+' products saved locally.'
  el('sync').textContent=data.publishKey?(data.syncStatus||'Public sync enabled for new captures.'):'Private sync · Market List in this Chrome profile'
  el('disable').hidden=el('retry').hidden=!data.publishKey
  el('list').replaceChildren(...rows.slice(-20).reverse().map(x=>{
    const p=document.createElement('p')
    p.textContent=x.store+' · '+x.name+' $'+(x.current/100).toFixed(2)
    return p
  }))
}
async function watch(action){
  const store=el('store').value.trim(),area=el('area').value.trim()
  if(action==='start'&&(!store||!area))return say('Enter the store and branch first.')
  const [{result}]=await chrome.scripting.executeScript({
    target:{tabId:tab.id},func:(...args)=>watchPrices(...args),args:[action,area,store]
  })
  active=Boolean(result)
  if(active)el('area').value=result
  el('store').disabled=el('area').disabled=active
  el('watch').disabled=false
  el('watch').textContent=active?'Stop collecting':'Confirm CAD & start collecting'
  if(action==='start')await chrome.storage.local.set({[host]:{area,store}})
  say(active?'Collecting on this page. Scroll to load more. Stops on navigation or after 30 minutes.':'Select the correct CAD branch before starting.')
}
async function init(){
  await render()
  ;[tab]=await chrome.tabs.query({active:true,currentWindow:true})
  const url=new URL(tab.url)
  if(url.protocol!=='https:'||/\/(account|checkout|orders?|cart|login|payment)(\/|$)/i.test(url.pathname))throw Error()
  host=url.hostname.replace(/^www\./,'')
  const known=new Map([['walmart.ca','Walmart'],['realcanadiansuperstore.ca','Real Canadian Superstore'],['nofrills.ca','No Frills'],['saveonfoods.com','Save-On-Foods']])
  const config=(await chrome.storage.local.get(host))[host]
  el('site').textContent=host
  el('store').value=config?.store||known.get(host)||''
  el('area').value=config?.area||'Online Canada'
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['collect.js','watch.js']})
  await watch('status')
  if(!active&&(config||known.has(host)))await watch('start')
}
el('watch').onclick=()=>watch(active?'stop':'start').catch(()=>say('Reopen on the product page.'))
el('enable').onclick=async()=>{
  const publishKey=el('key').value.trim()
  if(publishKey.length<32)return say('Use at least 32 characters.')
  await chrome.storage.local.set({publishKey,syncStatus:'Public sync enabled for future captures.'})
  el('key').value=''
  if(active){await watch('stop');await watch('start')}
}
el('disable').onclick=()=>chrome.storage.local.remove(['publishKey','pending','syncStatus'])
el('retry').onclick=()=>chrome.runtime.sendMessage({action:'retry'})
el('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({marketList:1,rows})],{type:'application/json'}))
  a.download='market-list-prices.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
el('clear').onclick=async()=>{
  if(!confirm('Clear local prices and pending uploads? Published prices remain public.'))return
  if(active)await watch('stop')
  await chrome.storage.local.remove(['rows','pending','syncStatus'])
}
chrome.storage.onChanged.addListener(()=>render())
init().catch(()=>say('Open a grocery category or product page on an HTTPS site.'))

const el=id=>document.getElementById(id)
const statusText=text=>el('status').textContent=text
let rows=[]
function render(message=''){
  statusText(message+' '+rows.length+' saved on this computer.')
  el('save').disabled=!rows.length
  el('list').replaceChildren(...rows.slice(-30).reverse().map(x=>{
    const p=document.createElement('p')
    p.textContent=x.store+' · '+x.name+' $'+(x.current/100).toFixed(2)
    return p
  }))
}
el('scan').disabled=true
chrome.storage.local.get(['rows','area']).then(data=>{
  rows=data.rows||[]
  el('area').value=data.area||''
  render()
  el('scan').disabled=false
})
el('scan').onclick=async()=>{
  const area=el('area').value.trim()
  if(!area)return statusText('Enter the selected branch or area first.')
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    if(!/^https:\/\/(www\.)?(walmart\.ca|realcanadiansuperstore\.ca)\//.test(tab.url||''))return statusText('Open Walmart Canada or Superstore first.')
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:collectPrices})
    if(!result?.length)return render('No clear prices found. Try a different search or product page.')
    const map=new Map()
    for(const x of [...rows,...result.map(x=>({...x,area}))])map.set(JSON.stringify([x.store,x.area,x.sku]),x)
    const updated=[...map.values()]
    await chrome.storage.local.set({rows:updated,area})
    rows=updated
    render(result.length+' read. Check prices before use.')
  }catch{statusText('Could not capture this page. Reload it and try again.')}
}
el('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({marketList:1,rows})],{type:'application/json'}))
  a.download='market-list-prices.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
el('clear').onclick=async()=>{
  if(!confirm('Clear saved prices from this extension?'))return
  await chrome.storage.local.clear()
  rows=[]
  el('area').value=''
  render()
}

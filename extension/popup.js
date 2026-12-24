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
    const saved=await chrome.runtime.sendMessage({action:'save',rows:result,area})
    if(!saved?.ok)throw Error()
    rows=(await chrome.storage.local.get('rows')).rows||[]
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
  if(watching)await changeWatch('stop')
  await chrome.runtime.sendMessage({action:'clear'})
  rows=[]
  el('area').value=''
  render()
}
let watching=false
async function changeWatch(action){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!/^https:\/\/(www\.)?(walmart\.ca|realcanadiansuperstore\.ca)\//.test(tab.url||''))return
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['collect.js','watch.js']})
  const [{result}]=await chrome.scripting.executeScript({
    target:{tabId:tab.id},func:(action,area)=>watchPrices(action,area),
    args:[action,el('area').value.trim()]
  })
  watching=Boolean(result)
  if(watching)el('area').value=result
  el('area').disabled=watching
  el('watch').textContent=watching?'Stop collecting on this page':'Start collecting as I scroll'
  el('watch').disabled=false
}
el('watch').onclick=()=>{
  if(!el('area').value.trim())return statusText('Enter the selected branch first.')
  changeWatch(watching?'stop':'start').catch(()=>statusText('Reload this page and try again.'))
}
chrome.storage.onChanged.addListener((changes,scope)=>{
  if(scope==='local' && changes.rows){rows=changes.rows.newValue||[];render()}
})
changeWatch('status').catch(()=>statusText('Open a store page to start collecting.'))

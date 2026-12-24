const endpoint='https://market-list-groceries.edmmerch.workers.dev/collected'
const trusted=chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const ports=new Set()
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='market-list-prices'||!/^https:\/\/(nicholasbalkan-rgb\.github\.io\/Groceryprices\/(index\.html)?|market-list-groceries\.edmmerch\.workers\.dev\/)([?#].*)?$/.test(port.sender.url))return
  ports.add(port)
  port.onDisconnect.addListener(()=>ports.delete(port))
  chrome.storage.local.get('rows').then(({rows})=>{if(ports.has(port))port.postMessage(rows||[])})
})
chrome.storage.onChanged.addListener((changes,scope)=>{
  if(scope==='local'&&changes.rows)for(const port of ports)port.postMessage(changes.rows.newValue||[])
})
const id=x=>JSON.stringify([x.store,x.area,x.sku])
function merge(rows,updates){
  return [...new Map([...rows,...updates].map(x=>[id(x),x])).values()]
}
async function save(message){
  await trusted
  const {rows=[],pending=[],publishKey}=await chrome.storage.local.get(['rows','pending','publishKey'])
  const updates=message.rows.map(x=>({...x,area:message.area}))
  const changes={rows:merge(rows,updates)}
  if(publishKey)changes.pending=merge(pending,updates)
  await chrome.storage.local.set(changes)
}
let writes=Promise.resolve(),sending=false
async function upload(){
  if(sending)return
  sending=true
  try{
    while(true){
      const {publishKey,pending=[]}=await chrome.storage.local.get(['publishKey','pending'])
      if(!publishKey||!pending.length)break
      const batch=pending.slice(0,40)
      const response=await fetch(endpoint,{method:'POST',redirect:'error',credentials:'omit',
        headers:{Authorization:'Bearer '+publishKey,'Content-Type':'application/json'},
        body:JSON.stringify({rows:batch}),signal:AbortSignal.timeout(15000)})
      if(!response.ok)throw Error(String(response.status))
      const sent=new Map(batch.map(x=>[id(x),x.at]))
      writes=writes.then(async()=>{
        const state=await chrome.storage.local.get(['pending','publishKey'])
        if(state.publishKey!==publishKey)return
        const rest=(state.pending||[]).filter(x=>sent.get(id(x))!==x.at)
        await chrome.storage.local.set({pending:rest,syncStatus:rest.length?rest.length+' pending':'Published · '+new Date().toLocaleTimeString()})
      })
      await writes
    }
  }catch(e){
    await chrome.storage.local.set({syncStatus:['401','503'].includes(e.message)?'Check the Worker publishing key. Prices saved locally.':'Upload pending. Check connection and retry.'})
  }finally{sending=false}
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id)return
  if(message.action==='retry'){upload().then(()=>reply({ok:true}));return true}
  if(message.action!=='save')return
  writes=writes.catch(()=>{}).then(()=>save(message))
  writes.then(()=>{reply({ok:true});upload()},()=>reply({ok:false}))
  return true
})

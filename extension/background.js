let queue=Promise.resolve()
async function save(message){
  if(message.action==='clear'){
    await chrome.storage.local.clear()
    return
  }
  const {rows=[]}=await chrome.storage.local.get('rows')
  const area=message.area
  const map=new Map()
  for(const x of [...rows,...message.rows.map(x=>({...x,area}))]){
    map.set(JSON.stringify([x.store,x.area,x.sku]),x)
  }
  await chrome.storage.local.set({rows:[...map.values()],area})
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id)return
  if(message.action==='clear' && sender.tab)return
  if(message.action!=='clear' && message.action!=='save')return
  queue=queue.then(()=>save(message)).then(()=>reply({ok:true}),()=>reply({ok:false}))
  return true
})

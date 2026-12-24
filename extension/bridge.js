// Only expose product rows to Market List. No inbound page commands.
function connect(){
  if(!chrome.runtime?.id)return
  const port=chrome.runtime.connect({name:'market-list-prices'})
  port.onMessage.addListener(rows=>{
    document.dispatchEvent(new CustomEvent('market-list-local',{detail:JSON.stringify({marketList:1,rows})}))
  })
  port.onDisconnect.addListener(()=>setTimeout(connect,2000))
}
connect()

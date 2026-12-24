// Runs in Chrome's isolated world on the page where collection was started.
function watchPrices(action,area,store){
  const key='marketListWatch'
  if(action==='status')return globalThis[key]?.area||''
  globalThis[key]?.stop()
  if(action==='stop')return ''
  const startPath=location.pathname
  let timer,expiry,busy=false
  const seen=new Map()
  function stop(){
    observer.disconnect()
    clearTimeout(timer)
    clearTimeout(expiry)
    window.removeEventListener('pagehide',stop)
    delete globalThis[key]
  }
  async function capture(){
    if(location.pathname!==startPath)return stop()
    if(busy)return schedule()
    busy=true
    try{
      const rows=(collectPrices(store)||[]).filter(x=>seen.get(x.sku)!==x.current+':'+x.regular)
      if(rows.length){
        const result=await chrome.runtime.sendMessage({action:'save',area,rows})
        if(!result?.ok)return stop()
        for(const x of rows)seen.set(x.sku,x.current+':'+x.regular)
      }
    }catch{stop()}
    finally{busy=false}
  }
  function schedule(){
    if(!timer)timer=setTimeout(()=>{timer=null;capture()},1200)
  }
  const observer=new MutationObserver(schedule)
  observer.observe(document.body,{childList:true,subtree:true,characterData:true})
  expiry=setTimeout(stop,30*60*1000)
  window.addEventListener('pagehide',stop)
  globalThis[key]={stop,area}
  capture()
  return area
}

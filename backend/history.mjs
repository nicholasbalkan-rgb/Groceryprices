// price-history.json keeps one entry per store and area: the days its prices were checked, and the
// products whose price moved. A listed product with no entry has kept its price since the first day.
export function recordHistory(history,area,before,after,day){
  const old=new Map(before.map(r=>[r.store+'\n'+r.sku,r.current])),had=new Set(before.map(r=>r.store))
  for(const {store,sku,current} of after){
    const source=history.sources[store+'|'+area]??={days:[],changed:{}},known=source.changed[sku]
    if(source.days.at(-1)!==day)source.days.push(day)
    const last=known?known.at(-1)[1]:old.get(store+'\n'+sku)
    if(last===current||last===undefined&&!had.has(store))continue
    const points=known||(last===undefined?[]:[[source.days[0],last]])
    // Two runs on one day keep the later price.
    if(points.at(-1)?.[0]===day)points.at(-1)[1]=current
    else points.push([day,current])
    source.changed[sku]=points
  }
  return history
}
export const historyText=h=>'{"history":1,"sources":{\n'+Object.entries(h.sources).map(([k,s])=>JSON.stringify(k)+':{"days":'+JSON.stringify(s.days)+',"changed":{\n'+
  Object.entries(s.changed).map(([sku,p])=>JSON.stringify(sku)+':'+JSON.stringify(p)).join(',\n')+'}}').join(',\n')+'\n}}\n'

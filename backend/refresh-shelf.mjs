// Run `node backend/refresh-shelf.mjs` to rebuild shelf-prices.json.
import {readFile,writeFile} from 'node:fs/promises'
import {historyText,recordHistory} from './history.mjs'
import {sweep,terms} from './shelf.mjs'

const {rows,failed}=await sweep()
// Keep the last good file rather than publishing a broken run.
if(failed.length>terms.length/10||rows.length<2000)throw Error('Incomplete sweep: '+rows.length+' prices, '+failed.length+' failed terms')
rows.sort((a,b)=>a.store.localeCompare(b.store)||a.name.localeCompare(b.name)||a.sku.localeCompare(b.sku))
// Note every price that moved since the last run, for the price graphs.
const read=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url)))
const before=(await read('shelf-prices.json')).rows.map(([store,,sku,current])=>({store,sku,current}))
const history=recordHistory(await read('price-history.json'),'Canada',before,rows,new Date().toISOString().slice(0,10))
await writeFile(new URL('../price-history.json',import.meta.url),historyText(history))
const lines=rows.map(x=>JSON.stringify([x.store,x.name,x.sku,x.current,x.regular]))
await writeFile(new URL('../shelf-prices.json',import.meta.url),
  '{"shelf":1,"at":"'+new Date().toISOString()+'","rows":[\n'+lines.join(',\n')+'\n]}\n')
console.log(rows.length+' prices saved. Failed terms: '+(failed.join(', ')||'none'))

// Run `node backend/refresh-flyers.mjs` to rebuild flyer-prices.json.
import {writeFile} from 'node:fs/promises'
import {cities,gatherFlyers,gatherReports,gatherUnits} from './regions.mjs'

const {units,failed:missed}=await gatherUnits()
if(missed)console.warn(missed+' unit searches failed')
const {flyers,failed}=await gatherFlyers(undefined,undefined,units)
const total=flyers.reduce((n,f)=>n+f.rows.length,0)
// Keep the last good file rather than publishing a broken run.
if(failed.length>flyers.length/10||total<4000)throw Error('Incomplete run: '+total+' deals. Failed: '+failed.join(', '))
const reports=await gatherReports().catch(e=>{console.warn('No shopper reports:',e.message);return []})
await writeFile(new URL('../flyer-prices.json',import.meta.url),
  '{"flyers":1,"at":"'+new Date().toISOString()+'","cities":'+JSON.stringify(cities)+',\n"reports":['+reports.map(x=>JSON.stringify(x)).join(',\n')+'],\n"list":[\n'+
  flyers.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n')
console.log(flyers.length+' flyers, '+new Set(flyers.map(x=>x.store)).size+' stores, '+total+' deals, '+reports.length+' shopper reports, '+flyers.reduce((n,f)=>n+Object.keys(f.sold||{}).length,0)+' with units. Failed: '+(failed.join(', ')||'none'))

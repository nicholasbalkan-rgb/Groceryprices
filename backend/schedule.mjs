import staples from './staples.json' with {type:'json'}
import {productPrice,communityPrices} from './feed.mjs'

const day=86400000
export const cities=['T2G0G1','V1Y1A1']
export const batchSize=4
export const total=staples.length
// The first of each month starts at 09:00 UTC, after midnight in both cities.
export const month=time=>new Date(time-9*3600000).toISOString().slice(0,7)

async function initialize(db){
  await db.exec('CREATE TABLE IF NOT EXISTS price_runs (period TEXT PRIMARY KEY, cursor INTEGER, tick INTEGER)')
  await db.exec('CREATE TABLE IF NOT EXISTS price_checks (period TEXT, source TEXT, checked TEXT, data TEXT, PRIMARY KEY(period,source))')
}

// A single atomic claim per minute, including across duplicate cron deliveries.
// The deployment's two initial flyer checks are independent of monthly rollover.
async function claim(db,period,time,count){
  const tick=Math.floor(time/60000)
  const {results}=await db.prepare(`INSERT INTO price_runs VALUES (?,0,?)
    ON CONFLICT(period) DO UPDATE SET cursor=cursor+1,tick=excluded.tick
    WHERE tick<excluded.tick AND cursor+1<? RETURNING cursor`).bind(period,tick,count).all()
  return results[0]?.cursor
}

async function record(db,period,source,time,task){
  let data=null
  try{ data=await task() }
  catch{ console.warn('No usable response for',source) }
  await db.prepare('INSERT OR REPLACE INTO price_checks VALUES (?,?,?,?)')
    .bind(period,source,new Date(time).toISOString(),data===null?null:JSON.stringify(data)).run()
}

export async function runBatch(db,time,flyer){
  await initialize(db)
  const startup=await claim(db,'startup',time,2)
  if(startup!==undefined){
    await flyer(cities[startup])
    return
  }
  const period=month(time)
  const slot=await claim(db,period,time,Math.ceil(total/batchSize)+cities.length)
  if(slot===undefined)return
  if(slot<cities.length){
    if(slot===0)await db.prepare('DELETE FROM price_checks WHERE period<?').bind(month(time-90*day)).run()
    const city=cities[slot]
    await record(db,period,city,time,()=>communityPrices(city))
    return
  }
  const start=(slot-cities.length)*batchSize
  for(const product of staples.slice(start,start+batchSize)){
    await record(db,period,product.url,time,async()=>{
      const result=await productPrice(product.url)
      return {...result,...product,area:'Online Canada · branch unverified'}
    })
  }
}

export async function catalogue(db,now=Date.now()){
  await initialize(db)
  const period=month(now)
  const {results}=await db.prepare('SELECT period,source,checked,data FROM price_checks WHERE period IN (?,?) ORDER BY period DESC,checked DESC')
    .bind(period,month(Date.parse(period+'-01T09:00:00Z')-day)).all()
  const seen=new Set(),rows=[],nearby={}
  let last=null,checked=0,successful=0,regular=0
  for(const entry of results){
    if(seen.has(entry.source))continue
    seen.add(entry.source)
    const data=entry.data && JSON.parse(entry.data)
    if(cities.includes(entry.source)){
      nearby[entry.source]={checked:entry.checked,rows:data}
      continue
    }
    if(entry.period===period){
      last??=entry.checked
      checked++
      if(data)successful++
      if(data?.regular)regular++
    }
    // Previous observations are visible only until their new check runs.
    if(data)rows.push(data)
  }
  // Keep previously collected observations dated and separate from this run.
  if(checked<total){
    const legacy=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind('daily_prices').all()
    if(legacy.results.length){
      const old=await db.prepare('SELECT source,data FROM daily_prices WHERE checked>? AND data IS NOT NULL ORDER BY checked DESC')
        .bind(new Date(now-31*day).toISOString()).all()
      for(const x of old.results){
        if(seen.has(x.source)||cities.includes(x.source))continue
        seen.add(x.source)
        rows.push(JSON.parse(x.data))
      }
    }
  }
  return {period,last,checked,successful,regular,total,rows,nearby}
}

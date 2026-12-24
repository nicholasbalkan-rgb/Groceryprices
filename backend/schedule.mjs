import staples from './staples.json' with {type:'json'}
import {productPrice, communityPrices} from './feed.mjs'

const day=86400000
export const cities=['T2G0G1','V1Y1A1']
export function target(time){
  return staples[Math.floor((time%day)/900000)]
}
async function initialize(db){
  await db.exec('CREATE TABLE IF NOT EXISTS daily_prices (source TEXT, day TEXT, checked TEXT, data TEXT, PRIMARY KEY(source,day))')
  await db.exec('CREATE INDEX IF NOT EXISTS daily_checked ON daily_prices(checked)')
}

// Store failed attempts too, without replacing a successful observation on retry.
export async function refresh(db,time,postal=null){
  const product=postal?null:target(time)
  const source=postal||product.url
  const checked=new Date(time).toISOString()
  await initialize(db)
  let data=null
  try{
    if(postal)data=await communityPrices(postal)
    else {
      const result=await productPrice(source)
      data={...result,...product,area:'Online Canada · branch unverified'}
    }
  }catch{
    console.warn('No usable response for',source)
  }
  await db.batch([
    db.prepare('INSERT INTO daily_prices VALUES (?,?,?,?) ON CONFLICT(source,day) DO UPDATE SET checked=excluded.checked,data=COALESCE(excluded.data,daily_prices.data)')
      .bind(source,checked.slice(0,10),checked,data===null?null:JSON.stringify(data)),
    db.prepare('DELETE FROM daily_prices WHERE checked<?').bind(new Date(time-90*day).toISOString())
  ])
}

export async function catalogue(db,now=Date.now()){
  await initialize(db)
  const {results}=await db.prepare('SELECT source,checked,data FROM daily_prices WHERE checked>? ORDER BY checked DESC')
    .bind(new Date(now-day).toISOString()).all()
  const seen=new Set(),rows=[],nearby={}
  let last=null,checked=0
  for(const entry of results){
    if(seen.has(entry.source))continue
    seen.add(entry.source)
    const data=entry.data && JSON.parse(entry.data)
    if(cities.includes(entry.source)){
      nearby[entry.source]={checked:entry.checked,rows:data}
      continue
    }
    last??=entry.checked
    checked++
    if(data)rows.push(data)
  }
  return {last,checked,total:staples.length,rows,nearby}
}

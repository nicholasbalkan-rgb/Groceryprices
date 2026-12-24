import {cities as areas,refresh,catalogue} from './schedule.mjs'
import {collected} from './collected.mjs'
import page from '../index.html'
import {recipe, flyers, productPrice, communityPrices} from './feed.mjs'

const pages = 'https://nicholasbalkan-rgb.github.io'


async function initialize(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS snapshots (postal TEXT, day TEXT, data TEXT, PRIMARY KEY(postal,day))')
}

async function market(db, postal, refresh=false) {
  // Only the two public example markets are persisted. Never store visitor postcodes.
  if (!areas.includes(postal)) return flyers(postal)
  await initialize(db)
  const latest = await db.prepare('SELECT data FROM snapshots WHERE postal=? ORDER BY day DESC LIMIT 1').bind(postal).first('data')
  const old = latest && JSON.parse(latest)
  if (!refresh && old && Date.now()-Date.parse(old.at)<86400000) return old
  const result = await flyers(postal)
  const data = JSON.stringify(result)
  if (new TextEncoder().encode(data).length < 1900000) {
    await db.batch([
      db.prepare('INSERT OR REPLACE INTO snapshots VALUES (?,?,?)').bind(postal,result.at.slice(0,10),data),
      db.prepare("DELETE FROM snapshots WHERE day < date('now','-365 days')")
    ])
  }
  return result
}

export default {
  scheduled(event,env,ctx) {
    if(event.cron==='7,22,37,52 * * * *')return ctx.waitUntil(refresh(env.DB,event.scheduledTime))
    if(event.cron==='10 11,12 * * *'){
      const city=areas[new Date(event.scheduledTime).getUTCHours()-11]
      return ctx.waitUntil(refresh(env.DB,event.scheduledTime,city))
    }
    ctx.waitUntil(market(env.DB,areas[event.cron.startsWith('15')?0:1],true))
  },
  async fetch(request,env) {
    const url = new URL(request.url)
    if (url.pathname==='/' && request.method==='GET')
      return new Response(page.replace(/const apiBase = '[^']*'/,"const apiBase = location.origin"),
        {headers:{'Content-Type':'text/html;charset=UTF-8'}})
    const origin = request.headers.get('Origin')
    const extension=url.pathname==='/collected' && /^chrome-extension:\/\/[a-p]{32}$/.test(origin)
    if (!extension && origin && origin!==pages && origin!==url.origin) return new Response(null,{status:403})
    const headers = {'Access-Control-Allow-Origin':origin || pages,'Vary':'Origin',
      'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type, Authorization','Cache-Control':'no-store'}
    const reply = (body,status=200)=>Response.json(body,{headers,status})
    if (url.pathname==='/catalogue' && request.method==='GET')return reply(await catalogue(env.DB))
    if (url.pathname==='/health' && request.method==='GET') {
      await initialize(env.DB)
      return reply({service:'market-list-groceries'})
    }
    if (request.method==='OPTIONS') return new Response(null,{headers})
    if (url.pathname==='/collected')return collected(request,env,reply)
    if (request.method!=='POST' || !request.headers.get('Content-Type')?.startsWith('application/json'))
      return reply({error:'Expected JSON POST'},400)
    if (!(Number(request.headers.get('content-length') ?? Infinity)<=4096)) return reply({},413)
    const input = await request.json().catch(()=>null)
    if (!input) return reply({},400)
    try {
      if (url.pathname==='/price' && typeof input.url==='string') return reply(await productPrice(input.url))
      if (url.pathname==='/recipe' && typeof input.url==='string') return reply(await recipe(input.url))
      const postal = String(input.postal).toUpperCase().replace(/\s/g,'')
      if (!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(postal)) return reply({},400)
      if (url.pathname==='/community' && areas.includes(postal))return reply(await communityPrices(postal))
      if (url.pathname==='/market') return reply(await market(env.DB,postal))
      if (url.pathname==='/history' && areas.includes(postal)) {
        const db=env.DB
        await initialize(db)
        if (!input.day) {
          const days=await db.prepare('SELECT day FROM snapshots WHERE postal=? ORDER BY day DESC').bind(postal).all()
          return reply(days.results.map(row=>row.day))
        }
        const data=await db.prepare('SELECT data FROM snapshots WHERE postal=? AND day=?').bind(postal,input.day).first('data')
        if (data) return new Response(data,{headers:{...headers,'Content-Type':'application/json'}})
      }
      return reply({},404)
    } catch { return reply({error:'Source unavailable or unsupported'},502) }
  }
}

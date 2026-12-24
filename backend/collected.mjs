export function priceRow(x){
  const {store,sku,name,area,current,regular=null,at}=x||{}
  if(![store,sku,name,area].every(v=>typeof v==='string'&&v.trim()&&v.length<=200&&!/[\x00-\x1f]/.test(v)) ||
     ![current,regular??1].every(v=>Number.isSafeInteger(v)&&v>0&&v<=1000000) ||
     typeof at!=='string'||!Number.isFinite(Date.parse(at))||Date.parse(at)>Date.now()+300000)return null
  return {store,sku,name,area,current,regular,at:new Date(at).toISOString()}
}

export async function collected(request,env,reply){
  const db=env.DB
  let rows
  if(request.method==='POST'){
    if(!env.MARKET_LIST_PUBLISH_KEY || env.MARKET_LIST_PUBLISH_KEY.length<32)return reply({},503)
    if(request.headers.get('Authorization')!=='Bearer '+env.MARKET_LIST_PUBLISH_KEY)return reply({},401)
    if(Number(request.headers.get('content-length')??Infinity)>131072)return reply({},413)
    const data=await request.json().catch(()=>null)
    if(!Array.isArray(data?.rows)||!data.rows.length||data.rows.length>40)return reply({},400)
    rows=data.rows.map(priceRow)
    if(rows.some(x=>!x))return reply({},400)
  }else if(request.method!=='GET')return reply({},405)
  await db.exec('CREATE TABLE IF NOT EXISTS collected (id TEXT PRIMARY KEY, at TEXT, data TEXT)')
  if(rows){
    const put=db.prepare('INSERT INTO collected VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET at=excluded.at,data=excluded.data WHERE excluded.at>=collected.at')
    await db.batch(rows.map(x=>put.bind(JSON.stringify([x.store,x.area,x.sku]),x.at,JSON.stringify(x))))
    return reply({saved:rows.length})
  }
  const result=await db.prepare("SELECT data FROM collected WHERE at>=? ORDER BY at DESC LIMIT 5000")
    .bind(new Date(Date.now()-90*86400000).toISOString()).all()
  return reply({marketList:1,rows:result.results.map(x=>JSON.parse(x.data))})
}

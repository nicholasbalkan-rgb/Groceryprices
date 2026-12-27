// Collects well rated dinners for the meal planner: title, link, rating, servings, time and ingredients.
// The steps and photos stay on the recipe's own site. Run: node backend/refresh-recipes.mjs [file to keep the pages' ingredient lines in]
// After changing foods.mjs, run it with --from that file to read the lines again without asking the sites.
// Only sites whose robots.txt lets tools like this read their recipes are listed. Budget Bytes, RecipeTin Eats and
// Cookie and Kate ask AI tools not to, so people paste those links themselves.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
import {foods,readItems,soldOne} from './foods.mjs'

const file=new URL('../recipes.json',import.meta.url)
const sites=[
 {name:'Spend With Pennies',lists:['main-dishes','soups-stews','meatless'].map(c=>'https://www.spendwithpennies.com/category/recipes/'+c+'/'),pages:9},
 {name:'Sally’s Baking Addiction',lists:['https://sallysbakingaddiction.com/category/savory-recipes/dinner/'],pages:6},
 {name:'Love and Lemons',maps:['https://www.loveandlemons.com/post-sitemap.xml','https://www.loveandlemons.com/post-sitemap2.xml'],
  slug:/soup|stew|chili|curry|pasta|lasagna|spaghetti|noodle|mac-and|risotto|burger|taco|burrito|enchilada|fajita|quesadilla|pizza|stir-fry|fried-rice|bowl|casserole|sandwich|wrap|gnocchi|ramen|stuffed|shakshuka|frittata|meatball|skillet|parmesan|chicken|salmon|shrimp|tofu/}
]
const most=170
const decode=s=>String(s).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(n)).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&(amp|quot|apos|nbsp|lt|gt|frac12|frac14|frac34);/g,(_,n)=>({amp:'&',quot:'"',apos:"'",nbsp:' ',lt:'<',gt:'>',frac12:'½',frac14:'¼',frac34:'¾'})[n]).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()

// "Serves 4 to 6" counts as 4, so a meal is never too small. "12 cookies" is not a number of people.
export function serves(value){
 const texts=[value].flat().filter(x=>x!=null).map(String)
 for(const t of texts){const m=t.match(/^(?:serves?\s*)?(\d{1,2})(?:\s*(?:-|–|to)\s*\d+)?\s*(?:servings?|people|bowls?|plates?)?$/i)||t.match(/(\d{1,2})(?:\s*(?:-|–|to)\s*\d+)?\s*servings?/i);if(m&&+m[1]>0&&+m[1]<=24)return +m[1]}
 return null
}
export function minutes(iso){const m=String(iso||'').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);return m&&(+m[1]||0)*1440+(+m[2]||0)*60+(+m[3]||0)||null}

export function readRecipe(html){
 for(const [,body] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)){
  let root
  try{root=JSON.parse(body)}catch{continue}
  const nodes=[root].flat()
  for(const n of nodes.slice())if(n?.['@graph'])nodes.push(...[n['@graph']].flat())
  const r=nodes.find(n=>[n?.['@type']].flat().includes('Recipe')&&Array.isArray(n.recipeIngredient))
  if(!r)continue
  const rating=Number(r.aggregateRating?.ratingValue),votes=Number(r.aggregateRating?.ratingCount||r.aggregateRating?.reviewCount)
  return {title:decode(r.name).slice(0,120),rating:rating>0&&rating<=5?Math.round(rating*100)/100:null,votes:votes>0?Math.round(votes):0,serves:serves(r.recipeYield),minutes:minutes(r.totalTime),
   kind:[r.recipeCategory].flat().filter(Boolean).map(decode).join(', '),items:r.recipeIngredient.filter(x=>typeof x==='string').map(x=>decode(x).slice(0,200)).filter(Boolean).slice(0,40)}
 }
 return null
}

async function text(url){
 await wait(1000)
 const r=await fetch(url,{headers:{'User-Agent':'MarketList recipe reader'},signal:AbortSignal.timeout(20000)})
 if([401,402,403,429].includes(r.status))throw Object.assign(Error(url+' refused'),{refused:true})
 return r.ok?r.text():''
}

async function collect(site){
 const links=new Set(),host=new URL(site.lists?.[0]||site.maps[0]).origin
 for(const list of site.lists||[])for(let p=1;p<=site.pages;p++){
  const html=await text(p===1?list:list+'page/'+p+'/')
  if(!html)break
  // The recipes listed on the page, not the menu or footer.
  for(const [,url] of html.matchAll(/<h[23][^>]*>\s*<a[^>]+href="([^"?#]+)"/gi))links.add(url)
  for(const [,url] of html.matchAll(/<a[^>]+href="([^"?#]+)"[^>]*>\s*(?:<[^>]+>\s*)*<img/gi))links.add(url)
 }
 for(const map of site.maps||[])for(const [,url] of (await text(map)).matchAll(/<loc>([^<]+)<\/loc>/g))if(site.slug.test(url))links.add(url)
 const out=[]
 let read=0
 for(const url of links){
  if(!url.startsWith(host+'/')||/\/(?:category|tag|page|wp-[a-z]+)\//.test(url)||url.split('/').length!==5)continue
  if(read++>=(site.maps?260:most*2))break
  try{
   const r=readRecipe(await text(url))
   if(r?.serves&&r.rating>=4&&r.votes>=10&&r.items.length>=4)out.push({...r,site:site.name,url})
  }catch(e){if(e.refused)throw e}
 }
 console.log(site.name+': '+links.size+' links, '+read+' read, '+out.length+' rated recipes')
 return out
}

// A 5.0 from 12 people says less than a 4.8 from 900.
export const score=r=>(r.rating*r.votes+4.4*40)/(r.votes+40)
const dinner=r=>/main|dinner|entr|lunch|soup|stew|pasta|casserole|chicken|beef|pork|seafood|sandwich/i.test(r.kind)&&!/dessert|appeti|snack|side|breakfast|dip|bread|drink|sauce|condiment/i.test(r.kind)
 &&!/\b(?:stock|broth|seasoning|marinade|rub|sauce|dressing|gravy|how to|turkey|prime rib|dough|crust|homemade pasta|pickled|dip|bites|bread|dinner rolls?|potato rolls|sweet potato rolls|biscuits|buns|pull-apart)\b/i.test(r.title)

// Amounts in grams, for the page. A recipe with a needed ingredient that cannot be read is left out.
export function publish(recipes){
 const seen=new Set(),used=new Set(),list=[]
 for(const r of recipes){
  if(seen.has(r.url)||!dinner(r))continue
  seen.add(r.url)
  const {uses,missed}=readItems(r.items)
  if(missed.length||uses.length<3)continue
  for(const [k] of uses)used.add(k)
  list.push({title:r.title.replace(/^(?:my favou?rite|the best|best ever|best|easy|homemade)\s+/i,'').replace(/\s+recipe\b.*$/i,'').replace(/\s*\(.*\)$/,'').replace(/^./,c=>c.toUpperCase()),url:r.url,site:r.site,rating:r.rating,votes:r.votes,serves:r.serves,minutes:r.minutes,uses})
 }
 return {foods:foods.filter((f,i)=>foods.findIndex(g=>g.key===f.key)===i).map(f=>[f.key,f.name,f.search,f.cup,f.one,f.said.source,f.must,f.not,f.tags,used.has(f.key)?1:0,soldOne[f.key]||f.one]),recipes:list.sort((a,b)=>score(b)-score(a))}
}

async function main(){
 const [flag,kept]=process.argv.slice(2),again=flag==='--from'
 let recipes=[],at=new Date().toISOString()
 if(again){const old=JSON.parse(readFileSync(kept));recipes=old.recipes;at=old.at}
 else{
  const results=await Promise.allSettled(sites.map(collect))
  results.forEach((r,i)=>r.status==='rejected'?console.log(sites[i].name+' could not be read: '+r.reason.message):recipes.push(...r.value))
  if(flag)writeFileSync(flag,JSON.stringify({at,recipes}))
 }
 const out=publish(recipes),old=existsSync(file)?JSON.parse(readFileSync(file)).recipes:[]
 // A site that could not be read keeps the recipes it had.
 if(!again)for(const s of sites)if(!out.recipes.some(r=>r.site===s.name))out.recipes.push(...old.filter(r=>r.site===s.name))
 if(out.recipes.length<60)throw Error('Too few recipes, so the last list stays')
 writeFileSync(file,'{"at":'+JSON.stringify(at)+',"foods":[\n'+out.foods.map(f=>JSON.stringify(f)).join(',\n')+'\n],"recipes":[\n'+out.recipes.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n')
 console.log(recipes.length+' read, '+out.recipes.length+' recipes the planner can price')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()

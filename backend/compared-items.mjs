// Reads [[store, name, collection, cents, sold], ...] and writes the ones the home screen's store comparison can use,
// as [store, name, cents, sold, "aisle|type"]. The items come from the page itself. Used by import_instacart.py.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {placeListing} from './place-products.mjs'

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const items=runInNewContext(html.slice(html.indexOf('// Top 30 start.'),html.indexOf('// Top 30 end.'))+';topItems')
const rows=JSON.parse(readFileSync(0,'utf8')).filter(([,name])=>items.some(t=>t.must.test(name)&&!t.not?.test(name)))
const words=name=>name.toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/)
const out=[]
for(const [store,name,shelf,cents,sold] of rows){
 const kind=placeListing([name,shelf]),has=new Set(words(name).map(w=>w.replace(/s$/,'')))
 // The words searched for have to be there too, so "salt" does not bring in every salted snack.
 if(kind&&items.some(t=>t.must.test(name)&&!t.not?.test(name)&&words(t.want).some(w=>has.has(w.replace(/s$/,'')))))out.push([store,name,cents,sold,kind])
}
process.stdout.write(JSON.stringify(out))

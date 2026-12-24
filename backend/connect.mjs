import {readFile,writeFile} from 'node:fs/promises'

const url = new URL(process.argv[2])
if (url.protocol !== 'https:' || url.port || url.username || url.password ||
    !/^market-list-groceries\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname))
  throw Error('Use the dedicated Market List workers.dev URL')
const r = await fetch(url.origin+'/health',{redirect:'error',signal:AbortSignal.timeout(10000)})
if (!r.ok || (await r.json()).service!=='market-list-groceries')
  throw Error('Worker or D1 unavailable')
const page = await readFile('index.html','utf8')
await writeFile('index.html',page.replace(/const apiBase = '[^']*'/,"const apiBase = '"+url.origin+"'"))
console.log('Connected locally. Review and publish index.html on GitHub Pages.')

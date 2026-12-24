import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

test('opening the Walmart popup starts collection without a second click',async()=>{
 const elements={},calls=[]
 const chrome={
  storage:{local:{get:async()=>({}),set:async()=>{}},onChanged:{addListener(){}}},
  tabs:{query:async()=>[{id:3,url:'https://www.walmart.ca/en/browse/grocery'}]},
  scripting:{executeScript:async options=>{
    if(options.files)return []
    calls.push(options.args)
    return [{result:options.args[0]==='start'?options.args[1]:''}]
  }}
 }
 const document={getElementById:id=>elements[id]??={value:'',replaceChildren(){}}}
 await vm.runInNewContext(readFileSync('extension/popup.js','utf8'),{document,chrome,URL})
 assert.equal(calls.length,2)
 assert.deepEqual([...calls[1]],['start','Online Canada','Walmart'])
 assert.equal(elements.watch.textContent,'Stop collecting')
})
test('the background only publishes new captures when configured',async()=>{
 const state={},requests=[]
 let receive
 const chrome={storage:{local:{
  get:async()=>({...state}),set:async data=>Object.assign(state,data),setAccessLevel:async()=>{}
 },onChanged:{addListener(){}}},runtime:{id:'test',onConnect:{addListener(){}},onMessage:{addListener:f=>receive=f}}}
 const fetch=async(url,options)=>{requests.push(JSON.parse(options.body));return {ok:true}}
 vm.runInNewContext(readFileSync('extension/background.js','utf8'),{chrome,fetch,AbortSignal})
 const save=sku=>new Promise(resolve=>receive({action:'save',area:'Calgary',rows:[{sku,at:new Date().toISOString()}]},{id:'test'},resolve))
 await save('private')
 await new Promise(setImmediate)
 assert.equal(requests.length,0)
 state.publishKey='x'.repeat(40)
 await save('public')
 await new Promise(setImmediate)
 assert.deepEqual(requests[0].rows.map(x=>x.sku),['public'])
 assert.equal(state.pending.length,0)
})

// Exercise the forecast lifecycle and downloads with a controlled clock and provider.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const nodes={},timers={},storage={}
let time=Date.parse('2026-12-15T23:59:00+05:30'),network=true,blob
const node=id=>nodes[id]??={click(){},value:''}
const ctx=vm.createContext({
 Date:class extends Date{static now(){return time}},URLSearchParams,AbortSignal,Blob,
 URL:{createObjectURL(b){blob=b;return 'mock'},revokeObjectURL(){}},
 window:{},document:{getElementById:node,createElement:node,addEventListener(){}},
 localStorage:storage,setTimeout(){},setInterval(f,n){timers[n]=f},
 startStudio(){},alertsPanel(){},training:{},paintMap(){},
 fetch:async()=>{if(!network)throw Error('Offline')
 const times=Array.from({length:192},(_,i)=>new Date(Math.floor((time+19800000)/3600000)*3600000+(i-168)*3600000).toISOString().slice(0,16))
 return {ok:true,json:async()=>Array.from({length:14},()=>({hourly:{time:times.slice(),temperature_2m:times.map(()=>25),precipitation_probability:times.map(()=>30),precipitation:times.map(()=>0),wind_gusts_10m:times.map(()=>15)}}))}
 }
})
const run=code=>vm.runInContext(code,ctx)
const source=fs.readFileSync('engine.js','utf8')+'\n'+fs.readFileSync('app.js','utf8')
run(source.replace('startStudio();mode=',"render=()=>{series=Object.fromEntries(names.map((c,i)=>[c,raw[i].map(a=>score(a,prefs.limits))]))};startStudio();mode="))
;(async()=>{
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(run('mode'),'Live')
 assert.equal(run('slot(best(series.Noida,3))'),'Tomorrow 00:00 – 03:00')
 node('exportBtn').onclick()
 const csv=(await blob.text()).split('\n')
 assert.equal(csv.length,145)
 assert.equal(csv.filter(l=>l.endsWith(',1')).length,18)
 network=false
 await timers[900000]()
 assert.equal(run('mode'),'Cached')
 time+=120000
 timers[30000]()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(run('mode'),'Sample')
 network=true
 await timers[900000]()
 assert.equal(run('mode'),'Live')
 assert.equal(run('clock(raw[0][0][0])'),'00:00')
 console.log('CSV, refresh timers, offline recovery and midnight rollover passed')
})()

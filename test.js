const assert=require('node:assert/strict')
eval(require('fs').readFileSync('engine.js','utf8')+`
const t=hour(),limits=[60,40,38]
assert.equal(score([t,25,60,0,0],limits).risk,70)
assert.equal(score([t,25,0,90,0],limits).risk,100)
const rows=Array.from({length:24},(_,i)=>({time:i,risk:i<21?80:5}))
assert.equal(best(rows,3).time,21)
assert.equal(best(rows,1).time,21)
assert.equal(best(rows.map(x=>({...x,risk:0})),3).time,1)
const h={time:rows.map(x=>t+x.time*3600)}
fields.forEach(f=>h[f]=Array(24).fill(0))
assert.equal(normalize([{hourly:h}],t)[0][23][0],t+23*3600)
h.temperature_2m[1]=null
assert.throws(()=>normalize([{hourly:h}],t))
console.log('Scoring, missing values and window tests passed')
`)
eval(require('fs').readFileSync('engine.js','utf8')+`
const a=Array.from({length:168},(_,i)=>[i*3600,25,60,0,0])
const model=predict(a,score(a[0],[60,40,38]),[60,40,38])
assert.equal(model.value,70)
assert.equal(+model.err,0)
assert.equal(predict([],{},[]),null)
console.log("Regression tests passed")
`)
eval(require('fs').readFileSync('studio.js','utf8')+`
assert.equal(evaluateCost(5000,17,50,550,80,5).saving,19250)
assert.equal(evaluateCost(100,10,50,100,100,6).saving,-100)
assert.equal(evaluateCost(100,0,100,0,100,5).saving,0)
assert.equal(intent('Best dispatch time?'),'window')
assert.equal(intent('highest risk today'),'high')
assert.equal(intent('estimated savings'),'cost')
assert.equal(intent('Next hour prediction?'),'model')
console.log('Simulation and question matching tests passed')
`)

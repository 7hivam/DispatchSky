const hubs={Noida:[28.5355,77.391],Delhi:[28.61,77.21],Gurugram:[28.46,77.03],Ghaziabad:[28.67,77.44],Mumbai:[19.08,72.88],Bengaluru:[12.97,77.59],Pune:[18.52,73.86],Chennai:[13.08,80.27],Kolkata:[22.57,88.36],Jaipur:[26.91,75.79],Hyderabad:[17.39,78.49],Lucknow:[26.85,80.95],Ahmedabad:[23.02,72.57],Deoria:[26.5,83.78]};
const hour=()=>Math.floor((Date.now()/3600000+5.5))*3600-19800
const fields=['temperature_2m','precipitation_probability','wind_gusts_10m','precipitation']
function normalize(data,now){
 return data.map(({hourly:h})=>{
 let i=h.time.indexOf(now)
 if(i<0||h.time.length-i<24)throw Error('Incomplete time series')
 return Array.from({length:24},(_,j)=>{
 if(h.time[i+j]!==now+j*3600)throw Error('Nonconsecutive forecast hours')
 let a=fields.map(f=>h[f][i+j])
 if(!a.every(Number.isFinite))throw Error('Missing values')
 return [now+j*3600,...a]})
 })
}
function score([time,temp,p,gust,rain],limits){
 const [wet,wind,heat]=limits
 const factors=[p/wet, gust/wind, Math.max(0,(temp-25)/(heat-25)),rain/4]
 const high=Math.max(...factors)
 return {time,temp,p,gust,rain,risk:Math.round(Math.min(100,high*70)),driver:['Rain chance','Wind gusts','Heat','Rain volume'][factors.indexOf(high)]}
}
function best(rows,n){
 return rows.slice(1,25-n).map((v,i)=>{
 const block=rows.slice(i+1,i+1+n),values=block.map(x=>x.risk)
 return {time:v.time,peak:Math.max(...values),sum:values.reduce((a,b)=>a+b,0)}
 }).sort((a,b)=>a.peak-b.peak||a.sum-b.sum||a.time-b.time)[0]
}
function demo(now){
 return Object.keys(hubs).map((_,j)=>Array.from({length:24},(_,i)=>{
 let x=i+j*3, p=Math.round(Math.min(97,7+54*Math.sin(x*.26-.55)**4+17*Math.sin(x*.66)**2+j*2))
 return [now+i*3600,Math.round(26+4*Math.cos(x*.32)),p,Math.round(13+8*Math.sin(x*.8)),Math.max(0,Math.round((p-37)/7)/2)]
 }))
}
// K-nearest-neighbours regression. Each label is the NEXT hourly score.
// At evaluation time only earlier pairs are eligible for neighbours.
function predict(history,current,limits){
 const samples=history.map(a=>score(a,limits))
 if(samples.length<96)return null
 function features(v){
   const angle=v.time/86400*2*Math.PI
   return [v.temp/12,v.p/50,v.gust/30,v.rain/4,Math.sin(angle)*.4,Math.cos(angle)*.4]
 }
 const x=samples.map(features)
 function estimate(v,n){
   const f=features(v)
   let near=x.slice(0,n).map((u,i)=>[u.reduce((sum,k,j)=>sum+(k-f[j])**2,0),samples[i+1].risk])
     .sort((a,b)=>a[0]-b[0]).slice(0,7)
   return Math.round(near.reduce((s,p)=>s+p[1],0)/near.length)
 }
 let err=0,base=0
 for(let i=samples.length-25;i<samples.length-1;i++){
   err+=Math.abs(estimate(samples[i],i)-samples[i+1].risk)
   base+=Math.abs(samples[i].risk-samples[i+1].risk)
 }
 return {value:estimate(current,samples.length-1),err:(err/24).toFixed(1),base:(base/24).toFixed(1),size:samples.length-1}
}

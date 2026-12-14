const $=id=>document.getElementById(id),names=Object.keys(hubs)
let prefs=JSON.parse(localStorage.plan||'null')||{cities:names.slice(0,6),limits:[60,40,38],n:3},city=prefs.cities[0],raw,series,mode,stamp,busy=false
const clock=t=>new Date((t+19800)*1000).toISOString().slice(11,16)
const date=t=>new Date((t+19800)*1000).toISOString().slice(0,10)
const level=r=>r>=70?'High':r>=40?'Moderate':'Low'
const slot=b=>{const end=b.time+prefs.n*3600;return (date(b.time)!==date(hour())?'Tomorrow ':'')+clock(b.time)+' – '+clock(end)+(date(end)!==date(b.time)?' +1':'')}
const paths=['M12 2L3 6v6q0 6 9 10 9-4 9-10V6z M12 8v5m0 3v.1','M6 16a5 5 0 0 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8M10 14l-2 6m7-6-2 6','M3 8h11a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M5 16h9a3 3 0 1 1-3 3','M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 9v9']
function render(){
 series=Object.fromEntries(names.map((c,i)=>[c,raw[i].map(a=>score(a,prefs.limits))]))
 $('city').innerHTML=prefs.cities.map(c=>'<option>'+c+'</option>').join('')
 $('city').value=city
 $('status').innerHTML='<em class="'+mode+'">● '+mode+'</em>'+ (mode==='Sample'?'Forecast unavailable · simulated values': 'Fetched '+date(stamp)+' '+clock(stamp)+' IST')+' · Refresh every 15 min'
 let a=series[city],v=a[0],b=best(a,prefs.n)
 $('metrics').innerHTML=[['Disruption risk',v.risk,' / 100','<em class="'+level(v.risk)+'">'+level(v.risk)+'</em>','#275ced'],['Rain chance',v.p,'% ',v.rain+' mm this hour','#0087bb'],['Wind gusts',v.gust,' km/h','Hourly maximum','#7654d6'],['Temperature',v.temp,'°C','Air at 2 metres','#d87517']].map(([title,num,unit,desc,color],i)=>`<section><div class="icon" style="background:${color}14"><svg width="23" height="23" viewBox="0 0 24 24" stroke="${color}" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg></div><h3>${title}</h3><div class="big">${num}<b class="unit">${unit}</b></div><small>${desc}</small></section>`).join('')
 $('advice').innerHTML=`<b>Best dispatch window</b><h2>${slot(b)}</h2><small>${city} · IST · Peak risk ${b.peak}/100</small><br><button id="why">Why this window?</button>`
 $('why').onclick=()=>show('Window analysis',`<p>${city} · ${date(b.time)} · ${slot(b)} IST</p><p>Of ${24-prefs.n} upcoming ${prefs.n}-hour windows, this one has the lowest peak score. Ties favour lower average risk, then the earliest start. +1 indicates the end is on the following day.</p><p>${b.peak>=70?'Even this window has high risk. Review before dispatch.':'Check local conditions before dispatch.'}</p>`+a.filter(x=>x.time>=b.time&&x.time<b.time+prefs.n*3600).map(x=>`<p>${clock(x.time)} · ${x.driver} · ${x.risk}/100</p>`).join(''))
 draw();table();analytics();updateStudio()
}
function table(){
 $('rows').innerHTML=prefs.cities.slice().sort((a,b)=>series[b][0].risk-series[a][0].risk).map(c=>{
 let a=series[c],v=a[0],l=level(v.risk)
 if($('filter').selectedIndex&&$('filter').value!==l)return ''
 return `<tr class="${city===c?'active':''}"><td><button onclick="pick('${c}')">${c}</button></td><td><em class="${l}">${v.risk} · ${l}</em></td><td>${v.p}%</td><td>${v.gust} km/h</td><td>${v.driver}</td><td>${slot(best(a,prefs.n))}</td></tr>`
 }).join('')||'<tr><td colspan="6">No hubs at this level.</td></tr>'
}
function pick(c){city=c;render();window.scrollTo(0,0)}
function draw(){
 let chart=$('chart'),w=chart.clientWidth||600,k=$('metric').selectedIndex,a=series[city],vals=a.map(v=>v[['risk','p','gust','temp'][k]]),max=k<2?100:Math.max(40,Math.ceil(Math.max(...vals)/20)*20),min=Math.min(0,Math.floor(Math.min(...vals)/10)*10)
 const X=i=>34+i*(w-54)/23,Y=v=>184-170*(v-min)/(max-min)
 let line=vals.map((v,i)=>(i?'L':'M')+X(i)+' '+Y(v)).join('')
 let svg='<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#4382ff" stop-opacity=".42"/><stop offset="1" stop-color="#4382ff" stop-opacity=".03"/></linearGradient></defs>'
 for(let i=0;i<=4;i++){let v=min+(max-min)*i/4;svg+=`<path d="M34 ${Y(v)}H${w-20}" stroke="#e1e8f4" stroke-dasharray="4 4"/><text x="0" y="${Y(v)+4}">${v}</text>`}
 for(let i=0;i<24;i+=w<450?6:3)svg+=`<text x="${X(i)}" text-anchor="middle" y="206">${i?clock(a[i].time):'Now'}</text>`
 if(!k)svg+=`<path d="M34 ${Y(70)}H${w-20}" stroke="#f09456" stroke-dasharray="5 5"/><text x="${w-20}" text-anchor="end" y="${Y(70)-6}" fill="#b05022">High risk</text>`
 chart.innerHTML=`<svg fill="#677795" font-size="11">${svg}<path d="${line}V184H34Z" fill="url(#fade)"/><path d="${line}" stroke="#316bfa" stroke-width="3" fill="none" stroke-linejoin="round"/><circle id="dot" r="5" stroke="white" stroke-width="2" fill="#2558ed"/></svg>`
 function inspect(i){$('dot').setAttribute('cx',X(i));$('dot').setAttribute('cy',Y(vals[i]));$('readout').textContent=city+' · '+clock(a[i].time)+' IST · '+$('metric').value+' '+vals[i]+' · Next 24 hours'}
 inspect(0);chart.onpointermove=e=>inspect(Math.max(0,Math.min(23,Math.round((e.clientX-chart.getBoundingClientRect().left-34)*23/(w-54)))))
}
function show(title,body){$('panel').innerHTML='<h2>'+title+'</h2>'+body;$('modal').showModal()}
function settings(){
 show('Planning settings',`<b>Delivery hubs</b><p>${names.map(c=>`<label><input type="checkbox" value="${c}" ${prefs.cities.includes(c)?'checked':''}> ${c}</label>`).join('')}</p><b>High risk thresholds</b><form id="limits">${['Rain (%)','Gusts (km/h)','Heat (°C)','Window (hours)'].map((t,i)=>`<label>${t} <input required type="number" min="${[1,1,26,1][i]}" max="${[100,200,55,12][i]}" value="${[...prefs.limits,prefs.n][i]}"></label>`).join('')}<button class="primary">Save settings</button></form>`)
 $('limits').onsubmit=e=>{
 e.preventDefault()
 let cities=[...document.querySelectorAll('#panel :checked')].map(i=>i.value)
 if(!cities.length)return alert('Choose at least one hub.')
 let limits=[...document.querySelectorAll('#limits input')].map(i=>+i.value),n=limits.pop()
 prefs={cities,limits,n};savePlan()
 if(!cities.includes(city))city=cities[0]
 $('modal').close();render();paintMap(true)
 }
}
$('settings').onclick=$('manage').onclick=settings
$('method').onclick=()=>show('How scores work',`<p>Each hour uses the largest of four ratios. Rain probability ÷ ${prefs.limits[0]}%, gust speed ÷ ${prefs.limits[1]} km/h, rainfall ÷ 4 mm, or degrees above 25°C ÷ ${prefs.limits[2]-25}°C.</p><p>Multiply by 70, round and cap at 100. Low is 0–39, moderate 40–69 and high 70–100. This planning rule is adjustable and has not been validated against actual delivery delays.</p><p>Open-Meteo supplies hourly model forecasts. Refreshes run while the page is open. Planning settings are saved on this device. This browser stores 96 successful fetches. Sample data is synthetic.</p>`)
$('historyBtn').onclick=()=>{
 let log=cloudData?.history.length?cloudData.history:JSON.parse(localStorage.log||'[]')
 show(city+' history','<p>'+(cloudData?.history.length?'Cloud · up to 168 hourly snapshots.':'Device · last 96 fetches.')+' Scores use your current settings.</p>'+ (log.map(x=>{
 let reading=x.values[names.indexOf(city)]
 if(reading[2]===null)return `<p>${date(x.stamp)} · ${clock(x.stamp)} IST · MET Norway · ${reading[1]}°C · ${reading[4]} mm · Wind ${reading[5]} km/h</p>`
 let v=score(reading,prefs.limits)
 return `<p>${date(x.stamp)} · ${clock(x.stamp)} IST · Risk ${v.risk} · ${v.temp}°C · Rain ${v.p}%</p>`
 }).join('')||'<p>No live forecasts collected yet.</p>'))
}
$('overview').onclick=()=>navigate('home')
$('network').onclick=()=>{navigate('home');$('compare').scrollIntoView({behavior:'smooth'})}
$('filter').onchange=table;$('metric').onchange=draw
$('city').onchange=e=>pick(e.target.value)
window.onresize=()=>{if(series)draw()}
$('exportBtn').onclick=()=>{
 let csv=['source,hub,date_IST,time_IST,temp_C,rain_probability_pct,gust_kmh,rain_mm,risk,top_factor,recommended_window']
 for(let c of prefs.cities){
 let b=best(series[c],prefs.n)
 for(let x of series[c])csv.push([mode,c,date(x.time),clock(x.time),x.temp,x.p,x.gust,x.rain,x.risk,x.driver,Number(x.time>=b.time&&x.time<b.time+prefs.n*3600)].join(','))
 }
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv.join('\n')],{type:'text/csv'}));link.download='DispatchSky-'+mode+'-'+date(hour())+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
async function refresh(){
 if(busy)return
 busy=true;$('refresh').disabled=true;$('status').textContent='Checking Open-Meteo… · Showing '+mode+' data'
 let now=hour()
 const query=new URLSearchParams({latitude:names.map(c=>hubs[c][0]),longitude:names.map(c=>hubs[c][1]),timezone:'Asia/Kolkata',hourly:fields,forecast_days:2,past_days:7})
 try{
 const res=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error(res.status)
 const data=await res.json()
 if(data.length!==names.length)throw Error('Incomplete coverage')
 for(let r of data)r.hourly.time=r.hourly.time.map(t=>Date.parse(t+'+05:30')/1000)
 raw=normalize(data,now);
 training={}
 data.forEach(({hourly:h},i)=>{
 let j=h.time.indexOf(now)
 let a=h.time.slice(j-168,j).map((t,k)=>[t,...fields.map(f=>h[f][j-168+k])])
 if(j>=168&&a.length===168&&a.every((row,k)=>row[0]===now+(k-168)*3600&&row.every(Number.isFinite)))training[names[i]]=a
 });stamp=Math.floor(Date.now()/1000);mode='Live'
 localStorage.last=JSON.stringify({stamp,raw})
 localStorage.log=JSON.stringify([{stamp,values:raw.map(a=>a[0])},...JSON.parse(localStorage.log||'[]')].slice(0,96))
 }catch(err){
 let last;try{last=JSON.parse(localStorage.last||'null')}catch{}
 if(last?.raw?.length===names.length&&last.raw.every(a=>Array.isArray(a)&&a.length===24&&a.every((r,i)=>Array.isArray(r)&&r.length===5&&r[0]===now+i*3600&&r.every(Number.isFinite)))){raw=last.raw;stamp=last.stamp;mode='Cached'}
 else{raw=demo(now);mode='Sample'}
 }
 busy=false;$('refresh').disabled=false;render()
}
$('refresh').onclick=refresh
$('alerts').onclick=$('float').onclick=alertsPanel;$('fit').onclick=()=>paintMap(true)
startStudio();mode='Sample';raw=demo(hour());render();refresh();setInterval(refresh,900000)
// Keep the recommended start time in the future when the IST hour rolls over.
setInterval(()=>{if(!busy&&raw[0][0][0]!==hour())refresh()},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&raw[0][0][0]!==hour())refresh()})

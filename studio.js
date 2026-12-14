let studioPage='home',previousHub,routeMap,lines=[],routeRun=0,journeys=[],routeSource=''
const rupees=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const headings={home:'Dispatch overview',route:'Route planner',impact:'Cost simulator',ask:'Dashboard assistant',trends:'Seven-day trends'}
function navigate(id){
 studioPage=id
 for(const p in headings)$(p).hidden=p!==id
 document.querySelector('h1').textContent=headings[id]
 document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('on',b.dataset.page===id))
 window.scrollTo(0,0)
 if(id==='home'){draw();map?.invalidateSize();paintMap(true)}
 if(id==='route')routeMap?.invalidateSize()
}
function evaluateCost(orders,rate,cost,shift,success,fee){
 const delayed=Math.round(orders*rate/100),avoided=Math.min(delayed,Math.round(shift*success/100))
 const initial=delayed*cost,after=(delayed-avoided)*cost+fee*shift
 return {delayed,avoided,initial,after,saving:initial-after}
}
function scenario(){
 $('shift').max=$('orders').value
 return $('sim').checkValidity()?evaluateCost(...[...$('sim').elements].map(el=>+el.value)):null
}
function simulate(){
 const s=scenario()
 $('money').innerHTML=s?`<h2>Net impact · ${city}</h2><div class="big ${s.saving<0?'loss':''}">${rupees(s.saving)}</div><small>${s.saving<0?'Additional cost':'Estimated savings'} · scenario only</small><p>${s.delayed} expected delays before rescheduling<br>${s.avoided} avoided · ${s.delayed-s.avoided} remaining</p><p>Before <b>${rupees(s.initial)}</b><br>After, including moving costs <b>${rupees(s.after)}</b></p><hr><p>Lowest forecast risk window<br><b>${slot(best(series[city],prefs.n))} IST</b></p><small>Avoided delays cannot exceed expected delays. No actual order records are connected.</small>`:'<p>Check the inputs. Use valid non-negative values and move at most the scheduled quantity.</p>'
}
function stats(c,k=0){
 const rows=training[c]
 if(mode==='Sample'||rows?.at(-1)?.[0]!==hour()-3600)return null
 const values=rows.map(a=>{const v=score(a,prefs.limits);return [v.risk,v.p,v.gust,v.temp][k]})
 const mean=values.reduce((a,b)=>a+b,0)/values.length
 const sd=Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length)
 const days={},unusual=[]
 rows.forEach(([t],i)=>{
 const d=date(t);(days[d]??=[]).push(values[i])
 if(sd>0&&Math.abs(values[i]-mean)>=2*sd)unusual.push([t,values[i]])
 })
 return {mean,sd,days,unusual}
}
function trends(){
 const s=stats(city,$('pastMetric').selectedIndex)
 $('bars').innerHTML='';$('outliers').innerHTML='<h2>Unusual hours</h2>'
 if(!s){$('bars').textContent='Waiting for a complete live history.';return}
 const days=Object.entries(s.days).map(([d,a])=>[d,a.reduce((x,y)=>x+y,0)/a.length])
 const max=Math.max(1,...days.map(d=>Math.abs(d[1])))
 $('bars').innerHTML=days.map(([d,v])=>`<div class="bar"><b>${d.slice(5)}</b><div><i style="width:${Math.abs(v)/max}%"></i></div>${v.toFixed(1)}</div>`).join('')
 $('outliers').innerHTML+=`<div class="big">${s.unusual.length} <small>of 168 hours</small></div><p>${city} · Mean ${s.mean.toFixed(1)} · Standard deviation ${s.sd.toFixed(1)}</p><small>Values at least two standard deviations from the mean. Latest five shown, IST.</small>`+s.unusual.slice(-5).reverse().map(([t,v])=>`<p>${date(t)} · ${clock(t)} &nbsp; <b>${v}</b></p>`).join('')
}
function clearRoute(){
 routeRun++;journeys=[];lines.forEach(l=>l.remove());lines=[]
 $('options').replaceChildren();$('roadStatus').textContent='';$('calculate').disabled=false
}
function showRoutes(){
 const shortest=$('objective').selectedIndex===1
 journeys.sort((a,b)=>shortest?a.km-b.km:a.min-b.min)
 if(window.L&&!routeMap){
 $('roads').replaceChildren()
 routeMap=L.map('roads',{scrollWheelZoom:false})
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(routeMap)
 }
 lines.forEach(l=>l.remove());lines=[]
 $('options').innerHTML=''
 journeys.forEach((r,i)=>{
 const btn=document.createElement('button')
 btn.textContent=(i?'Option '+(i+1):'Best returned')+' · '+r.km.toFixed(1)+' km · '+Math.ceil(r.min)+' min'+(r.delay==null?'':' · '+Math.ceil(r.delay)+' min traffic delay')
 const line=routeMap?L.polyline(r.path,{weight:6}).addTo(routeMap):null
 if(line)lines.push(line)
 btn.onclick=()=>{
 for(const b of $('options').children)b.classList.toggle('primary',b===btn)
 lines.forEach(l=>l.setStyle({color:l===line?'#2159ed':'#7f8dab',opacity:l===line?1:.66}))
 if(line){line.bringToFront();routeMap.fitBounds(line.getBounds(),{padding:[28,28]})}
 }
 $('options').append(btn)
 })
 $('options').firstChild.click()
 $('roadStatus').textContent=routeSource+' · '+journeys.length+' route(s) returned.'+(journeys.length===1?' No alternative available.':'')
}
async function calculateRoute(){
 clearRoute()
 const token=routeRun,from=hubs[city],to=hubs[$('destination').value],key=$('traffic').value.trim()
 const url=key?'https://api.tomtom.com/routing/1/calculateRoute/'+from+':'+to+'/json?traffic=true&maxAlternatives=2&key='+encodeURIComponent(key):
 'https://router.project-osrm.org/route/v1/driving/'+[from,to].map(a=>a.slice().reverse().join(',')).join(';')+'?geometries=geojson&overview=full&alternatives=true'
 $('calculate').disabled=true;$('roadStatus').textContent='Looking up road routes…'
 try{
 const res=await fetch(url,{signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error()
 const data=await res.json()
 if(token!==routeRun)return
 journeys=data.routes.map(r=>key?{km:r.summary.lengthInMeters/1000,min:r.summary.travelTimeInSeconds/60,delay:r.summary.trafficDelayInSeconds==null?null:r.summary.trafficDelayInSeconds/60,path:r.legs.flatMap(l=>l.points.map(p=>[p.latitude,p.longitude]))}:{km:r.distance/1000,min:r.duration/60,path:r.geometry.coordinates.map(([x,y])=>[y,x])})
 if(!journeys.length)throw Error()
 routeSource=key?'TomTom · traffic requested':'OSRM · no live traffic'
 showRoutes()
 }catch{
 if(token===routeRun)$('roadStatus').textContent=key?'TomTom unavailable. Check the key or clear it to use OSRM.':'Road service unavailable. Retry later. No estimates were generated.'
 }finally{if(token===routeRun)$('calculate').disabled=false}
}
function updateStudio(){
 if(previousHub!==city){
 const old=$('destination').value
 $('origin').textContent='From '+city+' · change origin above'
 $('destination').innerHTML=names.filter(n=>n!==city).map(n=>'<option>'+n+'</option>').join('')
 if(old&&old!==city)$('destination').value=old
 clearRoute();previousHub=city
 }
 simulate();trends()
}
// Small local nearest-example text classifier using cosine similarity.
const examples={
 high:['which hub has the highest risk today','most dangerous worst risky city right now','highest delivery disruption where'],
 compare:['compare cities risk','comparison weather difference versus vs','which is better compare'],
 window:['when should i send orders','best time to dispatch deliveries','lowest risk window today'],
 cost:['how much money can we save by rescheduling','estimated savings loss costs rupees financial impact'],
 history:['past week trend risk last seven days historical average','unusual hours anomalies in history'],
 alerts:['alerts warnings hubs need attention','which warehouse requires immediate attention'],
 weather:['rain wind temperature weather current conditions','rain probability chance forecast','risk score now'],
 model:['machine learning prediction model','predict next hour risk']
}
function intent(q){
 const text=q.toLowerCase()
 if(/\b(past|historical|history|week|trend|anomalies|unusual)\b/.test(text))return 'history'
 if(/\b(highest|worst|riskiest|most risky)\b/.test(text))return 'high'
 if(/\b(predict|prediction|next hour|model)\b/.test(text))return 'model'
 if(/\b(compare|versus|vs|comparison)\b/.test(text))return 'compare'
 if(/\b(dispatch|window|send orders)\b/.test(text))return 'window'
 if(/\b(alerts?|warnings?)\b/.test(text))return 'alerts'
 if(/\b(weather|risk|rain|rainfall|wind|gusts?|temperature|forecast)\b/.test(text))return 'weather'
 const words=s=>new Set((s.toLowerCase().match(/[a-z]+/g)||[]).filter(w=>!['what','is','the','a','of','in','i','on','do','for','how','to','my','and','are','it'].includes(w)))
 const a=words(q)
 let winner='',top=.15
 for(const [type,phrases] of Object.entries(examples))for(const phrase of phrases){
 const b=words(phrase),similar=[...a].filter(w=>b.has(w)).length/Math.sqrt(a.size*b.size)
 if(similar>top){winner=type;top=similar}
 }
 return winner
}
function answer(q){
 const matches=names.filter(c=>new RegExp('\\b'+c+'\\b','i').test(q)),c=matches[0]||city
 const summary=n=>{const v=series[n][0];return n+' · '+v.risk+'/100 risk, '+v.temp+'°C, '+v.p+'% rain chance, gusts '+v.gust+' km/h.'}
 const task=intent(q)
 if(task==='compare'&&matches.length<2)return 'Name two hubs to compare, for example Delhi and Noida.'
 if(task==='weather'&&matches.length===1)return summary(c)
 if(task==='cost'){let s=scenario();return s?'Illustrative scenario for '+city+' · '+rupees(s.saving)+' net savings after moving costs.':'Correct the cost simulator inputs first.'}
 if(matches.length>1&&/week|days|histor|past/i.test(q))return matches.map(n=>n+' · seven-day mean risk '+(stats(n)?.mean.toFixed(1)??'unavailable')).join(' · ')
 if(matches.length>1)return matches.map(summary).join(' ')
 if(task==='high')return 'Highest current risk among selected hubs. '+summary(prefs.cities.slice().sort((a,b)=>series[b][0].risk-series[a][0].risk)[0])
 if(task==='alerts'&&matches.length===1){
 const hit=series[c].slice(0,4).find(v=>v.risk>=70)
 return hit?c+' · '+clock(hit.time)+' IST · '+hit.driver:c+' · no high risk in the next four hourly readings.'
 }
 if(task==='alerts')return activeAlerts.map(a=>a.c+' · '+clock(a.time)+' IST · '+a.driver).join(' / ')||'No high-risk hours in the next four hourly readings for selected hubs.'
 if(task==='window'){let b=best(series[c],prefs.n);return c+' · '+slot(b)+' IST, peak risk '+b.peak+'/100.'}
 if(task==='history'){const s=stats(c);return s?c+' · mean risk '+s.mean.toFixed(1)+'/100 over seven days. '+s.unusual.length+' unusual hours.':'Complete live history unavailable.'}
 if(task==='model'){const m=stats(c)&&predict(training[c],series[c][0],prefs.limits);return m?c+' · next-hour risk estimate '+m.value+'/100. Recent model error '+m.err+' points, baseline '+m.base+'.':'Model unavailable.'}
 if(task==='weather')return summary(c)
 return 'Try asking about current weather, highest risk, a dispatch window, two cities, savings, or weekly trends.'
}
function ask(q){
 for(const t of [q,mode+' · '+answer(q)]){
 const p=document.createElement('p');p.textContent=t;$('chat').append(p)
 }
 $('chat').scrollTop=$('chat').scrollHeight;$('query').value=''
}
function report(){
 const s=scenario(),st=stats(city),v=series[city][0],m=st&&predict(training[city],v,prefs.limits)
 const rows=['DispatchSky   /   Operations report',mode+'   |   '+city+'   |   '+new Date().toLocaleString('en-GB',{timeZone:'Asia/Kolkata'})+' IST',
 'Dispatch planning',...prefs.cities.map(n=>n+'    '+series[n][0].risk+'/100    '+slot(best(series[n],prefs.n))+' IST    '+series[n][0].driver),
 'Seven-day risk and next-hour model',st?'Mean '+st.mean.toFixed(1)+' points, '+st.unusual.length+' unusual hours.':'Live history unavailable.',
 m?'KNN prediction '+m.value+'/100. MAE '+m.err+' vs persistence '+m.base+' points.':'Model unavailable.',
 'Cost scenario | assumptions only',... (s?['Orders '+$('orders').value+' | Delay '+$('rate').value+'% | Cost per delay Rs '+$('cost').value,'Moved '+$('shift').value+' | Avoidance '+$('success').value+'% | Fee per move Rs '+$('fee').value,'Before Rs '+s.initial+' | After Rs '+s.after+' | Net savings Rs '+s.saving]:['Check inputs.']),
 'Route estimates',...(journeys.length?[city+' to '+$('destination').value+' | '+routeSource,...journeys.map(r=>r.km.toFixed(1)+' km, '+Math.ceil(r.min)+' min')]:['No route requested.']),
 'Weather scores do not measure actual delays. +1 indicates next day.','Weather: Open-Meteo / MET Norway. Road data: OSRM / OpenStreetMap or TomTom.']
 if(!window.jspdf){
 show('Print report','<button id="print">Print or save PDF</button><pre id="paper"></pre>')
 $('paper').textContent=rows.join('\n');$('print').onclick=()=>window.print();return
 }
 const pdf=new jspdf.jsPDF()
 let y=15
 rows.forEach((line,i)=>{
 let title=['Dispatch planning','Seven-day risk and next-hour model','Cost scenario | assumptions only','Route estimates'].includes(line)
 if(title)y+=4
 pdf.setFontSize(!i?20:title?13:10);pdf.setTextColor(...(title?[35,87,176]:[23,41,74]))
 for(const part of pdf.splitTextToSize(line.replaceAll('–','-').replaceAll('·','|'),178)){
 if(y>282){pdf.addPage();y=16}
 pdf.text(part,16,y);y+=!i?11:title?8:6.5
 }
 })
 pdf.save('DispatchSky-'+city+'-'+date(hour())+'.pdf')
}
function startStudio(){
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>navigate(b.dataset.page))
 function theme(night){document.body.classList.toggle('night',night);$('theme').textContent=night?'Light mode':'Dark mode';localStorage.palette=night?'night':'day'}
 theme(localStorage.palette==='night')
 $('theme').onclick=()=>theme(!document.body.classList.contains('night'))
 $('sim').oninput=simulate;$('sim').onsubmit=e=>e.preventDefault()
 $('reset').onclick=()=>{$('sim').reset();simulate()}
 $('destination').onchange=$('traffic').oninput=clearRoute
 $('objective').onchange=()=>{if(journeys.length)showRoutes()}
 $('calculate').onclick=calculateRoute;$('pastMetric').onchange=trends
 $('question').onsubmit=e=>{e.preventDefault();ask($('query').value)}
 for(const q of ['Highest risk today?','Compare Delhi and Noida','Best dispatch time?','Estimated savings?','Next hour prediction?']){
 const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);$('suggest').append(b)
 }
 $('report').onclick=report
}

let map,markers,cloudData,training={},activeAlerts=[]
function paintMap(fit=false){
 const colors={High:'#d93353',Moderate:'#ed9610',Low:'#008566'}
 const root=$('map')
 if(!window.L){
 root.innerHTML='<small>Hub positions · latitude / longitude</small>'+prefs.cities.map(c=>{
 const [y,x]=hubs[c],r=series[c][0].risk
 return `<button class="pin ${level(r)}" style="left:${8+(x-70)*5}%;top:${12+(30-y)*4.5}%" title="${c} · ${r}" onclick="pick('${c}')">${c}</button>`}).join('')
 return
 }
 if(!map){
 root.innerHTML=''
 map=L.map(root,{scrollWheelZoom:false})
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
 markers=L.layerGroup().addTo(map);fit=true
 }
 markers.clearLayers()
 for(const c of prefs.cities){
 let r=series[c][0].risk
 let pin=L.circleMarker(hubs[c],{radius:c===city?11:8,weight:2,color:'white',fillColor:colors[level(r)],fillOpacity:1}).addTo(markers)
 pin.bindTooltip(c+' · '+r,{permanent:c===city,direction:'top'}).on('click',()=>{map.setView(hubs[c],10);pick(c)})
 }
 if(fit)map.fitBounds(prefs.cities.map(c=>hubs[c]),{padding:[38,38],maxZoom:10})
 else if(!map.getBounds().contains(hubs[city]))map.panTo(hubs[city])
}
function analytics(){
 paintMap()
 const v=series[city][0],m=mode!=='Sample'&&training[city]?.at(-1)?.[0]===v.time-3600?predict(training[city],v,prefs.limits):null
 $('prediction').innerHTML='<h2>Next-hour outlook</h2><h3>'+city+' · '+clock(v.time+3600)+' IST</h3>'+(m?
 `<div class="big">${m.value}<b class="unit"> / 100</b></div><em class="${level(m.value)}">${level(m.value)} risk</em><p>7-neighbour regression · ${m.size} hourly pairs</p><p>Mean absolute error over 24 past hours<br>Model <b>${m.err}</b> · Unchanged risk <b>${m.base}</b></p><small>${+m.err >= +m.base?'The model did not beat the baseline. ':''}Estimates a weather score, not delivery delays. Dispatch windows use the provider forecast.</small>`:
 '<p>Model unavailable. Seven days of complete hourly weather inputs are needed.</p><p>Forecast risk '+series[city][1].risk+'/100 · '+mode+'</p>')
 activeAlerts=prefs.cities.flatMap(c=>{
 let v=series[c].slice(0,4).find(x=>x.risk>=70)
 return v?[{c,...v}]:[]
 })
 for(let id of ['float','alerts'])$(id).textContent='Alerts · '+activeAlerts.length
 $('float').classList.toggle('warn',!!activeAlerts.length)
 const key=activeAlerts.map(a=>a.c+a.time).join()
 if(mode==='Live'&&key&&key!==localStorage.notified&&localStorage.notifications==='yes'&&window.Notification?.permission==='granted'){
 try{new Notification('DispatchSky · High weather risk',{body:activeAlerts.map(a=>a.c+' '+clock(a.time)).join(', ')+' IST'});localStorage.notified=key}catch{}
 }
}
function alertsPanel(){
 show('Dispatch alerts','<p>'+mode+' · Current and next three hours · IST</p>'+(activeAlerts.map(v=>`<p><b>${v.c}</b> · ${clock(v.time)} · ${v.driver} · ${v.risk}/100</p>`).join('')||'<p>No selected hubs reach high risk.</p>')+'<p>Desktop notifications work while this page is open with live data.</p><button id="notify">'+(localStorage.notifications==='yes'?'Disable':'Enable')+' notifications</button>')
 $('notify').onclick=async()=>{
 if(localStorage.notifications==='yes')localStorage.notifications='no'
 else if(window.Notification&&await Notification.requestPermission()==='granted')localStorage.notifications='yes'
 else return alert('Notifications are unavailable or blocked in this browser.')
 alertsPanel();analytics()
 }
}

function savePlan(){
 localStorage.plan=JSON.stringify(prefs)
 $('cloud').textContent='Settings saved on this browser'
}

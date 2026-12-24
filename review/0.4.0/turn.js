// Playback of the two measured 24 Hz approaches to the billboard.
const by=id=>document.getElementById(id)
const text=(id,value)=>{by(id).textContent=value}
const actions=key=>Array.from(document.querySelectorAll('[data-'+key+']'))
const active=(key,value)=>actions(key).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)))
const metres=v=>v.toFixed(2)+' m'
function notes({lanes,bus,signals,returns}){
 const labels={keyboard:'Keyboard',guided:'Cruise',carOut:'Car out',carBack:'Car back',busOut:'Bus out',busBack:'Bus back'}
 const table=by('turn-lanes')
 for(const {name,current,prior} of lanes){
   const tr=document.createElement('tr')
   for(const [index,t] of [labels[name],prior?metres(prior.paint):'—',metres(current.paint),metres(current.edge)].entries()){
      const td=document.createElement(index?'td':'th')
      if(!index)td.scope='row'
      td.textContent=t
      tr.append(td)
   }
   table.append(tr)
 }
 const contacts=lanes.slice(0,2).map(row=>row.prior.contact+' of '+row.prior.count)
 const count=lanes[0].current.count+lanes[1].current.count
 text('turn-out','The earlier lap crossed the painted line at '+contacts[0]+' positions. Cruise did so at '+contacts[1]+'. The new routes stayed clear at all '+count+' positions. This test changed the steering separately from the sign comparison. The four vehicle rows sample centre paths every 20 cm. Kerb distances are for the new route.')
 text('turn-bus','In '+bus.cases+' timed turns the 10.32 m bus used both lanes in its direction. The tail swung up to '+metres(-bus.mark)+' past the dashed divider. It cleared the pavement corner by just '+Math.round(bus.corner*100)+' cm and stayed '+metres(bus.solid)+' from the double line. A car held in the inner lane made the bus wait in '+bus.lane.held+' of '+bus.lane.cases+' further runs. All cleared after release.')
 text('turn-back','On the alternate routes from '+returns.map(r=>r.area).join(' and ')+', a tight corner and a late stop left both drivers stuck for over a minute. With the wider turn, the longest waits on those routes were '+returns.map(r=>r.queue.toFixed(2)+' s').join(' and ')+'. Both finished within '+metres(Math.max(...returns.map(r=>r.gap)))+' of the destination.')
 if(signals){
   const cases=signals.reduce((sum,s)=>sum+s.tested,0)
   text('turn-lights',cases.toLocaleString('en-US')+' simulated encounters covered all 22 start seconds of the signal cycle in dry daylight and at night in rain. A taxi, van, scooter, car or bus approached from ahead or behind. No impact, overlapping vehicles or 48-second timeouts occurred.')
 }
}
function draw(turn,index,scale){
 const svg=by('turn-plot')
 svg.replaceChildren()
 const width=780,top=8,height=132
 const ceiling=scale==='arm'?8:2
 const X=i=>width*i/(turn.rows.length-1)
 const Y=value=>top+height*(1-value/ceiling)
 function place(tag,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [name,value] of Object.entries(attrs))node.setAttribute(name,String(value))
    svg.append(node)
    return node
 }
 function line(x1,y1,x2,y2,stroke){
    place('line',{x1,y1,x2,y2,stroke,'vector-effect':'non-scaling-stroke'})
 }
 for(let i=0;i<5;i++){
   const y=Y(i*ceiling/4)
   line(0,y,width,y,'#d3d8ce')
 }
 for(const frame of turn.stills){
   place('circle',{cx:X(frame-turn.rows[0].frame),cy:151,r:3,fill:'#647977'})
 }
 line(X(index),0,X(index),height+14,'#172f35')
 for(const [id,stroke] of [['prior','#a1491a'],['current','#086580']]){
   const points=turn.rows.map((r,i)=>X(i)+','+Y(r[id][scale])).join(' ')
   place('polyline',{points,stroke,'stroke-width':id==='prior'?3.6:2.2,fill:'none',
    'vector-effect':'non-scaling-stroke','stroke-linejoin':'round','stroke-dasharray':id==='prior'?'6 4':'none'})
   place('circle',{cx:X(index),cy:Y(turn.rows[index][id][scale]),r:id==='prior'?7:4,
      fill:stroke,stroke:'#fffdf8','stroke-width':1})
 }
 text('turn-axis',(scale==='step'?'Camera travel per frame':'Following distance')+' · 0–'+ceiling+' m')
}
function start(data){
 let route='lap',scale='step',seen='',index=0
 const slider=by('turn-range')
 const click=(name,fn)=>{for(const b of actions(name))b.onclick=()=>fn(b.dataset[name])}
 function show(frame,record=true){
   const trace=data[route]
   const {rows,stills}=trace
   index=Math.max(0,Math.min(rows.length-1,frame-rows[0].frame))
   const r=rows[index]
   const pair=stills.reduce((a,b)=>Math.abs(a-r.frame)<=Math.abs(b-r.frame)?a:b)
   if(route!==seen){
     by('turn-stills').replaceChildren()
     for(const n of stills){
       const b=document.createElement('button')
       b.dataset.still=n
       b.textContent=n
       b.setAttribute('aria-label','Show frame '+n)
       b.onclick=()=>show(n)
       by('turn-stills').append(b)
     }
     seen=route
   }
   by('turn-prev').disabled=r.frame<=stills[0]
   by('turn-next').disabled=r.frame>=stills.at(-1)
   active('route',route)
   active('scale',scale)
   active('still',String(pair))
   for(const which of ['prior','current']){
     const image=by('turn-'+which)
     const name='media/turn-'+route+'-'+pair+'-'+which+'.webp'
     if(image.getAttribute('src')!==name){
       image.src=name
       image.alt=(which==='prior'?'Earlier':'New')+' view of the '+(route==='trip'?'gold':'red')+' car passing the sign on Diouri, frame '+pair
     }
     const value=rows[pair-rows[0].frame][which][scale]
     text(which+'-step',metres(value)+(scale==='step'?' moved':' behind'))
   }
   slider.value=String(index)
   slider.setAttribute('aria-valuetext','Frame '+r.frame+' of '+trace.length)
   draw(trace,index,scale)
   const label=scale==='step'?'travel':'distance'
   text('turn-read','Frame '+r.frame+' · '+r.time.toFixed(2)+' s · '+r.kph+' km/h · Earlier '+label+' '+metres(r.prior[scale])+' · New '+label+' '+metres(r.current[scale]))
   text('turn-near',(r.frame===pair?'Images show frame ':'Closest images show frame ')+pair+'. The dots mark the six pairs.')
   text('turn-summary','Over this stretch, the biggest single step fell from '+metres(trace.maxBefore)+' to '+metres(trace.maxAfter)+'. The car followed the same path in all '+trace.length.toLocaleString('en-US')+' frames of this drive.')
   const hash='#turn-'+route+'-'+r.frame+'-'+scale
   by('turn-share').href=hash
   if(record)history.replaceState(null,'',hash)
 }
 function follow(){
   const m=/^#turn-(lap|trip)-(\d{1,5})(?:-(step|arm))?$/.exec(location.hash)
   if(m){route=m[1];scale=m[3]??'step';show(Number(m[2]),false)}
   if(m||location.hash==='#turn')by('turn').scrollIntoView()
   return !!m
 }
 click('route',next=>{route=next;show(data[next].peak)})
 click('scale',value=>{scale=value;show(data[route].rows[index].frame)})
 by('turn-prev').onclick=()=>show(data[route].stills.findLast(n=>n<data[route].rows[index].frame))
 by('turn-next').onclick=()=>show(data[route].stills.find(n=>n>data[route].rows[index].frame))
 by('turn-peak').onclick=()=>{scale='step';show(data[route].peak)}
 by('turn-plot').onclick=e=>{
   const box=by('turn-plot').getBoundingClientRect()
   if(box.width)show(data[route].rows[0].frame+Math.round((e.clientX-box.left)/box.width*52))
 }
 slider.oninput=()=>show(data[route].rows[Number(slider.value)].frame)
 notes(data)
 by('turn-demo').hidden=false
 by('turn-status').hidden=true
 if(!follow())show(data.lap.peak,false)
 window.addEventListener('hashchange',follow)
}
fetch('data/turn.json').then(r=>{
 if(!r.ok)throw Error('Camera check unavailable')
 return r.json()
}).then(start).catch(()=>{
 by('turn-demo').hidden=true
 by('turn-status').hidden=false
 text('turn-status','The camera comparison is unavailable. Reload the page to try again.')
})

import {atlas,inside} from './cartography.js'
import {study} from './study.js'
import {reportReview} from './reports.js'
import {crossings} from './crossings.js'
const by=id=>document.getElementById(id)
const all=selector=>[...document.querySelectorAll(selector)]
const make=(tag,txt,cls)=>{
 const element=document.createElement(tag)
 if(txt!=null)element.textContent=txt
 if(cls)element.className=cls
 return element
}
function link(copy,url){
 const a=make('a',copy)
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 return a
}
async function read(path){
 const response=await fetch(path)
 if(!response.ok)throw Error(path+' returned '+response.status)
 const raw=await response.arrayBuffer()
 if(new Uint8Array(raw)[0]===31){
   const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
   return new Response(stream).json()
 }
 return JSON.parse(new TextDecoder().decode(raw))
}
const number=n=>String(n).padStart(2,'0')
const count=n=>n.toLocaleString('en-US')
const length=n=>n>=1000?(n/1000).toFixed(2)+' km':Math.round(n)+' m'
const clock=n=>Math.floor(Math.round(n)/60)+'m '+number(Math.round(n)%60)+'s'
const fold=text=>text.normalize('NFD').replace(/\p{M}/gu,'').replace(/[’'\s-]/g,'').toLowerCase()
const osm=record=>'https://www.openstreetmap.org/'+(record[0]==='n'?'node/':'way/')+record.slice(1)
function pressed(group,value){
 for(const b of all('[data-'+group+']'))b.setAttribute('aria-pressed',String(b.dataset[group]===value))
}
let timer
function warn(msg){
 clearTimeout(timer)
 by('snack').hidden=false;by('snack').textContent=msg
 timer=setTimeout(()=>by('snack').hidden=true,3700)
}
function enlarge(src,caption,credit){
 by('caption').textContent=caption
 by('full').src=src;by('full').alt=caption
 by('attribution').replaceChildren(credit)
 by('zoom').showModal()
}
const icons={
 market:'M4 10H20L18 20H6ZM7 10L11 4M17 10L13 4M10 14V17M14 14V17',
 tiles:'M12 2L22 12L12 22L2 12ZM12 7L17 12L12 17L7 12ZM12 2V7M12 17V22M2 12H7M17 12H22',
 bikes:'M9 16A3.5 3.5 0 1 1 2 16A3.5 3.5 0 1 1 9 16M22 16A3.5 3.5 0 1 1 15 16A3.5 3.5 0 1 1 22 16M5.5 16L9.2 9L12.6 16H5.5ZM9.2 9H16L12.6 16M18.5 16L15 5H18M8 6H11',
 tea:'M4 10H17V14Q17 20 11 20H10Q4 20 4 14ZM17 11H19Q23 11 21 15Q20 17 17 17M3 22H19M8 7Q6 5 9 2M13 7Q11 5 14 2',
 football:'M22 12A10 10 0 1 1 2 12A10 10 0 0 1 22 12M12 7L17 11L15 16H9L7 11ZM12 2V7M2 9L7 11M22 9L17 11M6 20L9 16M18 20L15 16',
 duet:'M9 16V6L20 3V14M9 10L20 7M9 17A3.5 3 0 1 1 2 17A3.5 3 0 0 1 9 17M20 14A3.5 3 0 1 1 13 14A3.5 3 0 0 1 20 14'
}
const sounds={tea:'Glass chimes and a pouring kettle',football:'A bouncing ball',market:'Market calls and rustling baskets',bikes:'Ratchets and a bicycle bell',duet:'A five-note phrase',tiles:'A little rhythm on ceramic'}
function facts(parent,rows){
 parent.replaceChildren(...rows.map(([key,value])=>{
   const div=make('div');div.append(make('dt',key),make('dd',value));return div
 }))
}
function reportPin(city,data,getArea,game){
 let pin,nearby
 const note=by('note'),receipt=by('receipt'),manual=by('manual')
 function draft(){
   if(!note.value.trim()){receipt.textContent='Write a note before sharing.';note.focus();return}
   const place=nearby
   return {build:data.version,category:by('category').value,pin,place,
     scene:'Street atlas · '+getArea().name+' selected',note:note.value.trim()}
 }
 function message(text){receipt.textContent=text;manual.hidden=true}
 note.oninput=()=>message('')
 by('category').onchange=()=>message('')
 by('sharePin').onclick=async()=>{
   const r=draft();if(!r)return
   const raw=new TextEncoder().encode(JSON.stringify(r))
   const url=new URL(game)
   url.hash='feedback='+btoa(String.fromCharCode(...raw)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
   try{
     await navigator.clipboard.writeText(url.href)
     message('Copied. Opening the link shows the note in the game. Nothing was sent.')
   }catch{
     message('Select and copy the link below.')
     const input=by('url');input.value=url.href
     manual.hidden=false;input.focus();input.select()
   }
 }
 by('download').onclick=()=>{
   const r=draft();if(!r)return
   const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}))
   const save=make('a');save.href=url
   save.download='kenitra-'+data.version+'-map-note.json'
   document.body.append(save);save.click();save.remove()
   setTimeout(()=>URL.revokeObjectURL(url),2500)
   message('Saved on your device. Nothing was sent.')
 }
 return p=>{
   pin={x:+p.x.toFixed(2),z:+p.z.toFixed(2)}
   if(!inside(city.limit,pin)){warn('Pick a point a little farther inside the boundary.');return}
   const d=([x,z])=>(x-p.x)**2+(z-p.z)**2
   const closest=city.towns.reduce((a,b)=>d(a)<d(b)?a:b)
   nearby=closest[2]
   by('where').textContent='Near '+closest[2]+' · game coordinates '+pin.x+', '+pin.z+' m'
   message('');by('report').showModal();note.focus()
 }
}
function factsPage(city,data){
 const g=data.summary,v=data.stats
 const stats=make('dl')
 facts(stats,[
  ['Area inside the game boundary',city.sqkm+' km²'],
  ['Road geometry inside this area',length(city.metres)],
  ['Mapped road records',count(city.roads.length)],
  ['Mapped path records',count(city.paths.length)],
  ['Roads with sidewalk tags',city.totals.positive],
  ['Separate sidewalk records',city.totals.sidewalk],
  ['Landmark records',city.places.length],
  ['Road gaps in the routing graph',length(g.outsideCircuit)+' of '+length(g.metres)],
  ['Walking links outside the station network',length(g.separate)+' of '+length(g.walkingMetres)]
 ])
 by('overview').append(stats)
 const checks=by('checks')
 for(const sentence of [
  'Each of the '+data.quarters.length+' district stalls is reachable by car and on foot. District totals group geometry by its nearest place label, sampled every 32 m or less. They are approximate. The station, river and beach have special names in the game.',
  'The road total above clips lines to the boundary. The road graph uses complete segments between nodes. Turn bans and one-way travel are included. The walking graph also follows roads, with exceptions for restricted access.',
  count(v.runs)+' assisted drives covered '+length(v.driven)+'. Each district has a primary and an alternative route to the stall and mural, plus drives from its parked car to the station and the Sebou. Road traces show the planned centre lines. Drivers follow lanes that curve through intersections.',
  count(v.walks)+' guided journeys on foot covered '+length(v.walked)+'. Traces show the dry run with position samples simplified for display. The road distance is a sampled estimate. These checks include moving traffic and fixed objects, with the other pedestrians switched off.',
  'Times are simulated travel times. Clear daytime runs use traffic seed 16. In the wet-night tests seed 95 controls traffic, with reduced driving grip and visibility-dependent speeds. Use these measurements only for play.',
  'We checked '+g.seams+' pairs of adjoining game zones, made '+v.spans+' drives on or below mapped road bridges and tested reversing at '+v.connections+' reachable ends at least 14 m long. Shorter ends are marked too. All eight footbridges were crossed in Chrome, including a reload in mid-crossing.',
  'The two 30-minute rush simulations ran all '+count(data.rush[0].count)+' vehicles together. The longest stop was '+Math.max(...data.rush.map(q=>q.wait))+' seconds. The playable build runs fewer vehicles and pauses distant neighbourhood traffic.'
 ])checks.append(make('p',sentence))
 by('source').append(city.source+' · ',link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),
  ' under the ',link('Open Database License','https://opendatacommons.org/licenses/odbl/1-0/'),'. ',
  link('Geometry','map.json.gz'),' · ',link('Checks and paths','trips.json.gz'),' · ',link('Photograph index','street.json'),' · ',link('Game map','../../../map/'+data.version+'/region.json.gz'))
}
async function start(){
 const [city,data,photos]=await Promise.all([read('map.json.gz'),read('trips.json.gz'),read('street.json')])
 const q=data.quarters,n=q.length
 const params=new URLSearchParams(location.search)
 const choice=(value,allowed,fallback)=>allowed.includes(value)?value:fallback
 const game=new URL('../../../play-'+data.version+'.html',location.href)
 let area=q[Number(params.get('area'))-1]??q[7]
 let leg=choice(params.get('leg'),['stand','station','mural','river'],'stand')
 let mode=choice(params.get('mode'),['drive','detour','walk'],'drive')
 let layer=choice(params.get('layer'),['streets','paths','places','cars','gaps','blocks'],'streets')
 let lens=choice(params.get('lens'),['lane','location'],'lane')
 const flag='In game · '+data.version
 by('play').href=game.href
 by('status').hidden=true
 document.querySelector('.workspace').hidden=by('notes').hidden=false
 const {plots}=data
 const requested=plots.find(b=>b.id===params.get('plot'))
 let plot=requested??plots.find(b=>b.id==='osm:526768142')
 const correct=reportPin(city,data,()=>layer==='blocks'?{name:plot.id}:area,game)
 const buildings=study(data,photos,game,{make,facts,enlarge,link,correct,choose:id=>choosePlot(id,'plot')})
 const plotSearch=plots.map(b=>fold(buildings.keywords(b)))
 const evidence=by('evidence')
 const isStudy=()=>layer==='blocks'
 const map=atlas(by('city'),city,data,photos,{
   select:id=>select(id,'district'),warn,
   pin:correct,
   plot:id=>choosePlot(id),
   visit:id=>{location.href=buildings.url(id)},
   photo:num=>by('frame'+num).scrollIntoView({block:'center'}),
   play:(start,way)=>{location.href=game.href+'?start='+start+(way?'&way='+way:'')},
   osm:key=>window.open(osm(key),'_blank','noopener,noreferrer')
 })
 function writeAddress(){
   const url=new URL(location.href)
   url.search=new URLSearchParams({area:area.id,leg,mode,layer,lens})
   if(isStudy()){
     url.searchParams.set('plot',plot.id)
     if(evidence.value)url.searchParams.set('evidence',evidence.value)
     url.hash=''
   }
   history.replaceState(null,'',url)
 }
 function travel(frame){
   const walking=mode==='walk'
   if(walking&&!['stand','station'].includes(leg))leg='stand'
   const it=walking?area.walk[leg==='station'?1:0]:area.paths[leg][mode==='detour'?1:0]
   const choices={stand:'Station → '+area.venue,station:(walking?area.venue:'Parked car')+' → Station'}
   if(!walking){choices.mural='Station → Mural';choices.river='Parked car → Sebou'}
   by('trip').replaceChildren(...Object.entries(choices).map(([value,label])=>new Option(label,value,false,value===leg)))
   by('numbers').replaceChildren(...[
     ['Distance',length(it.metres)],['Dry trip',clock(it.dry)],['Wet night',clock(it.rain)],
     walking?['On roads',length(it.road)]:['Longest wait',it.queue.toFixed(1)+' s']
   ].map(([title,value])=>{
     const el=make('div')
     el.append(make('small',title),make('strong',value))
     return el
   }))
   pressed('mode',mode);pressed('layer',layer)
   map.update({area,route:it,layer,mode,plot,filter:evidence.value,alternate:mode==='detour'?area.paths[leg][0]:null},frame)
   writeAddress()
 }
 function compare(){
   const board=photos.boards[area.id-1]
   by('title').textContent=area.name+' at street level'
   by('date').textContent='KartaView  /  '+board.images[0].date.slice(0,4)+'     ×     In game  /  v'+data.version
   by('observation').textContent=board.observation
   by('pairs').replaceChildren()
   pressed('lens',lens)
   for(const [i,p]of board.images.entries()){
     const pair=make('div',null,'comparison')
     pair.id='frame'+(i+1)
     const current=area.camera[i][lens]
     const src=photos.source+p.drive+'/'+p.frame
     function side(file,title,camera,caption,items){
       const figure=make('figure'),button=make('button',null,'frame')
       const img=make('img')
       img.loading='lazy';img.decoding='async';img.src=file
       img.alt=title+' · '+area.name+' · view '+(i+1)
       const flag=make('span',title,'flag')
       button.append(img,flag,make('span','⤢','expand'))
       button.setAttribute('aria-label','Enlarge '+img.alt)
       const credit=()=>{
         const p=make('span',caption)
         if(items)p.append(' · ',link('Open KartaView',src),' · ',photos.credit,' · ',link(photos.license,photos.licenseUrl))
         return p
       }
       button.onclick=()=>enlarge(file,img.alt,credit())
       const desc=make('figcaption')
       const show=make('button','Locate on map','text')
       show.onclick=()=>{
         layer='streets';travel()
         map.focus(camera,2.4,items?'KartaView '+(i+1):'Game camera '+(i+1),p.bearing)
         by('field').scrollIntoView({block:'center'})
       }
       desc.append(make('b',caption),' · ')
       if(items)desc.append(link('Frame '+p.frame,src),' · ')
       desc.append(show)
       figure.append(button,desc)
       pair.append(figure)
     }
     const when=new Date(p.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
     const bearing=Math.round(p.bearing)+'°'+(p.estimated?' estimated':'')
     side('photos/'+p.id+'.jpg','KartaView  /  0'+(i+1),p,when+' · '+length(p.distance)+' from label · '+bearing,true)
     const distance=lens==='lane'?(current.distance?current.distance+' m shift':'No shift'):'Original position'
     side(lens+'/'+p.id+'.avif',lens==='lane'?'In game  /  Nearby lane':'In game  /  Geotag',current.point,
       distance+' · '+current.fov+'° vertical field of view · '+(current.pitch>0?'+':'')+current.pitch+'° pitch')
     if(p.distance>500||p.nearest!==area.id-1){
      const near=p.nearest!==area.id-1?' The nearest map label to the camera is '+q[p.nearest].name+'.':''
      pair.append(make('p','Approach view only.'+near+' A closer photograph would help check the district itself.','note'))
     }
     by('pairs').append(pair)
   }
 }
 function describe(){
   const id=area.id-1,stats=city.stats[id]
   document.title=area.name+' · Kénitra street atlas'
   by('district').textContent=area.name
   by('hero').src='arrival/'+number(area.id)+'.avif'
   by('hero').alt='Approaching '+area.venue+' in '+area.name
   by('part').textContent='District '+number(area.id)+' / '+n
   by('arabic').textContent=stats.arabic||''
   by('arabic').hidden=!stats.arabic
   by('flag').textContent=flag
   by('placeName').replaceChildren(make('b',area.venue),area.site.street||'Near '+area.name)
   by('placeName').dir='auto'
   by('activity').textContent=area.game
   by('stamp').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[area.trade]+'"/></svg>'
   by('soundscape').textContent=sounds[area.trade]
   by('task').textContent=area.instructions
   by('visit').href=game.href+'?start=district&area='+area.id
   const nearby=city.places.map(([x,z,type,name,key])=>({x,z,type,name,key,d:Math.hypot(x-area.site.x,z-area.site.z)}))
     .sort((a,b)=>a.d-b.d).slice(0,3)
   by('nearby').replaceChildren(...nearby.map(p=>{
     const btn=make('button',p.name||p.type)
     btn.append(make('span',length(p.d)))
     btn.title=p.type+' · show on map'
     btn.onclick=()=>{
       layer='places';travel();map.focus(p,.96,p.name||p.type)
       by('city').scrollIntoView({block:'center'})
     }
     return btn
   }))
   by('surveyArea').textContent=area.name
   by('streets').textContent=stats.streets.length?'Mapped streets nearby include '+stats.streets.slice(0,4).join(', ')+'.':'Street names are sparse in this area.'
   facts(by('details'),[
     ['Streets',length(stats.roads??0)],['Mapped paths',length(stats.paths??0)],
     ['Roads with sidewalk tags',length(stats.sidewalkTags??0)],['Separate sidewalks',length(stats.sidewalkPaths??0)],
     ['Landmark records',stats.places??0],['Mapped lots',count(stats.mapped??0)],
     ['Estimated lots',count(stats.estimated??0)],['Lots with height data',count(stats.knownHeights??0)]
   ])
   by('localSource').replaceChildren('Grouped by nearest ',link('map label',osm('n'+stats.node)),'. The ',link('venue street',osm('w'+area.site.way)),' is mapped. The venue is an original game location. Missing tags do not establish that a pavement is absent.')
   by('arrival').onclick=()=>enlarge(by('hero').src,area.venue+' · '+area.name,'In game · Kenitra GTA v'+data.version)
   by('detail').scrollTop=0
 }
 const search=q.map((area,i)=>fold([area.id,area.name,area.site.street,area.venue,area.game,city.stats[i].arabic,...city.stats[i].streets,
   ...city.places.filter(p=>p[5]===i).flatMap(p=>[p[2],p[3]])].join(' ')))
 function matches(){
   const value=fold(by('search').value)
   if(isStudy())return plots.filter(b=>(!evidence.value||evidence.value===b.status)&&plotSearch[b.no-1].includes(value))
   return q.filter(row=>search[row.id-1].includes(value))
 }
 function list(scroll=false){
   const places=by('places')
   const rows=matches()
   document.querySelector('.count').textContent=String(rows.length)
   places.replaceChildren(...rows.map(r=>{
     const button=isStudy()?buildings.button(r):make('button')
     if(!isStudy())button.append(make('span',number(r.id),'id'),make('span',r.name))
     if((isStudy()?plot:area)===r)button.setAttribute('aria-current','true')
     button.onclick=()=>isStudy()?choosePlot(r.id,'plot',true):select(r.id,'district',true)
     return button
   }))
   if(!rows.length)places.append(make('p','No matching places.','fine'))
   if(isStudy())by('previousPlot').disabled=by('nextPlot').disabled=rows.length<2
   if(scroll){
     const btn=places.querySelector('[aria-current]')
     if(btn){
       if(places.scrollWidth>places.clientWidth+2)places.scrollLeft=btn.offsetLeft-places.offsetLeft-8
       else{
         const top=btn.getBoundingClientRect().top-places.getBoundingClientRect().top
         if(top<0||top+btn.offsetHeight>places.clientHeight)places.scrollTop+=top-64
       }
     }
   }
 }
 function choosePlot(id,frame,fromList=false){
   plot=plots.find(b=>b.id===id)??plot
   if(evidence.value&&evidence.value!==plot.status)evidence.value=''
   if(!fromList&&!matches().includes(plot))by('search').value=''
   list(true);buildings.show(plot);travel(frame)
   if(fromList)by('places').querySelector('[aria-current]')?.focus({preventScroll:true})
 }
 function movePlot(d){
   const items=matches()
   if(!items.length)return
   const i=items.indexOf(plot)
   choosePlot(items[i===-1?0:(i+d+items.length)%items.length].id,'plot')
 }
 function setLayer(next,frame){
   const changed=isStudy()!==(next==='blocks')
   layer=next
   if(changed)by('search').value=''
   for(const id of ['study','plotDetail','surveyNotes'])by(id).hidden=!isStudy()
   for(const id of ['journey','detail','notes'])by(id).hidden=isStudy()
   by('directoryName').textContent=isStudy()?'Buildings':'Districts'
   by('places').setAttribute('aria-label',isStudy()?'Building list':'District list')
   by('search').placeholder=isStudy()?'Find a plot':'Find a place'
   by('search').setAttribute('aria-label',isStudy()?'Search buildings by name, street, number or source ID':'Search by district, street, venue or landmark')
   if(isStudy())choosePlot(plot.id,frame)
   else if(changed)select(area.id,frame??'route')
   else travel(frame)
 }
 function select(id,frame,fromList=false){
    area=q[(id-1+n)%n]
    if(!fromList)by('search').value=''
    list(true);describe();compare()
    travel(frame)
    if(fromList)by('places').querySelector('[aria-current]')?.focus({preventScroll:true})
 }
 const streetLink=document.querySelector('.mast a[href="#notes"]')
 streetLink.onclick=()=>{if(isStudy())setLayer('streets','route')}
 by('search').oninput=()=>list()
 by('search').onkeydown=e=>{
   if(e.key==='Enter')by('places').querySelector('button')?.click()
 }
 by('next').onclick=()=>select(area.id+1,'district')
 by('prev').onclick=()=>select(area.id-1,'district')
 by('trip').onchange=e=>{leg=e.currentTarget.value;if(layer==='cars')layer='streets';travel('route')}
 for(const b of all('[data-layer]'))b.onclick=()=>setLayer(b.dataset.layer)
 by('backToCity').onclick=()=>{setLayer('streets','route');by('city').scrollIntoView({block:'center'})}
 by('previousPlot').onclick=()=>movePlot(-1)
 by('nextPlot').onclick=()=>movePlot(1)
 by('copyPlot').onclick=()=>by('copy').click()
 evidence.onchange=()=>{
    by('search').value=''
    const matchesFilter=matches()
    choosePlot(matchesFilter.includes(plot)?plot.id:matchesFilter[0].id,'study')
 }
 for(const b of all('[data-mode]'))b.onclick=()=>{
   mode=b.dataset.mode
   if(mode==='walk')layer='paths'
   else if(layer==='paths'||layer==='cars')layer='streets'
   travel('route')
 }
 for(const b of all('[data-lens]'))b.onclick=()=>{lens=b.dataset.lens;compare();writeAddress()}
 for(const b of all('.pin'))b.onclick=()=>map.pinMode(true)
 for(const b of all('[data-close]'))b.onclick=()=>b.closest('dialog').close()
 for(const d of all('dialog'))d.addEventListener('click',e=>{
    if(e.target!==d)return
    const r=d.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
 by('copy').onclick=async()=>{
    const here=new URL(location.href)
    here.searchParams.set('at',map.centre());here.hash=''
    history.replaceState(null,'',here)
    try{await navigator.clipboard.writeText(here.href);warn('Map view copied.')}
    catch{warn('Copy the district link from the address bar.')}
 }
 factsPage(city,data)
 crossings(document,city.towns,data.gaps,game.href,({bridge,middle,label})=>{
    by('info').close()
    setLayer(bridge.kind?'paths':'streets')
    map.focus(middle,Math.max(.5,Math.min(2,230/bridge.length)),label)
    by('city').focus({preventScroll:true})
    by('city').scrollIntoView({block:'center'})
 })
 by('method').onclick=by('help').onclick=()=>{
   by('info').showModal()
   by('info').scrollTop=0
 }
 by('info').addEventListener('close',()=>{
   if(location.hash==='#crossings')history.replaceState(null,'',location.pathname+location.search)
 })
 select(area.id,params.has('area')?'route':undefined)
 if(isStudy()){
    evidence.value=choice(params.get('evidence'),['front','roof','missing'],'')
    if(!requested&&evidence.value)plot=matches()[0]
    setLayer('blocks',requested?'plot':'study')
 }
 map.restore(params.get('at'))
 reportReview(city,data.version,game.href,(pin,label)=>{
    if(!pin){travel();return}
    setLayer('streets')
    map.focus(pin,1.75,label)
    by('city').focus({preventScroll:true})
    by('city').scrollIntoView({block:'center'})
 })
 if(location.hash==='#crossings'&&!by('crossings').hidden){
   by('info').showModal()
   by('span').focus({preventScroll:true})
   by('crossings').scrollIntoView({block:'start'})
 }
 if(!isStudy()&&['#notes','#frame1','#frame2'].includes(location.hash))document.querySelector(location.hash).scrollIntoView()
}
start().catch(error=>{
 console.error(error)
 by('status').hidden=false
 by('status').textContent='The map could not open. Please reload the public page in a current browser. For a local copy, use an HTTP server.'
})

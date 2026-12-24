import {pinLink} from './city/reports.js'

const by=id=>document.getElementById(id)
const text=(id,m)=>by(id).textContent=m
const names={river:'Corniche du Sebou',coast:'Mehdia Plage',station:'Gare de Kénitra'}
const number=n=>n.toLocaleString('en-GB')
function time(seconds) {
  const fields=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60]
  return fields.map(n=>String(n).padStart(2,'0')).join(':')
}
const svg=(tag,attrs)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)))
  return el
}
function row(id,name,cols){
  const tr=document.createElement('tr')
  const th=document.createElement('th')
  th.scope='row'
  th.textContent=name
  tr.append(th)
  for(const v of cols){
    const td=document.createElement('td')
    td.textContent=v
    tr.append(td)
  }
  by(id).append(tr)
  return th
}
function diagram(markers,points){
  const c=Math.cos(markers.rotation),s=Math.sin(markers.rotation)
  const rotate=({x,z})=>[x*c+z*s,-x*s+z*c]
  const data=points.map(rotate)
  const low=[0,1].map(i=>Math.min(...data.map(p=>p[i])))
  const span=[0,1].map(i=>Math.max(...data.map(p=>p[i]))-low[i])
  const scale=Math.min(400/Math.max(1,span[0]),130/Math.max(1,span[1]))
  const at=pos=>rotate(pos).map((n,i)=>Math.round(((n-low[i]-span[i]/2)*scale+[225,110][i])*10)/10)
  const path=rows=>'M'+rows.map(r=>at(r).join(' ')).join(' L')
  const stops=[['station','Station',0,27],['river','Sebou',-17,-16],['beach','Mehdia',0,26]]
  for(const [key,name,dx,dy]of stops){
    const [x,z]=markers[key]
    const [cx,cy]=at({x,z})
    by('stops').append(svg('circle',{cx,cy,r:3.5}))
    const label=svg('text',{x:cx+dx,y:cy+dy,'text-anchor':cx>225?'end':'start'})
    label.textContent=name
    by('stops').append(label)
  }
  return {at,path}
}
function owners(r){
  by('owners').hidden=!r.ownership
  if(!r.ownership)return
  const {groups,totals,animated}=r.ownership
  const label={customers:'Café customers',vendors:'Vendors',locals:'Neighbours',travellers:'Travellers',
    pavement:'Pedestrians',fleet:'Drivers and riders',other:'Other objects',total:'All groups'}
  const place=names[r.goal]
  text('owner-title',place+' · Trip '+r.trip)
  text('long-reuse',r.trip===1?
    'This is the first arrival at '+place+'. Select a later trip to compare the characters.':
    'We found '+totals.again+' of the '+totals.rigs+' character models in the city at both this stop and the previous visit to '+place+'.')
  text('long-linked',totals.lit+' of '+animated+' live animation textures and '+number(totals.geometries)+' of the '+
    number(r.geometries)+' geometries counted by the renderer were still attached to these objects. Since the last stop we found '+
    totals.firstDraw+' animation textures on characters that had never had one at an earlier stop.')
  by('owner-counts').replaceChildren()
  for(const [name,v] of Object.entries({...groups,total:totals})){
    row('owner-counts',label[name],[v.rigs,r.trip===1?'—':v.again,v.lit,v.geometries].map(n=>typeof n==='number'?number(n):n))
  }
}
function longDrive(d){
  const labels=Array.from(document.querySelectorAll('[data-leg]'))
  const hour=r=>'Day '+(1+Math.floor(r.minute/1440))+' · '+time(r.minute*60%86400).slice(0,5)
  const hash=i=>'#long-'+(i+1)
  const summary=(d.steps/d.fps/3600).toFixed(2)
  by('round').max=d.trips
  text('long-returns',d.trips+' returns')
  text('long-total','All '+d.stops.length+' stops ↗')
  text('long-distance','On an earlier run a van clipped the car. After the braking change, a fresh session covered '+d.km.toFixed(2)+
    ' km over '+summary+' hours of simulated driving, with '+d.contacts+' collisions. All '+number(d.checks)+' ground checks found loaded terrain.')
  const highest=Math.max(...d.stops.map(s=>s.peakRSS))
  let current
  function show(i,change){
    if(!d.stops[i])return
    const r=d.stops[i]
    const goal=names[r.goal]
    if(!current||current.goal!==r.goal){
      const trips=d.stops.filter(t=>t.goal===r.goal)
      by('long-arrivals').replaceChildren()
      for(const stop of trips){
        const th=row('long-arrivals','',[hour(stop),number(stop.streets),number(stop.active),number(stop.buffers),number(stop.heap),number(stop.rss)])
        const index=d.stops.indexOf(stop)
        const link=document.createElement('a')
        link.href=hash(index)
        link.textContent='Trip '+stop.trip
        link.onclick=e=>{
          e.preventDefault()
          show(index,true)
          by('long-image').scrollIntoView({block:'center'})
        }
        th.parentElement.dataset.trip=String(stop.trip)
        th.append(link)
      }
      text('long-title',d.trips+' visits to '+goal+'. Select a trip to see its arrival.')
      const first=trips[0],last=trips.at(-1)
      const recent=trips.slice(-10)
      const span=key=>{
        const values=recent.map(stop=>stop[key])
        const lo=Math.min(...values),hi=Math.max(...values)
        return lo===hi?number(lo):number(lo)+'–'+number(hi)
      }
      text('long-delta','At '+goal+' the JavaScript heap went from '+number(first.heap)+' to '+number(last.heap)+
        ' MiB. The source arrays for live graphics buffers went from '+(first.bytes/1048576).toFixed(1)+' to '+
        (last.bytes/1048576).toFixed(1)+' MiB. Over the last ten visits, the heap measured '+span('heap')+' MiB and the count of live buffers created during play was '+
        span('active')+'. The highest sampled process memory anywhere on the route was '+number(highest)+' MiB.')
      for(const button of labels)button.setAttribute('aria-pressed',String(button.dataset.leg===r.goal))
    }
    current=r
    by('round').value=r.trip
    text('leg-no',r.trip+' / '+d.trips)
    by('long-image').src='coast/'+r.file
    by('long-image').alt=goal+' on trip '+r.trip+', '+hour(r)
    text('long-caption',goal+' · '+hour(r))
    by('long-link').href=hash(i)
    text('long-note',r.km.toFixed(2)+' km in '+time(r.time)+' of driving. '+r.kmh+' km/h peak on this leg. '+number(r.heap)+
       ' MiB on the JavaScript heap, '+number(r.rss)+' MiB in the process.')
    owners(r)
    text('long-pools','The game had made room for '+r.cars+' traffic vehicles, '+r.travellers+' travellers, '+r.pavement+
       ' pedestrians, '+r.locals+' neighbours, '+r.customers+' café customers and '+r.vendors+' vendors. Some were waiting for reuse.')
    for(const tr of by('long-arrivals').children)tr.dataset.active=String(+tr.dataset.trip===r.trip)
    if(change)history.replaceState(null,'',hash(i))
  }
  const jump=()=>{
    const index=Number(/^#long-(\d+)$/.exec(location.hash)?.[1])-1
    const selected=!!d.stops[index]
    if(!current||selected||location.hash==='#extended')show(selected?index:d.stops.length-1,false)
    if(selected||location.hash==='#extended')by('extended').scrollIntoView()
  }
  for(const b of labels)b.onclick=()=>show(d.stops.findIndex(r=>r.goal===b.dataset.leg&&r.trip===current.trip),true)
  by('round').oninput=e=>show(d.stops.findIndex(r=>r.goal===current.goal&&r.trip===+e.target.value),true)
  by('extended').hidden=false
  window.addEventListener('hashchange',jump)
  jump()
}
export function mount(data,fixed,extended){
  const {version,sampling,legs,markers,ground}=data
  const samples=sampling.records
  const {at,path}=diagram(markers,samples)
  const game=new URL('../../play-'+version+'.html',location.href).href
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  const section=(trip,goal)=>legs.find(l=>l.goal===goal&&l.trip===trip)
  const segment=l=>samples.slice(l.first,l.last+1)
  const current=()=>section(+by('trip').value,by('goal').value)
  let index=-1
  by('seek').max=samples.length-1
  function show(n,match='',update=true){
    if(!Number.isInteger(n)||n<0||n>=samples.length)n=0
    const sample=samples[n]
    const leg=section(sample.trip,sample.goal)
    if(index<0||samples[index].trip!==sample.trip){
      by('outline').setAttribute('d',path(samples.filter(r=>r.trip===sample.trip)))
    }
    if(index<0||samples[index].trip!==sample.trip||samples[index].goal!==sample.goal){
      by('leg').setAttribute('d',path(segment(leg)))
    }
    index=n
    by('trip').value=sample.trip
    by('goal').value=sample.goal
    by('seek').value=n
    by('back').disabled=n===0
    by('next').disabled=n===samples.length-1
    const position=at(sample)
    by('car').setAttribute('cx',position[0])
    by('car').setAttribute('cy',position[1])
    const label='Trip '+sample.trip+(sample.stop?' · At ':' · To ')+names[sample.goal]
    const clock=time(sample.clock)
    const image=by('view')
    by('unavailable').hidden=true
    image.hidden=false
    image.alt=label+' · '+clock+' · '+sample.speed+' km/h'
    image.src=by('open').href='coast/'+sample.file
    text('label',label+' · '+(n+1)+' / '+samples.length)
    text('clock',clock)
    text('speed',sample.speed+' km/h')
    text('tiles',sample.tiles+' / '+sample.pending)
    text('geometry',number(sample.geometries))
    text('textures',number(sample.textures))
    text('heap',number(sample.heap)+' MiB')
    text('rss',number(sample.rss)+' MiB')
    text('matchText',match)
    by('pin').href=pinLink(game,version,sample)
    by('link').href='#sample-'+(index+1)
    by('seek').setAttribute('aria-valuetext',label+' at '+clock)
    if(update&&location.hash!==by('link').hash)history.replaceState(null,'',by('link').hash)
  }
  const jump=key=>show(current()[key])
  const byValue=score=>{
    const block=current()
    const rows=segment(block)
    const top=rows.reduce((a,b)=>score(b)>score(a)?b:a)
    show(block.first+rows.indexOf(top))
  }
  by('view').onerror=()=>{
    by('view').hidden=true
    by('unavailable').hidden=false
  }
  by('seek').oninput=e=>show(+e.currentTarget.value)
  by('next').onclick=()=>show(index+1)
  by('back').onclick=()=>show(index-1)
  by('trip').onchange=by('goal').onchange=()=>jump('first')
  by('begin').onclick=()=>jump('first')
  by('end').onclick=()=>jump('last')
  by('fast').onclick=()=>byValue(r=>r.speed)
  by('queue').onclick=()=>byValue(r=>r.textures)
  by('match').onclick=()=>{
    const old=samples[index]
    const other=section(old.trip%3+1,old.goal)
    const rows=segment(other)
    const closest=rows.reduce((a,b)=>distance(old,a)<=distance(old,b)?a:b)
    const gap=distance(old,closest)
    show(other.first+rows.indexOf(closest),'Nearest sample on this leg, '+gap.toFixed(1)+' m from the previous position. The heading and light can differ.')
  }
  const relocate=()=>{
    const sample=/^#sample-(\d+)$/.exec(location.hash)
    if(sample||index<0)show(Number(sample?.[1])-1,'',false)
    if(['#savings','#allocations'].includes(location.hash)){
      const target=by(location.hash.slice(1))
      if(!target.hidden)target.scrollIntoView()
    }
  }
  window.addEventListener('hashchange',relocate)
  text('distance','The car travelled '+(data.coast/1000).toFixed(2)+' km in '+number(data.steps)+' driving frames with '+data.contacts+
    ' collisions. The '+number(samples.length)+' pictures are the sampled frames, including nine arrivals.')
  text('contact',number(ground.tileChecks)+' checks covered a 192 m square at nine points per step. Each point had loaded ground. The camera’s smallest measured clearance above the terrain was '+ground.closest.gap.toFixed(2)+' m.')
  for(const leg of legs) {
    const r=samples[leg.last]
    row('arrivals',r.trip+' · '+names[r.goal],[leg.km.toFixed(2)+' km',leg.kmh+' km/h',leg.maxPending,
      r.geometries,r.textures,number(r.heap)+' MiB',number(r.rss)+' MiB'])
  }
  function stopRow(id,leg,values){
    const label=leg.trip+' · '+names[leg.goal]
    const link=document.createElement('a')
    link.textContent=label
    link.href='#sample-'+(leg.last+1)
    link.onclick=()=>{
      show(leg.last)
      by('player').scrollIntoView()
    }
    row(id,label,values).replaceChildren(link)
  }
  if(data.savings){
    const {outfits,stops,frames,maxGap,mean}=data.savings
    const mib=bytes=>(bytes/1048576).toFixed(1)
    const [old,now]=outfits
    text('resident-copy','Residents now share data for matching clothes while keeping their own skeletons. For '+now.people+
      ' people, '+number(old.unique)+' distinct arrays became '+number(now.unique)+', taking '+mib(now.size)+
      ' MiB instead of '+mib(old.size)+' MiB. All model signatures matched. The road test below also includes changes to vehicle and shadow rendering.')
    for(const [i,leg] of legs.entries()){
      const {before,after}=stops[i]
      const change=(k,format=number)=>format(before[k])+' → '+format(after[k])
      stopRow('saved-buffers',leg,[change('buffers'),change('bytes',mib),change('textures'),change('heap')])
    }
    const {before,after}=stops.at(-1)
    const reduction=(1-after.buffers/before.buffers)*100
    text('returns-change','At the third return to the station the game used '+reduction.toFixed(1)+'% fewer live buffers, saving '+
      mib(before.bytes-after.bytes)+' MiB in source arrays. In the revised build the station counts went from '+
      stops.filter(e=>e.goal==='station').map(e=>number(e.after.buffers)).join(' to ')+'.')
    text('same-controls','The two runs shared the same controls and clock. Across '+number(frames)+
      ' paired frames, the largest gap between recorded car positions was '+(maxGap*100).toFixed(1)+
      ' cm. Decoded JPEGs differed by '+mean.toFixed(2)+' per colour channel on average, on a scale of 0 to 255.')
    by('savings').hidden=false
  }
  if(data.baseline){
    for(const leg of legs){
      const r=samples[leg.last]
      const fields=(key,name)=>['Buffer','Texture'].map(kind=>number(r.source[kind][key][name])).join(' / ')
      const columns=['startup','tiles','active','renderer'].map(key=>fields('alive',key))
      stopRow('origins',leg,[...columns,fields('deletes','tiles')])
    }
    const arrivals=legs.filter(l=>l.goal==='station').map(l=>samples[l.last].source.Buffer)
    const first=arrivals[0],last=arrivals.at(-1)
    const list=key=>arrivals.map(r=>number(r.alive[key])).join(', ')
    text('comparison','On the three returns to the station, live tile buffers numbered '+list('tiles')+
      '. Startup objects accounted for '+list('startup')+' live buffers. Between the first and last returns, '+
      number(last.first.startup-first.first.startup)+' startup attributes reached the renderer for the first time.')
    by('allocations').hidden=false
  }
  for(const {round,station:s} of fixed.passes){
    row('returns','Trip '+round,[s.geometries,s.textures,s.Buffer,s.retiredReachable,
      number(s.heapUsed)+' MiB',number(s.rss)+' MiB'])
  }
  by('player').hidden=false
  by('pending').hidden=true
  relocate()
  if(extended)longDrive(extended)
}
async function load(id){
  const response=await fetch('data/'+id+'.json')
  if(!response.ok)throw Error('Missing report')
  return response.json()
}
Promise.all([load('stream'),load('lifetime')]).then(async([drive,frozen])=>mount(drive,frozen,drive.extended?await load('long-route'):null)).catch(()=>{
  text('pending','The route measurements could not be loaded. Reload this page to try again.')
})

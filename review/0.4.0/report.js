const section = document.querySelector('#conditions')
const stops = section.querySelector('.stops')
const places = [...stops.querySelectorAll('button')]
const views = [...section.querySelectorAll('.weather figure')]

for (const place of places) {
  place.addEventListener('click', () => {
    for (const option of places) option.setAttribute('aria-pressed', String(place === option))
    for (const [i, view] of views.entries()) {
      const image = view.querySelector('img')
      const file = 'media/low-' + i + '-' + place.dataset.place + '.webp'
      image.alt = place.textContent + ' · ' + view.querySelector('figcaption').textContent
      image.src = view.querySelector('a').href = file
    }
  })
}
stops.hidden = false

const box = document.querySelector('#find')
const search = box.querySelector('#query')
const status = box.querySelector('#scope')
const expand = box.querySelector('#show')
const count = box.querySelector('#count')
const empty = document.querySelector('.no-matches')
const checks = [...document.querySelectorAll('.checks details')]

const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const contents = checks.map(check => normalize(check.textContent))

function expanded() {
  return checks.every(check => check.hidden || check.open)
}

function update() {
  expand.textContent = expanded() && !expand.disabled ? 'Collapse all' : 'Expand all'
}

function filter() {
  const terms = normalize(search.value).split(/\s+/).filter(Boolean)
  const scope = status.value
  let total = 0
  for (const [i, check] of checks.entries()) {
    check.hidden = (scope && scope !== check.dataset.status) ||
      !terms.every(term => contents[i].includes(term))
    if (!check.hidden) total++
  }
  count.textContent = total + ' of ' + checks.length + ' checks'
  empty.hidden = total !== 0
  expand.disabled = !total
  update()
}
for (const check of checks) check.addEventListener('toggle', update)
expand.onclick = () => {
  const open = !expanded()
  for (const check of checks) if (!check.hidden) check.open = open
  update()
}
search.oninput = status.onchange = filter
function followLink() {
  const target = document.getElementById(location.hash.slice(1))
  const linked = target?.closest('.checks details')
  if (!linked) return
  if (linked.hidden) {
    search.value = status.value = ''
    filter()
  }
  linked.open = true
  if(!target.hidden)target.scrollIntoView({block:'start'})
}
filter()
box.hidden = false
followLink()
window.addEventListener('hashchange', followLink)

async function replayCab(){
  const section=document.getElementById('cab')
  const response=await fetch('data/switch.json')
  if(!response.ok)return
  const {frames}=await response.json()
  const actions=Array.from(section.querySelectorAll('[data-cut]'))
  const [back,range,next,time]=section.querySelector('.cabTrack').children
  const pictures=Array.from(section.querySelectorAll('figure'))
  let cut=0
  function draw(){
    const n=+range.value
    const row=frames[cut*21+n]
    time.textContent='Frame '+row.frame
    range.setAttribute('aria-valuetext',time.textContent+' · '+(n+1)+' of 21')
    back.disabled=!n
    next.disabled=n===20
    for(const [i,key] of ['before','after'].entries()){
      const link=pictures[i].querySelector('a')
      const image=link.querySelector('img')
      const file='media/cab/'+key+'-'+row.frame+'.webp'
      image.src=link.href=file
      image.alt=(i?'Revised':'Earlier')+' · '+actions[cut].textContent+' · '+time.textContent
      const score=row[key]
      pictures[i].querySelector('span').textContent=score?' · '+(score.fraction*100).toFixed(1)+'% changed':' · First frame'
    }
  }
  back.onclick=()=>{range.stepDown();draw()}
  next.onclick=()=>{range.stepUp();draw()}
  range.oninput=draw
  for(const action of actions)action.onclick=()=>{
    cut=+action.dataset.cut
    for(const b of actions)b.setAttribute('aria-pressed',String(b===action))
    range.value=String(cut?2:15)
    draw()
  }
  draw()
  document.getElementById('cabTools').hidden=false
}
replayCab().catch(()=>{document.getElementById('cabTools').hidden=true})

async function replayMerge(){
  const response=await fetch('data/merge.json')
  if(!response.ok)return
  const {runs}=await response.json()
  const panel=document.getElementById('merge')
  const select=panel.querySelector('select')
  const slider=panel.querySelector('input')
  const clock=panel.querySelector('output')
  const text=panel.querySelector('#mergeReadout')
  const plots=Array.from(panel.querySelectorAll('figure'))
  let run
  const speed=mps=>Math.round(mps*3.6)+' km/h'
  const round=value=>value.toFixed(2)
  function drawPlot(figure,track,s,mid,now){
    const svg=figure.querySelector('svg')
    const left=mid-19
    svg.setAttribute('viewBox',[left,-2,38,11].join(' '))
    svg.replaceChildren()
    function shape(name,attrs){
      const el=document.createElementNS('http://www.w3.org/2000/svg',name)
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
      svg.append(el)
      return el
    }
    for(let d=Math.ceil(left/5)*5;d<left+38;d+=5){
      shape('path',{d:'M'+d+' -2V9',stroke:'#34616b','stroke-width':.06})
    }
    for(const [index,dims,color] of [[5,run.peer,'#86d5ef'],[1,run.body,'#ffb461']]){
      const trail=track.samples.filter(p=>p[0]<=s[0]&&p[0]>=s[0]-2)
      shape('polyline',{points:trail.map(p=>[-p[index],-p[index+1]].join(',')).join(' '),
        stroke:color,'stroke-width':.13,'stroke-dasharray':'.55 .25',fill:'none'})
      const [w,l]=dims
      const angle=(s[index+2]-1.5*Math.PI)*180/Math.PI
      const transform='translate('+(-s[index])+' '+(-s[index+1])+') rotate('+angle+')'
      shape('rect',{transform,x:-l/2,y:-w/2,width:l,height:w,rx:.14,
        stroke:color,'stroke-width':.12,fill:color,'fill-opacity':.64})
      shape('rect',{transform,x:l*.18,y:-w*.36,width:l*.16,height:w*.72,fill:'#112830',rx:.09})
    }
    const impact=track.contact&&now>=track.duration
    const overlaps=track.overlap&&now>=track.overlap
    const mark=impact?'Impact at '+round(track.duration)+' s':overlaps?'Overlap at '+round(track.overlap)+' s':
      now>=track.braking?'Braked at '+round(track.braking)+' s':'Approaching'
    figure.querySelector('figcaption').textContent=mark+' · '+speed(s[4])
  }
  function draw(){
    const time=Number(slider.value)*.05
    const tracks=[run.before,run.after]
    const current=tracks.map(track=>track.samples.findLast(p=>p[0]<=time+1e-6))
    const positions=current.flatMap(p=>[-p[1],-p[5]])
    const center=(Math.max(...positions)+Math.min(...positions))/2
    for(const [i,fig] of plots.entries())drawPlot(fig,tracks[i],current[i],center,time)
    clock.textContent=round(time)+' s'
    slider.setAttribute('aria-valuetext',round(time)+' seconds')
    const advance=run.after.x-run.before.x
    text.textContent='The revised guide started slowing '+advance.toFixed(1)+' m earlier. '+
      'The orange car reached 145 m in '+round(run.after.duration)+' s without contact. '+
      (run.before.contact?'The first run ended on impact.':'The first run registered an overlap without an impact.')
  }
  function jumpTo(t){
    slider.value=String(Math.round(t*20))
    draw()
  }
  panel.querySelector('#brakePoint').onclick=()=>jumpTo(run.after.braking)
  function showMerge(){
    jumpTo(run.before.contact?Math.floor(run.before.duration*20)/20:Math.ceil(run.before.overlap*20)/20)
  }
  panel.querySelector('#meetPoint').onclick=showMerge
  slider.oninput=draw
  select.onchange=()=>{
    run=runs.find(r=>r.kind===select.value)
    showMerge()
  }
  select.onchange()
  panel.hidden=false
}
replayMerge().catch(()=>{document.getElementById('merge').hidden=true})

async function replayParking(){
  const reply=await fetch('data/parking.json')
  if(!reply.ok)return
  const {replay:r}=await reply.json()
  const root=document.getElementById('riverPass')
  const [original,current]=root.querySelectorAll('figure')
  const step=root.querySelector('input')
  const clock=root.querySelector('output')
  const along=r.samples.findIndex(sample=>sample[3]>=r.van[0])
  function plot(figure,car,peer,trail){
    const svg=figure.querySelector('svg')
    const left=car[0]-8
    svg.setAttribute('viewBox',[left,-7.4,18,11].join(' '))
    svg.replaceChildren()
    function shape(tag,attrs){
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
      svg.append(node)
    }
    const line=d=>shape('path',{d,stroke:'#335864','stroke-width':.04})
    for(let x=2*Math.ceil(left/2);x<=left+18;x+=2)line('M'+x+' -7.4v11')
    for(let y=-6;y<4;y+=2)line('M'+left+' '+y+'h18')
    const vehicle=([x,y,deg,l,w],colour)=>{
      const transform='translate('+x+' '+y+') rotate('+deg+')'
      shape('rect',{transform,x:-l/2,y:-w/2,width:l,height:w,fill:colour,'fill-opacity':.68,
        stroke:colour,'stroke-width':.08})
      shape('rect',{transform,x:.21*l,y:-.34*w,width:.13*l,height:.68*w,rx:.1,fill:'#19363f'})
    }
    if(trail)for(const [i,stroke] of [[0,'#ffb461'],[3,'#86d5ef']]){
      shape('polyline',{points:trail.map(p=>p[i]+','+p[i+1]).join(' '),stroke,fill:'none',
        'stroke-width':.1,'stroke-dasharray':'.38 .14'})
    }
    vehicle(r.van,'#eff0e8')
    vehicle(car,'#ffb461')
    vehicle(peer,'#86d5ef')
    if(!trail)shape('circle',{cx:-r.car[3]/2,cy:.2,r:.97,stroke:'#ff7662',fill:'none','stroke-width':.14})
  }
  plot(original,r.car,r.peer)
  original.querySelector('figcaption').textContent=Math.round(r.penetration*100)+' cm of overlap at the rear bumper'
  root.querySelector('#riverResult').textContent='The hatchback kept at least '+Math.floor(r.tightest*100)+
    ' cm from both cars at the 20 samples per second. The player then drove '+r.progress.toFixed(1)+' m without contact.'
  const draw=()=>{
    const n=Number(step.value),p=r.samples[n]
    const car=[...p.slice(0,3),...r.car.slice(3)]
    const peer=[...p.slice(3,6),...r.peer.slice(3)]
    plot(current,car,peer,r.samples.slice(Math.max(0,n-42),n+1))
    const caption=n>=r.board?'Gold car · '+car[0].toFixed(1)+' m forward':
      peer[0]-peer[3]/2>=car[0]+10?'Hatchback clear · player on foot':
      n<along?'Passing the van':'Beside the van'
    current.querySelector('figcaption').textContent=caption
    clock.textContent=(n/r.hz).toFixed(2)+' s'
    step.setAttribute('aria-valuetext',(n/r.hz).toFixed(2)+' seconds. '+caption)
  }
  for(const [id,n] of [['riverStart',0],['riverAlong',along],['riverBoard',r.board],['riverEnd',r.samples.length-1]]){
    root.querySelector('#'+id).onclick=()=>{step.value=String(n);draw()}
  }
  step.max=String(r.samples.length-1)
  step.oninput=draw
  root.querySelector('#riverAlong').click()
  root.hidden=false
}
replayParking().catch(()=>{document.getElementById('riverPass').hidden=true})


async function replayDiouri(){
  const response=await fetch('data/diouri-pass.json')
  if(!response.ok)return
  const {before,after,parked,dimensions,drives,hits,blocked}=await response.json()
  const panel=document.getElementById('diouriReplay')
  const plots=panel.querySelectorAll('figure')
  const input=panel.querySelector('input')
  const time=panel.querySelector('output')
  const kmh=speed=>Math.round(speed*3.6)
  // Rotate the road so that the two lanes read horizontally. Both
  // plots keep the same scale and centre on the same piece of road.
  const angle=.00436111663
  const c=Math.cos(angle),s=Math.sin(angle)
  const position=(x,z)=>[(z+305)*c-(x-126.5)*s,-(x-126.5)*c-(z+305)*s]
  function show(figure,run,n){
    const svg=figure.querySelector('svg')
    svg.setAttribute('viewBox','-36 -10 72 20')
    svg.replaceChildren()
    function shape(tag,props){
      const child=document.createElementNS('http://www.w3.org/2000/svg',tag)
      for(const [key,value] of Object.entries(props))child.setAttribute(key,value)
      svg.append(child)
      return child
    }
    shape('rect',{x:-36,y:-5,width:72,height:10,fill:'#30505b'})
    shape('path',{d:'M-36 0h72',stroke:'#9db1b2','stroke-width':.12,'stroke-dasharray':'3 2'})
    function label(x,y,t){
      shape('text',{x,y,fill:'#e0ebdc','font-size':2.1,'font-family':'sans-serif'}).textContent=t
    }
    label(-34,-6.5,'← Sebou')
    label(24,8.5,'Gare →')
    function car(x,z,yaw,[w,l],fill){
      const [u,v]=position(x,z)
      const transform='translate('+u+' '+v+') rotate('+((yaw-angle)*180/Math.PI+180)+')'
      shape('rect',{transform,x:-l/2,y:-w/2,width:l,height:w,rx:.23,fill,stroke:'#132e35','stroke-width':.11})
      shape('rect',{transform,x:l*.14,y:-w*.35,width:l*.15,height:w*.7,rx:.09,fill:'#19363f'})
    }
    const row=run.record[n]
    for(const [j,stroke] of [[1,'#ffb461'],[5,'#86d5ef']]){
      const points=run.record.slice(0,n+1).map(p=>position(p[j],p[j+1]).join(',')).join(' ')
      shape('polyline',{points,fill:'none',stroke,'stroke-width':.24,'stroke-dasharray':'.52 .39'})
    }
    car(parked.x,parked.z,parked.yaw,[parked.width,parked.length],'#f97e71')
    car(row[9],row[10],row[11],dimensions.lead,'#edf5f0')
    car(row[1],row[2],row[3],dimensions.driver,'#ffb461')
    car(row[5],row[6],row[7],dimensions.oncoming,'#86d5ef')
    const caption='Gold '+kmh(row[4])+' km/h · Blue '+kmh(row[8])+' km/h'
    figure.querySelector('figcaption').textContent=caption
    return caption
  }
  const between=p=>Math.hypot(p[1]-p[5],p[2]-p[6])
  const nearest=after.record.reduce((n,p,i)=>between(p)<between(after.record[n])?i:n,0)
  function draw(){
    const n=Number(input.value)
    const left=show(plots[0],before,n)
    const right=show(plots[1],after,n)
    const seconds=after.record[n][0].toFixed(1)
    time.textContent=seconds+' s'
    input.setAttribute('aria-valuetext',seconds+' seconds. Before, '+left+'. Now, '+right+'.')
  }
  for(const [id,index] of [['meetApproach',input.min],['meetPass',nearest],['meetClear',input.max]]){
    document.getElementById(id).onclick=()=>{input.value=String(index);draw()}
  }
  input.oninput=draw
  document.getElementById('meetResult').textContent=drives+' simulated approaches, '+hits+
    ' contacts and '+blocked+' blocked returns. We changed the timing of the pass and ran five vehicle types on wet and dry roads.'
  document.getElementById('meetPass').click()
  panel.hidden=false
}
replayDiouri().catch(()=>{document.getElementById('diouriReplay').hidden=true})

async function throughTown(){
  const response=await fetch('data/cross-town.json')
  if(!response.ok)return
  const {streets,pictures,track,metres,frames,fps}=await response.json()
  const text={
    pavement:['Leave the car','Face down Avenue Al Qadissia. Keep the station plaza on your right and walk to the blue stop.'],
    stop:['Find the 07 sign','Use Tab → Transit. Choose Diouri and hold Shift while you wait. Payment happens as you board.'],
    'door-63':['Get into the taxi','The rear door swings out with its window. The taxi stays still until the passenger is inside.'],
    taxi:['Check the fare','The first fare is 9 DH. The destination appears beside the taxi name.'],
    rearSeat:['Look past the driver','Press C to look between the front seats. Drag to look out of the side window.'],
    windshield:['Ride along Al Qadissia','Press C again for the outside view. Hold Shift to speed up the ride. You get out automatically at Diouri.'],
    diouri:['Change at Diouri','When the red taxi leaves, stay at the stop. Press E for Bus 07. The fare comes out as you board.'],
    request:['Request Sebou','Once the bus moves, press E for the next stop. Press C to look down the aisle. Look for the red STOP light next to Sebou.'],
    river:['Step off at the river','Leave the bus and turn towards the water. The bicycles are on the pavement near the stop.'],
    bike:['Find the yellow bicycle','Look beside the bench. Stand next to the bike and press E.'],
    pedal:['Start riding','Turn back towards the crossing. Ride along the kerb for about 30 metres.'],
    parked:['Brake at the crossing','Hold Space to stop and press E to get off the bike. Look both ways before crossing.'],
    findCar:['Find the gold car','Cross the street and follow the pavement towards the gold car. You can leave it here and walk along the bank.'],
    drive:['Take the wheel','Use F beside the car and W to pull away. A witness reported this car as it left the kerb.']
  }
  const get=id=>document.getElementById('through'+id)
  const picker=get('Select'),before=get('Back'),next=get('Next'),map=get('Map')
  const line=path=>path.map(([x,z])=>x+','+z).join(' ')
  function add(tag,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v))
    map.append(node)
    return node
  }
  for(const [area,fill] of [[streets.water,'#346f8f'],[streets.parks,'#225747']]){
    for(const path of area)add('polygon',{points:line(path),fill})
  }
  add('polygon',{points:line(streets.plaza),fill:'#2a4345'})
  for(const block of streets.lots)add('polygon',{points:line(block),fill:'#34535d',stroke:'#17383f','stroke-width':.75})
  add('polygon',{points:line(streets.station),fill:'#78573f',stroke:'#ffca80','stroke-width':1.6})
  for(const [width,path] of streets.roads){
    const large=width>=9
    add('polyline',{points:line(path),fill:'none',stroke:large?'#749393':'#506e71',
      'stroke-width':width*.86,'stroke-linejoin':'round','stroke-linecap':'round'})
  }
  for(const path of streets.rail)add('polyline',{points:line(path),fill:'none',stroke:'#b6abb4','stroke-dasharray':'3 2'})
  const base={fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}
  add('polyline',{...base,points:line(track),stroke:'#d3ece0','stroke-width':1.15,'stroke-dasharray':'2 2'})
  const drawn=add('polyline',{...base,stroke:'#ffc379','stroke-width':2})
  const dot=add('circle',{r:3.8,fill:'#ffc379',stroke:'#14262e','stroke-width':1.6})
  for(const [i,p]of pictures.entries()){
    const option=document.createElement('option')
    option.value=String(i)
    option.textContent=String(i+1).padStart(2,'0')+'  '+text[p.name][0]
    picker.append(option)
  }
  // Hold the map still at each transfer. The same dot can then be seen
  // moving from the pavement onto the bus and back to the kerb.
  const labels=add('g',{'font-family':'system-ui,sans-serif','font-weight':650,fill:'#fff8e5',
    'paint-order':'stroke',stroke:'#17383f','stroke-linejoin':'round','text-anchor':'middle'})
  function fit(){
    const i=+picker.value
    const [cx,cz,base,names]=i<6?[-20,45,251,[
      [-26,127,'Gare de Kénitra'],[-20,-16,'Al Qadissia'],[-32,31,'07 · Gare']
    ]]:i<8?[129,-508,172,[
      [126,-554,'Diouri'],[164,-521,'Bus 07'],[101,-484,'Omar Al Moktar']
    ]]:[85,-1562,144,[
      [88,-1604,'Sebou'],[107,-1578,'Bike'],[56,-1527,'Gold car']
    ]]
    const w=map.clientWidth||310,h=map.clientHeight||300
    const scale=base/Math.min(w,h)
    const width=w*scale,height=h*scale
    map.setAttribute('viewBox',[cx-width/2,cz-height/2,width,height].join(' '))
    dot.setAttribute('r',6.3*scale)
    dot.setAttribute('stroke-width',2.5*scale)
    drawn.setAttribute('stroke-width',3.3*scale)
    labels.setAttribute('font-size',Math.min(14*scale,base*.061))
    labels.setAttribute('stroke-width',3*scale)
    labels.replaceChildren()
    for(const [x,y,title]of names){
      const t=document.createElementNS('http://www.w3.org/2000/svg','text')
      t.setAttribute('x',x)
      t.setAttribute('y',y)
      t.textContent=title
      labels.append(t)
    }
  }
  function show(i){
    const {x,z,frame,metres:distance,name,location,cash,image}=pictures[i]
    const [title,note]=text[name]
    picker.value=String(i)
    before.disabled=!i
    next.disabled=i===pictures.length-1
    get('Photo').src=get('Zoom').href='media/'+image
    get('Photo').alt=title+' on '+location
    get('Reading').textContent=location+'   ·   '+Math.round(distance)+' m   ·   '+cash+' DH left'
    get('Note').textContent=note
    map.setAttribute('aria-label',title+' on '+location+'. Gold marks the part of the journey already completed.')
    fit()
    drawn.setAttribute('points',line(track.filter(p=>p[2]<=frame)))
    dot.setAttribute('cx',x)
    dot.setAttribute('cy',z)
  }
  picker.onchange=()=>show(+picker.value)
  before.onclick=()=>show(+picker.value-1)
  next.onclick=()=>show(+picker.value+1)
  get('Method').textContent=(metres/1000).toFixed(2)+' km in one session. The gold line follows the player. The dotted line shows the route ahead. Recorded '+frames.toLocaleString('en')+' positions at '+fps+' updates per second with Shift to shorten waits and rides. The pictures are selected WebGL frames.'
  show(0)
  get('Guide').hidden=false
  if(window.ResizeObserver)new ResizeObserver(fit).observe(map)
}
throughTown().catch(()=>{document.getElementById('throughGuide').hidden=true})

async function departure(){
 const response=await fetch('data/rail.json')
 if(!response.ok)return
 const {pictures,switches}=await response.json()
 const el=id=>document.getElementById('rail'+id)
 const slider=el('Frame')
 const last=pictures.length-1
 slider.max=String(last)
 function show(i){
   slider.value=String(i)
   const {sec,kmh,past,present,before,height}=pictures[i]
   el('Clock').textContent=sec+' s · '+kmh.toFixed(1)+' km/h'
   slider.setAttribute('aria-valuetext',el('Clock').textContent)
   for(const [role,frame,h,label] of [['Old',past,before,'Earlier'],['New',present,height,'Current']]){
      el(role).src=el(role+'Link').href='media/'+frame
      el(role).alt=label+' outside view of the train '+sec+' seconds after boarding'
      el(role+'Note').textContent=label+' · '+h.toFixed(2)+' m above the track'
   }
   el('Note').textContent=sec<5?'The near canopy hides the carriage in the earlier view. The new view looks across the tracks.':
     sec<7?'The train is moving clear of the roof. Watch the post beside the track.':
     sec<=8?'The camera used to rise over the power mast. The new view holds its height.':
     'The earlier camera drops back towards the platform. Both pictures show the same train position.'
 }
 slider.oninput=()=>show(+slider.value)
 el('Start').onclick=()=>show(0)
 el('Post').onclick=()=>show(pictures.findIndex(p=>p.sec===8))
 el('End').onclick=()=>show(last)
 show(+slider.value)
 document.getElementById('departureStudy').hidden=false
 if(switches)trainFilm(switches,el)
}
departure().catch(()=>{document.getElementById('departureStudy').hidden=true})
function trainFilm({stills,fps,changes,samples},el){
 const movie=el('Movie'),slider=el('Tick')
 const last=samples.length-1
 const clamp=n=>Math.max(0,Math.min(last,n))
 slider.max=String(last)
 function show(n){
   const key=changes.findIndex(c=>n<c.first+c.count)
   const [range,speed]=samples[n]
   const step=n?samples[n].slice(2,5).map((v,i)=>v-samples[n-1][2+i]):[]
   const caption='Frame '+n+' of '+last+' · C '+(key+1)
   el('Time').textContent=caption
   el('Metrics').textContent=speed.toFixed(1)+' km/h · range '+range+'/255'+(n?' · step '+Math.hypot(...step).toFixed(2)+' m':'')
   slider.value=String(n)
   slider.setAttribute('aria-valuetext',caption)
   el('Prev').disabled=!n
   el('Next').disabled=n===last
   for(const [i,b] of Array.from(el('Cuts').children).entries())b.setAttribute('aria-pressed',String(i===key))
 }
 function seek(n){
   movie.pause()
   const i=clamp(n)
   show(i)
   // Aim inside a frame to avoid rounding onto its predecessor.
   const select=()=>{movie.currentTime=(+slider.value+.42)/fps}
   if(movie.readyState>=1)select()
   else if(!movie.onloadedmetadata){
     movie.onloadedmetadata=()=>{movie.onloadedmetadata=null;select()}
     movie.preload='auto'
     movie.load()
   }
 }
 for(const [i,{first}] of changes.entries()){
   const b=document.createElement('button')
   b.textContent='C '+(i+1)
   b.onclick=()=>seek(first)
   el('Cuts').append(b)
 }
 for(const {image,frame} of stills){
   const a=document.createElement('a'),im=document.createElement('img')
   a.href=im.src='media/'+image
   im.alt='Train camera · frame '+frame
   im.width=640;im.height=360
   im.loading='lazy'
   a.append(im,String(frame))
   a.target='_blank'
   a.rel='noopener'
   el('Stills').append(a)
 }
 slider.oninput=()=>seek(+slider.value)
 el('Prev').onclick=()=>seek(+slider.value-1)
 el('Next').onclick=()=>seek(+slider.value+1)
 const sync=()=>show(clamp(Math.floor(movie.currentTime*fps+.001)))
 movie.ontimeupdate=()=>{if(!movie.seeking&&!movie.paused)sync()}
 movie.onended=()=>show(last)
 movie.onpause=()=>{if(!movie.seeking)sync()}
 movie.onseeked=()=>{if(!movie.seeking)sync()}
 if(movie.requestVideoFrameCallback){
    const next=(_,frame)=>{
       if(!movie.paused&&!movie.seeking)show(clamp(Math.round(frame.mediaTime*fps)))
       movie.requestVideoFrameCallback(next)
    }
    movie.requestVideoFrameCallback(next)
 }
 show(0)
 document.getElementById('switches').hidden=false
 if(location.hash==='#switches')followLink()
}

// A reading covers its whole interval. Use the actual timestamps for
// the horizontal axis so a slow frame and a short final sample retain
// their true durations.
async function showReadings(){
 const get=id=>document.getElementById('reading'+id)
 const box=document.getElementById('readings')
 const response=await fetch('data/timing.json')
 if(!response.ok)return
 const {runs}=await response.json()
 const scenarios={station:'Station',souk:'Souk',roof:'Stairs',home:'Apartment',football:'Football',rain:'Rain'}
 const trip=get('Trip'),metric=get('Value'),time=get('Time')
 const scenes=[]
 for(const key of ['hour720','cold720','city720','city1080']){
   const data=runs[key]
   if(!data)continue
   for(const scene of data.scenes){
     const place=key==='hour720'?'Mehdia · 1 hour':key==='cold720'?'Station · 25 Mbps':scenarios[scene.id]
     trip.add(new Option(place+' · '+data.graphics.height+'p',String(scenes.length)))
     scenes.push(scene.samples)
   }
 }
 const stamp=s=>{
   const m=Math.floor(s/60)
   return m+':'+String(Math.floor(s%60)).padStart(2,'0')
 }
 function draw(reset){
   const samples=scenes[+trip.value],key=metric.value
   const last=samples.at(-1).s
   const values=samples.map(p=>p[key])
   const lo=Math.min(...values),hi=Math.max(...values)
   const x=p=>+(800*p.s/last).toFixed(2)
   const y=v=>+(124-120*v/Math.max(.1,hi)).toFixed(2)
   const path=['M0 '+y(values[0])]
   samples.forEach((p,i)=>path.push('V'+y(values[i])+'H'+x(p)))
   get('Line').setAttribute('d',path.join(' '))
   get('Range').textContent='Scale 0–'+hi+' · lowest '+lo+' · '+samples.length+' readings in '+stamp(last)
   time.max=String(samples.length-1)
   if(reset)time.value=String(values.indexOf(hi))
   function select(){
     const i=+time.value,p=samples[i]
     const desc=stamp(p.s)+' · '+p.fps+' frames/s · '+p.peak+' ms peak · '+p.jsHeapMiB+' MiB · '+p.crowd+' people'
     get('Marker').setAttribute('d','M'+Math.min(798,x(p))+' 0V128')
     time.setAttribute('aria-valuetext',desc)
     get('Detail').textContent=desc
   }
   time.oninput=select
   select()
 }
 trip.onchange=()=>draw(true)
 metric.onchange=()=>draw(false)
 draw(true)
 box.hidden=false
}
showReadings().catch(()=>{document.getElementById('readings').hidden=true})

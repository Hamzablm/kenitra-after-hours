import {copy,languages} from './copy.js'

const by=id=>document.getElementById(id)
const one=query=>document.querySelector(query)
const options=new URLSearchParams(location.search)
const preferred=options.get('lang')??navigator.language?.split('-')[0]
let language=languages.includes(preferred)?preferred:'en'
const t=(key,values={})=>copy[key][languages.indexOf(language)].replace(/\{(\w+)\}/g,(_,name)=>values[name])
const file=by('file'),image=by('personal'),frame=by('frame'),mask=by('mask')
const scale=by('scale'),split=by('split'),note=by('note')
const draft=new Map()
let scene,current,photo,drag
let panX=0,panY=0
function link(href,text){
  const a=document.createElement('a')
  a.href=href
  a.textContent=text
  a.target='_blank'
  a.rel='noopener noreferrer'
  return a
}
function localized(){
  const rtl=language==='ar'
  document.documentElement.lang=language
  document.documentElement.dir=rtl?'rtl':'ltr'
  by('lang').value=language
  for(const element of document.querySelectorAll('[data-copy]'))element.textContent=t(element.dataset.copy)
  for(const element of document.querySelectorAll('[data-label]'))element.setAttribute('aria-label',t(element.dataset.label))
  image.alt=t('own')
  by('photo-state').textContent=''
  by('receipt').textContent=''
  by('positions').replaceChildren(...scene.cameras.map(c=>new Option(label(c)+' · '+c.street,c.id)))
}
const label=c=>c.view?t('view')+' '+c.view:t('building')+' '+String(c.no).padStart(3,'0')
const compass=c=>String(Math.round(c.bearing)%360).padStart(3,'0')+'°'
const coords=c=>c.lat.toFixed(6)+', '+c.lon.toFixed(6)
function viewLink(){
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('camera',current.id)
  url.searchParams.set('lang',language)
  return url.href
}
function draw(c){
  const canvas=by('locator')
  const ctx=canvas.getContext('2d')
  const {width:w,height:h}=canvas
  const [east,south]=c.centre
  const yaw=c.bearing*Math.PI/180
  const forward=[Math.sin(yaw),-Math.cos(yaw)]
  const span=c.door?Math.hypot(east-c.door[0],south-c.door[1]):40
  const reach=Math.max(16,span)
  const unit=h/Math.max(c.blocker?52:82,reach*(c.blocker?2.25:2.5))
  const x0=w/2-forward[0]*reach*.38*unit
  const y0=h/2-forward[1]*reach*.38*unit
  const xy=([x,y])=>[x0+(x-east)*unit,y0+(y-south)*unit]
  const clip=([x,y])=>x>-50&&x<w+50&&y>-50&&y<h+50
  function shape(points){
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i])
  }
  function dot(x,y,r,colour){
    ctx.beginPath()
    ctx.arc(x,y,r,0,2*Math.PI)
    ctx.fillStyle=colour
    ctx.fill()
  }
  ctx.fillStyle='#18363f'
  ctx.fillRect(0,0,w,h)
  ctx.lineJoin=ctx.lineCap='round'
  for(const [width,points]of scene.roads){
    const path=points.map(xy)
    if(!path.some(clip)&&path.every(([x,y],i)=>!i||Math.hypot(x-path[i-1][0],y-path[i-1][1])<45))continue
    shape(path)
    ctx.strokeStyle='#33565f'
    ctx.lineWidth=width*unit
    ctx.stroke()
    ctx.setLineDash([9,11])
    ctx.strokeStyle='#628085'
    ctx.lineWidth=1.8
    ctx.stroke()
    ctx.setLineDash([])
  }
  for(const [id,ring]of scene.blocks){
    const active=id===c.id,near=id===c.blocker?.id
    const path=ring.map(xy)
    shape(path)
    ctx.closePath()
    ctx.fillStyle=active?'#96633a':near?'#694841':'#26464e'
    ctx.strokeStyle=active?'#ffcb80':near?'#fda493':'#48656a'
    ctx.lineWidth=active||near?4:1.7
    ctx.fill()
    ctx.stroke()
    if(near){
      const {edge}=c.blocker
      shape([path[edge],path[edge+1]])
      ctx.lineWidth=11
      ctx.strokeStyle='#ff897b'
      ctx.stroke()
    }
  }
  ctx.save()
  ctx.translate(x0,y0)
  ctx.rotate(yaw)
  const length=c.blocker?c.blocker.distance*unit:Math.max(74,span*unit)
  const spread=(c.horizontal??50)*Math.PI/360
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.arc(0,0,length,-Math.PI/2-spread,-Math.PI/2+spread)
  ctx.closePath()
  ctx.fillStyle='#59e0c12f'
  ctx.fill()
  ctx.lineWidth=3
  ctx.strokeStyle='#7ce4cc'
  shape([[0,0],[0,-length]])
  ctx.stroke()
  if(c.blocker){
    ctx.lineWidth=5
    ctx.strokeStyle='#fff0c5'
    ctx.setLineDash([10,10])
    shape([[0,-length],[0,-span*unit]])
    ctx.stroke()
    ctx.setLineDash([])
    dot(0,-length,10,'#142e34')
    dot(0,-length,6,'#ff887a')
  }else{
    shape([[-13,-30],[0,-58],[13,-30],[0,-36]])
    ctx.fillStyle='#99ffe6'
    ctx.fill()
  }
  ctx.restore()
  if(c.blocker){
    ctx.save()
    ctx.translate(x0,y0)
    ctx.rotate(yaw)
    shape([[-16,18],[0,-14],[16,18],[0,12]])
    ctx.closePath()
    ctx.fillStyle='#99ffe6'
    ctx.fill()
    ctx.lineWidth=3
    ctx.strokeStyle='#0c272d'
    ctx.stroke()
    ctx.restore()
  }else{
    dot(x0,y0,17,'#0c272d')
    dot(x0,y0,11,'#99ffe6')
  }
  if(c.door){
    dot(...xy(c.door),12,'#10272e')
    dot(...xy(c.door),8,'#ffc77a')
  }
  if(c.blocker){
    for(const {id,no} of [c,c.blocker]){
      const [,ring]=scene.blocks.find(row=>row[0]===id)
      const path=ring.map(xy)
      const mid=axis=>(Math.max(...path.map(p=>p[axis]))+Math.min(...path.map(p=>p[axis])))/2
      let x=mid(0),y=mid(1)
      const dx=Math.max(...path.map(p=>p[0]))-Math.min(...path.map(p=>p[0]))
      const dy=Math.max(...path.map(p=>p[1]))-Math.min(...path.map(p=>p[1]))
      if(dx<108||dy<80){
        const start=path.reduce((a,b)=>a[0]<b[0]?a:b)
        x=start[0]-66
        y=start[1]-34
        shape([start,[x+22,y]])
        ctx.strokeStyle='#ffe0a7'
        ctx.lineWidth=3
        ctx.stroke()
      }
      ctx.fillStyle='#10272e'
      ctx.fillRect(x-37,y-21,74,42)
      ctx.textBaseline='middle'
      ctx.textAlign='center'
      ctx.direction='ltr'
      ctx.font='bold 30px Arial'
      ctx.fillStyle=id===c.id?'#ffcb80':'#ffab9b'
      ctx.fillText(String(no).padStart(3,'0'),x,y+2)
    }
    ctx.textBaseline='alphabetic'
  }
  ctx.strokeStyle='#f7f1e0'
  ctx.lineWidth=3
  const end=30+20*unit
  shape([[30,h-35],[30,h-26],[end,h-26],[end,h-35]])
  ctx.stroke()
  ctx.fillStyle=ctx.strokeStyle
  ctx.font='bold 24px Arial'
  ctx.direction='ltr'
  ctx.textAlign='left'
  ctx.fillText('20 m',30,h-45)
}
function show(c){
  if(!c)throw Error('Unknown camera')
  if(current!==c){
    if(current)draft.set(current.id,note.value)
    forget()
    current=c
    note.value=draft.get(c.id)??''
    by('download').disabled=!note.value.trim()
    by('receipt').textContent=''
  }
  history.replaceState(null,'',viewLink())
  by('positions').value=c.id
  const title=c.name||c.street
  document.title=title+' · '+label(c)+' · Kenitra GTA'
  by('street').textContent=title
  by('spot').textContent=label(c)+(c.name?' · '+c.street:'')
  by('kind').textContent=t(c.kind)
  by('model').src=c.file
  by('model').alt=t('model')+' · '+label(c)+' · '+c.street
  by('screened').hidden=by('firstWall').hidden=!c.blocker
  if(c.blocker){
    const front=String(c.blocker.no).padStart(3,'0')
    const target=String(c.no).padStart(3,'0')
    const distance=c.blocker.distance.toLocaleString(language,{minimumFractionDigits:2,maximumFractionDigits:2})
    by('firstWall').textContent=t('firstWall',{distance})
    by('hiddenTarget').textContent=t('screened',{front,target})
    by('model').alt=by('hiddenTarget').textContent
    by('foreground').textContent=t('foreground',{front})
    by('foreground').href='?camera='+encodeURIComponent(c.blocker.id)+'&lang='+language
  }
  by('angle').textContent=compass(c)
  by('map').textContent=coords(c)
  by('map').href='https://www.openstreetmap.org/?mlat='+c.lat+'&mlon='+c.lon+'#map=19/'+c.lat+'/'+c.lon
  const id=encodeURIComponent(c.id)
  by('atlas').href='../city/?layer=blocks'+(c.view?'':'&plot='+id)
  const start=c.view?'view='+id:'start=building&plot='+id
  by('play').href='../../../play-'+scene.version+'.html?'+start+'&lang='+language
  if(c.view){
    by('record').textContent=t('surveyed',{count:scene.coverage.count.toLocaleString(language)})
    by('limits').textContent=t('angle',{distance:c.nearest.distance,error:Math.round(c.nearest.error),degrees:c.horizontal})
    by('candidates').replaceChildren(
      link(c.nearest.url,t('nearest')+' ↗'),' · ',
      link(c.aligned.url,t('same')+' ('+Math.round(c.aligned.distance)+' m) ↗'))
    by('credit').textContent=scene.coverage.credit+' '+scene.credit
  }else{
    by('record').textContent=t(c.kind==='front'?'facade':'unverified')
    by('limits').textContent=t('marked')+(c.sight||c.blocker?'':' '+t('obstructed'))
    by('candidates').replaceChildren(link(by('atlas').href,t('detail')+' ↗'))
    by('credit').textContent=scene.credit
  }
  draw(c)
}
function move(step){
  const n=scene.cameras.length
  show(scene.cameras[(n+scene.cameras.indexOf(current)+step)%n])
}
function display(){
  const ratio=(image.naturalWidth/image.naturalHeight)/(16/9)
  if(!(ratio>0))return
  const w=Math.max(1,ratio)*scale.value/100
  const h=Math.max(1,1/ratio)*scale.value/100
  // Keep at least a quarter of the local image in view, even when zoomed out.
  const limit=dimension=>.25+dimension/2
  panX=Math.min(limit(w),Math.max(-limit(w),panX))
  panY=Math.min(limit(h),Math.max(-limit(h),panY))
  image.style.width=100*w+'%'
  image.style.height=100*h+'%'
  image.style.left=(.5+panX-w/2)*100+'%'
  image.style.top=(.5+panY-h/2)*100+'%'
  const fraction=Number(split.value)
  mask.style.clipPath='inset(0 '+(100-fraction)+'% 0 0)'
  by('seam').style.left=fraction+'%'
  one('.tag.own').hidden=!photo||fraction<22
  one('.tag.model').hidden=Boolean(photo)&&fraction>78
}
function reset(){
  split.value='50'
  scale.value='100'
  panX=panY=0
  display()
}
function forget(){
  drag=null
  image.removeAttribute('src')
  if(photo)URL.revokeObjectURL(photo)
  photo=null
  file.value=''
  frame.classList.remove('adjust')
  frame.removeAttribute('tabindex')
  by('photo-state').textContent=''
  mask.hidden=by('seam').hidden=one('.tag.own').hidden=one('.compare').hidden=true
  one('.tag.model').hidden=false
}
async function openPhoto(blob){
  if(!blob)return
  forget()
  if(!['image/jpeg','image/png','image/webp'].includes(blob.type)){
    by('photo-state').textContent=t('invalid')
    return
  }
  const url=URL.createObjectURL(blob)
  photo=url
  image.src=url
  try{await image.decode()}catch{
    if(photo===url){
      forget()
      by('photo-state').textContent=t('invalid')
    }
    return
  }
  if(photo!==url)return
  frame.classList.add('adjust')
  frame.tabIndex=0
  mask.hidden=by('seam').hidden=one('.compare').hidden=false
  reset()
  by('photo-state').textContent=t('opened')
}
function movePhoto(dx,dy){
  panX+=dx
  panY+=dy
  display()
}
function adjust(event){
  if(!drag||drag.id!==event.pointerId)return
  const box=frame.getBoundingClientRect()
  if(drag.divider){
    split.value=String(Math.round((event.clientX-box.left)*100/box.width))
    display()
  }else{
    movePhoto((event.clientX-drag.x)/box.width,(event.clientY-drag.y)/box.height)
    drag.x=event.clientX
    drag.y=event.clientY
  }
}
function download(){
  if(!note.value.trim())return
  const fields=[
    'Kenitra GTA · '+scene.version,
    label(current)+' · '+current.street+' · '+current.id,
    t('caption')+' · '+coords(current)+' · '+compass(current),
    viewLink(),'',note.value.trim(),''
  ]
  const blob=new Blob([fields.join('\n')],{type:'text/plain;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='kenitra-'+current.id.replace(':','-')+'.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  by('receipt').textContent=t('saved')
}
function wire(){
  by('lang').onchange=()=>{
    language=by('lang').value
    localized()
    show(current)
  }
  by('back').onclick=()=>move(-1)
  by('next').onclick=()=>move(1)
  by('positions').onchange=()=>show(scene.cameras.find(c=>c.id===by('positions').value))
  one('.open').onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();file.click()}
  }
  file.onchange=()=>openPhoto(file.files[0])
  scale.oninput=split.oninput=display
  by('clear').onclick=()=>{forget();by('photo-state').textContent=t('removed');one('.open').focus()}
  by('centre').onclick=reset
  frame.onpointerdown=e=>{
    if(!photo||drag||e.button!==0)return
    const rect=frame.getBoundingClientRect()
    const divider=Math.abs(e.clientX-rect.left-rect.width*split.value/100)<=23
    drag={divider,id:e.pointerId,x:e.clientX,y:e.clientY}
    frame.setPointerCapture(e.pointerId)
  }
  frame.onpointermove=adjust
  frame.onpointercancel=frame.onlostpointercapture=frame.onpointerup=()=>{drag=null}
  frame.onkeydown=e=>{
    if(!photo)return
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(!delta)return
    e.preventDefault()
    movePhoto(...delta.map(n=>n*(e.shiftKey?.05:.008)))
  }
  by('download').onclick=download
  note.oninput=()=>{by('download').disabled=!note.value.trim();by('receipt').textContent=''}
  by('copy').onclick=async()=>{
    const url=viewLink()
    try{
      await navigator.clipboard.writeText(url)
      if(url===viewLink())by('receipt').textContent=t('copied')
    }catch{
      if(url===viewLink())by('receipt').textContent=url
    }
  }
  window.addEventListener('pagehide',forget)
}
async function start(){
  const response=await fetch('positions.json')
  if(!response.ok)throw Error('Camera data unavailable')
  scene=await response.json()
  localized()
  wire()
  show(scene.cameras.find(c=>c.id===options.get('camera'))??scene.cameras[0])
  by('status').hidden=true
  one('main').hidden=false
}
await start().catch(e=>{by('status').textContent=t('error');console.error(e)})

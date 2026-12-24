import {attachInspector} from './inspection.js'
import {attachCrossing} from './crossing.js'

const one=(selector,root=document)=>root.querySelector(selector)
const all=(selector,root=document)=>[...root.querySelectorAll(selector)]

function reveal(){
 const target=document.getElementById(location.hash.slice(1))
 if(!target)return
 const details=target.closest('details')
 if(details)details.open=true
}
reveal()
window.addEventListener('hashchange',reveal)

// Images and videos keep direct links and native controls without JS.
const large=one('dialog')
if(large?.showModal){
 document.addEventListener('click',e=>{
   if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
   const link=e.target.closest('a.expand[href]')
   if(!link)return
   e.preventDefault()
   const image=one('img',large)
   image.alt=one('img',link).alt
   image.src=link.href
   one('#alt',large).textContent=image.alt
   large.showModal()
 })
 large.addEventListener('click',e=>{if(e.target===large)large.close()})
}
const trailer=one('#trailer')
if(trailer){
 const button=one('.slate')
 trailer.controls=button.hidden=false
 button.onclick=()=>{
   button.hidden=trailer.controls=true
   trailer.focus()
   trailer.play().catch(()=>{})
 }
}

for(const video of all('video')){
 video.addEventListener('play',()=>{
    for(const other of all('video'))if(other!==video&&!other.paused)other.pause()
 })
}
const fetched=new Map()
async function report(name){
  if(!fetched.has(name))fetched.set(name,fetch('data/'+name+'.json').then(r=>{
     if(!r.ok)throw Error('Missing data for '+name)
     return r.json()
  }))
  return fetched.get(name)
}

const mid=one('#midpoint')
if(mid){
 const box=one('#turn')
 let started=false
 async function populate(){
   if(!box.open||started)return
   started=true
   const {rows}=await report('optics')
   const select=one('select',mid)
   const group=one('.pair',mid)
   const layout=one('#layout-pair')
   const prev=one('#prior-pair'),next=one('#next-pair')
   const range=one('#divider input')
   const delimiter=p=>{
     range.value=String(p)
     group.style.setProperty('--line',range.value+'%')
     range.setAttribute('aria-valuetext',range.value+'% earlier, '+(100-Number(range.value))+'% revised')
   }
   const focusImages=wipe=>{
     for(const link of all('.expand',mid))link.inert=wipe
   }
   focusImages(true)
   layout.onclick=()=>{
     const wipe=group.classList.toggle('wipe')
     one('#divider').hidden=!wipe
     focusImages(wipe)
     layout.setAttribute('aria-pressed',String(!wipe))
   }
   range.oninput=()=>delimiter(range.value)
   delimiter(50)
   group.addEventListener('pointerdown',event=>{
     if(!group.classList.contains('wipe')||event.button!==0)return
     group.setPointerCapture(event.pointerId)
     divide(event)
   })
   function divide(event){
      const rect=group.getBoundingClientRect()
      delimiter(Math.round(100*(event.clientX-rect.left)/rect.width))
   }
   group.addEventListener('pointermove',event=>{
     if(group.hasPointerCapture(event.pointerId))divide(event)
   })
   const current=new URL(location.href)
   select.replaceChildren()
   for(const r of rows){
     const label=r.street+' · '+r.from+' – '+r.to+(r.mae>r.prior?' · Higher error':'')
     select.add(new Option(label,r.from))
   }
   const initial=current.searchParams.get('pair')
   select.value=rows.some(r=>r.from===initial)?initial:'k0'
   let refreshCrossing
   const compare=()=>{
     const index=select.selectedIndex
     const r=rows[index]
     prev.disabled=index===0
     next.disabled=index===rows.length-1
     for(const [i,link] of all('.expand',mid).entries()){
       const label=i?'Revised':'Earlier'
       const file='media/'+(i?'new':'old')+'-'+r.from+'.avif'
       link.href=file
       const image=one('img',link)
       image.alt=label+' projection on '+r.street+' between '+r.from+' and '+r.to
       image.src=file
       image.draggable=false
     }
     const url=new URL(location.href)
     url.searchParams.set('pair',r.from)
     url.searchParams.delete('step')
     url.hash='turn'
     one('#pair-permalink').href=url.href
     one('#pair-source').href='compare/?view='+r.from
     one('#pair-game').href='../../play-0.4.0.html?photo='+r.from
     const status=r.mae<r.prior?'Lower':'Higher'
     one('[role=status]',mid).textContent=(index+1)+' / '+rows.length+' · '+status+' disagreement · '+
       r.prior.toFixed(2)+' → '+r.mae.toFixed(2)+' per channel across '+r.count.toLocaleString('en-GB')+' shared pixels'
     one('#lens-area').textContent='Pixels visible in both cameras before blending · '+
       r.oldArea.toLocaleString('en-GB')+' earlier → '+r.currentArea.toLocaleString('en-GB')+' revised'
     refreshCrossing?.()
   }
   select.onchange=compare
   prev.onclick=()=>{select.selectedIndex--;compare()}
   next.onclick=()=>{select.selectedIndex++;compare()}
   compare()
   mid.hidden=false
   try{
     refreshCrossing=attachCrossing(await report('crossings'),select,compare)
   }catch{one('#crossing-error').hidden=false}
 }
 const show=()=>populate().catch(()=>{one('#mid-error').hidden=false})
 box.addEventListener('toggle',show)
 show()
}
const bus=one('#bus')
if(bus){
 const render=async()=>{
   if(!bus.open)return
   const {before,after}=await report('camera')
   one('#step').textContent='Largest step between consecutive frames during this pass · '+before.toFixed(2)+' m before and '+after.toFixed(2)+' m after.'
 }
 const show=()=>render().catch(()=>{})
 bus.addEventListener('toggle',show)
 show()
}

function drawRoute(film,data){
 const tracker=one('.tracker',film)
 const svg=one('svg',tracker)
 const lap=film.id==='lap'
 const frames=lap?data.trace:data.path
 // Coordinates in local metres. Rotate the longer trip so it reads from
 // the station at the left to the river on the right.
 const point=lap?((x,z)=>[x+127,z+197]):((x,z)=>[20-z*.222,43+x*.25])
 const xy=lap?(row=>point(row.x,row.z)):(row=>point(row[1],row[2]))
 const pair=([x,y])=>x.toFixed(1)+','+y.toFixed(1)
 const line=points=>'M'+points.map(pair).join('L')
 const feature=(kind,props)=>{
   const shape=document.createElementNS('http://www.w3.org/2000/svg',kind)
   for(const [k,value]of Object.entries(props))shape.setAttribute(k,String(value))
   svg.append(shape)
   return shape
 }
 if(lap){
   const layer=lines=>lines.map(points=>line(points.map(([x,z])=>point(x,z)))).join('')
   feature('path',{d:layer(data.blocks),fill:'#28464d'})
   feature('path',{d:layer(data.streets),stroke:'#456067',fill:'none','stroke-width':7})
 }
 const track=frames.filter((_,i)=>i%4===0||i===frames.length-1)
 feature('path',{d:line(track.map(xy)),stroke:'#ffbe72',fill:'none','stroke-linejoin':'round','stroke-width':lap?2.8:3.2})
 const [x,y]=xy(frames.at(-1))
 feature('circle',{cx:x,cy:y,r:5,fill:'#15313a',stroke:'#ffbe72','stroke-width':2})
 const pin=feature('circle',{r:6,fill:'#fffdf8',stroke:'#17665f','stroke-width':2})
 tracker.hidden=false
 const where=one('.where',film),speed=one('.speed',film)
 return seconds=>{
   const at=Math.min(frames.length-1,Math.max(0,Math.floor(seconds*data.fps)))
   const row=frames[at]
   const [x,y]=xy(row)
   pin.setAttribute('cx',x)
   pin.setAttribute('cy',y)
   where.textContent=lap?row.street:row[6]==='car'?['Red car','Turquoise car','Yellow car'][row[5]]:row[6]==='transfer'?'Changing seats':row[2]<-1500?'Corniche du Sebou':'Station square'
   speed.textContent=lap||row[6]==='car'?(lap?row.kmh:row[4])+' km/h':'On foot'
 }
}

for(const film of all('.film')){
 const video=one('video',film)
 const chapters=one('.chapters',film)
 const buttons=all('button',chapters)
 let track,inspect
 const update=()=>{
    const seconds=video.currentTime
    const current=buttons.findLast(b=>Number(b.dataset.at)<=seconds)
    for(const b of buttons){
       b.classList.toggle('current',b===current)
       if(b===current)b.setAttribute('aria-current','step')
       else b.removeAttribute('aria-current')
    }
    track?.(seconds)
    inspect?.(seconds)
 }
 for(const b of buttons)b.onclick=()=>{
    video.currentTime=Number(b.dataset.at)
    video.play().catch(()=>{})
    update()
 }
 chapters.hidden=false
 video.addEventListener('timeupdate',update)
 video.addEventListener('seeking',update)
 video.addEventListener('ended',update)
 update()
 const connect=()=>report(film.id).then(raw=>{
    track=drawRoute(film,raw)
    inspect=attachInspector(film,raw,update)
    update()
 }).catch(()=>{})
 if('IntersectionObserver'in window){
   const watch=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){watch.disconnect();connect()}
   },{rootMargin:'180px'})
   watch.observe(film)
 }else connect()
}

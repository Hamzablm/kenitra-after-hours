import {scenes} from './scenes.js'

const by=id=>document.getElementById(id)
const movie=by('movie'),scrub=by('scrub'),player=by('player'),monitor=by('monitor')
const choices=[...document.querySelectorAll('a[data-film]')]
const panels=['before','after'].map(id=>by(id).getContext('2d'))
const contacts=[...document.querySelectorAll('.contact')]
let preview=false,pending=null,showFeet=false
let tracks,scene,clip,info,source,frame=0,animation=0,ticket=0,poster,closest=false

const read=()=>new URL(location.href).searchParams
const url=(id=clip,i=frame)=>{
 const path=new URL(location.href)
 path.hash=''
 path.search=''
 path.searchParams.set('clip',id)
 if(i!==null)path.searchParams.set('frame',i)
 if(scenes[id].pair){
   if(showFeet)path.searchParams.set('feet','1')
   if(closest)path.searchParams.set('close','1')
 }
 if(by('speed').value!=='1')path.searchParams.set('rate',by('speed').value)
 return path
}
const stamp=n=>Math.floor(n/60)+':'+String(Math.floor(n)%60).padStart(2,'0')+'.'+Math.floor(n*10+.00001)%10
const bounded=n=>Math.max(0,Math.min(info.frames-1,Math.floor(Number(n)||0)))
const current=()=>Math.floor(movie.currentTime*info.fps+.00001)
const pressed=(id,on)=>by(id).setAttribute('aria-pressed',String(on))
const failed=message=>{
 by('error').hidden=false
 by('error').textContent=message
}
function paint(image){
 if(!scene.pair||!image)return
 // Both pictures come from the same video sample. Never start two
 // independent clocks. Keep both feet in the crop throughout the bend.
 const w=closest?526:960,h=closest?378:540
 const x=(960-w)/2,y=closest?93:0
 for(let i=0;i<2;i++){
   const ctx=panels[i]
   if(ctx.canvas.width!==w){
     ctx.canvas.width=w
     ctx.canvas.height=h
   }
   ctx.drawImage(image,x+960*i,y,w,h,0,0,w,h)
 }
}
function indicate(){
 if(!scene.pair||!showFeet)return
 for(const [i,panel] of contacts.entries()){
   const mask=Number(info.feet[i].down[frame])
   for(const [j,shoe] of [...panel.children].entries()){
     const on=!!(mask&(1<<j))
     shoe.classList.toggle('down',on)
     shoe.setAttribute('aria-label',shoe.textContent+(on?' on ground':' lifted'))
   }
 }
}
function footwork(enabled){
 showFeet=enabled
 pressed('footwork',enabled)
 by('legend').hidden=!enabled
 for(const panel of contacts)panel.hidden=!enabled
}
function display(n){
 frame=bounded(n)
 indicate()
 scrub.value=String(frame)
 const time=stamp(frame/info.fps)
 by('clock').textContent=preview?'Preview · '+stamp(info.frames/info.fps):time+' · '+(frame+1)+' / '+info.frames
 scrub.setAttribute('aria-valuetext',time+', frame '+(frame+1)+' of '+info.frames)
 by('earlier').disabled=!frame
 by('later').disabled=frame===info.frames-1
 by('link').href=url()
 let mark
 for(const button of by('cuts').children){
   if(+button.dataset.at<=frame)mark=button
   button.removeAttribute('aria-current')
 }
 mark?.setAttribute('aria-current','true')
}
function draw(n){
 if(preview||pending!==null||movie.readyState<2||movie.seeking||source!==movie.currentSrc)return
 paint(movie)
 display(n)
}
function stopClock(){
 cancelAnimationFrame(animation)
 if(ticket&&movie.cancelVideoFrameCallback)movie.cancelVideoFrameCallback(ticket)
 ticket=animation=0
}
function watch(){
 stopClock()
 if(movie.paused)return
 if(movie.requestVideoFrameCallback){
   ticket=movie.requestVideoFrameCallback((_,data)=>{
     draw(Math.round(data.mediaTime*info.fps))
     watch()
   })
 }else{
   animation=requestAnimationFrame(()=>{draw(current());watch()})
 }
}
function setTime(){
 if(pending===null||movie.readyState<1||source!==movie.currentSrc)return
 const target=pending
 pending=null
 movie.currentTime=(target+.1)/info.fps
}
function seek(n){
 movie.pause()
 preview=false
 display(n)
 pending=frame
 // A jump can be the very first interaction. Until the browser has
 // metadata, keep only the most recent target and ask it to load.
 if(movie.preload==='none'){
   movie.preload='auto'
   movie.load()
 }
 setTime()
 playback()
}
function playback(){
 const next=movie.paused?'Play':'Pause'
 by('play').textContent=next
 by('surface').setAttribute('aria-label',preview?'Play from start':next)
 by('play').title=preview?'Play from start':next
 by('screen').classList.toggle('preview',preview)
 if(movie.paused)stopClock()
 else watch()
}
function toggle(){
 if(!movie.paused){movie.pause();return}
 if(preview){preview=false;display(0);playback()}
 else if(movie.ended||frame===info.frames-1)seek(0)
 const request=source
 movie.play().catch(e=>{
   if(request===source&&e.name!=='AbortError')failed('This browser could not play the film here. Try the MP4 link below.')
 })
}
function changeRate(){
 movie.defaultPlaybackRate=movie.playbackRate=Number(by('speed').value)
 by('link').href=url()
}
function open(){
 stopClock()
 movie.pause()
 const params=read()
 const id=params.get('clip')
 clip=Object.hasOwn(scenes,id)?id:'back'
 scene=scenes[clip]
 info=tracks[clip]
 if(!info||info.fps!==24||info.frames<1)throw Error('Missing film')
 by('speed').value=['0.25','0.5'].includes(params.get('rate'))?params.get('rate'):'1'
 by('loading').hidden=by('error').hidden=true
 by('angles').hidden=!scene.pair
 by('detail').hidden=by('footwork').hidden=!scene.pair
 closest=!!scene.pair&&params.get('close')==='1'
 pressed('detail',closest)
 footwork(!!scene.pair&&params.get('feet')==='1')
 movie.hidden=!!scene.pair
 movie.loop=false
 pressed('repeat',false)
 player.classList.toggle('movement',!!scene.pair)
 player.hidden=false
 by('title').textContent=scene.title
 by('copy').textContent=scene.copy
 by('open').href='../../../play-0.4.0.html?start='+scene.start
 by('file').href=clip+'.mp4'
 by('file').textContent='Open MP4 · '+(info.bytes/1000000).toFixed(1)+' MB ↗'
 movie.setAttribute('aria-label',scene.title)
 by('cuts').replaceChildren()
 const entries=Object.entries(scene.cues).sort(([a],[b])=>info.cues[a]-info.cues[b])
 for(const [key,name] of entries){
   const n=info.cues[key]
   if(!Number.isInteger(n)||n<0||n>=info.frames)throw Error('Missing '+key)
   const button=document.createElement('button')
   const label=document.createElement('time')
   label.textContent=stamp(n/info.fps)
   label.dateTime='PT'+(n/info.fps).toFixed(3)+'S'
   button.dataset.at=n
   button.append(label,name)
   button.onclick=()=>seek(n)
   by('cuts').append(button)
 }
 for(const a of choices){
   a.setAttribute('aria-current',String(a.dataset.film===clip))
   a.href=url(a.dataset.film,null)
 }
 scrub.max=String(info.frames-1)
 preview=!params.has('frame')
 const first=preview?info.poster:bounded(params.get('frame'))
 pending=preview?null:first
 display(first)
 source=new URL(clip+'.mp4',location.href).href
 movie.preload=preview?'none':'auto'
 if(preview)movie.poster=clip+'.webp'
 else movie.removeAttribute('poster')
 movie.src=source
 movie.load()
 changeRate()
 playback()
 if(scene.pair){
   for(const ctx of panels)ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
   poster=null
   if(preview){
     const cover=poster=new Image()
     cover.onload=()=>{if(poster===cover&&preview)paint(cover)}
     cover.src=movie.poster
   }
 }
 setTime()
}
function enable(){
 for(const a of choices)a.onclick=event=>{
   if(event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   const next=a.dataset.film
   const sameMove=next!==clip&&scenes[next].pair&&scene.pair
   history.pushState(null,'',url(next,sameMove&&!preview?frame:null))
   open()
 }
 window.addEventListener('popstate',open)
 by('play').onclick=by('surface').onclick=toggle
 by('earlier').onclick=()=>seek(frame-1)
 by('later').onclick=()=>seek(frame+1)
 by('speed').onchange=changeRate
 by('repeat').onclick=()=>pressed('repeat',movie.loop=!movie.loop)
 by('footwork').onclick=()=>{
   footwork(!showFeet)
   display(frame)
 }
 by('detail').onclick=()=>{
   closest=!closest
   pressed('detail',closest)
   by('link').href=url()
   paint(preview&&poster?.complete&&poster.naturalWidth?poster:movie.readyState>=2?movie:null)
 }
 if(monitor.requestFullscreen&&document.fullscreenEnabled){
   by('full').hidden=false
   document.addEventListener('fullscreenchange',()=>{
     const label=document.fullscreenElement===monitor?'Exit full screen':'Full screen'
     by('full').title=label
     by('full').setAttribute('aria-label',label)
   })
   by('full').onclick=async()=>{
     try{
       if(document.fullscreenElement)await document.exitFullscreen()
       else await monitor.requestFullscreen()
     }catch{failed('Full screen is unavailable here. Use the MP4 link to open the film separately.')}
   }
 }
 scrub.oninput=()=>seek(+scrub.value)
 movie.onplay=movie.onplaying=movie.onpause=playback
 movie.onloadedmetadata=setTime
 movie.onseeked=movie.onloadeddata=()=>draw(current())
 movie.onended=()=>{draw(info.frames-1);playback()}
 movie.onerror=()=>{
   if(movie.currentSrc===source)failed('The film could not be loaded. Try opening the MP4 or reloading the page.')
 }
 monitor.onkeydown=e=>{
   if(e.target===scrub||e.target===by('speed')||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault()
     seek(frame+(e.key==='ArrowLeft'?-1:1))
   }
 }
}
function notes({footing,saves,clips}){
 const mm=metres=>(metres*1000).toFixed(1)
 const [before,after]=clips.side.feet.map(f=>f.peak)
 by('measured').textContent='The largest one-frame horizontal ankle movement during contact fell from '+
   before.turn+' to '+after.turn+' mm through the turn and from '+before.stop+' to '+after.stop+' mm at the stop. We measured the filmed route at 24 Hz.'
 const step=footing.find(row=>row.hz===60&&row.body===1)
 by('feet').textContent='On a separate route at 60 Hz, the largest drift while stopping on the smaller build fell from '+
   mm(step.oldStop)+' to '+mm(step.stop)+' mm. The check counts adjacent frames with the sole within 12 mm of the ground. Both builds were also tested at 24 and 120 Hz.'
 const restored=saves.reduce((sum,row)=>sum+row.restores,0)
 by('saves').textContent='The taxi and compact passed '+restored+' restores across both character builds. Each run also rejected eight invalid vehicle records without replacing the active trip.'
 const wall=key=>clips[key].audit.wall.building
 const maps=[clips.taxi.map,clips.cover.map]
 by('cones').textContent='A building blocked an otherwise clear sight line '+wall('cover')+' times on foot and '+wall('taxi')+' times in the taxi. Each officer is counted separately on each frame.'
 const count=key=>maps.reduce((n,m)=>n+m[key],0)
 by('cones').textContent+=' The decoded films kept the map in view for all '+count('frames')+
  ' frames. We found blue at all '+count('markers')+' expected officer positions across '+count('search')+' search frames.'
}
try{
 const response=await fetch('../data/encounters.json')
 if(!response.ok)throw Error('Missing data')
 const data=await response.json()
 tracks=data.clips
 notes(data)
 enable()
 open()
}catch{
 failed('Could not open the frame controls. The film links above also work directly.')
}

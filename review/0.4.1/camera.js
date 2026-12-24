const by=id=>document.getElementById(id)
const movie=by('movie'),seek=by('seek'),run=by('run'),surface=by('surface')
const marks=[...document.querySelectorAll('[data-at]')]
const views=[...document.querySelectorAll('[data-view]')]
const start=Number(seek.min),end=Number(seek.max),fps=24
let pending=null,frame=2280,info,raf=0,poster=true
const bounded=n=>Math.max(start,Math.min(end,Math.round(n)))
const query=new URL(location.href).searchParams
function fail(){
 by('notice').hidden=false
 by('notice').firstChild.textContent='The interactive comparison could not load. You can '
}
function link(){
 by('share').href='?frame='+frame+'&view='+by('film').dataset.mode
}
function render(at){
 frame=bounded(at)
 link()
 seek.value=String(frame)
 by('clock').textContent='Frame '+frame
 by('prev').disabled=frame===start
 by('next').disabled=frame===end
 for(const b of marks)b.setAttribute('aria-current',String(+b.dataset.at===frame))
 if(!info)return
 const s=info.samples[frame-start]
 const [earlier,current]=s.blocked
 const text=earlier?earlier+' of 6 blocked before · '+current+' after':'Clear in both views'
 by('spot').textContent=text
 seek.setAttribute('aria-valuetext','Frame '+frame+'. '+text)
}
function jump(at){
 movie.pause()
 poster=false
 run.removeAttribute('title')
 render(at)
 pending=(frame-start+.1)/fps
 if(movie.readyState>=1)applyTime()
}
function applyTime(){
 if(pending===null)return
 movie.currentTime=pending
 pending=null
}
function tick(){
 render(start+Math.floor(movie.currentTime*fps+.00001))
 if(!movie.paused)raf=requestAnimationFrame(tick)
}
function playback(){
 cancelAnimationFrame(raf)
 const text=movie.paused?'Play':'Pause'
 run.textContent=text
 surface.setAttribute('aria-label',text+' comparison')
 if(!movie.paused)tick()
}
function toggle(){
 if(!movie.paused){movie.pause();return}
 if(poster||movie.ended||frame===end)jump(start)
 movie.play().catch(error=>{if(error.name!=='AbortError')fail()})
}
function view(name){
 by('film').dataset.mode=name
 link()
 for(const b of views)b.setAttribute('aria-pressed',String(b.dataset.view===name))
}
const initial=query.get('view')
if(views.some(b=>b.dataset.view===initial))view(initial)
else if(matchMedia('(max-width:520px)').matches)view('after')
for(const b of views)b.onclick=()=>view(b.dataset.view)
for(const b of marks)b.onclick=()=>jump(+b.dataset.at)
movie.onloadedmetadata=applyTime
movie.onplay=movie.onpause=playback
movie.onended=()=>render(end)
movie.onerror=fail
run.onclick=surface.onclick=toggle
seek.oninput=()=>jump(+seek.value)
by('prev').onclick=()=>jump(frame-1)
by('next').onclick=()=>jump(frame+1)
by('slow').onclick=()=>{
 movie.playbackRate=movie.playbackRate===1?.25:1
 by('slow').setAttribute('aria-pressed',String(movie.playbackRate!==1))
}
by('screen').onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target===seek)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   jump(frame+(e.key==='ArrowRight'?1:-1))
 }
}
by('notice').hidden=!movie.error
if(/^\d+$/.test(query.get('frame')??''))jump(Number(query.get('frame')))
else render(frame)
try{
 const response=await fetch('./measurements.json')
 if(!response.ok)throw Error('Measurements unavailable')
 const data=await response.json()
 if(data.begin!==start||data.end!==end||data.fps!==fps||data.samples.length!==end-start+1||
    !data.samples.every((s,i)=>s.frame===start+i&&s.blocked?.length===2&&s.blocked[1]===0&&
       Number.isInteger(s.blocked[0])&&s.blocked[0]>=0&&s.blocked[0]<=6)||
    data.span?.length!==2||!data.span.every(n=>Number.isFinite(n)&&n>=0))throw Error('Incompatible recording')
 const blocked=data.samples.filter(s=>s.blocked[0]).map(s=>s.frame)
 if(blocked.length!==7||blocked.join()!==data.obstructions[0].join())throw Error('Inconsistent markers')
 info=data
 by('span').textContent=info.span[1].toFixed(2)+' m'
 for(const n of info.obstructions[0]){
   const line=document.createElement('i')
   line.style.left=((n-start)/(end-start)*100)+'%'
   by('bands').append(line)
 }
 render(frame)
}catch{fail()}

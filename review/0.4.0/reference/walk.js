const el=id=>document.getElementById(id)
const put=(id,text)=>{el(id).textContent=text}
const pad=n=>String(n).padStart(2,'0')
const face=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const href=n=>'?image='+n
const make=(tag,text)=>{
 const node=document.createElement(tag)
 if(text!==undefined)node.textContent=text
 return node
}
const link=(to,text)=>{
 const a=make('a',text)
 a.href=to
 return a
}
const image=(id,url,alt)=>{
 const node=el(id)
 node.alt=alt
 node.src=url
}
const fileLink=(id,url,text)=>{
 el(id).href=url
 if(text)put(id,text)
}
function credit(v){
 for(const id of ['attribution','wipeCredit'])fileLink(id,v.credit,v.author+' · '+v.year)
 for(const id of ['license','wipeLicense'])fileLink(id,v.terms,v.license)
}
function bank(){
 const key=el('bank').value+(el('eye').getAttribute('aria-pressed')==='true'?'-eye':'')
 for(const id of ['old','new']){
   const url=id+'-'+key+'.webp'
   el(id).href=url
   el(id).firstElementChild.src=url
 }
}
function divider(){
 const n=el('slider').value
 el('reveal').style.setProperty('--wipe',n+'%')
 el('slider').setAttribute('aria-valuetext',n+' percent photograph, '+(100-Number(n))+' percent in game')
}
function zoomMode(view,preferred){
 const mode=view.zoom?preferred:'standard'
 const wipe=mode==='slide'
 const render=mode==='standard'?view.game:view.zoom
 for(const key of ['optics','standard','slide'])el(key).setAttribute('aria-pressed',key===mode?'true':'false')
 el('modes').hidden=!view.zoom
 put('optics',view.zoom?view.lens+' mm':'Lens')
 el('pair').hidden=wipe
 el('blend').hidden=!wipe
 const alt='Game view of '+view.title
 const real=view.title+' photographed by '+view.author
 const aspect=view.width/view.height
 if(wipe){
   el('reveal').style.setProperty('--ratio',String(aspect))
   el('reveal').style.setProperty('--limit',Math.round(68*aspect)+'vh')
   image('under',render.file,alt)
   image('over',view.picture,real)
   fileLink('wipeGame',render.file)
   el('slider').value=50
   divider()
 }else{
   el('pair').classList.toggle('wide',aspect>=1||mode==='standard')
   const rowHeight=Math.max(22,Math.min(64,44/aspect))
   const h=mode==='standard'?'min(53vh,31vw,492px)':'min(62vh,'+rowHeight+'vw,620px)'
   el('pair').style.setProperty('--frame',h)
   image('photo',view.picture,real)
   image('frame',render.file,alt)
   fileLink('fullPhoto',view.credit)
   fileLink('fullGame',render.file)
   put('setting',mode==='standard'?'Walking view':view.lens+' mm equivalent')
   put('format',render.field+'° vertical · '+render.width+' × '+render.height)
   put('weather',face(view.point.clock)+' · '+(view.point.season??'Ordinary')+' · '+view.point.weather)
 }
}
function locationNote(view){
 if(view.offset===null)return 'No tagged position used'
 const d=view.offset
 const dist=d>=1000?(d/1000).toFixed(2)+' km':d===0?'0 m':d.toFixed(1)+' m'
 return dist+' from '+(view.tag==='EXIF'?'file':'Commons')+' location'
}
function card(v){
 const tile=make('figure')
 const open=link(href(v.n))
 open.dataset.n=v.n
 const p=make('img')
 p.alt=''
 p.src=v.picture
 p.loading='lazy'
 p.width=v.width
 p.height=v.height
 open.append(p,make('b',pad(v.n)),v.title)
 const by=make('figcaption')
 by.append(link(v.credit,v.author),link(v.terms,v.license))
 tile.append(open,by)
 el('grid').append(tile)
 return open
}
function show({views}){
 const cards=views.map(card)
 const count=views.length
 let v,preferred='optics'
 const active=()=>views.find(r=>String(r.n)===new URLSearchParams(location.search).get('image'))??views[7]
 function update(view){
   v=view
   for(const [i,a] of cards.entries()){
     if(i+1===v.n)a.setAttribute('aria-current','true')
     else a.removeAttribute('aria-current')
   }
   const next=views[v.n%count]
   fileLink('another',href(next.n),pad(next.n)+' · '+next.title+' →')
   el('another').dataset.n=next.n
   put('count',pad(v.n)+' / '+count)
   put('title',v.title)
   document.title=v.title+' · Photo walk · Kenitra GTA'
   fileLink('permalink',href(v.n))
   for(const id of ['enter','play'])fileLink(id,v.play)
   credit(v)
   put('date',v.recorded?'File time '+v.recorded.replace('T',' '):'Wikimedia Commons')
   put('theme',v.feature)
   put('look',v.look)
   put('difference',v.gap)
   put('hint',v.zoom?'Before moving, press Q then 5 to try the '+v.lens+' mm lens. Press Esc to return.':
     v.game.wait?'The bus stopped after '+v.game.wait+' seconds in this run.':'Try Q to frame a new shot.')
   put('location',locationNote(v))
   put('origin','Estimated camera · '+(v.point.tilt*180/Math.PI).toFixed(1)+'° tilt')
   put('check','Walked '+v.game.stride.toFixed(2)+' m · '+v.game.unchanged+' saves unchanged')
   for(const a of document.querySelectorAll('audio'))if(!a.paused)a.pause()
   el('plaza').hidden=v.n!==8
   el('keeper').hidden=v.n!==29
   el('nassim').hidden=v.n!==30
   el('station').hidden=!v.route
   if(v.route){
     const {distance,peak,offset}=v.route
     put('route','Select Station hall on the phone map, then press G. The walk covered '+distance.toFixed(1)+' m, reached the bridge deck at '+peak.toFixed(1)+' m and finished '+offset.toFixed(2)+' m from the pin.')
   }
   el('banks').hidden=v.n!==27&&v.n!==28
   if(!el('banks').hidden)bank()
   zoomMode(v,preferred)
   el('loading').hidden=true
   el('walk').hidden=false
 }
 const go=(n,scroll=false)=>{
   const now=views[(n-1+count)%count]
   if(now!==v)history.pushState(null,'',href(now.n))
   update(now)
   if(scroll)el('walk').scrollIntoView({block:'start'})
 }
 window.addEventListener('popstate',()=>update(active()))
 el('prev').onclick=()=>go(v.n-1)
 el('next').onclick=()=>go(v.n+1)
 document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.defaultPrevented||e.target.closest?.('input,select,audio,summary,textarea,[contenteditable]'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      go(v.n+(e.key==='ArrowLeft'?-1:1),el('pair').getBoundingClientRect().bottom<0)
    }
 })
 document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-n]')
    if(!a||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return
    e.preventDefault()
    go(Number(a.dataset.n),true)
    el('prev').focus({preventScroll:true})
 })
 for(const key of ['optics','standard','slide'])el(key).onclick=()=>zoomMode(v,preferred=key)
 el('slider').oninput=divider
 el('bank').onchange=bank
 el('eye').onclick=()=>{
   const b=el('eye')
   b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'?'true':'false')
   bank()
 }
 for(const audio of document.querySelectorAll('audio'))audio.addEventListener('play',()=>{
   for(const other of document.querySelectorAll('audio'))if(other!==audio&&!other.paused)other.pause()
 })
 update(active())
 const anchor=el(location.hash.slice(1))
 if(anchor&&!anchor.hidden){
   if(anchor.tagName==='DETAILS')anchor.open=true
   anchor.scrollIntoView({block:'start'})
 }
}
try{
 const response=await fetch('walk.json')
 if(!response.ok)throw Error(String(response.status))
 const walk=await response.json()
 if(walk.views.length!==30)throw Error('Incomplete list')
 show(walk)
}catch(error){
 put('loading','Could not load this walk. Reload the page to try again, or return to the field guide.')
 console.error(error)
}

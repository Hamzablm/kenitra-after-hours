const by=id=>document.getElementById(id)
const put=(id,t)=>{by(id).textContent=t}
const lotInfo={
  terminus:{frame:200,mark:'row5Rt',title:'Six rows above Café Terminus',
    note:'Count the bands from the roof. Tall and short openings alternate. The earlier camera and window layout missed the outer corners by a median 74.07 pixels. Fitting all the window marks reduced that to 5.32 pixels. The turn in frame 197 still gives the largest miss when we leave out a set of marks.'},
  court:{frame:212,mark:'ledge',title:'Above the pink flowers',
    note:'The small step in the parapet, window spacing and a cluster of satellite dishes set the outline. We used a flowering shrub to mark the courtyard. The shape of the back wing remains uncertain.'},
  cafe:{frame:213,mark:'leftSeam',title:'The glazed terrace',
    note:'Look along the two ends of the orange awning, then up to the projecting bays. The photograph suggests a raised edge to the enclosure. We kept the game floor level with the pavement for access.'},
  shop:{frame:218,mark:'edgeTop',title:'Four floors above the shop',
    note:'The earlier roof was too low. Across 28 roof and window marks, the median vertical error fell from 92 to 3.25 pixels, or 4.17 with each frame left out. These numbers cover height in the picture. The shop sign is still displaced.'}
}
const names={
  dish:'Dish',dishA:'Upper dish',dishB:'Middle dish',dishC:'Lower dish',leftDish:'Dish on the left',
  corner:'Building corner',ledge:'Parapet step',roofDish:'Roof dish',rail:'Railing',center1:'Lower central window',
  center2:'Middle central window',center3:'Upper central window',right1:'Lower right window',right2:'Middle right window',
  right3:'Upper right window',rose:'Pink flowers',balcony:'Balcony',rightTop:'Right canopy corner',rightFoot:'Right foot',
  rightSeam:'Right seam',leftSeam:'Left seam',leftFoot:'Left foot',leftTop:'Left canopy corner',logo:'Sign',
  wing:'End of the awning',oleander:'Flowers',balcony1:'First balcony',balcony2:'Second balcony',balcony3:'Third balcony',
  glass:'First glazed bay',glass2:'Second glazed bay',glass3:'Third glazed bay',glass4:'Fourth glazed bay',
  window:'First window',windowB:'Second window',round:'Round detail',roof:'Roof corner',roof2:'Outer roof',
  awning:'Awning edge',arch:'Arch',signLeft:'Left edge of sign',signRight:'Right edge of sign',windowTop:'Top window',
  windowThird:'Third window',windowSecond:'Second window',windowBottom:'First window',edgeTop:'Roof corner',wire:'Cable',
  lowerRail:'Lower rail',sillTop:'Upper sill',sillMid:'Middle sill'
}
for(let i=1;i<=6;i++)for(const side of ['L','R'])for(const edge of ['t','b']){
  names['row'+i+side+edge]='Band '+i+' · '+(edge==='t'?'upper':'lower')+' '+(side==='L'?'left':'right')
}
const methods={predicted:'Marks withheld',fit:'All marks',before:'Earlier estimate'}
const group=(key,value)=>{
 for(const el of document.querySelectorAll('[data-'+key+']'))el.setAttribute('aria-pressed',String(el.dataset[key]===value))
}
const bind=(key,change)=>{
 for(const el of document.querySelectorAll('[data-'+key+']'))el.onclick=()=>change(el.dataset[key])
}
function options(id,values,title){
 const select=by(id)
 if(Array.from(select.options,o=>o.value).join('/')===values.join('/'))return
 select.replaceChildren(...values.map(v=>{
   const option=document.createElement('option')
   option.value=v
   option.textContent=title(v)
   return option
 }))
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function crop(zoom,rows,active){
 if(zoom==='street')return [0,0,1280,720]
 const points=(zoom==='point'?[active]:rows).flatMap(t=>[t.at,t.predicted])
 const xx=points.map(p=>p[0]),yy=points.map(p=>p[1])
 const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...yy),base=Math.max(...yy)
 const width=zoom==='point'?300:Math.min(1360,Math.max(500,right-left+74,(base-top+76)*16/9))
 const height=width*9/16
 return [clamp((left+right-width)/2,-40,1320-width),clamp((top+base-height)/2,-50,756-height),width,height]
}
function marks(area,rows,r,select){
 const svg=by('points')
 svg.setAttribute('viewBox',area.join(' '))
 svg.replaceChildren()
 const scale=area[2]/660
 const node=(kind,attributes)=>{
   const shape=document.createElementNS('http://www.w3.org/2000/svg',kind)
   for(const [k,v]of Object.entries(attributes))shape.setAttribute(k,String(v))
   svg.append(shape)
   return shape
 }
 const circle=(p,size,stroke,width,fill)=>node('circle',{cx:p[0],cy:p[1],r:size*scale,stroke,'stroke-width':width*scale,fill})
 const cross=(p,stroke,width)=>{
   const [x,y]=p,d=6.4*scale
   node('path',{d:'M '+(x-d)+' '+y+' h '+2*d+' M '+x+' '+(y-d)+' v '+2*d,stroke,'stroke-width':width*scale,'pointer-events':'none'})
 }
 for(const t of rows){
   if(t===r)continue
   circle(t.at,4,'#09242c',1.4,'#fff9')
   const hit=circle(t.at,8,'none',0,'transparent')
   hit.onclick=()=>select(t.mark)
   const label=document.createElementNS(svg.namespaceURI,'title')
   label.textContent=names[t.mark]
   hit.append(label)
 }
 for(const [stroke,size]of [['#182126',3.6],['#ffab47',1.8]]){
   node('line',{x1:r.at[0],y1:r.at[1],x2:r.predicted[0],y2:r.predicted[1],stroke,'stroke-width':size*scale,'pointer-events':'none'})
 }
 circle(r.at,8,'#09242c',4.8,'none')
 circle(r.at,8,'white',2.4,'none')
 cross(r.predicted,'#291e12',5)
 cross(r.predicted,'#ffad45',2.7)
}
function art(id,file,alt,[x,y,w]){
 const img=by(id)
 img.alt=alt
 img.style.left=-100*x/w+'%'
 img.style.top=-100*y/(w*9/16)+'%'
 img.style.width=128000/w+'%'
 if(img.getAttribute('src')===file)return
 const settle=error=>{
    if(img.getAttribute('src')!==file)return
    img.dataset.missing=String(error)
    img.setAttribute('aria-busy','false')
    by('missing').hidden=![by('reference'),by('model')].some(el=>el.dataset.missing==='true')
 }
 img.setAttribute('aria-busy','true')
 img.onload=()=>settle(false)
 img.onerror=()=>settle(true)
 img.src=file
}

function mount({buildings,terrace}){
 const state={lot:'terminus',frame:200,zoom:'facade',build:'after',calculation:'predicted'}
 function select(mark){change({mark})}
 function change(update,replace=true){
    Object.assign(state,update)
    const {lot,zoom,build}=state
    const data=buildings[lot],info=lotInfo[lot]
    const {checks,frames,metrics,roof}=data
    const frame=state.frame=frames.includes(state.frame)?state.frame:info.frame
    const choices=lot==='terminus'?['predicted','fit','before']:['predicted','fit']
    if(!choices.includes(state.calculation))state.calculation='predicted'
    const method=state.calculation
    options('calculation',choices,v=>methods[v])
    by('calculation').value=method
    const rows=checks.filter(r=>r.frame===frame).map(r=>({...r,predicted:r[method]}))
    const r=rows.find(t=>t.mark===state.mark)??rows.find(t=>t.mark===info.mark)??rows[0]
    state.mark=r.mark
    const area=crop(zoom,rows,r)
    for(const name of ['lot','zoom','build'])group(name,state[name])
    const hash='#'+[lot,frame,r.mark,zoom,build].join('-')+(method==='predicted'?'':'-'+method)
    if(replace)history.replaceState(null,'',hash)
    by('share').href=hash
    options('frame',frames,n=>'Frame '+n)
    options('mark',rows.map(s=>s.mark),mark=>names[mark])
    by('frame').value=frame
    by('mark').value=r.mark
    by('previous').disabled=frame===frames[0]
    by('next').disabled=frame===frames.at(-1)
    const filename='k'+frame
    art('reference','../../survey/0.3.5/'+filename+'.jpg',names[r.mark]+' in KartaView frame '+frame,area)
    art('model','compare/'+build+'/'+filename+'.avif','The same viewpoint in '+(build==='after'?'0.4.0':'0.3.7'),area)
    marks(area,rows,r,select)
    const [x,y]=r.predicted
    const cut=x<0||x>=1280||y<0||y>=720
    put('foot',cut?'Prediction beyond the edge. Use Detail.':rows.length+' marks in this view')
    by('original').href='https://kartaview.org/details/1224381/'+frame
    by('slide').href='compare/?view='+filename
    by('map').href='city/?layer=blocks&plot='+encodeURIComponent(data.plot)
    by('play').href='../../play-0.4.0.html?photo='+filename
    const value=method==='predicted'?r.omitted:method==='fit'?r.error:r.original
    put('difference',names[r.mark]+' · '+value.toFixed(2)+' pixels from the mark')
    const comparison='Marks withheld '+r.omitted.toFixed(2)+' px · All marks '+r.error.toFixed(2)+' px'
    put('estimate',comparison+(lot==='terminus'?' · Earlier estimate '+r.original.toFixed(2)+' px':
       '. Roof height changes from '+data.heldOutRoof[frame].toFixed(2)+' to '+roof.toFixed(2)+' m.'))
    put('title',info.title)
    put('change',info.note)
    put('result','We measured '+checks.length+' points in '+frames.length+' photographs. Withholding each photo’s marks in turn gave a median error of '+
       metrics.omitted.median.toFixed(2)+' pixels. The largest was '+metrics.omitted.worst.toFixed(2)+' pixels.')
 }
 function follow(){
    const [lot,n,mark,z,b,method]=location.hash.slice(1).split('-')
    if(!Object.hasOwn(lotInfo,lot))return false
    change({lot,frame:Number(n),mark,calculation:method,zoom:['point','street','facade'].includes(z)?z:'facade',build:b==='before'?'before':'after'},false)
    return true
 }
 by('overlay').onchange=()=>{by('points').toggleAttribute('hidden',!by('overlay').checked)}
 by('mark').onchange=e=>select(e.target.value)
 by('calculation').onchange=e=>change({calculation:e.target.value})
 by('frame').onchange=e=>change({frame:+e.target.value})
 for(const [id,direction]of [['previous',-1],['next',1]])by(id).onclick=()=>{
    const {frames}=buildings[state.lot]
    change({frame:frames[frames.indexOf(state.frame)+direction]})
 }
 by('outlier').onclick=()=>{
    const r=buildings[state.lot].checks.reduce((p,t)=>t.omitted>p.omitted?t:p)
    by('overlay').checked=true
    by('points').removeAttribute('hidden')
    change({mark:r.mark,frame:r.frame,zoom:'point',calculation:'predicted'})
 }
 bind('lot',lot=>change({lot,calculation:'predicted',frame:lotInfo[lot].frame,mark:lotInfo[lot].mark,zoom:'facade'}))
 bind('zoom',zoom=>change({zoom}))
 bind('build',build=>change({build}))
 function hour(key){
   const row=terrace.times.find(t=>t.season+'-'+t.hour===key)
   group('hour',key)
   by('hour').src='media/zhar-'+key+'.webp'
   const count=row.count||'No'
   const label=count+' customers under cover at '+row.hour+':00'+(row.season==='Ramadan'?' in Ramadan':'')+'.'
   by('hour').alt='A rainy street and the covered café. '+label
   put('customers',label)
 }
 bind('hour',hour)
 hour('Ordinary-9')
 put('walk','On a fresh start we met Hiba, then walked '+Math.round(terrace.firstVisit.distance)+' m from the cart. The visit cost 9 DH and brought the friendship to 2/10. In separate checks we approached '+terrace.chairs+' chairs from both sides and returned to two visits after reloading. Use End visit in Contacts to say goodbye.')
 by('study').hidden=false
 by('loading').hidden=true
 if(!follow())change({mark:lotInfo.terminus.mark},false)
 if(location.hash==='#terrace')by('terrace').scrollIntoView()
 if(/^#turn(?:-|$)/.test(location.hash))by('turn').scrollIntoView()
 window.addEventListener('hashchange',follow)
}
fetch('data/diouri.json').then(r=>{
 if(!r.ok)throw Error('No street measurements')
 return r.json()
}).then(mount).catch(()=>{
 put('loading','The measurements could not load. Reload this page or open Street photos.')
 by('loading').hidden=false
})

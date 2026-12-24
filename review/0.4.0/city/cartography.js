// The game axes follow the station avenue. Restore grid north here so the
// same heading on the photos and on the map points in the same direction.
import {midpoint} from './crossings.js'
import {blockColours,blockName,statusText} from './study.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const point=v=>Array.isArray(v)?v:[v.x,v.z]
const number=n=>String(n).padStart(2,'0')
const at=id=>document.getElementById(id)
const colours={sand:'#ffbc71',walk:'#96eed7',rail:'#b2a5c5',street:'#567578',road:'#8ba7a5',bridge:'#cedbca',edge:'#789994',paint:'#f89d76',water:'#115370',park:'#29524a',foot:'#a4ded4',gap:'#ff786a',apart:'#e9a7e6',tag:'#ffca6d',traffic:'#b8c8f7'}
function trace(target,points,closed=false){
 if(!points.length)return
 target.moveTo(...points[0])
 for(let i=1;i<points.length;i++)target.lineTo(...points[i])
 if(closed)target.closePath()
}
function group(items,closed=false){
 const result=new Path2D()
 for(const line of items)trace(result,line,closed)
 return result
}
export function inside(poly,p){
 let ok=false
 for(let j=1;j<poly.length;j++){
   const [x,z]=poly[j],[u,v]=poly[j-1]
   if((z>p.z)!==(v>p.z)&&p.x<(u-x)*(p.z-z)/(v-z)+x)ok=!ok
 }
 return ok
}

export function atlas(canvas,city,journeys,photos,events){
 const ctx=canvas.getContext('2d',{alpha:false})
 const {quarters,gaps,plots}=journeys
 const buildings=plots.map(p=>({
   p,
   fill:group([p.shell??p.points],true),
   source:group([p.points],true),
   upper:p.upper?group([p.upper],true):null,
   label:blockName(p),
   hint:statusText[p.status]+' · '+p.id,
   plot:p.id,
 }))
 const study=new Path2D()
 study.arc(0,0,300,0,Math.PI*2)
 const {sin,cos}=Math,s=sin(city.rotation),c=cos(city.rotation)
 const rotate=([x,z])=>[x*c+z*s,-x*s+z*c]
 const u=colours
 const outline=group([city.limit],true)
 const land=[
  [group(city.sand,true),'#9c8559'],[group(city.woods,true),'#204640'],
  [group(city.parks,true),u.park],[group([...city.lakes,...city.water],true),u.water]
 ]
 const road=[0,1,2,3].map(k=>group(city.roads.filter(([tag])=>(tag&3)===k).map(([,p])=>p)))
 const paths=group(city.paths.map(([,p])=>p))
 const way=group(city.roads.filter(([tag])=>tag>=4).map(([,p])=>p))
 const separate=group(city.paths.filter(([tag])=>tag==='sidewalk').map(([,p])=>p))
 const railway=group(city.rail)
 const missing=group(gaps.broken),footGaps=group(gaps.footGaps)
 const links=group(gaps.pathways.map(p=>p.points))
 const roads=group(gaps.roadSpans.map(r=>r.points))
 const service=group([city.route]),locals=group(journeys.circulation)
 const districts=city.towns.map(([x,z,label],i)=>({x,z,label,id:i+1}))
 const icons=city.places.map(([x,z,kind,name,key])=>({x,z,label:name||kind,hint:name?kind:'',key,kind}))
 const endpoints=[
   {p:city.square,label:'Gare de Kénitra',start:'foot',colour:'#fff8e9'},
   {p:city.river,label:'Sebou',start:'river',colour:'#91e3ff'},
   {p:city.beach,label:'Mehdia',start:'beach',colour:'#91e3ff'}
 ]
 let width,height,cx=0,cy=0,zoom=.051,minimum=.02,dpr=1
 let view,layer='streets',trip,alternate,highlight
 let pending=false,drag,pin=false,hover,targets=[],areas=[]
 const tooltip=at('tooltip')
 const screen=p=>{
   const [x,y]=rotate(point(p))
   return [(x-cx)*zoom+width/2,(y-cy)*zoom+height/2]
 }
 function world(X,Y){
   const east=cx+(X-width/2)/zoom,south=cy+(Y-height/2)/zoom
   return {x:east*c-south*s,z:east*s+south*c}
 }
 function render(){
   if(pending)return
   pending=true
   requestAnimationFrame(()=>{pending=false;draw()})
 }
 function hide(){
   hover=undefined;tooltip.hidden=true
 }
 function fit(points,margin=66,max=4.5){
   highlight=undefined
   const list=points.map(p=>rotate(point(p)))
   const X=list.map(p=>p[0]),Y=list.map(p=>p[1])
   const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y)
   cx=(x0+x1)*.5;cy=(y0+y1)*.5
   zoom=clamp(Math.min((width-2*margin)/Math.max(x1-x0,1),(height-2.4*margin)/Math.max(y1-y0,1)),minimum,max)
   hide();render()
 }
 function fitAll(){
   if(layer==='blocks'){
     focus([0,0],Math.min(width-54,height-145)/620)
   }else fit(city.limit,Math.min(width,height)*.098)
 }
 function fitPlot(){
   const b=view.plot
   const list=[...b.points,...(b.view?[b.view]:[])]
   fit(list,Math.min(90,width*.19,height*.24),4.9)
 }
 function focus(p,scale=.85,label,bearing){
   highlight=label?{p,label,bearing}:undefined
   ;[cx,cy]=rotate(point(p))
   zoom=clamp(scale,minimum,5.6)
   hide();render()
 }
 function size(){
   const first=!width
   const box=canvas.getBoundingClientRect()
   width=box.width;height=box.height
   dpr=Math.min(2,devicePixelRatio||1)
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
   minimum=Math.max(.006,Math.min(width/31000,height/21600))
   if(first)fit([...city.towns,city.beach],Math.min(71,width*.115))
   else {zoom=Math.max(zoom,minimum);render()}
 }
 const key=at('legend')
 function legend(){
   const entries=({
    streets:[['District',u.foot,1],['Photo',u.paint,1],['Station & coast','#fff9d6',1]],
    blocks:[['Frontage',blockColours.front],['Roof only',blockColours.roof],['Missing',blockColours.missing],['On foot','#ff9e63',1]],
    paths:[['Mapped path',u.foot],['Road with sidewalk tag',u.tag],['Separate sidewalk','#ff9c91'],['Footbridge','#fffce8']],
    places:[['Worship','#f7b770',1],['Sport','#8de3bb',1],['Café','#ffa09b',1],['Other','#a9c5ff',1]],
    gaps:[['Road gap',u.gap],['Foot gap',u.apart],['Dead end','#fee191',1],['Edge','#fd8640',1],['Zone change','#82d6fb',1]],
    cars:[['Station to Mehdia',u.sand],['Local & A5 lanes',u.traffic]]
   })[layer]
   if(layer==='streets')entries.push([view?.mode==='walk'?'Walk':view?.mode==='detour'?'Detour':'Drive',view?.mode==='walk'?u.walk:u.sand])
   key.replaceChildren(...entries.map(([label,colour,dot])=>{
     const cell=document.createElement('span'),blip=document.createElement('i')
     blip.style.setProperty('--swatch',colour)
     if(dot)blip.className='dot'
     cell.className='key';cell.append(blip,label)
     return cell
   }))
 }
 function dot(x,y,r,fill,edge='#10282b',size=1.4){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=size;ctx.stroke()}
 }
 function free(x,y,w,h,force=false){
   if(!force&&(x<4||y<3||x+w>width-3||y+h>height-4||
     areas.some(([l,t,r,b])=>x<r&&x+w>l&&y<b&&y+h>t)))return false
   areas.push([x-2,y-2,x+w+2,y+h+2])
   return true
 }
 const visible=(x,y,r=5)=>x>-r&&x<width+r&&y>-r&&y<height+r
 function text(x,y,label,colour,size,heavy=600,align='center'){
   ctx.textBaseline='middle';ctx.textAlign=align;ctx.font=heavy+' '+size+'px system-ui,sans-serif'
   ctx.lineJoin='round';ctx.strokeStyle='#0c222ade';ctx.lineWidth=3.6;ctx.strokeText(label,x,y)
   ctx.fillStyle=colour;ctx.fillText(label,x,y)
 }
 function tip(x,y,r,item){targets.push({x,y,r,...item})}
 function marker(p,label,hint,colour,item={},important=false,abbrev=''){
   const [x,y]=screen(p)
   if(!visible(x,y))return
   const r=important?9:5
   ctx.font='600 '+(important?13:12)+'px system-ui,sans-serif'
   const w=ctx.measureText(label).width
   const dx=x+w+r+10<width?r+5:-w-r-5
   if(important||zoom>.095){
     if(free(x+dx,y-8,w,16,important))text(x+dx,y+.5,label,colour,important?13:12,600,'left')
   }
   dot(x,y,r,colour,'#0a252c',1.9)
   if(abbrev){
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#10282a'
    ctx.font='800 11px system-ui';ctx.fillText(abbrev,x,y+.2)
   }
   tip(x,y,r+6,{p,label,hint,...item})
 }
 function chart(){
   ctx.save()
   ctx.translate(width/2-cx*zoom,height/2-cy*zoom)
   ctx.transform(c*zoom,-s*zoom,s*zoom,c*zoom,0,0)
   const stroke=(line,color,w,dash=[])=>{
     ctx.strokeStyle=color;ctx.lineWidth=w/zoom
     ctx.setLineDash(dash.map(n=>n/zoom));ctx.stroke(line)
   }
   ctx.fillStyle='#18373c';ctx.fill(outline)
   ctx.save();ctx.clip(outline);ctx.lineJoin=ctx.lineCap='round'
   for(const [shape,col] of land){ctx.fillStyle=col;ctx.fill(shape)}
   const low=layer==='paths'||layer==='gaps'||layer==='cars'||layer==='blocks'
   const size=clamp(zoom*3.3,.64,3.5)
   const faint=low?'#385359':u.street
   if(zoom>.098){
     ctx.globalAlpha=low?.5:.78
     stroke(paths,'#607f77',Math.max(.46,size*.53))
     ctx.globalAlpha=1
   }
   ctx.globalAlpha=clamp(.48+zoom*.99,.46,.92)
   stroke(road[0],faint,Math.max(.44,size*.78))
   ctx.globalAlpha=1
   stroke(road[1],low?'#446166':'#719291',Math.max(.77,size))
   stroke(road[2],low?'#506c70':u.road,Math.max(1.1,1.43*size))
   stroke(road[3],u.bridge,Math.max(1.45,1.72*size))
   stroke(railway,'#baa9c38a',Math.max(.83,size*.96),[3,3])
   if(layer==='paths'){
     stroke(paths,u.foot,Math.max(1.24,size*.84))
     stroke(way,u.tag,Math.max(2.2,size*1.44))
     stroke(separate,'#ff9c91',Math.max(2.2,size*1.1))
     stroke(links,'#fffce8',3.2)
   }
   if(layer==='gaps'){
     stroke(missing,u.gap,Math.max(1.76,size*1.28))
     stroke(footGaps,u.apart,Math.max(1.21,size*.91))
     stroke(roads,'#f9f5da',Math.max(1.46,size))
   }
   if(layer==='cars'){
     stroke(service,u.sand,3)
     stroke(locals,u.traffic,Math.max(1.64,size*1.21))
   }
   if(layer==='blocks'){
     stroke(study,'#efede477',1.4,[4,5])
     const b=view.plot
     for(const row of buildings){
       ctx.globalAlpha=(!view.filter||view.filter===row.p.status)?.95:.23
       ctx.fillStyle=blockColours[row.p.status]
       ctx.fill(row.fill)
       stroke(row.fill,'#0e252c',clamp(zoom*.62,.8,1.72))
     }
     ctx.globalAlpha=1
     const selected=buildings[b.no-1]
     stroke(selected.fill,'#082124',5)
     stroke(selected.fill,'#fff0a3',2.6)
     if(selected.upper)stroke(selected.upper,'#1e595c',1.8,[2,2])
     if(b.shell||b.upper){
       stroke(selected.source,'#153137',2.65,[4,4])
       stroke(selected.source,'white',1.65,[4,4])
     }
     if(b.view){
       const v=b.view
       if(v.blocker){
         const near=buildings[v.blocker.no-1]
         const shape=near.p.shell??near.p.points
         const i=v.blocker.edge
         const edge=group([[shape[i],shape[i+1]]])
         stroke(near.fill,'#9f2c22',3.2)
         stroke(near.fill,'#ffb8ad',1.6)
         stroke(edge,'#471e26',5.8)
         stroke(edge,'#ff806f',3.2)
       }
       const segment=group([[[v.x,v.z],[v.door.x,v.door.z]]])
       stroke(segment,'#0f262b',3.4)
       stroke(segment,'#ffbd7c',1.85,[3,2])
     }
   }
   if(view&&trip&&layer!=='cars'&&layer!=='blocks'){
    const walking=view.mode==='walk'
    ctx.globalAlpha=low&&!(layer==='paths'&&walking)?.57:1
    if(alternate&&layer==='streets')stroke(alternate,'#98cfde',2,[4,5])
    stroke(trip,'#082027df',6.4)
    stroke(trip,walking?u.walk:u.sand,3.35,walking?[4,5]:[])
    ctx.globalAlpha=1
   }
   ctx.restore()
   stroke(outline,u.edge,1.25,[5,6])
   ctx.restore()
 }
 function extras(){
   if(layer==='gaps'){
     for(const [u,v,t,road] of gaps.ends){
       const [x,y]=screen([u,v]);if(!visible(x,y))continue
       dot(x,y,t===2?4:zoom>.16?2.6:1.5,t===2?'#fd8640':'#fee191',null)
       tip(x,y,5,{p:[u,v],label:t===2?'Boundary end':'Cul-de-sac',hint:'OSM way '+road})
     }
     for(const q of gaps.seams){
       const [x,y]=screen(q.p);if(!visible(x,y))continue
       dot(x,y,2.8,'#82d6fb','#152732',1)
       tip(x,y,7,{p:q.p,label:q.a+' / '+q.b,hint:'Tested change of game zone'})
     }
     for(const q of gaps.vertical)marker(q,'Overpass',q.clearance.toFixed(1)+' m between levels in game','#f8e9cb')
   }
   if(layer==='paths'){
    for(const q of gaps.pathways){
       const mid=midpoint(q.points)
       const hint=q.length+' m · open in the game'
       if(highlight?.p.x===mid.x&&highlight.p.z===mid.z){
         const [x,y]=screen(mid)
         tip(x,y,17,{p:mid,label:highlight.label,hint,id:q.id,start:'crossing'})
       }else marker(mid,'Footbridge',hint,'#f9f7d2',{id:q.id,start:'crossing'})
    }
    if(zoom>.15)for(const [a,b,light]of city.crossings){
      const [x,y]=screen([a,b]);if(!visible(x,y))continue
      dot(x,y,2.8,light?'#90d285':'#bfd0dc','#1c3832',1)
      tip(x,y,6,{p:[a,b],label:light?'Signal':'Crossing',hint:'Source record'})
    }
   }
   if(layer==='places'){
    for(const p of icons){
     const [x,y]=screen(p);if(!visible(x,y))continue
     const col=/Mosque|worship/.test(p.kind)?'#f7b770':/Sport|pitch|Pitch|Stadium/.test(p.kind)?'#8de3bb':p.kind==='Café'?'#ffa09b':'#a9c5ff'
     if(zoom>.64)marker(p,p.label,p.hint,col,{osm:p.key})
     else{
       dot(x,y,zoom>.105?3.9:2.1,col,'#10272d',.75)
       tip(x,y,7,{p,label:p.label,hint:p.hint,osm:p.key})
     }
    }
   }
 }
 function caption(x,y,label,col,size,offset,force=false,below=false){
   ctx.font='700 '+size+'px system-ui,sans-serif'
   const w=ctx.measureText(label).width+6
   const h=size+4
   const dy=offset+h*.5
   const ax=offset+w*.5
   const positions=[[x,y-dy],[x,y+dy],[x+ax,y],[x-ax,y],[x+ax,y-dy],[x-ax,y-dy],[x+ax,y+dy],[x-ax,y+dy]]
   if(below)positions.unshift(positions.splice(1,1)[0])
   for(const [u,v] of positions){
     if(free(u-w/2,v-h/2,w,h)){
       text(u,v,label,col,size,700);return
     }
   }
   if(force){
     const u=clamp(x,w*.5+4,width-w*.5-4),v=clamp(y-dy,12,height-32)
     free(u-w/2,v-h/2,w,h,true)
     text(u,v,label,col,size,700)
   }
 }
 function labels(){
   const q=view.area
   const [mx,my]=screen(q.site)
   const selected=visible(mx,my)
   // Reserve enough room for map controls and the unlabelled camera dots.
   for(const el of [at('layers'),at('legend'),document.querySelector('.tools')]){
     if(!el.hidden)free(el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight,true)
   }
   if(layer==='blocks'){
     const b=view.plot
     if(b.view){
        const [x,y]=screen(b.view),[u,v]=screen(b.view.door)
        if(visible(x,y)){
          ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x))
          ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-6.7);ctx.lineTo(-3,0);ctx.lineTo(-6,6.7);ctx.closePath()
          ctx.fillStyle='#ff9e63';ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#132930';ctx.stroke();ctx.restore()
          tip(x,y,8,{p:b.view,label:'Visit on foot',hint:blockName(b),visit:b.id})
          free(x-10,y-10,20,20,true)
        }
     }
     for(const p of [b,...plots]){
       if(p!==b&&(zoom<1.12||view.filter&&view.filter!==p.status))continue
       const [x,y]=screen(p)
       if(visible(x,y)&&free(x-11,y-8,22,16))text(x,y,p.no,p===b?'#fff3a7':'#f8fbf1',p===b?14:11,700)
     }
     return
   }
   if(layer==='streets'||layer==='places'){
     for(const p of photos.boards[q.id-1].images){
       const [x,y]=screen(p)
       if(visible(x,y)&&Math.hypot(mx-x,my-y)>=19)free(x-6,y-6,12,12,true)
     }
   }
   for(const q of endpoints){
      const [x,y]=screen(q.p)
      if(visible(x,y)&&Math.hypot(mx-x,my-y)>=15)free(x-5,y-5,10,10,true)
   }
   if(selected){
     free(mx-17,my-17,34,34,true)
     // Clear the 17 px halo and the label grid’s two-pixel margin.
     caption(mx,my,q.name,'#ffcf8a',14,20,true)
   }
   for(const q of endpoints){
     const [x,y]=screen(q.p)
     if(!visible(x,y)||Math.hypot(mx-x,my-y)<15)continue
     dot(x,y,5,q.colour,'#0b2430',1.6)
     caption(x,y,q.label,q.colour,12,8)
     tip(x,y,9,{p:q.p,label:q.label,hint:'Open in the game',start:q.start})
   }
   if(layer==='streets'){
    for(const p of districts){
      if(p.id===q.id)continue
      const [x,y]=screen(p)
      const small=zoom<.068
      const r=small?4:10
      if(!visible(x,y)||Math.hypot(mx-x,my-y)<17)continue
      if(!free(x-r,y-r,r*2,r*2))continue
      dot(x,y,r,small?'#b6e7d6':'#15363e','#a4d6c9',small?.82:1.3)
      if(!small)text(x,y+.5,number(p.id),'#dbf2e8',10)
      tip(x,y,r+6,{p,label:p.label,hint:'Open district '+number(p.id),area:p.id})
    }
    for(const {x,y,p,r}of targets.filter(q=>q.area)){
      caption(x,y,p.label,'#c6e4db',11.5,r+3,false,true)
    }
   }
   if(layer==='streets'||layer==='places'){
     if(zoom>.36){
       marker(q.bay,'Parked car','Borrow with F','#efcf87')
       marker(q.mural,'Mural','Collect a print','#a8e9d8')
     }
     for(const [i,p]of photos.boards[q.id-1].images.entries()){
       const [x,y]=screen(p)
       if(!visible(x,y)||Math.hypot(mx-x,my-y)<19)continue
       dot(x,y,5.6,u.paint)
       tip(x,y,10,{p,label:'Street photo '+(i+1),hint:'Compare with the game',photo:i+1})
     }
   }
   if(selected){
     dot(mx,my,17,'#fac06a47',null)
     dot(mx,my,12,'#ffbe72','#0a252c',2)
     ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 11px system-ui';ctx.fillStyle='#0c2a32';ctx.fillText(number(q.id),mx,my+.2)
     tip(mx,my,18,{p:q.site,label:q.venue,hint:q.name+' · zoom in',area:q.id})
   }
   if(highlight){
     const [x,y]=screen(highlight.p)
     if(!visible(x,y))return
     if(Number.isFinite(highlight.bearing)){
       const a=highlight.bearing*Math.PI/180-Math.PI/2
       ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,58,a-.54,a+.54);ctx.closePath()
       ctx.fillStyle='#ffac6a57';ctx.fill()
     }
     dot(x,y,13,null,'#ffdc8b',2)
     dot(x,y,5,'#ffdc8b')
     caption(x,y,highlight.label,'#fff1bd',13,17,true,Math.cos(highlight.bearing*Math.PI/180)>0)
   }
 }
 function draw(){
   if(!view||!width||!height)return
   targets=[];areas=[]
   ctx.setTransform(dpr,0,0,dpr,0,0)
   ctx.fillStyle='#0d272f';ctx.fillRect(0,0,width,height)
   const km=1000*(zoom>.65?.1:zoom>.18?.25:zoom<.04?2:1)
   ctx.fillStyle='#43606961'
   for(let x=width/2-(cx%km)*zoom;x>0;x-=km*zoom)ctx.fillRect(x,0,.55,height)
   for(let x=width/2-(cx%km)*zoom+km*zoom;x<width;x+=km*zoom)ctx.fillRect(x,0,.55,height)
   for(let y=height/2-(cy%km)*zoom;y>0;y-=km*zoom)ctx.fillRect(0,y,width,.55)
   for(let y=height/2-(cy%km)*zoom+km*zoom;y<height;y+=km*zoom)ctx.fillRect(0,y,width,.55)
   chart()
   extras()
   labels()
   const scale=[10,20,50,100,200,500,1000,2000,5000,10000].find(n=>n*zoom>38)??10000
   at('scale').style.width=Math.round(scale*zoom)+'px'
   at('scale').textContent=scale>=1000?scale/1000+' km':scale+' m'
   const x=width-34,y=37
   if(at('layers').offsetWidth+70<width){
     text(x,y-13,'N','#e7ede4',10,700)
     ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y+11);ctx.lineTo(x,y+8);ctx.lineTo(x-5,y+11)
     ctx.closePath();ctx.fillStyle='#e6eee1';ctx.fill()
   }
 }
 const pointer=e=>{
   const box=canvas.getBoundingClientRect()
   return [e.clientX-box.left,e.clientY-box.top]
 }
 function identify(x,y){
   let best=Infinity,hit
   for(const item of targets){
     const d=Math.hypot(x-item.x,y-item.y)
     if(d<=item.r&&d<=best){best=d;hit=item}
   }
   if(!hit&&layer==='blocks'){
     const p=world(x,y)
     hit=buildings.find(b=>inside(b.p.shell??b.p.points,p))
       ??buildings.find(b=>inside(b.p.points,p))
   }
   return hit
 }
 function zoomBy(f,x=width*.5,y=height*.5){
   const before=zoom
   zoom=clamp(zoom*f,minimum,5.6)
   cx+=(x-width*.5)*(1/before-1/zoom)
   cy+=(y-height*.5)*(1/before-1/zoom)
   hide();render()
 }
 function pinMode(active){
   pin=active;hide()
   canvas.classList.toggle('pinMode',active)
   at('layers').hidden=active
   at('locator').hidden=at('pinControls').hidden=!active
   if(active){
    canvas.scrollIntoView({block:'center'})
    canvas.focus({preventScroll:true})
   }
   render()
 }
 function choose(p){
   if(!inside(city.limit,p)){events.warn('Pick a point inside the dashed boundary.');return}
   pinMode(false)
   events.pin(p)
 }
 function click(x,y){
   hide()
   const p=world(x,y)
   if(pin)return choose(p)
   const hit=identify(x,y)
   if(!hit)return focus(p,Math.max(.092,zoom*1.65))
   if(hit.plot)return events.plot(hit.plot)
   if(hit.visit)return events.visit(hit.visit)
   if(hit.area&&hit.area!==view.area.id)events.select(hit.area)
   else if(hit.photo)events.photo(hit.photo)
   else if(hit.start)events.play(hit.start,hit.id)
   else if(hit.osm)events.osm(hit.osm)
   else focus(hit.p,Math.min(4,Math.max(.7,zoom*1.75)))
 }
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return
   const [x,y]=pointer(e)
   drag={x,y,cx,cy,id:e.pointerId};hide()
   canvas.setPointerCapture(e.pointerId)
   canvas.classList.add('drag')
 })
 canvas.addEventListener('pointermove',e=>{
   const [x,y]=pointer(e)
   if(drag){
     if(e.pointerId!==drag.id)return
     const dx=x-drag.x,dy=y-drag.y
     if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true
     if(drag.moved){cx=drag.cx-dx/zoom;cy=drag.cy-dy/zoom;render()}
   }else if(!pin){
     const candidate=identify(x,y)
     if(!candidate){hide();canvas.style.cursor='';return}
     canvas.style.cursor='pointer'
     if(!hover||hover!==candidate){
       hover=candidate
       tooltip.textContent=hover.label+(hover.hint?'\n'+hover.hint:'')
       tooltip.hidden=false
       tooltip.style.left=clamp(x+12,6,width-tooltip.offsetWidth-6)+'px'
       tooltip.style.top=clamp(y-tooltip.offsetHeight-9,8,height-tooltip.offsetHeight-6)+'px'
     }
   }
 })
 canvas.addEventListener('pointerleave',hide)
 const release=()=>{drag=undefined;canvas.classList.remove('drag');canvas.style.cursor=''}
 canvas.addEventListener('pointerup',e=>{
   if(drag?.id!==e.pointerId)return
   if(!drag.moved)click(...pointer(e))
   release()
 })
 canvas.addEventListener('pointercancel',release)
 canvas.addEventListener('lostpointercapture',release)
 canvas.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&document.activeElement!==canvas)return
   e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-180,180)*.003),...pointer(e))
 },{passive:false})
 canvas.addEventListener('keydown',e=>{
   const step=66/zoom
   if(e.key==='Home')fitAll()
   else if(e.key==='+'||e.key==='=')zoomBy(1.6)
   else if(e.key==='-')zoomBy(1/1.6)
   else if(e.key==='ArrowUp')cy-=step
   else if(e.key==='ArrowDown')cy+=step
   else if(e.key==='ArrowRight')cx+=step
   else if(e.key==='ArrowLeft')cx-=step
   else if(e.key==='Escape')pinMode(false)
   else if(e.key==='Enter')click(width*.5,height*.5)
   else return
   hide();e.preventDefault();render()
 })
 at('in').onclick=()=>zoomBy(1.8)
 at('out').onclick=()=>zoomBy(1/1.8)
 at('home').onclick=fitAll
 at('fitStudy').onclick=fitAll
 at('fitPlot').onclick=fitPlot
 at('centrePin').onclick=()=>choose(world(width/2,height/2))
 at('cancelPin').onclick=()=>pinMode(false)
 function fitTrip(){
   fit(view.route.points,Math.min(65,width*.119))
 }
 at('fit').onclick=fitTrip
 size()
 new ResizeObserver(size).observe(canvas)
 return {
   update(next,frame){
     highlight=undefined
     view=next
     const changed=layer!==next.layer
     layer=next.layer
     at('home').title=layer==='blocks'?'Fit study':'Fit city'
     at('home').setAttribute('aria-label',at('home').title)
     trip=group([view.route.points])
     alternate=view.alternate&&group([view.alternate.points])
     legend();hide()
     if(layer==='blocks'){
       if(frame==='plot')fitPlot()
       else if(changed||frame==='study')fitAll()
       else render()
     }
     else if(frame==='district')fit([view.area.site,view.area.mural,view.area.bay,...photos.boards[view.area.id-1].images],Math.min(90,width*.18),.65)
     else if(frame==='route')fitTrip()
     else render()
   },
   centre(){
     const p=world(width/2,height/2)
     return [p.x.toFixed(1),p.z.toFixed(1),zoom.toFixed(6)].join(',')
   },
   restore(at){
     if(!at)return
     const [x,z,f]=at.split(',').map(Number)
     if(Math.abs(x)<=30000&&Math.abs(z)<=30000&&f>.004&&f<=5.6)focus({x,z},f)
   },
   focus,fitAll,pinMode
 }
}

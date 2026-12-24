const by=id=>document.getElementById(id)
const metres=n=>n.toFixed(1)+' m'
const details=[
  ['Leaving Diouri','On the right, the café gives way to low courtyard walls. The turn ahead has no matching street photograph.'],
  ['Two courtyards','The first estimate had evenly spaced street trees. The two dates suggest a more open approach and taller trees beyond the junction.'],
  ['By the garden wall','Look across the junction. A building set well back from the street used to have a blank ground floor. Its new door and shutters are inferred.'],
  ['The triangle','On the left, a group of overlapping crowns fills the wedge behind the pavement. The model splits this broad patch into several trees.'],
  ['Turning right','A lower tree marks the near corner. The game keeps the two crossing streets clear even where a crown extends over a kerb.'],
  ['Rue Al Maamora','Look to the left of the car. Low green cover is visible in the 2021 data. There is little evidence for two straight rows of tall trees.'],
  ['Crossing Rue Tarfaya','The change from green to pale is clearest on the vegetation layer. The index describes a mixed patch of ground and leaves.'],
  ['The last block','The new model keeps this street more open. A blank patch on the map can also mean the prediction missed a tree.'],
  ['Back to the avenue','The return continues to Avenue Far. Near the station we have street photographs again.']
]
const unpack=async string=>{
 const packed=Uint8Array.from(atob(string),n=>n.charCodeAt(0))
 const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function start(){
 const response=await fetch('data/maamora.json')
 if(!response.ok)throw Error('No data')
 const {field,crowns,beds,angle,streets,roofs,views,route}=await response.json()
 const {x,z,side}=field
 const height=await unpack(field.height),median=await unpack(field.median)
 if(height.length!==side*side||median.length!==height.length)throw Error('Grid size')
 const canvas=by('map'),g=canvas.getContext('2d'),scale=canvas.width/side
 const pixel=(x0,z0)=>Math.floor(x0-x)+side*Math.floor(z0-z)
 const layer=by('layer'),tree=by('tree')
 const lerp=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t))
 const colours=[[235,227,207],[157,187,115],[33,121,96],[7,62,53]]
 function paint(u){
   const v=3*Math.min(.99999,Math.max(0,u))
   const i=Math.floor(v)
   return 'rgb('+lerp(colours[i],colours[i+1],v-i).join(',')+')'
 }
 function path(ring){
   g.beginPath()
   for(const [a,b] of ring)g.lineTo(a,b)
 }
 function disk(a,b,r,colour,stroke,width){
   g.beginPath()
   g.arc(a,b,r,0,2*Math.PI)
   g.fillStyle=colour
   g.fill()
   if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
 }
 function label(text,a,b,rotation=0,size=3.62){
   g.save()
   g.translate(a,b)
   g.rotate(rotation)
   g.textAlign='center'
   g.textBaseline='middle'
   g.font='bold '+(scale*size)+'px sans-serif'
   g.scale(1/scale,1/scale)
   g.lineWidth=scale*1.02
   g.strokeStyle='#fcf8ed'
   g.strokeText(text,0,0)
   g.fillStyle='#243f41'
   g.fillText(text,0,0)
   g.restore()
 }
 for(const [i,[a,b,h]] of crowns.entries()){
   tree.add(new Option('Tree '+String(i+1).padStart(2,'0')+'  ·  '+h+' m high',i))
 }
 let position=1,variant='new'
 function draw(){
   const v=layer.value
   const plan=v==='plan',green=v==='median'
   g.setTransform(scale,0,0,scale,-x*scale,-z*scale)
   g.fillStyle='#ebe3cf'
   g.fillRect(x,z,side,side)
   if(!plan){
     const colors=Array.from({length:256},(_,i)=>paint(green?(i*.008-1-.051)/.51:i/16))
     const samples=green?median:height
     for(let i=0;i<samples.length;i++){
       g.fillStyle=colors[samples[i]]
       g.fillRect(x+i%side,z+Math.floor(i/side),1,1)
     }
   }
   if(plan)for(const rings of beds){
     for(const [i,ring] of rings.entries()){
       path(ring)
       g.fillStyle=i?'#ebe3cf':'#b6c985'
       g.fill()
     }
   }
   for(const roof of roofs){
     path(roof)
     g.fillStyle='#98786366'
     g.fill()
     g.lineWidth=.37
     g.strokeStyle='#785d4b95'
     g.stroke()
   }
   g.lineJoin=g.lineCap='round'
   for(const [w,points] of streets){
     path(points)
     g.lineWidth=w
     g.strokeStyle=plan?'#fffdf6':'#fffdf6c2'
     g.stroke()
   }
   label('Rue Al Maamora',238.5,-87,-Math.PI/2,4.02)
   label('Rue Tarfaya',274,-113.5,0,4.07)
   label('Rue Moussa Bnou Noussair',186,-87,-.863,3.91)
   const {x:a,z:b,yaw}=views[position]
   const sideOf=angle=>[a+50*Math.sin(angle),b-50*Math.cos(angle)]
   path([[a,b],sideOf(yaw-.68),sideOf(yaw+.68),[a,b]])
   g.fillStyle='#2051cf21'
   g.fill()
   g.strokeStyle='#1455ac96'
   g.lineWidth=.45
   g.stroke()
   path(route)
   g.strokeStyle='#0e4ba9'
   g.lineWidth=.98
   g.stroke()
   disk(a,b,2.86,'#154fae','#fff',.72)
   const selected=Number(tree.value)
   for(const [i,[u,v,h,r]] of crowns.entries()){
     if(plan)disk(u,v,r,paint(h/16),'#044c39',.39)
     if(i===selected)disk(u,v,r,'#ffcb5a36','#fffcf5',1.04)
     if(i===selected)disk(u,v,r,'#ffcb5a18','#9a410e',.57)
     disk(u,v,i===selected?1.86:1.07,'#ffcc6b','#603c1c',.42)
   }
   g.save()
   g.translate(x+12,z+16)
   g.rotate(angle)
   path([[-2,4],[0,-6],[2,4],[0,2]])
   g.fillStyle='#223e3a'
   g.fill()
   g.restore()
   label('N',x+12+9*Math.sin(angle),z+16-9*Math.cos(angle))
   path([[x+9,z+side-9],[x+9,z+side-7],[x+29,z+side-7],[x+29,z+side-9]])
   g.lineWidth=.78
   g.strokeStyle='#173935'
   g.stroke()
   label('20 m',x+19,z+side-12,0,3.38)
   const [u,w,h,r]=crowns[selected],idx=pixel(u,w)
   by('reading').textContent='Estimated spread '+metres(r*2)+'. Height at the trunk cell '+height[idx]+' m. Vegetation index '+(median[idx]*.008-1).toFixed(2)+'.'
   by('min').textContent=green?'0.05 or less':plan?'3 m':'0 or unknown'
   by('max').textContent=green?'0.56':'16 m'
   by('meaning').textContent=green?'Darker cells have a stronger vegetation signal. The source resolution is about ten metres.':plan?
     'Circles show the size of each model crown. Pale green marks the four planting beds. Select a trunk for details.':
     'Darker greens mark taller predicted crowns in June 2019. The selected ring shows the model’s estimate of spread.'
 }
 function show(index){
   position=index
   const {n,t,speed}=views[position]
   const [heading,note]=details[index]
   const version=variant==='old'?'Earlier':'Updated'
   by('place').textContent=heading
   by('detail').textContent=note
   by('street').src='media/maamora-'+n+'-'+variant+'.webp'
   by('street').alt=version+' model · '+heading+'. A red hatchback on the station return.'
   by('film').href='./?frame='+n+'#lap'
   by('caption').textContent=version+' · '+t.toFixed(1)+' s · '+speed+' km/h'
   by('prev').disabled=index===0
   by('next').disabled=index===views.length-1
   by('step').value=String(index+1)
   by('step').setAttribute('aria-valuetext',heading)
   by('count').textContent=(position+1)+' / '+views.length
   for(const id of ['old','new'])by(id).setAttribute('aria-pressed',String(variant===id))
   draw()
 }
 function go(i){
   if(i<0||i>=views.length)return
   history.replaceState(null,'','#frame-'+views[i].n)
   show(i)
 }
 const fromHash=()=>{
   const i=views.findIndex(v=>location.hash==='#frame-'+v.n)
   show(i<0?1:i)
 }
 for(const key of ['old','new'])by(key).onclick=()=>{variant=key;show(position)}
 by('next').onclick=()=>go(position+1)
 by('prev').onclick=()=>go(position-1)
 by('step').oninput=e=>go(+e.target.value-1)
 layer.onchange=tree.onchange=draw
 canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect()
   const a=x+side*(e.clientX-rect.left)/rect.width,b=z+side*(e.clientY-rect.top)/rect.height
   const delta=crowns.map(([u,v])=>Math.hypot(a-u,b-v))
   tree.value=String(delta.indexOf(Math.min(...delta)))
   draw()
 }
 window.addEventListener('hashchange',fromHash)
 fromHash()
 by('loading').hidden=true
 by('study').hidden=false
}
start().catch(error=>{
 console.warn(error)
 by('loading').textContent='The map could not load. Check your connection, then reload this page.'
})

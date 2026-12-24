const by=id=>document.getElementById(id)
const put=(id,s)=>{by(id).textContent=s}
const plural=n=>n.toLocaleString('en-US')
const points=['south','north','tip','crest','train']
function setButtons(key,value){
 for(const b of document.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)))
}
const fix=(n,places=2)=>n.toFixed(places)
const asset=(id,file)=>{by(id).src='media/'+file+'.webp'}
const link=(id,href)=>{by(id).href=href}
const game=id=>'../../play-0.4.0.html?start=dusk&shot='+id
function symbol(svg,name,attributes){
 const node=document.createElementNS('http://www.w3.org/2000/svg',name)
 for(const [key,val]of Object.entries(attributes))node.setAttribute(key,val)
 svg.append(node)
}
function display(photo,overlay,framing,point,photoMark,kerb){
 const [x,y,w,h]=framing
 const el=by(photo),svg=by(overlay)
 el.style.width=100*900/w+'%'
 el.style.height=100*1200/h+'%'
 el.style.left=(-100*x/w)+'%'
 el.style.top=(-100*y/h)+'%'
 svg.replaceChildren()
 svg.setAttribute('viewBox',framing.join(' '))
 if(kerb){
   for(const [a,b]of kerb)symbol(svg,'circle',{cx:a,cy:b,r:9,fill:'#fff',stroke:'#122d35','stroke-width':4})
 }
 if(!point)return
 const [u,v]=point
 for(const [stroke,weight]of [['#081b23',3.2],[photoMark?'white':'#ffbd65',1.45]]){
   const line={stroke,'stroke-width':weight,fill:'none'}
   if(photoMark)symbol(svg,'circle',{cx:u,cy:v,r:5,...line})
   else symbol(svg,'path',{d:'M'+(u-7)+' '+v+'h14M'+u+' '+(v-7)+'v14',...line})
 }
}
async function openStreet(){
 const reply=await fetch('data/west.json')
 if(!reply.ok)throw Error('Missing walk data')
 const {views,curb,strides,wheels,comparisons}=await reply.json()
 let index=0,detail='scene',kind='van',angle=1
 function showVisit(){
    const p=views[index]
    const id=p.picture
    setButtons('time',index)
    by('feature').value=detail
    for(const key of ['start','play','leave'])link(key,game(id))
    link('credit',p.source)
    link('perspective','#view-'+id+'-'+detail)
    put('credit','Photo · '+p.time+' ↗')
    put('light',p.exposure)
    put('meter','Game · '+fix(p.stops,1)+' EV')
    asset('photo','west-photo-'+id)
    asset('render','west-'+id)
    for(const key of ['walk','behind','orbit'])asset(key,'west-'+key+'-'+id)
    let framing=[0,0,900,1200]
    let note=index?'The phone tilts up. The star moves down the frame. The lamps across the road are brighter in the original.':'The low kerb, lamp and train are useful landmarks. Choose a detail to compare its position in both images.'
    const mark=[...p.points,p.check][points.indexOf(detail)]
    if(mark){
      const {name,observed:[a,b],projected:[x,y]}=mark
      framing=[Math.min(675,Math.max(0,a-112.5)),Math.min(900,Math.max(0,b-150)),225,300]
      const error=mark.error??Math.hypot(a-x,b-y)
      note=name+' at 4×. The white ring marks the photograph. The orange cross gives the model estimate, '+fix(error)+' pixels away in the comparison image. '+(detail==='train'?'This point was left out of the fit.':'This point helped fit the camera.')
    }else if(detail==='kerb'){
      note='The six dots mark the kerb edge in this photograph. Across both shots all twelve points fall within '+fix(100*curb.maxDistance,1)+' cm of one fitted line after projection onto the ground. This measures how straight the fit is. The actual kerb position still needs a street survey.'
    }
    display('photo','hand',framing,mark?.observed,true,detail==='kerb'?p.curbPixels:null)
    display('render','model',framing,mark?.projected,false)
    put('result',note)
    const s=p.runs[0]
    put('stride','At 30 frames per second, the two graphics presets covered '+fix(s.walked)+' m in 2.7 seconds. The longest step on High was '+fix(100*s.step,1)+' cm. The camera levelled out and returned to normal exposure as the walk began.')
 }
 function showCar(){
   const name=kind+'-'+angle
   const pair=comparisons.find(t=>t.name===name)
   const label={van:'Delivery van',taxi:'Petit taxi',compact:'Hatchback'}[kind]
   const viewpoint=['front','side','rear'][angle]
   setButtons('kind',kind)
   setButtons('angle',angle)
   link('vehicle','#car-'+name)
   for(const key of ['first','now']){
     asset(key,'fleet-'+key+'-'+name)
     by(key).alt=label+' from the '+viewpoint+(key==='first'?', earlier build':', revised build')
   }
   put('fleet',label+' from the '+viewpoint+'. Traffic paused at '+fix(pair.speed*3.6,1)+' km/h. The camera is '+fix(pair.lens.y-pair.y,2)+' m above the road.')
 }
 function jump(){
   const view=location.hash.match(/^#view-(200990973|200990970)-(scene|train|kerb|south|north|tip|crest)$/)
   const vehicle=location.hash.match(/^#car-(compact|taxi|van)-([012])$/)
   if(view){
     index=views.findIndex(v=>String(v.picture)===view[1])
     detail=view[2]
     showVisit()
     by('study').scrollIntoView?.({block:'start'})
   }else if(vehicle){
     kind=vehicle[1]
     angle=Number(vehicle[2])
     showCar()
     by('traffic').scrollIntoView?.({block:'start'})
   }
   if(location.hash==='#clock')by('clock').open=true
 }
 for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>{index=Number(b.dataset.time);showVisit()}
 for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{kind=b.dataset.kind;showCar()}
 for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{angle=Number(b.dataset.angle);showCar()}
 by('feature').onchange=()=>{detail=by('feature').value;showVisit()}
 by('nose').onclick=()=>{detail='train';showVisit();by('feature').focus();by('study').scrollIntoView?.({block:'start'})}
 const spread=k=>Math.max(...strides.map(s=>s[k]))-Math.min(...strides.map(s=>s[k]))
 put('gain','Across '+strides.length+' two-second walks, the difference between the longest and shortest fell from '+fix(spread('before'))+' m to '+fix(100*spread('after'),1)+' cm. These are simulated frame rates.')
 for(const {hz,target,before,after} of strides){
    const row=document.createElement('tr')
    for(const [i,n] of [hz,fix(target/1000,1),fix(before,3),fix(after,3)].entries()){
      const cell=document.createElement(i?'td':'th')
      if(!i)cell.scope='row'
      cell.textContent=String(n)
      row.append(cell)
    }
    by('runs').append(row)
 }
 put('wheels','A separate '+wheels.seconds+'-second simulation tracked '+wheels.cars+' vehicles at '+wheels.rates.join(', ')+' frames per second. All four wheels matched the distance the vehicle travelled in '+plural(wheels.poses)+' sampled positions, including '+wheels.wraps+' crossings of a route boundary. This measures the motion of the models. It does not measure tyre grip.')
 by('study').hidden=false
 by('loading').hidden=true
 showVisit()
 showCar()
 window.addEventListener('hashchange',jump)
 jump()
}
openStreet().catch(e=>{
 by('loading').hidden=false
 put('loading','The comparisons could not load. The walk and original photos are still linked on this page.')
 console.error(e)
})

const by=id=>document.getElementById(id)
const buttons=[...document.querySelectorAll('button[data-mode]')]
const node=(tag,label,cls)=>{
  const el=document.createElement(tag)
  if(label)el.textContent=label
  if(cls)el.className=cls
  return el
}
const link=(href,txt,cls)=>{
 const a=node('a',txt,cls)
 a.href=href
 return a
}
const streets={
 square:['Station and landmarks','Eight fixed cameras around the square and its approaches.'],
 diouri:['Avenue FAR to Diouri','Watch the stepped corner, continuous shop canopies and balconies as the car turns onto Diouri.'],
 garden:['Al Qadissia','Check the relative positions of the train, walls, treetops and tiled roofs. Some of the houses behind the wall are still unverified.'],
 afghani:['Jamal Eddine Al Afghani','Look for the utility poles, boundary walls and setbacks. The trees and traffic are particularly different from the photograph.'],
 far:['Avenue FAR · east','The corner bays, roof heights and shopfronts are estimates. The construction works visible in 2018 have been left out.'],
 north:['Diouri · north','Check the street width, ridge lines and building heights near the edge of the station study.'],
 idris:['Place Moulay Ismaïl','Follow the line of trees towards the roundabout and look for the small red shelter. The placement of the benches and the spacing of the lamps are estimates.'],
 mansour:['Rue Mansour Dahbi','Look across the turn at the corner blocks and the tree-lined approach. The positions of balconies and shopfronts are approximate.']
}
const details={
 k15:'Above the white wall, look for the pale dish just to the left of the tiled gable. The two narrow trees are farther down the street.',
 k16:'Follow the dish as it moves across the trees. Its projected centre is within a pixel here. The tree heights are estimates.',
 k17:'The foreground pole cuts across the dish in the photograph. The distance between them makes their alignment sensitive to the camera angle.',
 k18:'Compare the new angle on the dish. The two narrow trees have moved across the frame more slowly than the roof.',
 '1224361-325':'Look above the small gate on the left, past the tree and the red shelter. A shuttered window is visible over the white wall.',
 '1224361-328':'Trace the wall past the small gate to the two dark covers. The game still places the lower wall too low in this image.',
 '1224361-329':'The triangular parapet is clearest here. The upper shutters are an estimate from six views. The wall hides the ground floor.',
 '1224361-330':'The left corner of the roof leaves the right edge of the image. This is the least certain angle, with up to 80 pixels of disagreement in the roof study.',
 k210:'Start at the right-hand courtyard. The higher wall behind the pink flowers steps down beside the satellite dish.',
 k212:'Compare the parapet and windows above the courtyard on the right. The lower wall ends behind the blades of the shop grille.',
 k213:'Look for the pink flowers and the canopy on the right. The terrace has an orange edge above the glass wind screen.',
 k214:'Watch the corner of the low wall give way to the glazed terrace. The plant species and the depth of the courtyard are estimates.',
 k217:'Look up at the enclosed bays over the café. The predicted upper window falls outside the frame here.',
 k218:'The café sign is fictional. Across the side lane compare the first stack of windows and the three dishes above the shop.',
 k221:'The two ends of the sign remain displaced. Follow the white arch over the shop and compare the sign against the corner windows.',
 k222:'Two panels in the game use portions of this photograph. Compare the sign with the separate arch below it.',
 k345:'On the right, trace the three heights of the boundary wall. The panel joints and meter box help place each step.',
 k346:'Follow the upper edge of the right wall down to the railing. Compare the distance to the next streetlight.',
 k350:'Look at the right-hand villa. The iron rail sits above the balustrade, with a gap between the upper floor and the boundary wall.',
 k351:'Compare the balcony corner, pale bars and planting on the right. The height and depth of the upper floor are estimates.',
 k352:'On the left, look for a grey door and the pair of diamond panels. Across Rue Ouargha the blue paint and ochre pier mark the next entrance.',
 k353:'Compare the two sides of Rue Ouargha. The diamond gate and corner pier mark the edge of the school grounds.',
 k357:'Use the 3D / photo slider at the tree line. Check the left roof as the nearest branch leaves the frame. Some leaves still stretch during the turn.',
 k358:'Follow the top of the left corner block. Tree branches can split or double between photographs here.'
}
const landmarks={
 gare:['Place de la Gare','Bertrand SOUBEYRAND','Compare the size of the arches, the perspective of the lattice, the paving and the two rows of palms.'],
 120856001:['Station in daylight','M.Amgas','The centre entrance, palms and paving lines are useful landmarks. The depth of the smaller objects is uncertain.'],
 120699397:['Main entrance','Bertrand SOUBEYRAND','The narrow lens makes small differences in the palms and sign positions easy to see.'],
 172112732:['Station at night','RACHID BAYA','Compare the backlit lattice, pools of light, lamp clusters and people crossing the forecourt.'],
 172113564:['Kénitra-Ville','RACHID BAYA','Check the clock tower, sign, grille and rhythm of the recessed arches.'],
 53530063:['Mosquée Lalla Khadija','Ashraf Ring','The minaret rises above the boundary wall. The base of the tower, tree cover and length of the arcade are estimates.'],
 153918838:['Train monument','Slomaslo','Look at the relationship between the nose, curved support, traffic island and street behind it.'],
 mi:['Rue Ibn Tammam','Mapillary','The camera looks away from the station. This is a wide lens with strong distortion at the edges.']
}
function credit(row){
 const credit=document.createDocumentFragment()
 const cc=row.name==='53530063'?'by/3.0':'by-sa/4.0'
 let url,author
 if(row.drive){
    url='https://kartaview.org/details/'+row.drive+'/'+row.frame
    author='© Grab and KartaView Contributors · contributor 13565 · May 2018'
 }else{
    url=row.name==='mi'?'https://www.mapillary.com/app/?pKey=305029074672702&focus=photo':
      row.name==='gare'?'https://commons.wikimedia.org/wiki/File:Gare_ONCF_TGV_Kenitra.jpg':
      'https://commons.wikimedia.org/?curid='+row.name
    author=landmarks[row.name][1]+(row.name==='mi'?' · 305029074672702':' · Wikimedia Commons')
 }
 credit.append(link(url,author),' · ',link('https://creativecommons.org/licenses/'+cc+'/',cc==='by/3.0'?'CC BY 3.0':'CC BY-SA 4.0'))
 return credit
}
const key=r=>r.drive?'Frame '+r.frame:landmarks[r.name][0]
const label=r=>r.drive?streets[r.area][0]+' · '+key(r):key(r)
async function launch(){
 const response=await fetch('views.json')
 if(!response.ok)throw Error('Could not load the camera catalogue')
 const {version,offscreen,plaza=0,rows}=await response.json()
 if(offscreen||plaza){
   by('method').prepend(
     'We rendered both games in software with WebGL at '+offscreen+' street positions'+
     (plaza?' and '+plaza+' views of the station':'')+'. '+
     'The other '+(rows.length-offscreen-plaza)+' pairs come from an earlier browser run. '+
     'We checked that each pair shares a lens and image dimensions. ')
 }
 const groups=Object.groupBy(rows,r=>r.area)
 const top=['gare','120856001','120699397','172112732','172113564','153918838','53530063','mi']
 groups.square.sort((a,b)=>top.indexOf(a.name)-top.indexOf(b.name))
 const url=new URL(location.href)
 const option=url.searchParams
 let selected=rows.find(r=>r.name===option.get('view'))??groups.square[0]
 let mode=buttons.find(b=>b.dataset.mode===option.get('mode'))?.dataset.mode??'swipe'
 let split=50
 const street=by('street'),pos=by('position'),scrub=by('scrub')
 const pairs=by('pairs')
 const menu=Object.entries(streets)
 street.replaceChildren(...menu.map(([k,[title]])=>new Option(title,k)))
 const stack=()=>groups[selected.area]
 const pictures=r=>[
    {file:r.photo,name:'Photo',short:'Photograph',id:'reference'},
    {file:'before/'+r.name+'.avif',name:'3D · v0.3.7',short:'v0.3.7',id:'before'},
    {file:'after/'+r.name+'.avif',name:'3D · v'+version,short:'v'+version,id:'after'}
 ]
 function enlarge(view){
    by('whole').src=view.file
    by('singleTitle').textContent=view.name+' · '+label(selected)
    by('whole').alt=by('singleTitle').textContent
    by('singleNote').replaceChildren(view.id==='reference'?credit(selected):'In game · '+view.name+' · 3D scene at the estimated position')
    by('single').showModal()
 }
 let ticket=0
 async function draw(){
   const id=++ticket
   by('error').hidden=true
   pairs.setAttribute('aria-busy','true')
   pairs.replaceChildren()
   pairs.style.setProperty('--ratio',selected.ratio)
   pairs.classList.toggle('single',mode!=='split')
   const list=pictures(selected)
   if(mode==='swipe')list.splice(1,1)
   if(mode==='update')list.shift()
   const load=list.map(item=>{
      const img=new Image()
      img.alt=item.name+' · '+label(selected)
      img.src=item.file
      return img
   })
   by('loadingImage').hidden=false
   try{await Promise.all(load.map(img=>img.decode()))}
   catch(e){
     if(id===ticket){by('error').hidden=false;by('loadingImage').hidden=true;pairs.setAttribute('aria-busy','false')}
     return
   }
   if(id!==ticket)return
   by('loadingImage').hidden=true
   if(mode==='split'){
      list.forEach((item,i)=>{
        const figure=node('figure'),caption=node('figcaption'),btn=node('button')
        caption.append(node('b','0'+(i+1)),item.name)
        btn.setAttribute('aria-label','Expand '+item.name)
        btn.append(load[i],node('span','⤢','expand'))
        btn.onclick=()=>enlarge(item)
        figure.append(caption,btn)
        pairs.append(figure)
      })
   }else{
      const [left,right]=load
      const clip=node('div',null,'clip')
      clip.append(left)
      const divider=node('input')
      divider.type='range';divider.min='0';divider.max='100';divider.value=split
      divider.setAttribute('aria-label','Reveal '+list[0].name+' on the left and '+list[1].name+' on the right')
      const l=node('span',list[0].name,'badge left'),r=node('span',list[1].name,'badge right')
      const adjust=()=>{
         split=divider.valueAsNumber
         pairs.style.setProperty('--split',split+'%')
         l.hidden=split<20;r.hidden=split>78
         divider.setAttribute('aria-valuetext',split+'% '+list[0].name+', '+(100-split)+'% '+list[1].name)
      }
      divider.oninput=adjust
      divider.ondblclick=()=>{divider.value=50;adjust()}
      pairs.append(right,clip,l,r,node('div',null,'ruler'),divider)
      adjust()
   }
   pairs.setAttribute('aria-busy','false')
 }
 function describe(){
    const r=selected
    const title=label(r)
    document.title=title+' · Kenitra GTA'
    by('area').textContent=r.drive?'KartaView '+r.drive+' / May 2018':'Station district'
    by('viewTitle').textContent=title
    by('caption').textContent=details[r.name]??landmarks[r.name]?.[2]??streets[r.area][1]
    by('citation').replaceChildren(credit(r))
    const m=r.status
    const pixels=m?m.stopped.toLocaleString('en-US'):''
    by('summary').textContent=m?'Photo mode at '+r.width+' × '+r.height+' · '+pixels+' differing pixels at rest.'+
      (m.moving!==undefined?' '+m.moving.toLocaleString('en-US')+' at '+m.speed+' km/h in the route test.':'')+
      ' This checks photo playback only.':'Additional camera estimate outside the guided drives. Both models use the same lens. The photograph is for comparison only.'
    by('settings').textContent='Horizontal field of view '+r.hfov+'° · Camera elevation '+r.y+' m'
    const settings=[['Local x',r.x+' m'],['Local y',r.y+' m'],['Local z',r.z+' m'],['Yaw',r.yaw+'°'],['Pitch',r.pitch+'°'],['Roll',r.roll+'°'],['Horizontal field of view',r.hfov+'°']]
    by('pose').replaceChildren(...settings.map(([term,val])=>{
       const block=node('div');block.append(node('dt',term),node('dd',val));return block
    }))
    const shots=pictures(r)
    if(r.refit){
       const p=r.refit
       by('settings').append(' · The pair uses an earlier camera fit. The playable model now has an updated angle.')
       by('pose').append(node('dt','Updated game view'),node('dd','x '+p.x+' m · y '+p.y+' m · z '+p.z+' m · yaw '+p.yaw+'° · pitch '+p.pitch+'° · roll '+p.roll+'° · horizontal field of view '+p.hfov+'°'))
       shots.unshift({file:'later/'+r.name+'.avif',name:'v'+version+' · later model and updated angle',short:'Updated angle',id:'refit'})
    }
    by('photos').replaceChildren(...shots.map(item=>{
       const btn=node('button',item.short+' ⤢','line btn')
       btn.onclick=()=>enlarge(item)
       return btn
    }))
    const atlas='../city/?layer=blocks'
    by('inspect').href=atlas+'&at='+r.x+','+r.z+',2.3'+(r.plots.length?'&plot='+encodeURIComponent(r.plots[0][0]):'')
    by('buildings').replaceChildren(...r.plots.map(([id,name])=>link(atlas+'&plot='+encodeURIComponent(id),name+' ↗','btn')))
    const game='../../../play-'+version+'.html'
    by('play').textContent=r.game?'Play this view ↗':r.plots.length?'Visit on foot ↗':'Play from station ↗'
    by('play').href=game+(r.game?'?photo='+r.name:r.plots.length?'?start=building&plot='+encodeURIComponent(r.plots[0][0]):'')
 }
 function choose(row){
    selected=row
    street.value=row.area
    const set=stack(),index=set.indexOf(row)
    if(pos.dataset.area!==row.area){
       pos.replaceChildren(...set.map(p=>new Option(key(p),p.name)))
       pos.dataset.area=row.area
    }
    pos.value=row.name
    scrub.max=set.length-1;scrub.value=index
    scrub.setAttribute('aria-valuetext',key(row))
    by('counter').textContent=String(index+1).padStart(2,'0')+' / '+String(set.length).padStart(2,'0')
    by('span').textContent=row.drive?'Sequence '+row.drive:'Station district'
    buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
    option.set('view',row.name);option.set('mode',mode)
    history.replaceState(null,'',url)
    describe()
    draw()
 }
 by('loading').hidden=true
 document.querySelector('main').hidden=false
 const move=step=>{
   const set=stack()
   choose(set[(set.indexOf(selected)+step+set.length)%set.length])
 }
 street.onchange=()=>choose(groups[street.value][0])
 pos.onchange=()=>choose(stack()[pos.selectedIndex])
 scrub.oninput=()=>choose(stack()[scrub.valueAsNumber])
 by('retry').onclick=draw
 by('back').onclick=()=>move(-1);by('next').onclick=()=>move(1)
 buttons.forEach(btn=>btn.onclick=()=>{mode=btn.dataset.mode;choose(selected)})
 document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select')||document.querySelector('dialog[open]'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault()
       move(e.key==='ArrowRight'?1:-1)
    }else if(['1','2','3'].includes(e.key))buttons[Number(e.key)-1].click()
 })
 let timer
 by('share').onclick=async()=>{
   const snack=by('snack')
   clearTimeout(timer)
   try{await navigator.clipboard.writeText(url.href);snack.textContent='View link copied.'}
   catch{snack.textContent='Copy this view from the address bar.'}
   snack.hidden=false
   timer=setTimeout(()=>snack.hidden=true,2600)
 }
 by('about').onclick=()=>by('info').showModal()
 by('camera').onclick=()=>by('measurements').showModal()
 for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close()
 choose(selected)
}
launch().catch(err=>{by('loading').hidden=false;by('loading').textContent='Could not open the comparisons. Please reload the public page.';console.error(err)})

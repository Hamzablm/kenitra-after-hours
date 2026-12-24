export const blockColours={front:'#7ad1bb',roof:'#edb456',missing:'#a59aba'}
export const statusText={front:'Frontage reference',roof:'Roof only',missing:'No matched photograph'}
export const blockName=b=>b.name||'Building '+String(b.no).padStart(3,'0')

const by=id=>document.getElementById(id)
const key=b=>String(b.no).padStart(3,'0')
const source=b=>b.id.startsWith('osm:')?'OpenStreetMap':b.id.startsWith('ms:')?'Microsoft':'Photo estimate'
const metres=n=>Number(n.toFixed(1))+' m'

export function study(data,photos,game,{make,facts,enlarge,link,correct,choose}){
 const {plots}=data
 const count=status=>plots.filter(b=>b.status===status).length
 const filters=[['','All buildings'],['front','Frontage reference'],['roof','Roof only'],['missing','Missing photos']]
 by('evidence').replaceChildren(...filters.map(([value,title])=>new Option(title,value)))
 by('buildingNumbers').replaceChildren(...[
   ['Buildings',plots.length],['Frontages',count('front')],['Roofs only',count('roof')],['Missing',count('missing')]
 ].map(([title,number])=>{
   const row=make('div')
   row.append(make('small',title),make('strong',number))
   return row
 }))
 by('shapes').href='../../../map/'+data.version+'/district.json'
 const url=id=>{
   const u=new URL(game)
   u.searchParams.set('start','building')
   u.searchParams.set('plot',id)
   return u.href
 }
 function obstruction(b){
   const scan=b.screening
   const details=by('sightline')
   details.hidden=!scan
   details.open=false
   const button=by('toggleFrame'),image=by('candidatePhoto')
   image.removeAttribute('src')
   button.onclick=null
   button.setAttribute('aria-pressed','false')
   by('candidate').hidden=true
   by('searchSummary').textContent=''
   by('candidateLinks').replaceChildren()
   by('candidateReason').textContent=''
   by('candidateCaption').textContent=''
   if(!scan)return
   const {poses,grid,minimum,depth,preview:[w,h]}=data.sightlines
   const rule='The search tested '+poses+' street views to '+depth+' m. A wall needed at least '+minimum+' visible pixels on a '+grid.join(' × ')+' grid.'
   const holder=by('candidate')
   holder.hidden=!scan.view
   if(!scan.view){
     by('searchSummary').textContent='No face reached the threshold. '+rule+' This leaves the frontage unchecked. A street-level view from another direction could help.'
     return
   }
   const [x,y,right,bottom]=scan.bounds
   const px=w/grid[0],py=h/grid[1]
   // Bounds are inclusive positions on the half-resolution search grid.
   const box=by('projection')
   Object.assign(box.style,{left:100*x/w+'%',top:100*y/h+'%',
      width:100*(right-x+px)/w+'%',height:100*(bottom-y+py)/h+'%'})
   const identity='KartaView '+scan.drive+' / '+scan.frame
   by('candidateCaption').textContent='View checked · '+scan.frame
   const toggle=showModel=>{
     button.setAttribute('aria-pressed',String(showModel))
     image.src=showModel?'../compare/after/'+scan.view+'.avif':scan.src
     image.alt=(showModel?'Game model':'Street photograph')+' with the predicted area for '+blockName(b)+' outlined'
     by('switchCaption').textContent=showModel?'Show photo':'Show model'
     button.onclick=()=>toggle(!showModel)
   }
   toggle(false)
   by('candidateReason').textContent=scan.note
   by('candidateLinks').append(link('Inspect at full size ↗','../compare/?mode=split&view='+scan.view),
     link(identity+' ↗',photos.source+scan.drive+'/'+scan.frame))
   const labels=scan.candidates===1?'the only candidate':'the largest candidate from '+scan.candidates+' views'
   by('searchSummary').textContent='The outline marks '+labels+'. '+rule+
     ' The calculation uses the estimated buildings. Trees, garden walls and traffic can hide them.'
 }
 function sources(b){
   const e=by('sources')
   e.replaceChildren(link('Compare your own photo ↗','../field/?camera='+encodeURIComponent(b.id)))
   if(b.sources)for(const [label,href]of b.sources)e.append(link(label,href))
   const first=b.references[0]
   const landmark={'osm:451615701':'53530063','osm:452316646':'172113564','osm:526768142':'gare'}[b.id]
   const frame=first?.[1],drive=first?.[0]
   const playable=drive===1224381&&frame>=178&&frame<=230||drive===1224361&&frame>=345&&frame<=386||drive===1224367&&frame>=0&&frame<=23
   const picture=first?(playable?'k'+frame:drive+'-'+frame):landmark
   if(picture)e.prepend(link('Compare both versions with the photo ↗','../compare/?mode=split&view='+picture))
   if(b.references.length){
     const row=make('div',null,'refs')
     for(const [sequence,frame] of b.references){
       const view=link(String(frame),photos.source+sequence+'/'+frame)
       view.title='KartaView '+sequence+' / '+frame
       view.setAttribute('aria-label',view.title)
       row.append(view)
     }
     e.append(make('p','KartaView · May 2018','eyebrow'),row)
   }
   const c=by('creditsPlot')
   c.replaceChildren()
   if(b.id.startsWith('osm:'))c.append('Outline · ',link('OpenStreetMap way '+b.id.slice(4),'https://www.openstreetmap.org/way/'+b.id.slice(4)),'. ')
   else if(b.id.startsWith('ms:'))c.append('Outline · ',link('Microsoft Global ML Building Footprints','https://github.com/microsoft/GlobalMLBuildingFootprints'),', CDLA Permissive 2.0. ')
   else c.append('Approximate outline inferred from street photographs. ')
   if(b.references.length||b.screening?.view)c.append(photos.credit,' · ',link(photos.license,photos.licenseUrl),'. ')
   if(b.rights)c.append(b.rights+' ')
   c.append(link('Sources and adaptations','../#sources'),'.')
 }
 function show(b){
   const v=b.view
   const title=blockName(b)
   document.title=title+' · Kénitra street atlas'
   by('record').textContent=key(b)+' / '+plots.length
   by('building').textContent=title
   by('streetName').replaceChildren(make('b','Near '+b.street),make('span',b.id))
   by('visitPlot').href=url(b.id)
   by('flagPlot').onclick=()=>correct(v?.door??b)
   by('streetImage').hidden=!v
   by('screenedLabel').textContent=v?.blocker?'Behind '+key(v.blocker):'In game · On foot'
   const next=by('showNear')
   next.hidden=!v?.blocker
   next.textContent=v?.blocker?'See building '+key(v.blocker)+' in front':''
   next.onclick=v?.blocker?()=>choose(v.blocker.id):null
   if(v){
     const image=by('pavement')
     image.src='front/'+v.file
     image.alt=v.blocker?'Building '+key(v.blocker)+' in front of '+title:'In-game approach to '+title+' near '+b.street
     by('streetImage').onclick=()=>enlarge(image.src,image.alt,
       'On foot · v'+data.version+' · '+metres(v.distance)+' from the selected wall. Some views include intervening buildings or trees.')
   }
   const h=by('statusTitle')
   h.textContent=statusText[b.status]
   h.style.setProperty('--swatch',blockColours[b.status])
   const notes=[]
   if(v?.blocker){
     notes.push('Building '+key(v.blocker)+' hides this frontage. The red wall is '+v.blocker.distance.toFixed(2)+' m from the camera in the model. The photograph needed here would show the building behind it.')
   }
   if(b.detail)notes.push(b.detail)
   else if(b.status==='front')notes.push('The photograph suggests a nearby façade. The assignment to this outline is uncertain.')
   if(b.status==='missing')notes.push('The doors, windows and finish here are illustrative. A photograph from the public street would help identify the frontage.')
   if(b.status==='roof')notes.push('No ground-level frontage match yet.')
   if(b.setback)notes.push(b.setback)
   by('observationPlot').textContent=notes.join(' ')
   obstruction(b)
   sources(b)
   const sizes=[['Outline',source(b)],['Main volume',metres(b.modelHeight)],['Storeys',b.modelLevels]]
   if(b.ridge)sizes.push(['Ridge',metres(b.ridge)])
   if(b.podium)sizes.push(['Podium',metres(b.podium)])
   if(b.visualInset)sizes.push(['Setback',metres(b.visualInset)])
   if(b.confidence)sizes.push(['Photo match',b.confidence])
   if(v)sizes.push(['View distance',metres(v.distance)])
   facts(by('dimensions'),sizes)
   by('estimates').textContent=({
     'mapped floors':'The map gives the floor count. Height is estimated.',
     'mapped':'The height is from the map.',
     'estimate from images':'Height is estimated from photographs.',
     'estimate':'The floor count and height are estimates.'
   })[b.heightSource]+(b.shell?' The map shows the source outline and the adjusted footprint.':'')+
     (v&&!v.sight&&!v.blocker?' The ground-level sight line may be blocked.':'')
   by('plotDetail').scrollTop=0
 }
 return {url,show,
   keywords:b=>[b.no,key(b),b.id,b.name,b.kind,source(b),b.street,statusText[b.status],b.detail,b.screening?.note,b.screening?.view,...b.references.flat()].join(' '),
   button:b=>{
     const btn=make('button')
     const number=make('span',key(b),'id blockId')
     number.style.setProperty('--swatch',blockColours[b.status])
     btn.append(number,make('span',b.name||b.street))
     btn.title=b.id+' · '+statusText[b.status]
     btn.setAttribute('aria-label',key(b)+' · '+(b.name||b.street)+' · '+statusText[b.status])
     return btn
   }
 }
}

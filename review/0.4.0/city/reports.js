import {inside} from './cartography.js'

export const topics=['Map correction','Missing detail','Performance','Controls','Progress or save','What brought me back']
const states=['New','Investigating','Ready to retest','Verified']
const fileType='kenitra-playtest-review-1'
const by=id=>document.getElementById(id)
const valid=(test)=>{if(!test)throw Error('Invalid report')}
const fold=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
const string=(s,n)=>typeof s==='string'&&s.length<=n
const distance=(a,b)=>Math.hypot(a.x-b[0],a.z-b[1])

export function readReport(raw,city,version){
  valid(raw&&raw.build===version&&topics.includes(raw.category))
  const {x,z}=raw.pin??{}
  valid(Number.isFinite(x)&&Number.isFinite(z)&&inside(city.limit,{x,z}))
  valid(string(raw.note,520)&&raw.note.trim()&&string(raw.scene,520))
  valid(string(raw.performance??'',520)&&string(raw.place??'',520))
  const pin={x,z}
  const nearest=city.towns.reduce((a,b)=>distance(pin,a)<distance(pin,b)?a:b)
  // Import a fixed set of text and numeric fields, never an HTML fragment,
  // user-supplied URL, save data or an uploaded file name.
  return {
    build:version,category:raw.category,pin,place:raw.place||nearest[2],
    scene:raw.scene,note:raw.note.trim(),performance:raw.performance||''
  }
}
function readBatch(content,city,version){
  const raw=JSON.parse(content)
  if(raw?.type!==fileType)return [{report:readReport(raw,city,version),state:states[0],follow:''}]
  valid(raw.build===version&&Array.isArray(raw.items)&&raw.items.length)
  return raw.items.map(row=>{
    valid(states.includes(row.state)&&string(row.follow,720))
    return {report:readReport(row.report,city,version),state:row.state,follow:row.follow}
  })
}
function idOf(row){
  const {build,category,pin,scene,note,performance}=row.report
  return JSON.stringify([build,category,pin.x,pin.z,scene,note,performance])
}
export function pinLink(game,version,pin){
  const url=new URL(game)
  const item={build:version,category:topics[0],pin:{x:pin.x,z:pin.z},
    scene:'Street atlas',note:'Check this spot on the map.'}
  const raw=new TextEncoder().encode(JSON.stringify(item))
  url.hash='feedback='+btoa(String.fromCharCode(...raw)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
  return url.href
}
export function countReports(rows,version){
  return {
    type:'kenitra-report-counts-1',build:version,reports:rows.length,
    counts:topics.map(category=>({
      category,
      byStatus:Object.fromEntries(states.map(state=>[state,rows.filter(row=>row.state===state&&row.report.category===category).length]))
    }))
  }
}

export function reportReview(city,version,game,locate){
  const dialog=by('reports')
  const imports=by('imports'),which=by('which'),stage=by('stage'),topic=by('topic')
  const receipt=by('fileReceipt'),status=by('importResult')
  const words=by('words'),resolution=by('resolution'),follow=by('followUp')
  const rows=[],ids=new Map()
  let active,visible=[],epoch=0
  function labels(element,entries,prefix){
    element.replaceChildren(...entries.map(text=>new Option(text,text)))
    if(prefix){element.prepend(new Option(prefix,''));element.value=''}
  }
  labels(stage,states,'All statuses')
  labels(topic,topics,'All topics')
  labels(resolution,states)
  const label=row=>'#'+(rows.indexOf(row)+1)
  function show(row){
    active=row
    by('selectedNote').hidden=!active
    by('prevReport').disabled=by('nextReport').disabled=visible.length<2
    by('reviewCount').textContent=active?
      (visible.indexOf(active)+1)+' of '+visible.length+' matches · '+rows.length+' total':
      'No matches · '+rows.length+' total'
    if(!active){
      for(const id of ['topicTitle','context','message','measure'])by(id).textContent=''
      by('testPin').removeAttribute('href')
      follow.value=''
      return
    }
    const {report:r,state,follow:note}=active
    which.value=String(rows.indexOf(active))
    by('topicTitle').textContent=r.category+' · '+label(row)
    by('context').textContent=[r.place,r.scene].filter(Boolean).join('\n')
    by('message').textContent=r.note
    by('measure').textContent=r.performance
    by('testPin').href=pinLink(game,version,r.pin)
    resolution.value=state
    follow.value=note
  }
  function filter(){
    const phrase=fold(words.value.trim())
    visible=rows.filter(row=>{
      const r=row.report
      return (!stage.value||stage.value===row.state)&&(!topic.value||topic.value===r.category)&&
        fold([label(row),r.place,r.note,r.scene,r.performance,row.follow,r.pin.x,r.pin.z].join(' ')).includes(phrase)
    })
    which.replaceChildren(...visible.map(row=>
      new Option(label(row)+' · '+row.state+' · '+row.report.place,String(rows.indexOf(row)))))
    by('workList').hidden=!rows.length
    by('forgetList').disabled=!rows.length
    show(visible.includes(active)?active:visible[0])
  }
  function reset(){
    stage.value=topic.value=words.value=''
    filter()
  }
  function open(){
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    if(rows.length&&active)which.focus()
    else imports.focus()
  }
  by('readReports').onclick=by('backToList').onclick=open
  imports.onchange=async()=>{
    const files=Array.from(imports.files)
    if(!files.length)return
    imports.value=''
    const token=++epoch
    let added=0,same=0,bad=0,conflicts=0
    status.textContent='Reading local files…'
    receipt.textContent=''
    for(const file of files){
      try{
        // Keep an accidental game archive, video or full album out of memory.
        valid(file.size<=8*1024*1024)
        const items=readBatch(await file.text(),city,version)
        if(token!==epoch)return
        for(const row of items){
          const id=idOf(row)
          const existing=ids.get(id)
          if(existing){
            const annotated=row.state!==states[0]||row.follow
            if(annotated&&(existing.state!==row.state||existing.follow!==row.follow)){
              if(existing.state===states[0]&&!existing.follow){
                existing.state=row.state
                existing.follow=row.follow
              }else conflicts++
            }else same++
            continue
          }
          ids.set(id,row)
          rows.push(row)
          added++
        }
      }catch{bad++}
    }
    if(token!==epoch)return
    status.textContent=added+' added · '+same+' repeats'+
      (bad?' · '+bad+' unreadable files or wrong version. Choose v'+version+' reports up to 8 MB each.':'')+
      (conflicts?' · '+conflicts+' conflicting reviews. Kept the changes in this tab.':'')
    reset()
  }
  by('forgetList').onclick=()=>{
    epoch++
    ids.clear()
    rows.length=0
    imports.value=''
    receipt.textContent=''
    if(!by('reviewBack').hidden)locate(null)
    by('reviewBack').hidden=true
    by('pinNumber').textContent=''
    status.textContent='List cleared. Your original files are unchanged.'
    reset()
    imports.focus()
  }
  topic.onchange=stage.onchange=words.oninput=filter
  which.onchange=()=>show(rows[Number(which.value)])
  resolution.onchange=()=>{
    if(!active)return
    active.state=resolution.value
    receipt.textContent='Changes stay in this tab until you save the review.'
    filter()
  }
  follow.oninput=()=>{
    if(!active)return
    active.follow=follow.value
    receipt.textContent='Changes stay in this tab until you save the review.'
  }
  function move(delta){
    if(!visible.length)return
    show(visible[(visible.indexOf(active)+delta+visible.length)%visible.length])
  }
  by('prevReport').onclick=()=>move(-1)
  by('nextReport').onclick=()=>move(1)
  by('viewNote').onclick=()=>{
    if(!active)return
    dialog.close()
    by('pinNumber').textContent='Report '+label(active)
    by('reviewBack').hidden=false
    locate(active.report.pin,'Report '+label(active))
  }
  function save(privateFile){
    if(!rows.length)return
    const data=privateFile?{type:fileType,build:version,items:rows}:countReports(rows,version)
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
    const a=document.createElement('a')
    a.download='kenitra-'+version+(privateFile?'-private-review.json':'-report-counts.json')
    a.href=URL.createObjectURL(blob)
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    receipt.textContent=privateFile?'Prepared a private copy including comments.':'Prepared counts without comments or pins.'
  }
  by('saveList').onclick=()=>save(true)
  by('saveTally').onclick=()=>save(false)
  dialog.addEventListener('close',()=>{
    if(location.hash==='#reports')history.replaceState(null,'',location.pathname+location.search)
  })
  if(location.hash==='#reports')open()
}

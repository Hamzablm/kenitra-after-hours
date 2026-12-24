// Position and heading differences between consecutive displayed frames.
// Preserve the sign of a turn when the Euler angle wraps around at ±π.
export function cameraSamples(data) {
  const lap=!!data.trace
  const rows=lap?data.trace:data.path
  const active=new Set()
  const key=k=>k.replace(/^Key/,'').toUpperCase()
  let event=0,previous
  return rows.map((row,i)=>{
    const [x,y,z,yaw]=lap?row.camera:[row[10],row[11],row[12],data.replayedAngles[i][0]]
    let change=0,turn=0
    if(previous) {
      change=Math.hypot(x-previous.x,y-previous.y,z-previous.z)
      const delta=yaw-previous.yaw
      turn=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI
    }
    previous={x,y,z,yaw}
    const input=new Set(lap?row.inputs.map(key):[])
    if(lap&&i&&row.aim!==rows[i-1].aim)input.add('Mouse')
    if(!lap)while(data.inputs[event]?.[0]===i){
      const [,code,down]=data.inputs[event++]
      if(code.startsWith('pointer')){
        if(code==='pointermove')input.add('Mouse')
      }else if(down){
        active.add(key(code))
        input.add(key(code))
      }else active.delete(key(code))
    }
    return {change,turn,input:[...new Set([...active,...input])].join(' + ')||'—'}
  })
}

export function attachInspector(film,data,update){
  const doc=film.ownerDocument
  const win=doc.defaultView
  const video=film.querySelector('video')
  const panel=doc.createElement('details')
  const name=film.id==='lap'?'Station lap':'River trip'
  const samples=cameraSamples(data)
  const last=samples.length-1
  const frame=seconds=>Math.min(last,Math.max(0,Math.floor(seconds*data.fps+1e-5)))
  const highest=field=>samples.reduce((best,v,i)=>Math.abs(v[field])>Math.abs(samples[best][field])?i:best,0)
  const farthest=highest('change'),sharpest=highest('turn')
  const text=doc.createElement('summary')
  text.textContent='Inspect camera motion'
  panel.className='inspect'
  panel.append(text)
  const label=doc.createElement('p')
  label.textContent='The graph shows how far the camera moves between frames. Pause on a turn or use the arrow keys on the slider.'+
    (film.id==='lap'?'':' Camera angles here come from the input replay.')
  panel.append(label)
  const svg=(tag,attributes)=>{
    const el=doc.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [name,val]of Object.entries(attributes))el.setAttribute(name,String(val))
    return el
  }
  const chart=svg('svg',{viewBox:'0 0 800 64',preserveAspectRatio:'none','aria-hidden':true})
  const bins=new Float64Array(800)
  for(const [i,s]of samples.entries()){
    const column=Math.round(i/last*799)
    bins[column]=Math.max(bins[column],s.change)
  }
  const maximum=Math.max(samples[farthest].change,.001)
  const curve=Array.from(bins,(v,i)=>i+','+(62-57*v/maximum).toFixed(2)).join(' ')
  const needle=svg('line',{stroke:'#ffbe72','stroke-width':3,y1:0,y2:64})
  chart.append(svg('polygon',{points:'0,64 '+curve+' 799,64',fill:'#4a8b88'}),
    svg('polyline',{points:curve,stroke:'#9cded8',fill:'none','stroke-width':1.5}),needle)
  const scrub=doc.createElement('input')
  scrub.type='range'
  scrub.max=String(last)
  scrub.min='0'
  scrub.step='1'
  scrub.setAttribute('aria-label',name+' frame')
  const actions=doc.createElement('div')
  const button=(label,action,title)=>{
    const b=doc.createElement('button')
    b.type='button'
    b.textContent=label
    b.setAttribute('aria-label',name+' · '+(title??label))
    b.onclick=action
    actions.append(b)
    return b
  }
  const info=doc.createElement('div')
  info.className='readings'
  const values=['Frame','Movement','Turn','Input'].map(caption=>{
    const p=doc.createElement('span')
    p.textContent=caption
    const b=doc.createElement('b')
    p.append(b)
    info.append(p)
    return b
  })
  const bookmark=doc.createElement('a')
  bookmark.textContent='Link to frame ↗'
  let selected=0,pending
  function point(index){
    selected=index
    const s=samples[index]
    scrub.value=String(index)
    scrub.setAttribute('aria-valuetext','Frame '+index+' of '+last)
    needle.setAttribute('x1',index*799/last)
    needle.setAttribute('x2',index*799/last)
    values[0].textContent=String(index)+' / '+last
    values[1].textContent=s.change.toFixed(3)+' m'
    values[2].textContent=(Math.abs(s.turn)<.005?0:s.turn).toFixed(2)+'°'
    values[3].textContent=s.input
    back.disabled=index===0
    next.disabled=index===last
    bookmark.href='?frame='+index+'#'+film.id
  }
  function commit(){
    if(pending===undefined)return
    const i=pending
    pending=undefined
    // Seek to the middle of the exposure to avoid roundoff at a boundary.
    video.currentTime=(i+.5)/data.fps
    update()
  }
  function seek(index){
    video.pause()
    pending=Math.min(last,Math.max(0,index))
    point(pending)
    if(video.readyState>0)commit()
    else if(video.networkState===video.NETWORK_EMPTY||video.preload==='none'){
      video.preload='metadata'
      video.load()
    }
  }
  const back=button('−1',()=>seek(selected-1),'Previous frame')
  const next=button('+1',()=>seek(selected+1),'Next frame')
  button('Largest move',()=>seek(farthest))
  button('Sharpest turn',()=>seek(sharpest))
  actions.append(bookmark)
  scrub.oninput=()=>seek(Number(scrub.value))
  chart.onclick=event=>{
    const box=chart.getBoundingClientRect()
    if(box.width>0)seek(Math.round((event.clientX-box.left)*last/box.width))
  }
  video.addEventListener('loadedmetadata',commit)
  video.addEventListener('play',()=>{pending=undefined})
  video.addEventListener('error',()=>{pending=undefined})
  panel.append(chart,scrub,info,actions)
  film.querySelector('.player').append(panel)
  const showLink=()=>{
    const url=new URL(win.location.href)
    const value=url.searchParams.get('frame')
    if(url.hash==='#'+film.id&&/^\d+$/.test(value??'')&&Number(value)<=last){
      panel.open=true
      seek(Number(value))
    }
  }
  panel.addEventListener('toggle',()=>{
    if(panel.open&&pending===undefined)point(frame(video.currentTime))
  })
  point(frame(video.currentTime))
  showLink()
  return seconds=>{
    if(panel.open&&pending===undefined)point(frame(seconds))
  }
}

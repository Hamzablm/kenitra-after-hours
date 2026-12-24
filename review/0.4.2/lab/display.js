import {suites,tests,screens} from './bench.js'
import {measure} from './meter.js'

const by=id=>document.getElementById(id)
const stage=by('stage')
let result,frame,stop,active=false
const text=(id,s)=>by(id).textContent=s
function timer(seconds){
  const n=Math.floor(seconds)
  return [Math.floor(n/60),n%60].map(q=>String(q).padStart(2,'0')).join(':')
}
function size() {
  if(frame)frame.style.transform='scale('+stage.clientWidth/frame.width+')'
}
window.addEventListener('resize',size)
function paint(values){
  text('rate',values?values.fps.toFixed(1):'—')
  text('high',values?values.p95.toFixed(1)+' ms':'—')
  text('worst',values?Math.round(values.peak)+' ms':'—')
}
function plot(){
  const record=result.scenes[+by('scene').value]
  const key=by('value').value
  const values=record.samples.map(r=>r[key])
  const line=by('line')
  if(!values.length||!values.every(Number.isFinite)) {
    line.setAttribute('d','M0 0')
    text('range',values.length?'This browser did not provide memory measurements.':'No complete intervals in this scene.')
    return
  }
  const last=record.samples.at(-1).s
  const max=Math.max(...values),min=Math.min(...values)
  const y=v=>+(144-142*v/Math.max(.1,max)).toFixed(2)
  const points=['M0 '+y(values[0])]
  values.forEach((value,i)=>{
    const x=+(800*record.samples[i].s/Math.max(.01,last)).toFixed(2)
    points.push('V'+y(value)+' H'+x)
  })
  line.setAttribute('d',points.join(' '))
  const unit=by('value').selectedOptions[0].textContent
  text('range',unit+' · zero to '+max+' · '+min+' minimum · '+values.length+
    (values.length>1?' intervals':' interval')+' over '+last.toFixed(1)+' seconds')
}
function show(){
  const completed=result.scenes.filter(r=>r.complete)
  const target=result.graphics
  const passed=completed.filter(r=>r.overall.fps>=target.goal).length
  const goal=target.goal+' frames a second'
  const valid=completed.filter(r=>r.size[0]===target.width&&r.size[1]===target.height)
  const outcome=completed.length?passed+' of '+completed.length+' completed scenes averaged at least '+goal+'.':'No scene completed.'
  text('verdict',outcome+(valid.length<completed.length?' Check the pixel sizes below. The display changed the requested resolution.':'')+
    (result.stopped?' '+result.stopped:'')+' This result describes this run only.')
  const rows=by('rows')
  const menu=by('scene')
  rows.replaceChildren()
  menu.replaceChildren()
  for(const [i,r]of result.scenes.entries()){
    const name=tests[r.id].name+(r.complete?'':' · partial')
    menu.add(new Option(name,String(i)))
    const v=r.overall
    const tr=document.createElement('tr'),th=document.createElement('th')
    th.scope='row'
    th.textContent=name
    tr.append(th)
    for(const value of [r.size?.join(' × '),r.firstActionMs!=null?(r.firstActionMs/1000).toFixed(2)+' s':null,
        v?.fps,v&&v.p95+' ms',v&&v.peak+' ms',v?.over50]){
      const cell=document.createElement('td')
      cell.textContent=value??'—'
      tr.append(cell)
    }
    rows.append(tr)
  }
  by('summary').hidden=false
  plot()
}
function save(){
  if(active||!result)return
  const notes=by('device').value.trim()
  const data=JSON.stringify({...result,notes},null,2)
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url
  a.download='kenitra-0.4.2-'+result.suite+'-'+result.graphics.height+'p.json'
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),15000)
  text('receipt','Prepared '+a.download+(notes?' with your notes.':' without notes.'))
}
function sceneRun(id,i,plan,screen) {
  const record={id,complete:false,samples:[]}
  result.scenes.push(record)
  const label=tests[id].name+' · '+(i+1)+' of '+plan.cases.length
  text('now','Loading '+label)
  paint(null)
  return new Promise(resolve=>{
    const url=new URL('run.html',location.href)
    url.searchParams.set('quality',screen.quality)
    if(tests[id].start)url.searchParams.set('start',tests[id].start)
    const game=frame=document.createElement('iframe')
    game.title=tests[id].name+' measurement'
    game.tabIndex=-1
    game.width=String(screen.width)
    game.height=String(screen.height)
    game.setAttribute('inert','')
    let close,done=false
    const limit=setTimeout(()=>stop?.('Took too long to load.'),90000)
    function end(){
      if(done)return
      done=true
      clearTimeout(limit)
      game.remove()
      frame=null
      stop=null
      paint(record.overall)
      resolve(record)
    }
    stop=reason=>{
      if(close)close(reason)
      else {record.stopped=reason;end()}
    }
    game.addEventListener('load',()=>{
      if(done)return
      if(close)return stop('The game reloaded during the test.')
      try{
        const w=game.contentWindow
        if(!w.document.getElementById('world'))return stop('The game page could not load.')
        // The version can stay the same across several test builds. Record
        // only the hashed filename, never the page URL or its parameters.
        const entry=w.document.querySelector('script[data-game]')?.dataset.game.split('/').at(-1)
        if(!/^index-[\w-]+\.js$/.test(entry))return stop('Missing game build identifier.')
        record.entry=entry
        close=measure(w,record,plan.seconds,(r,elapsed)=>{
          clearTimeout(limit)
          if(!elapsed){
            text('now',label)
            by('still').hidden=true
          }
          const time=i*plan.seconds+Math.min(plan.seconds,elapsed/1000)
          text('timer',timer(time))
          by('bar').value=time
          paint(r.samples.at(-1))
        },end)
      }catch{stop('Unable to set up this browser for measurement.')}
    })
    game.src=url.href
    stage.append(game)
    size()
  })
}
async function run(){
  if(active)return
  active=true
  const suite=by('suite').value,plan=suites[suite],screen=screens[by('screen').value]
  result={version:'0.4.2',suite,graphics:screen,scenes:[],secondsPerScene:plan.seconds,
    method:'Visible game frame animation intervals. Actual network and cache. Five-second readings and final partial windows. Time in ms except where labelled. Heap in MiB when available.'}
  by('run').hidden=true
  by('choices').disabled=by('save').disabled=true
  by('stop').hidden=false
  by('stop').focus({preventScroll:true})
  by('summary').hidden=true
  by('bar').max=plan.seconds*plan.cases.length
  by('bar').value=0
  text('timer','00:00')
  text('receipt','')
  for(const [i,id]of plan.cases.entries()){
    const record=await sceneRun(id,i,plan,screen)
    by('still').hidden=false
    if(!record.complete){
      result.stopped=record.stopped||'No frames were recorded.'
      break
    }
  }
  active=false
  by('stop').hidden=true
  by('choices').disabled=by('save').disabled=by('run').hidden=false
  const finished=!result.stopped
  if(finished){
    by('bar').value=by('bar').max
    text('timer',timer(by('bar').max))
  }
  text('now',finished?'Finished · Results below':result.stopped)
  text('run','Run again')
  show()
}
by('value').onchange=by('scene').onchange=plot
by('run').onclick=run
by('save').onclick=by('download').onclick=save
by('stop').onclick=()=>stop?.('Stopped early.')
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stop?.('Stopped when the page went into the background.')
})

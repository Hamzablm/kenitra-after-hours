import {Intervals,Route,statistics,stateSample} from './bench.js'

// The controller runs once per animation callback in the same document
// as the game. The outer page updates its chart at most once per second.
export function measure(w,record,seconds,display,end) {
  const doc=w.document
  const c=doc.getElementById('world'),failure=doc.getElementById('problem')
  const limits=seconds*1000
  const driver=new Route(w,record.id)
  let clock,token,done=false,shown=-1000
  function sample(now) {
    const values=clock.sample()
    if(values)record.samples.push({s:+((now-clock.start)/1000).toFixed(2),...values,...stateSample(w,c.dataset)})
  }
  function finish(problem) {
    if(done)return
    done=true
    w.cancelAnimationFrame(token)
    w.removeEventListener('error',reported)
    w.removeEventListener('unhandledrejection',reported)
    c?.removeEventListener('webglcontextlost',lost)
    if(clock){
      sample(clock.previous)
      record.overall=statistics(clock.all)
      record.route={...driver.data}
      if(!problem)try{record.route=driver.finish()}catch(err){problem=err.message}
      if(Math.min(...record.size)<=0)problem='No drawing surface.'
    }
    if(problem)record.stopped=problem
    record.complete=!problem&&!!record.overall
    end()
  }
  const reported=()=>finish('The game encountered an error.')
  const lost=()=>finish('The graphics context was lost.')
  w.addEventListener('error',reported)
  w.addEventListener('unhandledrejection',reported)
  c?.addEventListener('webglcontextlost',lost)
  function tick(now){
    if(done)return
    try{
      if(doc.hidden)return finish('Stopped when the page went into the background.')
      if(doc.documentElement.dataset.measurement==='failed')return finish('Could not start a separate test session.')
      if(failure&&!failure.hidden)return finish('WebGL 2 could not start or stopped responding.')
      if(!clock){
        if(doc.documentElement.dataset.measurement==='local'&&c?.dataset.surface){
          record.firstViewMs=Math.round(w.performance.now())
          record.size=[c.width,c.height]
          record.quality=doc.body.dataset.quality
          driver.start(c.dataset)
          clock=new Intervals(now)
          display(record,0)
        }
      }else{
        const elapsed=now-clock.start
        if(c.width!==record.size[0]||c.height!==record.size[1])return finish('The drawing resolution changed.')
        clock.add(now)
        driver.advance(c.dataset,elapsed)
        if(driver.moved&&record.firstActionMs==null)record.firstActionMs=Math.round(w.performance.now())
        if(clock.total>=5000)sample(now)
        if(elapsed-shown>=1000){
          display(record,elapsed)
          shown=elapsed
        }
        if(elapsed>=limits)return finish()
      }
      if(!done)token=w.requestAnimationFrame(tick)
    }catch(e){finish(e instanceof Error?e.message:'Could not collect the next frame.')}
  }
  token=w.requestAnimationFrame(tick)
  return finish
}

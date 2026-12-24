// Measurements come from the game frame's animation clock. A sample
// contains completed intervals only, including the longest one.
export const tests = {
  station: {name:'Station drive', drive:true},
  souk: {name:'The souk', start:'souk'},
  home: {name:'Apartment', start:'home'},
  roof: {name:'Rooftop stairs', start:'roof'},
  rain: {name:'Drive in the rain', drive:true, rain:true},
  football: {name:'Football', start:'football'}
}
export const suites = {
  short: {seconds:45, cases:['station']},
  city: {seconds:30, cases:Object.keys(tests)},
  hour: {seconds:3600, cases:['station']}
}
export const screens = {
  low: {width:1280,height:720,goal:30,quality:'Low'},
  balanced: {width:1920,height:1080,goal:60,quality:'Balanced'},
  high: {width:1920,height:1080,goal:60,quality:'High'}
}
const ms = n => Math.round(n*100)/100
export function statistics(values) {
  if(!values.length) return null
  const sorted = values.slice().sort((a,b)=>a-b)
  const q = n => ms(sorted[Math.ceil(n*sorted.length)-1])
  const elapsed = values.reduce((a,b)=>a+b,0)
  return {
    frames:values.length,elapsed:ms(elapsed),fps:ms(1000*values.length/elapsed),
    p50:q(.5),p95:q(.95),p99:q(.99),peak:q(1),over50:values.filter(t=>t>50).length
  }
}
export class Intervals {
  all = []
  part = []
  previous
  start
  total = 0
  constructor(now) {
    this.previous=this.start=now
  }
  add(now) {
    const interval=now-this.previous
    if(!Number.isFinite(interval)||interval<=0)return
    this.previous=now
    this.part.push(interval)
    this.all.push(interval)
    this.total+=interval
  }
  sample() {
    const data=statistics(this.part)
    this.part=[]
    this.total=0
    return data
  }
}
export function eventKey(w,code,held) {
  const key=code.startsWith('Key')?code[3].toLowerCase():code==='Space'?' ':code
  w.dispatchEvent(new w.KeyboardEvent(held?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}))
}
function tap(w,code) {
  eventKey(w,code,true)
  eventKey(w,code,false)
}
function setRain(w) {
  tap(w,'Tab')
  const phone=w.document.getElementById('phone')
  if(!phone.open)throw Error('The clock did not open.')
  phone.querySelector('[data-to="sun"]').click()
  const weather=phone.querySelector('select')
  weather.value='Rain'
  weather.dispatchEvent(new w.Event('change'))
  if(phone.querySelector('select').value!=='Rain')throw Error('Rain was unavailable.')
  tap(w,'Tab')
  if(phone.open)throw Error('The weather screen stayed open.')
}
export class Route {
  constructor(w,id) {
    this.w=w
    this.id=id
    this.scene=tests[id]
    this.data={distance:0,maxCrowd:0,contacts:0,legs:0,highest:0,activeFrames:0}
    this.done=false
    this.origin=null
    this.playing=false
    this.lastKick=-2000
    this.active=false
  }
  start(c) {
    const w=this.w
    this.origin=this.previous=[+c.x,+c.z]
    if(this.scene.rain)setRain(w)
    if(this.scene.drive)tap(w,'KeyG')
    if(this.id==='football')tap(w,'KeyE')
    if(this.id==='roof')eventKey(w,'KeyW',true)
    if(this.id==='home'||this.id==='souk')eventKey(w,'KeyD',true)
  }
  advance(c,t) {
    const w=this.w
    const p=[+c.x,+c.z],d=this.data
    const travel=Math.hypot(p[0]-this.previous[0],p[1]-this.previous[1])
    d.distance+=travel
    d.maxCrowd=Math.max(d.maxCrowd,+c.crowd)
    d.highest=Math.max(d.highest,+c.altitude)
    d.contacts=Math.max(d.contacts,+c.collisions)
    this.previous=p
    if(this.scene.drive) {
      if(c.cruise==='active') {
        this.active=true
        this.lastRemaining=+c.meters
        d.activeFrames++
      } else if(this.active) {
        if(d.contacts||this.lastRemaining>15)throw Error('The guide stopped before the destination.')
        d.legs++
        this.active=false
        this.restart=t
        tap(w,'KeyG')
      }
      if(d.contacts)throw Error('The car recorded a collision.')
      if(!this.active&&t-(this.restart||0)>5000)throw Error('The guide did not start.')
    } else if(this.id==='football') {
      if(c.sport==='football'){
        this.playing=true
        d.activeFrames++
        if(t-this.lastKick>2400){
          tap(w,'Space')
          this.lastKick=t
        }
      } else if(!this.playing&&t>3500)throw Error('The football match did not start.')
    } else if(this.id==='roof') {
      if(!this.turned&&+c.altitude>3.5){
        this.turned=t
        eventKey(w,'KeyW',false)
        eventKey(w,'KeyA',true)
      }
      if(this.turned&&t-this.turned>2600&&!this.done){
        eventKey(w,'KeyA',false)
        this.done=true
      }
    } else if(t>650&&!this.done) {
      eventKey(w,'KeyD',false)
      this.done=true
    }
    if(!this.moved&&(d.distance>.025||this.playing))this.moved=true
    // The first guide step can be shorter than 2.5 cm even if drawing
    // it took seconds. Keep its full duration and check the next step.
    const starting=this.scene.drive&&d.activeFrames===1&&travel>0
    if(!this.moved&&t>5000&&!starting)throw Error('There was no response to the controls.')
  }
  finish() {
    if(this.scene.drive&&(!this.data.activeFrames||this.data.distance<10))throw Error('The car did not leave the station.')
    if(this.id==='roof'&&!this.done)throw Error('The player did not reach the roof.')
    if(this.id==='football'&&!this.playing)throw Error('The match never started.')
    return {...this.data,distance:ms(this.data.distance)}
  }
}
export function stateSample(w,c) {
  const heap=w.performance.memory?.usedJSHeapSize
  return {
    x:+c.x,z:+c.z,altitude:+c.altitude,crowd:+c.crowd,activity:c.sport||c.event||'',
    stream:c.stream,geometries:+c.buffers,textures:+c.textures,
    jsHeapMiB:Number.isFinite(heap)?ms(heap/1048576):null
  }
}

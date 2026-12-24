const one=s=>document.querySelector(s)
const film=one('video'),links=[...document.querySelectorAll('#film ol a')]
const at=link=>Number(link.dataset.time)
let current=links.find(link=>link.getAttribute('aria-current')==='true')
function show(link){
  if(link===current)return
  current?.removeAttribute('aria-current')
  current=link
  link.setAttribute('aria-current','true')
  one('#title').textContent=link.querySelector('span').textContent
  one('#scene').textContent=link.dataset.description
  const start=new URL(one('#try').href)
  start.searchParams.set('start',link.dataset.start)
  one('#try').href=start.href
}
function seek(link){
  show(link)
  film.currentTime=at(link)
}
for(const link of links)link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
  event.preventDefault()
  history.replaceState(null,'',link.href)
  seek(link)
  if(film.getBoundingClientRect().bottom<0)film.scrollIntoView({block:'nearest'})
  film.play().catch(()=>{}) // Keep native controls if playback needs another press.
})
film.addEventListener('timeupdate',()=>{
  const link=links.findLast(item=>at(item)<=film.currentTime)
  if(link)show(link)
})
function resume(){
  const id=new URLSearchParams(location.search).get('run')
  seek(links.find(item=>item.dataset.id===id)??links[0])
}
if(film.readyState)resume()
else film.addEventListener('loadedmetadata',resume,{once:true})

let view='driving',focus=false
const buttons=document.querySelectorAll('[data-view]')
function preview(){
  for(const button of buttons)button.setAttribute('aria-pressed',String(view===button.dataset.view))
  const label=focus?'Focus Mode':'Interface visible'
  const picture=one('#example')
  picture.alt=(view==='walking'?'Salmalicious on foot':'Red hatchback')+' at the station. '+label+'.'
  picture.src=view+(focus?'-focus':'')+'.webp'
  one('#state').textContent=label
  one('#swap').textContent=focus?'Show interface':'Hide interface'
}
for(const button of buttons)button.addEventListener('click',()=>{view=button.dataset.view;preview()})
one('#swap').addEventListener('click',()=>{focus=!focus;preview()})


const minute=one('#minute')
if(minute){
 const plots=one('.plots'),reading=one('#reading')
 const bars=[...plots.querySelectorAll('[data-minute]')]
 const update=()=>{
   const index=minute.valueAsNumber-1
   const {ms,fps,late,heap}=bars[index].dataset
   for(const bar of bars)bar.classList.toggle('picked',bar===bars[index])
   plots.style.setProperty('--position',(100*(index+.5)/bars.length)+'%')
   const parts=['Minute '+minute.value,ms+' ms peak',fps+' fps',late+' over 50 ms',heap?heap+' MiB':'No reading']
   minute.setAttribute('aria-valuetext',parts.join(' · '))
   reading.replaceChildren(...parts.map(value=>{
      const cell=document.createElement('span')
      cell.textContent=value
      return cell
   }))
 }
 minute.addEventListener('input',update)
 plots.addEventListener('click',event=>{
   const {left,width}=plots.getBoundingClientRect()
   if(!width)return
   minute.value=String(1+Math.floor((event.clientX-left)*bars.length/width))
   update()
 })
 update()
}

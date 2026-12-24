import {words} from './day-copy.js'
const by=id=>document.getElementById(id)
const requested=new URLSearchParams(location.search).get('lang')
const lang=['ar','fr','en'].includes(requested)?requested:'en'
const copy=words[lang],rtl=lang==='ar'
document.documentElement.lang=lang
document.documentElement.dir=rtl?'rtl':'ltr'
document.title=copy.title+' · Kenitra GTA'
for(const el of document.querySelectorAll('[data-text]'))el.textContent=copy[el.dataset.text]
for(const a of document.querySelectorAll('[hreflang]')){
 if(a.hreflang===lang)a.setAttribute('aria-current','page')
}
by('play').search+='&lang='+lang
by('picks').setAttribute('aria-label',copy.views)
function keys(el,text){
 el.replaceChildren()
 for(const [i,part] of text.split(/\[([^\]]+)\]/g).entries()){
   if(i%2){
     const k=document.createElement('kbd')
     k.textContent=part
     el.append(k)
   }else el.append(part)
 }
}
keys(by('fresh'),copy.fresh)
function summary(data){
 for(const [i,trip] of [data.full,data.direct,data.separate].entries()){
   const [title,note]=copy.results[i]
   const box=document.createElement('article')
   const h=document.createElement('h3'),p=document.createElement('p'),bill=document.createElement('p')
   h.textContent=title
   p.textContent=note
   bill.className='bill'
   bill.dir='ltr'
   bill.textContent=trip.depart+' – '+trip.arrive+'   ·   '+trip.cash+' DH'
   box.append(h,p,bill)
   by('variations').append(box)
 }
}
function open(data){
 const list=by('choose')
 const {pictures}=data
 const frames=pictures.flat()
 let stop=-1
 for(const [i,s] of copy.stops.entries()){
   const op=document.createElement('option')
   op.value=String(i)
   op.textContent=(i+1)+' · '+copy.menu[i]
   op.title=s[1]
   list.append(op)
 }
 function choose(i,frame=0,update=true){
   const shots=pictures[i]
   const selected=shots[frame]
   const [where,title,note,how,captions]=copy.stops[i]
   if(i!==stop){
     stop=i
     list.value=i
     by('where').textContent=where
     by('heading').textContent=title
     by('note').textContent=note
     keys(by('how'),how)
     by('short').hidden=i!==2
     by('back').disabled=!i
     by('next').textContent=i===pictures.length-1?copy.again:copy.next
     by('picks').replaceChildren()
     for(const [j,label] of captions.entries()){
       const b=document.createElement('button')
       b.type='button'
       b.textContent=label
       b.addEventListener('click',()=>choose(i,j))
       by('picks').append(b)
     }
   }
   for(const [j,b] of Array.from(by('picks').children).entries())b.setAttribute('aria-pressed',String(j===frame))
   by('zoom').href=by('photo').src='media/day-'+selected.id+'.webp'
   by('photo').alt=where+' · '+captions[frame]+' · '+title
   by('cash').textContent=selected.cash+' DH'
   by('score').textContent=selected.friendship+' / 10'
   by('photos').textContent=selected.photos
   by('num').textContent=String(frames.indexOf(selected)+1).padStart(2,'0')+' / '+frames.length
   const hash='#'+selected.id
   by('link').href=hash
   for(const a of document.querySelectorAll('[hreflang]'))a.hash=hash
   if(update&&location.hash!==hash)history.replaceState(null,'',hash)
 }
 function locate(){
   const at=location.hash.slice(1)
   for(const [i,shots] of pictures.entries()){
     const j=shots.findIndex(s=>s.id===at)
     if(j!==-1)return choose(i,j,false)
   }
   choose(0,0,false)
 }
 list.addEventListener('change',()=>choose(Number(list.value)))
 by('back').addEventListener('click',()=>choose(Math.max(0,stop-1)))
 by('next').addEventListener('click',()=>choose((stop+1)%pictures.length))
 by('short').addEventListener('click',()=>{
    choose(6)
    by('choose').focus({preventScroll:true})
 })
 window.addEventListener('hashchange',locate)
 summary(data)
 locate()
 by('loading').hidden=true
 by('outing').hidden=false
}
fetch('data/day.json').then(r=>{
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}).then(open).catch(e=>{by('loading').textContent=copy.error;console.warn(e)})

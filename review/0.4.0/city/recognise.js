// A facilitator can repeat a five-picture set. Guesses never go in the URL.
const strings={
 banner:['Test de repérage','اختبار التعرّف على الأماكن','Street recognition'],
 title:['Où sommes-nous ?','أين نحن؟','Where are we?'],
 lead:['Cinq vues d’un jeu en 3D. Quel quartier vous vient à l’esprit ? Répondez sans consulter de carte. Les lieux seront révélés à la fin.',
 'خمس لقطات من لعبة ثلاثية الأبعاد. ما الحي الذي يخطر ببالك؟ أجب من دون الرجوع إلى الخريطة. ستظهر الأماكن في النهاية.',
 'Five views from a 3D game. Which neighbourhood comes to mind? Try without a map. The places will be revealed at the end.'],
 area:['Quartier, rue ou repère','الحي أو الشارع أو مَعلم قريب','Neighbourhood, street or landmark'],
 cue:['Quel détail vous a aidé ou induit en erreur ? (facultatif)','ما التفصيل الذي ساعدك أو حيّرك؟ (اختياري)','Which detail helped or misled you? (optional)'],
 privacy:['Sans nom ni adresse personnelle. Vos réponses restent sur cet appareil.','لا تكتب اسمك أو عنوانك الشخصي. تبقى إجاباتك على هذا الجهاز.','Leave out names and private addresses. Answers stay on this device.'],
 pass:['Je ne sais pas','لا أعرف','Unsure'],
 next:['Vue suivante','المشهد التالي','Next view'],
 last:['Voir les lieux','اعرض الأماكن','Reveal places'],
 view:['Image du jeu · caméra au sol','صورة من اللعبة على مستوى الشارع','In game · street level'],
 zoom:['Agrandir','تكبير','Enlarge'],
 close:['Fermer','إغلاق','Close'],
 sharing:['Vous organisez le test ? Partagez les cinq mêmes vues. Le lien ne contient aucune réponse.',
 'هل تنظّم الاختبار؟ يمكنك مشاركة المشاهد الخمسة نفسها. لا يحتوي الرابط على أي إجابات.',
 'Hosting a test? Give everyone the same five views. The link contains no answers.'],
 share:['Copier le lien du test','انسخ رابط الاختبار','Copy test link'],
 copied:['Lien copié.','تم نسخ الرابط.','Link copied.'],
 thanks:['Merci pour votre regard !','شكراً على مشاركتك!','Thanks for taking a look!'],
 reveal:['Ces vues viennent de Kenitra GTA. Chaque nom correspond au quartier le plus proche sur la carte du jeu. Les limites sont approximatives. Comparez vos réponses aux photos de rue.',
 'هذه المشاهد من لعبة Kenitra GTA. يمثّل كل اسم أقرب حي على خريطة اللعبة. الحدود تقريبية. قارن إجاباتك بصور الشوارع.',
 'These views come from Kenitra GTA. Each name is the nearest neighbourhood label on the game map. Boundaries are approximate. Compare your answers with street photos.'],
 meters:['m du repère','م عن علامة الحي','m from label'],
 mine:['Votre réponse','إجابتك','Your answer'],
 compare:['Voir la photo','قارن بالصورة','Compare photo'],
 explain:['Pour transmettre vos remarques, enregistrez vos réponses, vérifiez le fichier puis envoyez-le à la personne qui vous a invité. Rien ne part automatiquement. Les réponses disparaissent en quittant la page.',
 'للمساهمة بملاحظاتك، احفظ إجاباتك وراجع الملف ثم أرسله إلى من دعاك للاختبار. لن يُرسَل شيء تلقائياً. تُمسح الإجابات عند مغادرة الصفحة.',
 'To contribute, save your answers, review the file and share it with the person who invited you. Nothing is sent automatically. Answers disappear when you leave the page.'],
 save:['Enregistrer mes réponses','احفظ إجاباتي','Save my answers'],
 retry:['Cinq autres vues','خمس لقطات أخرى','New set'],
 atlas:['Explorer la carte','استكشف الخريطة','Explore the map'],
 error:['Impossible de charger les vues. Rechargez la page.','تعذر تحميل المشاهد. أعد تحميل الصفحة.','The views could not load. Please reload.'],
 invalid:['Cette série a changé. Demandez un nouveau lien.','تغيّرت هذه المجموعة. اطلب رابطاً جديداً.','This set has changed. Please ask for a new link.']
}
const by=id=>document.getElementById(id)
const pick=list=>list[Math.floor(Math.random()*list.length)]
const languages=['fr','ar','en']
let index=0,version,set=[],record=[],issue
const t=key=>strings[key][index]
const make=(tag,copy='',name='')=>{
 const el=document.createElement(tag)
 el.textContent=copy
 el.className=name
 return el
}
const path=entry=>'location/'+entry.id+'.avif'
const lang=by('language')
const n=5
const photo=by('photo')
const answer=by('answer')
const cue=by('cue')
const waiting=by('waiting')
const done=by('done')
const ordinal=i=>String(i).padStart(2,'0')+' / 0'+n
function translate(){
 index=Math.max(0,languages.indexOf(lang.value))
 document.documentElement.lang=languages[index]
 document.documentElement.dir=lang.value==='ar'?'rtl':'ltr'
 document.title=t('title')
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
 document.querySelectorAll('[data-label]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.label)))
 by('copied').textContent=''
 if(issue)waiting.textContent=t(issue)
 else if(record.length===n)show()
 else refresh()
}
function refresh(){
 by('next').textContent=t(record.length===n-1?'last':'next')
 by('next').disabled=by('pass').disabled||!answer.value.trim()
 by('number').textContent=ordinal(record.length+1)
 photo.alt=t('view')+' '+by('number').textContent
 document.querySelectorAll('.steps i').forEach((el,i)=>el.className=i===record.length?'current':i<record.length?'seen':'')
}
function show(){
 const list=by('responses')
 list.replaceChildren()
 for(const [i,r]of record.entries()){
   const entry=set[i],row=make('div','','answer')
   const img=make('img');img.src=path(entry);img.alt=entry.name
   const a=make('div'),b=make('div')
   const link=make('a',t('compare'))
   link.href='./?area='+entry.area+'&lens=location#frame'+entry.frame
   link.target='_blank';link.rel='noopener noreferrer'
   const name=make('h2',entry.name);name.dir='auto'
   a.append(name,make('p',entry.dist+' '+t('meters'),'small'),link)
   b.append(make('div',t('mine'),'eyebrow'))
   for(const text of [r.response||t('pass'),r.cue]){
     if(!text)continue
     const p=make('p',text)
     p.dir='auto'
     b.append(p)
   }
   row.append(img,a,b)
   list.append(row)
 }
}
function fail(key){
 issue=key
 by('survey').hidden=true
 waiting.hidden=false;waiting.textContent=t(key)
}
async function advance(){
 if(record.length===n){
   by('survey').hidden=true
   by('results').hidden=false
   show()
   done.focus({preventScroll:true})
   window.scrollTo(0,0)
   return
 }
 by('pass').disabled=true
 by('open').disabled=by('zoomButton').disabled=true
 answer.value='';cue.value=''
 refresh()
 photo.src=path(set[record.length])
 try{await photo.decode()}catch{return fail('error')}
 by('pass').disabled=by('open').disabled=by('zoomButton').disabled=false
 by('survey').hidden=false
 waiting.hidden=true
 document.querySelector('footer').hidden=false
 refresh()
 if(record.length){
   if(window.innerWidth>=840)answer.focus({preventScroll:true})
   else document.activeElement.blur()
   window.scrollTo(0,0)
 }
}
async function choose(unsure=false){
 if(by('pass').disabled||(!unsure&&!answer.value.trim())||record.length===n)return
 const entry=set[record.length]
 record.push({image:entry.id,language:lang.value,response:unsure?null:answer.value.trim(),cue:cue.value.trim(),
   area:entry.area,label:entry.name,distanceMetres:entry.dist})
 await advance()
}
async function start(){
 lang.onchange=translate
 const url=new URL(location.href)
 const requested=url.searchParams.get('lang')??navigator.language.slice(0,2)
 lang.value=languages.includes(requested)?requested:'fr'
 translate()
 const response=await fetch('rounds.json')
 if(!response.ok)throw Error()
 const data=await response.json()
 version=data.version
 const deck=data.candidates
 if(url.hash){
    const ids=url.hash.slice(1).split('.')
    if(ids.length!==n||ids.some(id=>!/^\d+$/.test(id)))return fail('invalid')
    set=ids.map(id=>deck.find(item=>item.id===Number(id)))
    if(set.some(item=>!item)||new Set(set.map(item=>item.area)).size!==n)return fail('invalid')
 }else{
   const areas=Array.from(new Set(deck.map(r=>r.area)))
   if(areas.length<n)throw Error()
   while(set.length<n){
     const area=pick(areas)
     areas.splice(areas.indexOf(area),1)
     set.push(pick(deck.filter(r=>r.area===area)))
   }
 }
 await advance()
}
by('open').onclick=by('zoomButton').onclick=()=>{
 by('big').src=photo.src;by('big').alt=photo.alt;by('large').showModal()
}
by('large').onclick=()=>by('large').close()
answer.oninput=refresh
document.querySelector('form').onsubmit=e=>{e.preventDefault();choose()}
by('pass').onclick=()=>choose(true)
by('share').onclick=async()=>{
 const url=new URL(location.pathname,location.origin)
 url.hash=set.map(s=>s.id).join('.')
 try{
   await navigator.clipboard.writeText(url.href)
   by('copied').textContent=t('copied')
 }catch{
   const field=by('link')
   field.hidden=false;field.value=url.href;field.focus();field.select()
 }
}
by('save').onclick=()=>{
 const body=JSON.stringify({build:version,activity:'district-recognition',answers:record},null,2)
 const url=URL.createObjectURL(new Blob([body],{type:'application/json'}))
 const a=make('a');a.href=url;a.download='kenitra-'+version+'-districts.json'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),2500)
}
start().catch(()=>fail('error'))

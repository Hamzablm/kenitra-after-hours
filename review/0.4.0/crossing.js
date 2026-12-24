// The nine low-resolution samples share one image. Row 0 starts the
// earlier version. Row 3 starts the current one. Both advance left to right.
export function attachCrossing(input,select,compare){
  const {summary,rows}=input
  const panel=document.getElementById('crossing')
  const get=id=>panel.querySelector('#'+id)
  const shots=[...panel.querySelectorAll('img')]
  const go=get('play-crossing')
  const higher=get('next-higher')
  const controls=get('crossing-plot')
  const count=n=>n.toLocaleString('en-GB')
  const gap=row=>Math.round(row.t*100)+'%'
  const score=(row,key)=>row[key].toFixed(2)
  const loss=row=>row.mae>row.prior
  const initial=new URL(location.href)
  const fromLink=Number(initial.searchParams.get('step'))/10-1
  let index=select.selectedIndex
  let step=Number.isInteger(fromLink)&&fromLink>=0&&fromLink<9?fromLink:4
  let timer

  get('crossing-total').textContent='Across '+count(summary.samples)+' points, the average difference per colour channel went from '+
    summary.prior.toFixed(2)+' to '+summary.mae.toFixed(2)+' out of 255. Disagreement fell at '+count(summary.improved)+
    ' points and rose at '+count(summary.worse)+'.'
  get('crossing-cover').textContent='The two photos overlapped across '+count(summary.oldArea)+' pixels earlier and '+
    count(summary.currentArea)+' after the change. Only the '+count(summary.commonPixels)+' shared by both versions count towards the scores.'
  higher.hidden=summary.worse===0

  const stops=Array.from({length:9},(_,i)=>{
    const button=document.createElement('button')
    button.type='button'
    button.innerHTML='<span class="columns"><i></i><i></i></span><span>'+(i+1)*10+'%</span>'
    button.onclick=()=>{pause();show(i)}
    button.onkeydown=e=>{
      const to={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:8}[e.key]
      if(to===undefined)return
      e.preventDefault()
      const target=stops[Math.max(0,Math.min(8,to))]
      target.focus()
      target.click()
    }
    controls.append(button)
    return button
  })
  function pause(){
    window.clearInterval(timer)
    timer=undefined
    go.textContent='Play 9 frames'
  }
  function show(at){
    step=at
    const row=rows[index*9+step]
    const earlier=score(row,'prior'),revised=score(row,'mae')
    const precise=earlier===revised?4:2
    stops.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===at))
      button.tabIndex=i===at?0:-1
    })
    const text=gap(row)+' from '+row.from+' to '+row.to
    for(const [i,image] of shots.entries()){
      image.style.left=-100*(step%3)+'%'
      image.style.top=-100*(Math.floor(step/3)+i*3)+'%'
      image.alt=(i?'Revised':'Earlier')+' projection '+text
    }
    get('crossing-score').textContent=text+' · '+
      (loss(row)?'Higher':row.mae===row.prior?'Equal':'Lower')+' disagreement · '+
      row.prior.toFixed(precise)+' → '+row.mae.toFixed(precise)+' across '+count(row.count)+' shared pixels'
    get('crossing-area').textContent='Overlap at this position · '+count(row.oldArea)+' earlier → '+count(row.currentArea)+' revised'
    const url=new URL(location.href)
    url.searchParams.set('pair',row.from)
    url.searchParams.set('step',String((step+1)*10))
    url.hash='crossing'
    get('crossing-link').href=url.href
  }
  function display(){
    pause()
    index=select.selectedIndex
    const group=rows.slice(index*9,index*9+9)
    const peak=Math.max(...group.map(r=>Math.max(r.prior,r.mae)))
    get('crossing-name').textContent=group[0].from+' → '+group[0].to
    for(const [i,row] of group.entries()){
      const button=stops[i]
      button.classList.toggle('higher',loss(row))
      const label=gap(row)+' · '+score(row,'prior')+' earlier, '+score(row,'mae')+' revised'
      button.setAttribute('aria-label',label)
      button.title=label
      button.style.setProperty('--earlier',100*row.prior/peak+'%')
      button.style.setProperty('--revised',100*row.mae/peak+'%')
    }
    const file='media/travel-'+group[0].from+'.avif'
    get('crossing-images').hidden=false
    get('crossing-fallback').hidden=true
    for(const image of shots){
      image.onerror=()=>{
        get('crossing-images').hidden=true
        get('crossing-fallback').hidden=false
      }
      image.src=file
    }
    show(step)
  }
  go.onclick=()=>{
    if(timer!==undefined){pause();return}
    show(0)
    go.textContent='Pause'
    timer=window.setInterval(()=>{
      show(step+1)
      if(step===8)pause()
    },420)
  }
  higher.onclick=()=>{
    const current=index*9+step
    for(let i=1;i<=rows.length;i++){
      const next=(current+i)%rows.length
      if(!loss(rows[next]))continue
      select.selectedIndex=Math.floor(next/9)
      step=next%9
      compare()
      break
    }
  }
  panel.closest('details').addEventListener('toggle',e=>{if(!e.currentTarget.open)pause()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  display()
  panel.hidden=false
  if(initial.hash==='#crossing')panel.scrollIntoView({behavior:'instant'})
  return display
}

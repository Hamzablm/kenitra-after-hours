// The two halves of a divided road have separate OSM IDs and share a deck.
// Keep the simulated width, height and route checks distinct from survey data.
const names = {
  river: 'Sebou walkway',
  rail: 'Railway footbridge',
  truss: 'Motorway footbridge',
  short: 'Footbridge'
}

// Follow the centre line. On a switchback the middle array element can
// land on a ramp and two-point ways used to place the marker at one end.
export function midpoint(points) {
  const steps = points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1]))
  let left = steps.reduce((sum,d)=>sum+d,0)/2
  for (const [i,d] of steps.entries()) {
    if (d>0 && left<=d) {
      const [x,z]=points[i]
      return {x:x+(points[i+1][0]-x)*left/d, z:z+(points[i+1][1]-z)*left/d}
    }
    left-=d
  }
  return {x:points[0][0],z:points[0][1]}
}

export function crossings(doc, towns, gaps, game, locate) {
  if (!gaps.decks?.length) return
  const by = id => doc.getElementById(id)
  const select = by('span')
  const items = []
  for (const [label, list] of [
    ['Footbridges', gaps.pathways],
    ['Road bridges', gaps.decks]
  ]) {
    const group = doc.createElement('optgroup')
    group.label = label
    for (const bridge of list) {
      const { id, points, length, name, kind } = bridge
      const label = name || names[kind] || 'Road bridge'
      const middle = midpoint(points)
      const distance = ([x,z]) => Math.hypot(x-middle.x,z-middle.z)
      const closest = towns.reduce((a,b)=>distance(a)<distance(b)?a:b)
      const option = doc.createElement('option')
      option.value = String(id)
      option.textContent = String(items.length+1).padStart(2,'0')+' · '+label+' near '+closest[2]+' · '+length+' m'
      items.push({bridge, middle, label})
      group.append(option)
    }
    select.append(group)
  }
  const current = () => items[select.selectedIndex]
  const walk=by('walkSpan')
  function describe(){
    const { bridge }=current()
    const {id,kind,ids,length,walks,drives}=bridge
    by('spanTests').textContent=length+' m in the game · '+walks+' walks · '+
      (kind?'Save and resume checked on the bridge':drives+' driving '+(drives===1?'run':'runs')+' on the deck')
    const source=by('spanIds')
    source.replaceChildren('OpenStreetMap ')
    for (const [i,way] of (ids??[id]).entries()) {
      if(i)source.append(' and ')
      const a=doc.createElement('a')
      a.textContent='way '+way
      a.href='https://www.openstreetmap.org/way/'+way
      a.rel='noopener noreferrer'
      a.target='_blank'
      source.append(a)
    }
    walk.hidden=!kind
    if(kind)walk.href=game+'?start=crossing&way='+id
    else walk.removeAttribute('href')
  }
  by('locateSpan').onclick=()=>locate(current())
  select.onchange=describe
  by('crossings').hidden=false
  describe()
}

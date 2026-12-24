// Use disposable state in this game frame. If the browser does not let us
// isolate storage, stop before importing any of the game.
export function isolate(w) {
  function area(){
    const items=new Map()
    return {
      get length(){return items.size},
      getItem(key){return items.get(String(key))??null},
      setItem(key,value){items.set(String(key),String(value))},
      removeItem(key){items.delete(String(key))},
      clear(){items.clear()},
      key(i){return [...items.keys()][i]??null}
    }
  }
  const local=area(),session=area()
  Object.defineProperties(w,{
    localStorage:{value:local,configurable:false},
    sessionStorage:{value:session,configurable:false},
    indexedDB:{value:undefined,configurable:false}
  })
  // Only the meter drives this frame. Do not pick up a connected pad,
  // queue a menu press during startup or reconnect its haptics.
  Object.defineProperties(w.navigator,{
    getGamepads:{value:()=>[],configurable:false},
    hid:{value:undefined,configurable:false}
  })
  for(const name of ['gamepadconnected','gamepaddisconnected']){
    w.addEventListener(name,event=>event.stopImmediatePropagation(),true)
  }
  if(w.localStorage!==local||w.sessionStorage!==session||w.indexedDB!==undefined){
    throw Error('Cannot isolate the test.')
  }
}

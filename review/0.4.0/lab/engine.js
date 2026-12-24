import {isolate} from './storage.js'
const root=document.documentElement
if(window.parent===window)location.replace('./')
else {
  try {
    isolate(window)
    root.dataset.measurement='local'
    const source=document.querySelector('script[data-game]').dataset.game
    await import(source)
  }catch{
    root.dataset.measurement='failed'
  }
}

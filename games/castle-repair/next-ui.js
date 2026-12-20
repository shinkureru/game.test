import {NEXT_COUNT} from './next-queue.js?v=0.21-next';
import {NEXT_PANEL} from './layout.js?v=0.21-layout';
import {drawTool} from './art.js?v=0.21-layout';
import {TOOL_NAMES} from './items.js';
import {TOOL_CUES} from './tool-cues.js?v=0.11.3';

// Presentation is read-only and redraws only on a new immutable queue view.
export function createNextUI(root){
 const panel=root.querySelector('#nextPanel'),slots=[...panel.querySelectorAll('.next-slot')];
 if(slots.length!==NEXT_COUNT)throw Error('NEXT slot count mismatch');
 for(const [key,value] of Object.entries({left:NEXT_PANEL.x*2,top:NEXT_PANEL.y*2,width:NEXT_PANEL.w*2,height:NEXT_PANEL.h*2}))panel.style[key]=value+'px';
 let last=null;
 return preview=>{
  if(!preview||preview===last)return;last=preview;
  for(let i=0;i<NEXT_COUNT;i++){
   const slot=slots[i],type=preview[i]??'',canvas=slot.querySelector('canvas'),name=slot.querySelector('small');
   if(slot.dataset.type===type)continue;
   slot.dataset.type=type;name.textContent=TOOL_NAMES[type]??'—';
   slot.style.setProperty('--next-color',TOOL_CUES[type]?.color??'#77818b');
   const c=canvas.getContext('2d');c.clearRect(0,0,32,32);
   if(type)drawTool(c,type,16,16,-.18,1.08);
  }
  panel.setAttribute('aria-label','接下來的普通補給：'+preview.map(t=>TOOL_NAMES[t]).join('、'));
 };
}

import {rect,banner} from './art.js?v=0.11.5';
import {workshopItem} from './workshop-catalog.js?v=0.15.1';
// Same geometry as the original 15-pixel room banner. Only color and emblem
// change; no collision, room hit area, lighting or timing changes.
export function drawWorkshopBanner(c,x,y,t,defaultVariant,id){
 const item=workshopItem(id);if(!item){banner(c,x,y,t,defaultVariant);return;}
 rect(c,x-1,y-1,17,2,'#cebf96');
 for(let i=0;i<15;i++){
  const d=Math.round(Math.sin(t*3+i*.26)*1.2);
  rect(c,x+i,y+1+d,1,10-Math.floor(Math.abs(i-7)*.38),item.color);
  if(i===1||i===13)rect(c,x+i,y+2+d,1,4,item.accent);
 }
 const d=Math.round(Math.sin(t*3+7*.26)*1.2),top=y+3+d;
 if(item.tier===1){rect(c,x+6,top,3,4,item.accent);rect(c,x+4,top+1,7,1,item.accent);}
 else if(item.tier===2){rect(c,x+7,top-1,1,7,item.accent);rect(c,x+4,top+1,7,3,item.accent);}
 else{rect(c,x+4,top+2,7,3,item.accent);for(let i=0;i<3;i++)rect(c,x+4+i*3,top-1,1,4,item.accent);}
}

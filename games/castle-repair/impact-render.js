import {rect} from './art.js?v=0.11.3';
import {ROOM_LAYOUT} from './layout.js?v=0.21-layout';
import {TOOL_CUES} from './tool-cues.js?v=0.11.3';
import {OUTCOME} from './repair-system.js?v=0.12.4';

export const IMPACT_LIFE=.58,MAX_IMPACTS=32;
const clamp=x=>Math.max(0,Math.min(1,x));
export const activeImpacts=(events,t)=>events.filter(e=>t>=e.time&&t-e.time<IMPACT_LIFE).slice(-MAX_IMPACTS);
export const aimIntensity=(t,reduced)=>reduced?.86:.84+.15*Math.sin(t*Math.PI*1.7);
const isSuccess=e=>e.outcome===OUTCOME.correct||e.outcome===OUTCOME.complete;
export function impactColor(e){return isSuccess(e)?e.outcome===OUTCOME.complete?'#b4ffd0':TOOL_CUES[e.type].color:e.outcome===OUTCOME.wrong?'#ff8883':'#9eabb7';}
function line(c,x,y,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function circle(c,x,y,r,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}
function frame(c,r,hue,width,inset){c.strokeStyle=hue;c.lineWidth=width;c.strokeRect(r.x+inset,r.y+inset,r.w-inset*2,r.h-inset*2);}
export function drawRoomBeacon(c,r,hue,t,reduced){
 const u=aimIntensity(t,reduced);c.save();
 // Steady double border + wide translucent halo; no high-frequency flash.
 c.globalAlpha=.16*u;frame(c,r,hue,7,0);
 c.globalAlpha=.30*u;frame(c,r,hue,3,0);
 c.globalAlpha=u;frame(c,r,hue,1.5,1);
 c.globalAlpha=.42;frame(c,r,hue,1,4);
 c.globalAlpha=.075;rect(c,r.x+4,r.y+4,r.w-8,r.h-8,hue);
 c.globalAlpha=1;
 for(const sx of [-1,1])for(const sy of [-1,1]){
   const x=sx<0?r.x+1:r.x+r.w-2,y=sy<0?r.y+1:r.y+r.h-2;
   rect(c,sx<0?x:x-10,y,11,2,hue);rect(c,x,sy<0?y:y-10,2,11,hue);
   rect(c,x,y,2,2,'#fff8df');
 }
 if(!reduced){
   const q=(t*.75)%1;const yy=r.y+7+(r.h-14)*q;
   c.globalAlpha=.65;rect(c,r.x+2,yy,3,7,'#fff8df');rect(c,r.x+r.w-5,r.y+r.h-(yy-r.y)-7,3,7,'#fff8df');
 }
 c.restore();
}
export function renderImpact(c,e,t,reduced){
 const q=clamp((t-e.time)/IMPACT_LIFE),{x,y}=e,hue=impactColor(e);if(q>=1)return;
 c.save();c.globalAlpha=1-q;
 if(e.kind==='exchange'){
   circle(c,x,y,reduced?14:11+8*q,TOOL_CUES[e.type].color,1);c.restore();return;
 }
 if(e.kind==='miss'){
   const d=4+(reduced?0:4*q);line(c,x-d,y-d,x+d,y+d,'#e99a91');line(c,x-d,y+d,x+d,y-d,'#e99a91');c.restore();return;
 }
 const r=ROOM_LAYOUT.find(r=>r.id===e.roomId);if(r){c.globalAlpha=(1-q)*.2;frame(c,r,hue,5,0);c.globalAlpha=(1-q)*.9;frame(c,r,hue,1,1);}
 const age=reduced?.24:q,burst=(1-(1-age)**2),ok=isSuccess(e);
 c.globalAlpha=(1-q)*.72;circle(c,x,y,4+burst*17,hue,2);
 c.globalAlpha=(1-q)*.95;circle(c,x,y,3+burst*23,'#eee7ce',1);
 if(!reduced){
   const count=ok?(e.outcome===OUTCOME.complete?18:12):7;
   const velocity=Math.atan2(e.vy||0,e.vx||-1);
   for(let i=0;i<count;i++){
     const a=velocity+Math.PI+(i/count-.5)*Math.PI*1.68+(e.id%5)*.08,dist=3+burst*(11+(i%4)*4),px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist+age*age*7;
     c.globalAlpha=(1-q)*(.68+(i%3)*.13);
     if(ok&&e.type==='hammer'){line(c,px,py,px-Math.cos(a)*5*(1-q),py-Math.sin(a)*5*(1-q),i%3?'#ffd083':'#fff5cf',1.5);}
     else if(ok&&e.type==='needle'){c.strokeStyle=hue;c.lineWidth=1;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+4,py-5,px+6,py+1);c.stroke();}
     else if(ok&&e.type==='awl'){line(c,px-2,py-2,px+2,py+2,hue);line(c,px+2,py-2,px-2,py+2,'#d4ffe9');}
     else{rect(c,px,py,2+i%2,1+i%2,ok?'#ebc17f':hue);}
   }
 }
 c.globalAlpha=(1-q)*.9;
 rect(c,x-2,y-2,4,4,hue);rect(c,x-1,y-1,2,2,'#fff6df');
 c.restore();
}

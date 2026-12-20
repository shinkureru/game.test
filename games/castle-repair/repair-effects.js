import {drawTool,rect} from './art.js?v=0.21-layout';
import {ROOM_LAYOUT} from './layout.js?v=0.21-layout';
const colors={hammer:'#ffd17b',needle:'#9edbff',awl:'#9af8ca',mallet:'#e8cf91'};
const clamp=x=>Math.max(0,Math.min(1,x));
export class RepairEffects{
 constructor(){this.events=[];}
 add(e,t){if(e.outcome==='correct'||e.outcome==='complete')this.events.push({...e,time:t});if(this.events.length>32)this.events.shift();}
 advance(t){this.events=this.events.filter(e=>t-e.time<1.1);}
 pose(room,t){const e=this.events.filter(e=>e.roomId===room.id&&t-e.time<.42).at(-1);return e?{type:e.type,q:clamp((t-e.time)/.42)}:null;}
 reaction(v,t){const e=this.events.filter(e=>e.visitorId===v.id&&t-e.time<.35).at(-1);return e?Math.sin(clamp((t-e.time)/.35)*Math.PI)*2:0;}
}
export function drawRepairAction(c,r,pose){
 if(!pose)return;
 const {type,q}=pose,a=r.worker,b=r.work,needle=type==='needle',scissors=type==='awl',saw=type==='mallet';
 const reach=Math.sin(q*Math.PI),stroke=saw?Math.sin(q*Math.PI*6)*3*reach:scissors?Math.sin(q*Math.PI*4)*1.7*reach:0;
 const x=a.x-7+(b.x-a.x+7)*reach+stroke,y=a.y-13+(b.y-a.y+13)*reach;
 c.save();c.strokeStyle='#d2a175';c.lineWidth=3;c.beginPath();c.moveTo(a.x-6,a.y-12);c.lineTo(x,y);c.stroke();
 drawTool(c,type,x,y,needle?-.4+q*1.5:scissors?1.15+Math.sin(q*Math.PI*4)*.4:saw?-.15:-1.5+reach*1.9,.68);
 if(needle){c.strokeStyle=colors.needle;c.lineWidth=1;c.beginPath();c.moveTo(b.x,b.y);c.quadraticCurveTo(x-5,y-8,x,y);c.stroke();}
 c.restore();
}
export function renderRepairEffects(c,fx,t,reduced){
 for(const e of fx.events){const r=ROOM_LAYOUT.find(r=>r.id===e.roomId);if(!r)continue;
 const age=t-e.time,q=clamp(age/1.1),{x,y}=r.work,complete=e.outcome==='complete',color=colors[e.type];
 c.save();c.globalAlpha=1-q;
 if(!reduced&&age>.12){const k=clamp((age-.12)/.65);for(let i=0;i<(complete?20:9);i++){const a=i*2.399+e.id,dist=k*(complete?23:14),px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist-k*7;
 if(e.type==='needle'){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+3,py-4,px+5,py);c.stroke();}
 else if(e.type==='awl'){rect(c,px-2,py,5,1,color);rect(c,px,py-2,1,5,'#e0ffdf');}
 else if(e.type==='hammer'){rect(c,px,py,1,3,color);rect(c,px,py,1,1,'#fff1c0');}
 else{rect(c,px,py,3+i%2,2,color);}
 }if(complete){c.strokeStyle='#a8efb7';c.lineWidth=1;c.beginPath();c.arc(x,y,4+22*k,0,Math.PI*2);c.stroke();}}
 c.font='bold 8px sans-serif';c.textAlign='center';c.lineWidth=2;c.strokeStyle='#17212a';c.fillStyle=complete?'#b7f5bd':color;const label=complete?'完工！':e.points+'/3';const yy=y-12-(reduced?0:q*15);c.strokeText(label,x,yy);c.fillText(label,x,yy);c.restore();
 }
}

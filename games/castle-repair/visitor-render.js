import {drawOrderItem} from './item-render.js?v=0.12.7';
import {rect,poly,worker} from './art.js?v=0.21-layout';
import {ROOM_LAYOUT} from './layout.js?v=0.21-layout';
import {VISITOR,itemPose,visitorSpeech} from './visitors.js?v=0.21-layout';

import {drawRepairAction} from './repair-effects.js?v=0.21-layout';
const PALETTES={
  guard:[['#8ca7bc','#d5e0dc','#4a657a','#b65449'],['#9e9f9a','#e0dfcc','#56666c','#687ea6'],['#899a9e','#ccdcd4','#485d69','#bca357']],
  resident:[['#6d9d8d','#a7bc8f','#385e61','#c69469'],['#b57f65','#e2b092','#704c52','#6e453d'],['#7e83ad','#b3b9d5','#484e7d','#b38a61']]
};
function npc(c,v,t,reduced,reaction=0){
  const x=Math.round(v.x)+(!reduced&&v.state==='waiting'&&v.patience<=3?Math.round(Math.sin(t*24)):0),y=Math.round(v.y),moving=['approaching','leaving','queuing'].includes(v.state);
  const gait=moving?Math.floor(v.walkDistance/3.5)%4:0,step=moving?(gait===1?2:gait===3?-2:0):0;
  const bob=moving?Math.abs(step)>0?1:0:!reduced&&Math.sin(t*2.7+v.id)>.65?1:0;
  const side=v.facing==='left'||v.facing==='right',dir=v.facing==='right'?1:-1,back=v.facing==='up';
  const [base,hi,dark,accent]=v.special?.palette??PALETTES[v.kind][v.variant%3],bodyY=y-14+bob-Math.round(reaction);
  poly(c,[[x-7,y-2],[x+6,y-2],[x+10,y+2],[x+3,y+5],[x-5,y+4]],'#0b121b99');
  // Legs alternate, torso dips rather than floating above a fixed shadow.
  const legOffset=side?step:0,legLift=side?0:step;
  rect(c,x-5-legOffset, y-6-legLift,4,6+legLift,'#30303b');rect(c,x+1+legOffset,y-6+legLift,4,6-legLift,'#30303b');
  rect(c,x-6-legOffset,y-2-legLift,5,2,'#625245');rect(c,x+1+legOffset,y-2+legLift,5,2,'#625245');
  // Arms, chest, belt, cape/coat folds.
  const toss=v.state==='tossing'&&v.age<VISITOR.tossLand,reach=v.state==='collecting'&&v.age<.45;
  const inspect=v.state==='queued'&&!reduced&&Math.sin(t*1.5+v.id*2)>.86;
  const swing=toss||reach?Math.round(Math.sin(Math.min(1,v.age/.16)*Math.PI/2)*4):inspect?2:step;
  rect(c,x-8,bodyY+2-swing,3,7,v.kind==='guard'?dark:'#cf9e79');rect(c,x+5,bodyY+2+swing,3,7,v.kind==='guard'?dark:'#cf9e79');
  rect(c,x-6,bodyY,12,10-bob,dark);rect(c,x-5,bodyY,10,7,base);rect(c,x-4,bodyY+1,8,2,hi);
  if(v.kind==='guard'){
    rect(c,x-7,bodyY,4,4,hi);rect(c,x+3,bodyY,4,4,hi);rect(c,x-4,bodyY+4,8,3,base);
    rect(c,x-5,bodyY+7,10,2,'#4d4340');rect(c,x-1,bodyY+7,2,2,'#d9bf88');
    if(back)rect(c,x-4,bodyY+1,8,8,accent);
    // Silver helm, side-facing cheek guard, coloured plume.
    rect(c,x-6,bodyY-9,12,10,'#344451');rect(c,x-5,bodyY-10,10,8,base);rect(c,x-4,bodyY-11,8,2,hi);
    rect(c,x-5,bodyY-9,2,6,hi);rect(c,x+3,bodyY-8,2,6,dark);
    if(!back){rect(c,x-4,bodyY-5,8,3,'#b79879');rect(c,x-4,bodyY-6,8,2,'#3c4650');if(side)rect(c,x+dir*2,bodyY-5,2,1,'#171e26');else{rect(c,x-3,bodyY-5,2,1,'#171e26');rect(c,x+1,bodyY-5,2,1,'#171e26');}}
    rect(c,x-2,bodyY-13,5,3,accent);rect(c,x-3,bodyY-12,2,2,accent);
  }else{
    rect(c,x-6,bodyY+6,12,2,'#654b3d');rect(c,x-2,bodyY+6,3,2,'#d4ab71');
    rect(c,x-6,bodyY-9,12,10,'#503a35');rect(c,x-5,bodyY-7,10,7,'#dfb28c');
    rect(c,x-5,bodyY-10,10,4,accent);rect(c,x-5,bodyY-7,2,4,accent);rect(c,x+4,bodyY-7,1,4,accent);
    if(back)rect(c,x-5,bodyY-7,10,6,accent);else if(side){rect(c,x+dir*2,bodyY-4,1,1,'#322632');rect(c,x+dir*5,bodyY-3,1,2,'#eccc9d');}else{rect(c,x-3,bodyY-4,1,1,'#322632');rect(c,x+2,bodyY-4,1,1,'#322632');}
  }
  if(v.special){
    if(v.special.id==='wizard'){poly(c,[[x-8,bodyY-9],[x+8,bodyY-9],[x+2,bodyY-17],[x-2,bodyY-15]],dark);rect(c,x-7,bodyY-10,14,2,hi);}
    if(v.special.id==='merchant'){rect(c,x-6,bodyY-13,12,3,hi);for(let i=0;i<3;i++)rect(c,x-5+i*4,bodyY-16,2,3,hi);}
    if(v.special.id==='messenger'){rect(c,x+4,bodyY-14,2,8,hi);rect(c,x+3,bodyY-15,6,2,accent);}
    const lift=reduced?0:Math.round(Math.sin(t*5+v.id)*1);
    poly(c,[[x,y-35+lift],[x+4,y-31+lift],[x,y-27+lift],[x-4,y-31+lift]],'#ffcf67');
    rect(c,x,y-32+lift,1,2,'#fff9d9');
    if(v.commission){rect(c,x-5,y-36+lift,11,2,'#a87532');for(let i=0;i<3;i++)rect(c,x-4+i*4,y-39+lift,2,4,'#ffe5a0');}
  }
}

function dust(c,v,reduced){
  if(v.state!=='tossing'||v.age<VISITOR.tossLand)return;
  const q=Math.min(1,(v.age-VISITOR.tossLand)/(VISITOR.tossTime-VISITOR.tossLand));if(q>=1)return;const {x,y}=v.room.work;c.save();c.globalAlpha=(1-q)*.9;
  for(let i=0;i<(reduced?3:8);i++){const a=i*2.399+v.id;rect(c,x+Math.cos(a)*(3+q*13),y+Math.sin(a)*(2+q*7)-q*3,2+(i%2),2,'#d5ba8b');}
  c.restore();
}

export function renderVisitors(c,flow,t,reduced,progress=()=>0,fx=null){
  const visitors=flow.visitors,points=v=>v.abandoned?0:v.state==='leaving'?3:flow.get(v.room.id)?.id===v.id?progress(v.room.id):0;
  // Static tabletop objects sit above the furniture but below nearby actors.
  for(const v of visitors){const p=itemPose(v);if(p?.mode==='table'){rect(c,p.x-7,p.y+3,14,3,'#241e23aa');if(v.commission){c.save();c.globalAlpha=reduced ? .85 : .7+.15*Math.sin(t*4);c.shadowColor='#ffce78';c.shadowBlur=reduced?0:5;rect(c,p.x-9,p.y-2,18,7,'#d6a64c');c.restore();}drawOrderItem(c,v.item.id,p,points(v));}dust(c,v,reduced);}
  // Feet are the depth key, including the fixed repairers; NPCs cannot stand in front of a sprite and render behind it.
  const actors=[...ROOM_LAYOUT.map(r=>({y:r.worker.y,r})),...visitors.map(v=>({y:v.y,v}))].sort((a,b)=>a.y-b.y);
  for(const actor of actors){if(actor.r){worker(c,actor.r,reduced?0:t,false);if(!reduced)drawRepairAction(c,actor.r,fx?.pose(actor.r,t));}else{const v=actor.v;npc(c,v,t,reduced,reduced?0:fx?.reaction(v,t)??0);const p=itemPose(v);if(p?.mode==='carried')drawOrderItem(c,v.item.id,p,points(v));}}
  for(const v of visitors){const p=itemPose(v);if(p?.mode==='air')drawOrderItem(c,v.item.id,p,points(v));}
}

export function createVisitorBubbles(container){
  const nodes=new Map();for(const r of ROOM_LAYOUT){const el=document.createElement('span');el.className='visitor-bubble';el.hidden=true;container.append(el);nodes.set(r.id,el);}
  return flow=>{for(const r of ROOM_LAYOUT){const v=flow.get(r.id),el=nodes.get(r.id),line=v&&visitorSpeech(v);if(el.hidden===!!line)el.hidden=!line;if(line){if(el.textContent!==line)el.textContent=line;const x=Math.round(Math.max(22,Math.min(182,v.x))*2)+'px',y=Math.round((v.y-27)*2)+'px';if(el.style.left!==x)el.style.left=x;if(el.style.top!==y)el.style.top=y;}}};
}

import {rect,poly,worker} from './art.js';
import {ROOM_LAYOUT} from './layout.js';
import {VISITOR,itemPose,visitorSpeech} from './visitors.js';

const PALETTES={
  guard:[['#8ca7bc','#d5e0dc','#4a657a','#b65449'],['#9e9f9a','#e0dfcc','#56666c','#687ea6'],['#899a9e','#ccdcd4','#485d69','#bca357']],
  resident:[['#6d9d8d','#a7bc8f','#385e61','#c69469'],['#b57f65','#e2b092','#704c52','#6e453d'],['#7e83ad','#b3b9d5','#484e7d','#b38a61']]
};
function npc(c,v,t,reduced){
  const x=Math.round(v.x),y=Math.round(v.y),moving=v.state==='approaching'||v.state==='leaving';
  const gait=moving?Math.floor(v.walkDistance/3.5)%4:0,step=moving?(gait===1?2:gait===3?-2:0):0;
  const bob=moving?Math.abs(step)>0?1:0:!reduced&&Math.sin(t*2.7+v.id)>.65?1:0;
  const side=v.facing==='left'||v.facing==='right',dir=v.facing==='right'?1:-1,back=v.facing==='up';
  const [base,hi,dark,accent]=PALETTES[v.kind][v.variant%3],bodyY=y-14+bob;
  poly(c,[[x-7,y-2],[x+6,y-2],[x+10,y+2],[x+3,y+5],[x-5,y+4]],'#0b121b99');
  // Legs alternate, torso dips rather than floating above a fixed shadow.
  const legOffset=side?step:0,legLift=side?0:step;
  rect(c,x-5-legOffset, y-6-legLift,4,6+legLift,'#30303b');rect(c,x+1+legOffset,y-6+legLift,4,6-legLift,'#30303b');
  rect(c,x-6-legOffset,y-2-legLift,5,2,'#625245');rect(c,x+1+legOffset,y-2+legLift,5,2,'#625245');
  // Arms, chest, belt, cape/coat folds.
  const toss=v.state==='tossing'&&v.age<VISITOR.tossLand,reach=v.state==='collecting'&&v.age<.45;
  const swing=toss||reach?Math.round(Math.sin(Math.min(1,v.age/.3)*Math.PI/2)*4):step;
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
}

export function drawOrderItem(c,id,pose,damaged){
  const {x,y,z,angle,mode}=pose,scale=mode==='carried'?.7:1;
  c.save();c.translate(Math.round(x),Math.round(y-z));c.rotate(angle);c.scale(scale,scale);
  if(id==='armor'){
    poly(c,[[-8,-6],[-4,-8],[4,-8],[8,-6],[10,-1],[7,2],[5,0],[5,6],[-5,6],[-5,0],[-7,2],[-10,-1]],'#2e3b46');
    poly(c,[[-7,-5],[-3,-7],[3,-7],[7,-5],[8,-1],[6,0],[4,-2],[4,5],[-4,5],[-4,-2],[-6,0],[-8,-1]],'#9aafb9');rect(c,-4,-6,8,2,'#dbe2d9');rect(c,-4,1,8,2,'#647984');
    if(damaged){rect(c,-1,-2,2,3,'#4f3938');rect(c,1,0,2,3,'#4f3938');rect(c,3,2,1,2,'#4f3938');}
  }else if(id==='cloak'){
    poly(c,[[-6,-7],[6,-7],[9,6],[4,7],[1,5],[-3,7],[-9,6]],'#4c3449');poly(c,[[-5,-6],[5,-6],[7,5],[4,6],[1,4],[-3,6],[-7,5]],'#ad7296');rect(c,-4,-6,8,2,'#e0adbf');rect(c,-4,-3,1,7,'#c993ac');rect(c,4,-3,1,7,'#714e78');
    if(damaged){rect(c,0,2,3,2,'#4c3449');rect(c,1,4,2,2,'#4c3449');}
  }else if(id==='boot'){
    poly(c,[[-4,-8],[4,-8],[5,1],[9,3],[9,6],[-6,6],[-7,3],[-4,1]],'#452e29');poly(c,[[-3,-7],[3,-7],[4,2],[8,3],[8,5],[-5,5],[-5,2],[-3,1]],'#ac7750');rect(c,-3,-7,6,2,'#ddad74');rect(c,-3,-3,6,1,'#6a4434');rect(c,4,3,3,1,'#d7a16b');
    if(damaged){rect(c,-1,0,2,3,'#46352d');rect(c,0,3,3,1,'#46352d');}
  }else{
    poly(c,[[-8,-7],[8,-7],[8,2],[5,6],[0,9],[-5,6],[-8,2]],'#493c31');poly(c,[[-7,-6],[7,-6],[7,2],[4,5],[0,7],[-4,5],[-7,2]],'#c6a368');poly(c,[[-5,-4],[5,-4],[5,1],[3,4],[0,5],[-3,4],[-5,1]],'#8f6b47');rect(c,-1,-4,2,9,'#b38d5a');rect(c,-2,-1,4,3,'#a5afa6');
    if(damaged){rect(c,2,-4,1,4,'#4c352c');rect(c,3,-1,2,1,'#4c352c');rect(c,4,0,1,3,'#4c352c');}
  }c.restore();
}

function dust(c,v,reduced){
  if(v.state!=='tossing'||v.age<VISITOR.tossLand)return;
  const q=Math.min(1,(v.age-VISITOR.tossLand)/.28);if(q>=1)return;const {x,y}=v.room.work;c.save();c.globalAlpha=(1-q)*.9;
  for(let i=0;i<(reduced?3:8);i++){const a=i*2.399+v.id;rect(c,x+Math.cos(a)*(3+q*13),y+Math.sin(a)*(2+q*7)-q*3,2+(i%2),2,'#d5ba8b');}
  c.restore();
}

export function renderVisitors(c,flow,t,reduced){
  const visitors=flow.visitors;
  // Static tabletop objects sit above the furniture but below nearby actors.
  for(const v of visitors){const p=itemPose(v);if(p?.mode==='table'){rect(c,p.x-7,p.y+3,14,3,'#241e23aa');drawOrderItem(c,v.item.id,p,v.state!=='collecting');}dust(c,v,reduced);}
  // Feet are the depth key, including the fixed repairers; NPCs cannot stand in front of a sprite and render behind it.
  const actors=[...ROOM_LAYOUT.map(r=>({y:r.worker.y,r})),...visitors.map(v=>({y:v.y,v}))].sort((a,b)=>a.y-b.y);
  for(const actor of actors){if(actor.r)worker(c,actor.r,reduced?0:t,false);else{const v=actor.v;npc(c,v,t,reduced);const p=itemPose(v);if(p?.mode==='carried')drawOrderItem(c,v.item.id,p,v.state!=='leaving'&&v.state!=='collecting');}}
  for(const v of visitors){const p=itemPose(v);if(p?.mode==='air')drawOrderItem(c,v.item.id,p,v.state!=='collecting');}
}

export function createVisitorBubbles(container){
  const nodes=new Map();for(const r of ROOM_LAYOUT){const el=document.createElement('span');el.className='visitor-bubble';el.hidden=true;container.append(el);nodes.set(r.id,el);}
  return flow=>{for(const r of ROOM_LAYOUT){const v=flow.get(r.id),el=nodes.get(r.id),line=v&&visitorSpeech(v);el.hidden=!line;if(line){if(el.textContent!==line)el.textContent=line;el.style.left=Math.round(Math.max(22,Math.min(182,v.x))*2)+'px';el.style.top=Math.round((v.y-27)*2)+'px';}}};
}

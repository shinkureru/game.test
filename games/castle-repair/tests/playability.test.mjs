import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOM_LAYOUT,TOOLS,TRAY} from '../layout.js';
import {firstRoomHit,trayBounds,containsTrayCenter,PHYSICS} from '../tool-physics.js';
import {ITEMS,TOOL_NAMES} from '../items.js';
import {TOOL_CUES,demandMatch} from '../tool-cues.js';
import {RepairSystem,OUTCOME} from '../repair-system.js';

test('first-wall launch sectors remain wide from every integer tray origin',()=>{
  const bounds=trayBounds(),min={forge:Infinity,cloth:Infinity,wood:Infinity};
  const distance=PHYSICS.minFlightSpeed*PHYSICS.flightLife;
  for(let x=bounds.left;x<=bounds.right;x++)for(let y=bounds.top;y<=bounds.bottom;y++){
    if(!containsTrayCenter(x,y))continue;
    for(const r of ROOM_LAYOUT)assert.equal(firstRoomHit(x,y,r.x+r.w/2,r.y+r.h/2)?.room.id,r.id,'direct center aim must reach its intended room');
    const counts={forge:0,cloth:0,wood:0};
    for(let angle=0;angle<360;angle+=.5){
      const t=angle*Math.PI/180,hit=firstRoomHit(x,y,x+Math.cos(t)*distance,y+Math.sin(t)*distance);
      if(hit)counts[hit.room.id]+=.5;
    }
    for(const id of Object.keys(min))min[id]=Math.min(min[id],counts[id]);
  }
  assert(min.forge>=20,'upper-left must not be shadowed by lower-left room');
  assert(min.cloth>=24,'smaller ×1.2 room still has a wide direct sector: '+min.cloth);
  assert(min.wood>=48,'lower-left must remain accessible: '+min.wood);
  // The former 90px vertical gap is replaced by the exhaustive ray proof above.
  assert(ROOM_LAYOUT[2].y>ROOM_LAYOUT[0].y+ROOM_LAYOUT[0].h);
  assert(ROOM_LAYOUT[2].x+ROOM_LAYOUT[2].w<TRAY.x);
  console.log('Minimum unobstructed degrees',min);
});

test('each of the twenty items has an explicit matching tool label and a unique color per tool',()=>{
  assert.deepEqual(Object.keys(TOOL_CUES),TOOLS);
  assert.equal(new Set(Object.values(TOOL_CUES).map(c=>c.color)).size,4);
  for(const item of ITEMS){
    assert.equal(TOOL_CUES[item.tool].name,TOOL_NAMES[item.tool]);
    const visitor={id:1,state:'waiting',item};
    const repairs=new RepairSystem({waitingOrder:()=>({id:1,item})});
    for(const type of TOOLS){
      assert.equal(demandMatch(visitor,type),repairs.preview('forge',type)===OUTCOME.correct?'match':'other');
    }
    assert.equal(demandMatch(visitor,null),'neutral');
    for(const state of ['approaching','tossing','collecting','leaving']){
      assert.equal(demandMatch({...visitor,state},item.tool),'neutral');
    }
  }
  assert.equal(demandMatch(null,'hammer'),'neutral');
});

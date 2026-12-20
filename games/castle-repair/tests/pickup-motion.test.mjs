import test from 'node:test';
import assert from 'node:assert/strict';
import {ToolPhysics,PICK_TOLERANCE,pickupDistance,PHYSICS} from '../tool-physics.js';
function fixture(){
 const p=new ToolPhysics({random:()=>.5});p.bodies.length=0;
 const add=(x,y,type='hammer',state='tray')=>{const b=p.makeBody(type,x,y,0,state);p.bodies.push(b);return b;};
 return {p,add};
}
test('visible direct hit wins over moving neighbor; exact overlap follows draw order',()=>{
 const {p,add}=fixture();const a=add(140,370),b=add(162,370);
 p.noteRenderedPose();a.x=147;b.x=155;p.poseTime=.02;
 assert.equal(p.holdAt(150,365),a);p.cancel();
 // True current overlap follows ordering when there is no remembered pose.
 a.shown=b.shown=null;a.x=b.x=150;a.y=b.y=370;
 assert.equal(p.holdAt(150,365),b);
});
test('recent narrow fallback aids moving sprite only if no direct or nearby hit exists',()=>{
 const {p,add}=fixture(),a=add(135,370);
 p.noteRenderedPose();p.poseTime=.034;a.x=143;p.noteRenderedPose();
 // Current outline is 8 pixels farther right; the actual old silhouette edge remains a valid target.
 assert(pickupDistance(a,125,365)>PICK_TOLERANCE.outline);
 assert.equal(p.holdAt(125,365),a);
 p.cancel();a.x=135;p.poseTime=.1;p.noteRenderedPose();a.x=143;p.poseTime=.134;p.noteRenderedPose();
 const b=add(125,365);assert.equal(p.holdAt(125,365),b,'current direct hit always defeats an old pose');
});
test('stale, excessive or ambiguous historical poses cannot steal a touch',()=>{
 for(const mode of ['stale','travel','ambiguous']){
  const {p,add}=fixture(),a=add(135,370),b=mode==='ambiguous'?add(135,370):null;
  p.noteRenderedPose();p.poseTime=.034;a.x=mode==='travel'?145:143;if(b)b.x=143;p.noteRenderedPose();
  if(mode==='stale')p.poseTime+=PICK_TOLERANCE.age;
  assert.equal(p.holdAt(125,365),null,mode);
 }
});
test('incoming tools cannot be selected before entering the collision tray; a held spring stays locked',()=>{
 const {p,add}=fixture(),a=add(140,370),b=add(140,370,'needle','entering');
 p.noteRenderedPose();assert.equal(p.holdAt(140,370),a);p.step(PHYSICS.step);assert.equal(p.holdAt(b.x,b.y),null);assert.equal(p.held,a);
 p.cancel();assert.equal(p.held,null);
});

test('visible special badge selects its own moving tool without extending the surrounding hitbox',()=>{
 const {p,add}=fixture(),a=add(140,370,'hammer');
 const ordinary={...a};
 a.effect='precision';const badge={x:152,y:356};
 assert(pickupDistance(ordinary,badge.x,badge.y)>PICK_TOLERANCE.outline);
 assert.equal(pickupDistance(a,badge.x,badge.y),0);
 assert.equal(pickupDistance(a,153.5,355.5),pickupDistance(ordinary,153.5,355.5),'no extra invisible padding around badge');
 p.noteRenderedPose();a.x=134;a.y=375;p.poseTime=.02;
 assert.equal(p.holdAt(badge.x,badge.y),a,'actual drawn badge wins after collision motion');
 p.cancel();
 const f=fixture(),lower=f.add(140,370,'hammer'),upper=f.add(151,362,'needle');
 lower.effect='seal';f.p.noteRenderedPose();
 assert.equal(f.p.holdAt(150,360),upper,'a later visible sprite wins over a covered badge');
});

test('clipped badge pixels outside the chamfered tray cannot become a direct pick',()=>{
 const {p,add}=fixture(),a=add(185,341,'hammer');
 a.effect='supply';
 const plain={...a,effect:null};
 assert.equal(pickupDistance(a,193,327),pickupDistance(plain,193,327));
 assert.equal(pickupDistance(a,193,332),0);
 p.noteRenderedPose();assert.equal(p.holdAt(193,332),a);
});

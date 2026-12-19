import {WIDTH,HEIGHT} from './layout.js?v=0.10.2';
import {PHYSICS} from './tool-physics.js?v=0.11.2';
const WINDOW_MS=100;
export function worldPoint(bounds,x,y){if(!bounds.width||!bounds.height)return null;return {x:(x-bounds.left)*WIDTH/bounds.width,y:(y-bounds.top)*HEIGHT/bounds.height};}
export function swipeVector(samples){
  if(samples.length<2)return {dx:0,dy:0,speed:0};
  const first=samples[0],end=samples.at(-1),dx=end.x-first.x,dy=end.y-first.y;
  // Direction follows the actual start→end swipe. Speed uses the latest 100 ms, not the time spent holding.
  const at=samples.findIndex(p=>p.t>=end.t-WINDOW_MS);
  const recent=samples[at===samples.length-1?at-1:Math.max(0,at)]||first;
  const dt=Math.max(8,Math.min(WINDOW_MS,end.t-recent.t)),speed=Math.hypot(end.x-recent.x,end.y-recent.y)*1000/dt;
  return {dx,dy,speed:Number.isFinite(speed)?speed:0};
}
export function bindSwipe(canvas,physics,{onAim=()=>{},onLaunch=()=>{},onCancel=()=>{}}={}){
  let active=null;
  const point=e=>worldPoint(canvas.getBoundingClientRect(),e.clientX,e.clientY);
  function record(e){
    if(!active)return;const p=point(e);if(!p)return;
    const t=Number.isFinite(e.timeStamp)?e.timeStamp:performance.now(),prev=active.samples.at(-1);
    // Retain the start sample plus a bounded recent window. Keep stationary samples for release speed.
    if(t<prev.t)return;active.samples.push({...p,t});
    while(active.samples.length>2&&active.samples[1].t<t-WINDOW_MS*2)active.samples.splice(1,1);
    if(active.samples.length>64)active.samples.splice(1,1);
  }
  function down(e){
    if(active||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
    const p=point(e);if(!p)return;const tool=physics.holdAt(p.x,p.y);if(!tool)return;
    e.preventDefault();active={id:e.pointerId,tool,samples:[{...p,t:e.timeStamp}]};
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    onAim({tool,dx:0,dy:0,speed:0});
  }
  function move(e){
    if(!active||active.id!==e.pointerId)return;e.preventDefault();
    for(const sample of (e.getCoalescedEvents?.()||[]))record(sample);record(e);
    onAim({tool:active.tool,...swipeVector(active.samples)});
  }
  function finish(e){
    if(!active||active.id!==e.pointerId)return;e.preventDefault();record(e);
    const v=swipeVector(active.samples),id=active.id;active=null;
    const flight=physics.release(v.dx,v.dy,v.speed);onAim(null);
    if(flight)onLaunch(flight);else onCancel();
    try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}
  }
  function cancel(e){
    if(!active||(e&&e.pointerId!==undefined&&active.id!==e.pointerId))return;
    const id=active.id;active=null;physics.cancel();onAim(null);onCancel();
    try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}
  }
  canvas.addEventListener('pointerdown',down,{passive:false});canvas.addEventListener('pointermove',move,{passive:false});
  canvas.addEventListener('pointerup',finish,{passive:false});canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('lostpointercapture',cancel);
  return {cancel,isAiming:()=>!!active,dispose(){cancel();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',finish);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('lostpointercapture',cancel);}};
}

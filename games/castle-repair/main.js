import {WIDTH,HEIGHT,ROOM_LAYOUT,TOOLS,fitScale} from './layout.js';
import {makeBackdrop,drawPortrait,drawTool,worker,torch,banner,rect} from './art.js';
import {createLighting,TORCHES} from './lighting.js';
const surface=document.querySelector('#surface');
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const backdrop=makeBackdrop(),light=createLighting();drawPortrait(document.querySelector('#portrait'));
const embedded=window.parent!==window; // no shared state with outer game
let tabActive=!embedded,frame=0,last=0,elapsed=0,preview=null;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const status=document.querySelector('#status');
function fit(){surface.style.setProperty('--fit',String(fitScale(innerWidth,innerHeight)));}
function effect(r,t,age){const {x,y}=r.work;const color=r.theme==='cloth'?'#cbd6de':'#ffc16b';if(r.theme==='cloth'){ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+3,y-6);ctx.quadraticCurveTo(x+27,y-20-Math.sin(age*10)*7,r.worker.x-9,r.worker.y-15);ctx.stroke();}else{const p=age%0.31;for(let i=0;i<9;i++){let a=i*2.399+Math.floor(age/.31);const d=p*35;rect(ctx,x+Math.cos(a)*d,y-5+Math.sin(a)*d+p*p*32,1+(i%3===0?1:0),1,i%3?'#ffb45b':'#ffebad');}}}
function render(t){ctx.drawImage(backdrop,0,0);const ambient=reduce.matches?0:t;banner(ctx,48,128,ambient);banner(ctx,176,142,ambient,1);banner(ctx,48,286,ambient,1);
  for(const r of ROOM_LAYOUT){const active=preview?.id===r.id&&t-preview.start<1.3;worker(ctx,r,ambient,active);}
  light(ctx,ambient);
  for(const [i,p] of TORCHES.entries()){torch(ctx,p.x,p.y,ambient,i*5);for(let n=0;n<4;n++){const phase=(ambient*.72+n*.24+i*.19)%1;ctx.globalAlpha=(1-phase)*.75;rect(ctx,p.x+Math.sin(phase*5+i+n)*4,p.y-5-phase*15,1,1,'#f7ba71');}ctx.globalAlpha=1;}
  // Calm tools are a visual placeholder; drag, collisions and flight are v0.02.
  const slots=[[137,358,-.6],[175,358,.55],[137,390,.55],[175,390,-.6]];
  slots.forEach(([x,y,a],i)=>{rect(ctx,x-11,y+9,22,2,'#101821');drawTool(ctx,TOOLS[i],x,y+Math.round(Math.sin(ambient*2+i*1.9)),a+Math.sin(ambient*1.6+i)*.09);});
  if(preview){const r=ROOM_LAYOUT.find(r=>r.id===preview.id),age=t-preview.start;if(age<1.3){effect(r,t,age);ctx.strokeStyle='#ffce7555';ctx.lineWidth=1;ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);}else{preview=null;status.textContent='點擊任一房間，試看修補動作';}}
}
function tick(now){frame=0;if(!tabActive||document.hidden)return;elapsed+=last?Math.min((now-last)/1000,.05):0;last=now;render(elapsed);surface.dataset.frames=String((Number(surface.dataset.frames)||0)+1);frame=requestAnimationFrame(tick);}
function sync(){if(tabActive&&!document.hidden){if(!frame){last=0;frame=requestAnimationFrame(tick);}}else{if(frame)cancelAnimationFrame(frame);frame=0;last=0;}surface.dataset.running=String(!!frame);}
window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='castle-repair:visibility'||typeof e.data.active!=='boolean')return;tabActive=e.data.active;sync();});
window.addEventListener('resize',fit);document.addEventListener('visibilitychange',sync);
document.querySelectorAll('[data-room]').forEach(button=>button.addEventListener('click',()=>{preview={id:button.dataset.room,start:elapsed};status.textContent=({forge:'鐵錘 · 金屬修繕動作預覽',cloth:'針線 · 拉線修補動作預覽',wood:'木工槌 · 敲擊修補動作預覽'})[preview.id];render(elapsed);}));
fit();render(0);sync();

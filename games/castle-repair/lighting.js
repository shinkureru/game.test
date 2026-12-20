import {WIDTH,HEIGHT,ROOM_LAYOUT} from './layout.js?v=0.21-layout';
// Room pools and the two actual corridor torches. Cool window fill is
// deliberately dimmer than the warm firelight. All kernels are cached.
export const TORCHES=[...ROOM_LAYOUT.map(({light:{x,y}})=>({x,y})),{x:112,y:103},{x:94,y:263}];
export const LIGHT_SOURCES=Object.freeze([
 ...ROOM_LAYOUT.map(r=>({...r.light,phase:r.x*.3,warm:true,stretch:.96})),
 {x:112,y:103,r:49,color:[255,142,48],phase:3,warm:true,stretch:1.18},
 {x:94,y:263,r:53,color:[255,157,55],phase:7,warm:true,stretch:1.18},
 {x:25,y:94,r:38,phase:1,warm:false,stretch:.82},
 {x:174,y:116,r:39,phase:4,warm:false,stretch:.85},
 {x:178,y:278,r:40,phase:8,warm:false,stretch:.82}
]);
const forgeY=ROOM_LAYOUT[0].y-132;
export const LIGHT_PALETTES=Object.freeze([
 {ambient:[5,9,21],cool:[113,163,204],dark:.84},
 {ambient:[12,12,25],cool:[143,166,205],dark:.86},
 {ambient:[3,12,26],cool:[91,156,207],dark:.89},
 {ambient:[22,9,18],cool:[141,130,172],dark:.87},
 {ambient:[28,5,17],cool:[193,91,121],dark:.90}
]);
const SIZE=96;
function kernel(color,stops){
 const a=document.createElement('canvas');a.width=a.height=SIZE;const c=a.getContext('2d');
 const g=c.createRadialGradient(SIZE/2,SIZE/2,0,SIZE/2,SIZE/2,SIZE/2);
 for(const [point,alpha] of stops)g.addColorStop(point,'rgba('+color.join(',')+','+alpha+')');
 c.fillStyle=g;c.fillRect(0,0,SIZE,SIZE);return a;
}
function paint(c,img,l,r,opacity,stretch=1){
 c.globalAlpha=Math.max(0,Math.min(1,opacity));
 c.drawImage(img,l.x-r,l.y-r*stretch,r*2,r*2*stretch);
}
export function lightFlicker(t,phase){return (Math.sin(t*5.4+phase)+Math.sin(t*8.2+phase)*.55+Math.sin(t*2.1+phase)*.35)*.035;}
export function createLighting(){
 const a=document.createElement('canvas');a.width=WIDTH;a.height=HEIGHT;const c=a.getContext('2d');
 const mask=kernel([0,0,0],[[0,1],[.24,.97],[.52,.73],[.78,.29],[1,0]]);
 const auraStops=[[0,1],[.18,.84],[.42,.43],[.72,.12],[1,0]];
 const warm=LIGHT_SOURCES.filter(l=>l.warm).map(l=>({...l,aura:kernel(l.color,auraStops)}));
 const cool=LIGHT_SOURCES.filter(l=>!l.warm),coolKernels=LIGHT_PALETTES.map(p=>kernel(p.cool,auraStops));
 const core=kernel([255,220,139],[[0,1],[.2,.88],[.52,.45],[1,0]]);
 const halo=kernel([250,98,24],[[0,.75],[.3,.65],[.65,.22],[1,0]]);
 const glow=document.createElement('canvas');glow.width=WIDTH;glow.height=HEIGHT;const g=glow.getContext('2d');
 let maskKey='',glowKey='';
 return (target,t,stageIndex=0,quality='high')=>{
  const idx=stageIndex%LIGHT_PALETTES.length,p=LIGHT_PALETTES[idx]||LIGHT_PALETTES[0];
  const key=idx+':'+Math.floor(t*30);
  if(key!==maskKey){maskKey=key;
  c.clearRect(0,0,WIDTH,HEIGHT);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.fillStyle='rgba('+p.ambient.join(',')+','+p.dark+')';c.fillRect(0,75,WIDTH,340);
  c.globalCompositeOperation='destination-out';
  for(const l of warm){const f=lightFlicker(t,l.phase);paint(c,mask,l,l.r*(1+f),.98,l.stretch);}
  for(const l of cool)paint(c,mask,l,l.r,.60,l.stretch);
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
  target.drawImage(a,0,0);
  if(quality==='fast')return;
  const cached=quality==='balanced',keyGlow=idx+':'+Math.floor(t*15);
  if(!cached||glowKey!==keyGlow){
  const dest=cached?g:target;
  if(cached){g.clearRect(0,0,WIDTH,HEIGHT);glowKey=keyGlow;}
  dest.save();dest.beginPath();dest.rect(0,75,WIDTH,340);dest.clip();
  dest.globalCompositeOperation='screen';
  for(const l of cool)paint(dest,coolKernels[idx]||coolKernels[0],l,l.r,.13,l.stretch);
  for(const l of warm){
    const f=lightFlicker(t,l.phase);
    // Amber pool, hot inner bloom, and reddish lower bounce.
    paint(dest,l.aura,l,l.r*(.88+f),.43+f,l.stretch);
    paint(dest,halo,{x:l.x,y:l.y+8},l.r*.60,.30+f,1.26);
    paint(dest,core,l,16*(1+f),.62+f);
  }
  dest.restore();}
  if(cached){target.save();target.globalCompositeOperation='screen';target.drawImage(glow,0,0);target.restore();}
 };
}

 // Ambient animation is deterministic, bounded and independent of gameplay.
export function renderAtmosphere(c,t,stageIndex=0,reduced=false){
 const time=reduced?0:t;
 c.save();
 c.beginPath();c.rect(0,75,204,340);c.clip();
 for(let i=0;i<22;i++){
  const x=(i*47+13+Math.sin(time*.38+i)*9)%204;
  const y=78+((i*31+time*(2+i%3))%325);
  c.globalAlpha=.10+.12*(.5+.5*Math.sin(time*1.3+i));
  c.fillStyle=i%3===0?'#f9d29a':'#b7d6df';
  c.fillRect(Math.round(x),Math.round(y),1,1);
 }
 c.globalAlpha=1;
 // Forge opening, glowing coals and rising smoke.
 for(let i=0;i<5;i++){
  const q=(time*.65+i*.2)%1;
  c.globalAlpha=(1-q)*.22;
  c.fillStyle='#a6a0a0';
  c.fillRect(Math.round(26+Math.sin(q*5+i)*4),Math.round(144+forgeY-q*16),2+Math.floor(q*4),2);
 }
 c.globalAlpha=1;
 for(let i=0;i<7;i++){
  const h=2+Math.floor((.5+.5*Math.sin(time*12+i*2))*4);
  c.fillStyle=i%2?'#ffb64c':'#e46a30';
  c.fillRect(23+i,153+forgeY-h,1,h);
 }
 c.fillStyle='#ffe5a0';c.fillRect(26,151+forgeY,3,2);
 // Weather remains outside the upper windows; no obstruction of controls.
 if(stageIndex%5===2){
  c.globalAlpha=.48;c.fillStyle='#a4cde7';
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const x=20+i*53+j*2,y=81+Math.floor((time*20+j*3+i)%8);
   c.fillRect(x,y,1,2);
  }
 }
 c.restore();
}

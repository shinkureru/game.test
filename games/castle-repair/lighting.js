import {WIDTH,HEIGHT,ROOM_LAYOUT} from './layout.js?v=0.10.2';
const lights=ROOM_LAYOUT.map(r=>({...r.light,phase:r.x*.3}));
lights.push({x:25,y:94,r:42,color:[122,167,202],phase:1},{x:174,y:116,r:47,color:[120,176,213],phase:4},{x:104,y:255,r:54,color:[118,154,192],phase:3},{x:189,y:278,r:37,color:[118,154,192],phase:8});
export const TORCHES=[...ROOM_LAYOUT.map(({light:{x,y}})=>({x,y})),{x:112,y:103},{x:101,y:280}];
const forgeY=ROOM_LAYOUT[0].y-121;
function falloff(c,l,opacity,radius,color){const g=c.createRadialGradient(l.x,l.y,0,l.x,l.y,radius);g.addColorStop(0,`rgba(${color},${opacity})`);g.addColorStop(.3,`rgba(${color},${opacity*.78})`);g.addColorStop(.68,`rgba(${color},${opacity*.27})`);g.addColorStop(1,`rgba(${color},0)`);c.fillStyle=g;c.fillRect(l.x-radius,l.y-radius,radius*2,radius*2);}
const palettes=[{ambient:[6,10,23],cool:[122,167,202],dark:.68},{ambient:[13,15,29],cool:[143,166,205],dark:.70},{ambient:[4,15,30],cool:[91,156,207],dark:.76},{ambient:[22,12,21],cool:[141,130,172],dark:.74},{ambient:[31,8,22],cool:[193,91,121],dark:.77}];
export function createLighting(){const a=document.createElement('canvas');a.width=WIDTH;a.height=HEIGHT;const c=a.getContext('2d');return (target,t,stageIndex=0)=>{const p=palettes[stageIndex%5]||palettes[0];c.clearRect(0,0,WIDTH,HEIGHT);c.globalCompositeOperation='source-over';c.fillStyle='rgba('+p.ambient.join(',')+','+p.dark+')';c.fillRect(0,75,WIDTH,340);c.globalCompositeOperation='destination-out';for(const l of lights){const f=(Math.sin(t*5.4+l.phase)+Math.sin(t*10.1+l.phase))*0.025;falloff(c,l,.98+Math.min(f,0),l.r*(1+f),'0,0,0');}c.globalCompositeOperation='source-over';target.drawImage(a,0,0);target.save();target.beginPath();target.rect(0,75,WIDTH,340);target.clip();target.globalCompositeOperation='screen';for(const l of lights){const warm=l.color[0]>200;falloff(target,l,(warm?.34:.19)+Math.sin(t*5+l.phase)*.025,l.r*.8,(warm?l.color:p.cool).join(','));}for(const l of lights.filter(l=>l.color[0]>200)){falloff(target,l,.34+Math.sin(t*7+l.phase)*.055,21,l.color.join(','));}target.restore();};}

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

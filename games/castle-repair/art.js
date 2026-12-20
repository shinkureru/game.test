import {WIDTH,HEIGHT,ROOM_LAYOUT,TRAY,trayPolygon} from './layout.js?v=0.21-layout';
import {TOOL_CUES} from './tool-cues.js?v=0.11.3';
export function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
export function poly(c,pts,color){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
function seed(n){return ((Math.sin(n*12.9898+78.233)*43758.5453)%1+1)%1;}
function stone(c,x,y,w,h,palette,tw=11,th=7){rect(c,x,y,w,h,palette[0]);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();for(let j=0;j<Math.ceil(h/th);j++)for(let i=-1;i<Math.ceil(w/tw)+1;i++){let a=x+i*tw+(j%2?Math.floor(tw/2):0),b=y+j*th,n=seed(a*7+b*19);rect(c,a,b,tw-1,th-1,palette[1+Math.floor(n*(palette.length-1))]);rect(c,a,b,tw-2,1,palette[palette.length-1]);if(n>.58)rect(c,a+2,b+th-3,2,1,palette[0]);}c.restore();}
function shadow(c,x,y,w,h){poly(c,[[x,y],[x+w,y],[x+w+8,y+h],[x+5,y+h]],'#11182188');}
function wall(c,x,y,w,h=17){stone(c,x,y,w,h,['#303945','#46515c','#535b60','#626568'],10,6);rect(c,x-1,y-2,w+2,3,'#89918d');rect(c,x,y+1,w,1,'#a4a69a');rect(c,x,y+h-2,w,2,'#1d2833');}
function sideWalls(c,r){const {x,y,w,h}=r;poly(c,[[x,y],[x+6,y+17],[x+6,y+h-6],[x,y+h]],'#4b535c');poly(c,[[x+w,y],[x+w-5,y+17],[x+w-5,y+h-6],[x+w,y+h]],'#39454f');rect(c,x,y,2,h,'#788481');rect(c,x+w-2,y,2,h,'#67716f');for(let j=18;j<h-5;j+=9){rect(c,x+2,y+j,4,1,'#303a44');rect(c,x+w-5,y+j,3,1,'#242e38');}}
function bench(c,x,y,w,d){shadow(c,x+1,y+d-1,w-1,11);rect(c,x+2,y+d,3,8,'#37271d');rect(c,x+w-5,y+d,3,8,'#37271d');rect(c,x,y,w,d,'#996c47');rect(c,x,y, w,2,'#c79b62');for(let i=3;i<d;i+=4)rect(c,x+1,y+i,w-2,1,'#62452f');rect(c,x,y+d,w,5,'#69482e');rect(c,x,y+d,w,1,'#c28e54');rect(c,x+1,y+d+3,w-2,1,'#492f25');}
function shelf(c,x,y,w){shadow(c,x,y+10,w,8);rect(c,x,y,w,13,'#765437');rect(c,x,y,w,2,'#b7955d');rect(c,x+1,y+4,w-2,6,'#332d2a');for(let i=2;i<w-4;i+=6){const col=i%3===0?'#b1a98d':'#768a91';rect(c,x+i,y+3,4,6,col);rect(c,x+i+1,y+2,2,1,'#e3cf94');}rect(c,x,y+10,w,3,'#ba8d57');}
function barrel(c,x,y){shadow(c,x,y+8,10,5);rect(c,x+1,y,9,13,'#765235');rect(c,x+2,y-1,7,2,'#d0a06d');rect(c,x+2,y+1,7,1,'#593b29');rect(c,x,y+3,11,2,'#404b52');rect(c,x,y+9,11,2,'#404b52');rect(c,x+2,y+5,1,4,'#c18a51');rect(c,x+8,y+5,1,4,'#492e22');}
function crate(c,x,y){shadow(c,x,y+9,11,5);rect(c,x,y,11,11,'#795337');rect(c,x+1,y+1,9,8,'#ae8050');rect(c,x+2,y+2,7,6,'#725230');for(let i=0;i<6;i++)rect(c,x+2+i,y+2+i,2,1,'#b58b5a');rect(c,x,y+10,11,2,'#453321');}
function window(c,x,y,w=11){rect(c,x-1,y-1,w+2,13,'#242d39');rect(c,x+1,y+2,w-2,9,'#213d57');rect(c,x+2,y+1,w-4,2,'#76a9b4');rect(c,x+3,y+3,w-6,6,'#598697');rect(c,x+Math.floor(w/2),y+1,1,10,'#293d4a');rect(c,x+1,y+10,w-2,2,'#899899');}
function anvil(c,x,y){shadow(c,x-2,y+5,17,8);rect(c,x+4,y+7,9,6,'#5e4636');rect(c,x+2,y+12,13,3,'#855d3e');poly(c,[[x-2,y],[x+18,y],[x+14,y+4],[x+10,y+5],[x+10,y+8],[x+4,y+8],[x+4,y+4]],'#697985');rect(c,x-2,y,20,2,'#b3c2c0');rect(c,x+3,y+3,10,1,'#394852');}
function rug(c,x,y,w,h,col){rect(c,x-1,y-1,w+2,h+2,'#302c33');rect(c,x,y,w,h,col);rect(c,x+2,y+2,w-4,h-4,'#524351');for(let i=4;i<w-3;i+=6){rect(c,x+i,y+3,1,h-6,'#7b5d55');}rect(c,x,y+1,w,1,'#b0976c');rect(c,x,y+h-2,w,1,'#b0976c');}
function fabric(c,x,y,col){rect(c,x,y,12,8,'#302e39');rect(c,x+1,y,11,6,col);rect(c,x+2,y+1,9,1,'#cbb7a0');rect(c,x+1,y+5,11,2,'#4c4651');}
function armor(c,x,y){poly(c,[[x+3,y],[x+10,y],[x+15,y+3],[x+13,y+8],[x+10,y+7],[x+10,y+12],[x+3,y+12],[x+3,y+7],[x,y+8],[x-2,y+3]],'#293640');poly(c,[[x+3,y+1],[x+9,y+1],[x+13,y+3],[x+11,y+6],[x+9,y+5],[x+9,y+10],[x+4,y+10],[x+4,y+5],[x+1,y+6],[x,y+3]],'#8dabb3');rect(c,x+4,y+2,5,2,'#d3d5bf');rect(c,x+6,y+5,1,4,'#526775');}
function sword(c,x,y){rect(c,x,y+3,17,3,'#465e6a');rect(c,x+1,y+3,14,1,'#cbd9d3');rect(c,x+14,y+1,2,7,'#c99c50');rect(c,x+16,y+4,5,2,'#654234');rect(c,x+20,y+3,2,4,'#c99c50');}
function shield(c,x,y){poly(c,[[x,y],[x+11,y],[x+11,y+8],[x+5,y+13],[x,y+8]],'#c6a56a');poly(c,[[x+2,y+2],[x+9,y+2],[x+9,y+7],[x+5,y+10],[x+2,y+7]],'#526b72');rect(c,x+4,y+2,2,7,'#cfb485');}
function forge(c,x,y){shadow(c,x,y+14,23,10);stone(c,x,y,23,17,['#433935','#625347','#806a50','#9b8564'],6,5);rect(c,x+4,y+5,15,8,'#261e1e');rect(c,x+6,y+10,11,2,'#d36c32');rect(c,x+3,y+15,17,2,'#291f1c');rect(c,x+1,y-4,21,4,'#806d5c');rect(c,x+5,y-7,13,3,'#4b4440');}
function arrows(c,x,y,dir){c.save();c.translate(x,y);c.rotate(dir*Math.PI/2);poly(c,[[-7,2],[-1,2],[-1,5],[6,0],[-1,-5],[-1,-2],[-7,-2]],'#70879655');c.restore();}
function doorway(c,r){const x=r.entry.x,y=r.entry.y;stone(c,x-9,y-2,18,20,['#29353d','#4d5350','#696962','#77796d'],8,6);rect(c,x-11,y-2,2,20,'#394650');rect(c,x+9,y-2,2,20,'#394650');rect(c,x-11,y-2,3,2,'#9a9d8b');rect(c,x+8,y-2,3,2,'#9a9d8b');rect(c,x-9,y+15,18,2,'#949187');}
function drawRoom(c,r){let {x,y,w,h,theme}=r;rect(c,x+3,y+4,w+3,h+4,'#080d16');const floor=theme==='forge'?['#2a3038','#55504a','#665c50','#72685b','#847666']:theme==='cloth'?['#29363b','#465658','#566664','#64736a','#737f72']:['#343337','#615647','#71644f','#7b6d57','#93816a'];stone(c,x,y+15,w,h-15,floor,10,8);wall(c,x,y,w);sideWalls(c,r);rect(c,x+2,y+h-5,w-4,3,'#29343e');rect(c,x+2,y+h-5,w-4,1,'#7b8177');doorway(c,r);
 if(theme==='forge'){
  poly(c,[[x+65,y+15],[x+76,y+15],[x+54,y+64],[x+38,y+64]],'#9bced222');
  forge(c,x+11,y+20);window(c,x+65,y+3,12);shelf(c,x+49,y+24,31);barrel(c,x+72,y+43);
  bench(c,x+10,y+99,39,13);rect(c,x+14,y+101,31,9,'#55473a');anvil(c,x+52,y+111);
  bench(c,x+57,y+66,24,8);sword(c,x+58,y+67);crate(c,x+11,y+57);
 }else if(theme==='cloth'){
  window(c,x+13,y+3,13);poly(c,[[x+14,y+15],[x+25,y+15],[x+49,y+52],[x+31,y+52]],'#9bced222');
  shelf(c,x+51,y+21,24);fabric(c,x+56,y+23,'#96687b');rug(c,x+49,y+39,24,24,'#8b625a');
  bench(c,x+9,y+28,25,12);fabric(c,x+11,y+29,'#698b8a');
  bench(c,x+9,y+57,35,13);rect(c,x+14,y+59,25,8,'#514a43');barrel(c,x+65,y+34);
 }else{
  window(c,x+w-19,y+3,12);poly(c,[[x+w-18,y+15],[x+w-7,y+15],[x+35,y+63],[x+23,y+63]],'#9bced222');
  shelf(c,x+8,y+22,20);bench(c,x+w-25,y+25,19,9);shield(c,x+w-22,y+24);crate(c,x+9,y+40);rug(c,x+26,y+44,22,16,'#726e54');
  bench(c,x+7,y+75,27,12);rect(c,x+10,y+77,20,9,'#55473a');barrel(c,x+w-17,y+52);
 }
 // Rear service exit matches the NPC route without adding another target.
 if(r.exit){
  const ex=r.exit.x,ey=r.exit.y;
  if(r.exit.side==='left'){
    rect(c,x,ey-7,7,14,'#37434c');rect(c,x,ey-7,7,2,'#89918d');rect(c,x,ey+5,7,2,'#89918d');
  }else{
    rect(c,ex-6,y+h-6,12,6,'#37434c');
    rect(c,ex-6,y+h-6,2,6,'#89918d');rect(c,ex+4,y+h-6,2,6,'#89918d');
  }
 }
}
export function makeBackdrop(){const a=document.createElement('canvas');a.width=WIDTH;a.height=HEIGHT;const c=a.getContext('2d');rect(c,0,0,WIDTH,HEIGHT,'#161e27');stone(c,0,75,WIDTH,340,['#26333f','#333f4c','#3b4854','#404f5c','#485861'],14,10);wall(c,0,77,WIDTH,11);for(let i=0;i<WIDTH;i+=32){rect(c,i,75,17,4,'#66777b');rect(c,i,75,17,1,'#a0a59b');}for(let i=0;i<4;i++){window(c,18+i*53,79,10);}for(const r of ROOM_LAYOUT){
  const direction=r.portal.x<0?0:2;
  const start=r.portal.x<0?12:WIDTH-12;
  for(let x=start;direction===0?x<r.entry.x-8:x>r.entry.x+8;x+=direction===0?19:-19)arrows(c,x,r.portal.y+4,direction);
  arrows(c,r.entry.x,r.y-9,1);
  rect(c,r.x,r.y-2,r.entry.x-r.x-12,1,'#71838a');
  rect(c,r.entry.x+12,r.y-2,r.x+r.w-r.entry.x-12,1,'#71838a');
 }
 // Cool-lit central corridor, open launch lanes between the three rooms.
 for(let [x,y] of [[2,94],[110,130],[110,230],[172,272],[90,302],[2,276]]){shadow(c,x,y+5,5,8);rect(c,x,y,5,12,'#586671');rect(c,x,y,5,2,'#a1a79e');rect(c,x,y+10,5,2,'#2b3946');}
 for(let x=25;x<105;x+=24)arrows(c,x,262,0);
 ROOM_LAYOUT.forEach(r=>drawRoom(c,r));
 const {x,y,w,h}=TRAY;
 poly(c,trayPolygon().map(([a,b])=>[a+1,b+2]),'#0b1019');
 poly(c,trayPolygon(),'#8d795a');poly(c,trayPolygon(2),'#292c31');poly(c,trayPolygon(4),'#151e29');
 const interior=trayPolygon(4,TRAY.header);
 poly(c,interior,'#29343d');c.save();c.beginPath();interior.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.clip();
 for(let i=0;i<7;i++)rect(c,x+4,y+TRAY.header+4+i*11,w-8,1,'#35464d');c.restore();
 for(const [xx,yy] of [[x+TRAY.chamfer+3,y+3],[x+w-6,y+3],[x+3,y+h-6],[x+w-6,y+h-6]])rect(c,xx,yy,3,3,'#b9a77c');
 // right-side opening: the same floor lane the refill enters through.
 rect(c,x+w-2,y+TRAY.header,2,h-TRAY.header-4,'#35464d');
 rect(c,0,415,204,15,'#111923');rect(c,4,416,196,1,'#45525c');return a;}
export function drawPortrait(canvas){const c=canvas.getContext('2d');rect(c,0,0,44,44,'#283647');rect(c,0,0,44,19,'#627984');rect(c,2,2,40,12,'#7d9292');rect(c,28,4,7,7,'#d6c9a2');poly(c,[[0,20],[12,12],[21,22],[31,15],[44,24],[44,44],[0,44]],'#354854');rect(c,0,35,44,9,'#26343c');for(let [x,y,w,h] of [[6,17,10,22],[16,23,12,16],[28,12,10,27]]){rect(c,x,y,w,h,'#969185');rect(c,x+2,y+2,w-4,h-2,'#706f6d');for(let i=0;i<w;i+=4)rect(c,x+i,y-3,3,3,'#b1a898');rect(c,x+1,y,1,h,'#c8b8a0');rect(c,x+4,y+6,2,5,'#eac78b');}rect(c,20,30,5,10,'#372f30');poly(c,[[17,23],[30,23],[24,16]],'#4f4140');rect(c,32,5,1,7,'#513f36');rect(c,33,5,7,4,'#b6614c');rect(c,0,40,44,4,'#181f27');}
// Original pixel sprites: one hammer, round spool, open scissors and toothed saw.
// All fit the same physical pickup circle; legacy IDs remain simulation keys.
export function drawTool(c,type,x,y,angle=0,scale=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(scale,scale);
 const hue=TOOL_CUES[type].color;
 if(type==='hammer'){
  rect(c,-3,-3,6,14,'#342b26');rect(c,-2,-1,4,11,'#ad7543');rect(c,-2,4,4,6,hue);rect(c,-2,4,1,6,'#ffe0a0');
  rect(c,-10,-8,20,9,'#27343e');rect(c,-9,-7,18,7,'#8fa8b4');rect(c,-9,-7,18,2,'#f0e7d5');
  rect(c,-9,-4,3,4,'#526a78');rect(c,7,-4,2,4,'#536a76');rect(c,-2,-6,4,5,'#c4d4d9');
 }else if(type==='needle'){
  // Round spool, banded thread and small diagonal silver needle.
  poly(c,[[-8,-6],[-5,-9],[3,-9],[7,-5],[7,5],[3,9],[-5,9],[-8,6]],'#253d59');
  poly(c,[[-7,-5],[-4,-8],[2,-8],[6,-5],[6,5],[2,8],[-4,8],[-7,5]],hue);
  rect(c,-6,-5,2,10,'#b7ecff');rect(c,3,-5,2,10,'#3876b1');
  for(let i=-4;i<=4;i+=3)rect(c,-4,i,8,1,'#2e6298');
  rect(c,-5,-8,9,2,'#deaf73');rect(c,-5,6,9,2,'#92633f');
  poly(c,[[5,-10],[8,-9],[1,9],[-1,11],[-1,7]],'#d9e8eb');rect(c,6,-9,1,2,'#456278');
  c.strokeStyle='#b3e7ff';c.lineWidth=1;c.beginPath();c.moveTo(7,-7);c.quadraticCurveTo(12,-7,9,0);c.quadraticCurveTo(7,5,9,8);c.stroke();
 }else if(type==='awl'){
  // Open scissors: two silver blades fan into an X with two hollow green grips.
  poly(c,[[-9,-10],[-5,-9],[7,6],[4,7],[-1,1]],'#263c45');
  poly(c,[[-8,-10],[-5,-8],[6,5],[3,6]],'#cce1de');
  poly(c,[[9,-10],[6,-9],[-7,6],[-4,7],[1,1]],'#283e47');
  poly(c,[[8,-10],[6,-8],[-6,5],[-3,6]],'#f0e9d1');
  for(const dx of [-6,6]){
   poly(c,[[dx-4,3],[dx+3,3],[dx+5,6],[dx+3,10],[dx-3,10],[dx-5,7]],'#1c443b');
   poly(c,[[dx-3,4],[dx+3,4],[dx+4,7],[dx+2,9],[dx-2,9],[dx-4,7]],hue);
   rect(c,dx-2,6,4,2,'#20332e');rect(c,dx-3,4,2,1,'#d5fbe1');
  }
  rect(c,-1,-1,3,3,'#677e80');rect(c,0,-1,1,1,'#fff2b9');
 }else if(type==='mallet'){
  // Tapered serrated handsaw, not a second hammer. Large D-shaped purple handle.
  poly(c,[[-11,-5],[4,-8],[6,4],[-11,3]],'#293745');
  poly(c,[[-10,-4],[4,-6],[5,2],[-10,2]],'#bacbd4');
  poly(c,[[-10,-4],[4,-6],[4,-4],[-10,-2]],'#f2f7ef');
  for(let i=-9;i<4;i+=3)poly(c,[[i,1],[i+2,2],[i,5]],'#c4d3d9');
  poly(c,[[3,-8],[9,-7],[11,-4],[11,4],[8,8],[3,7],[2,3],[2,-5]],'#392f4d');
  poly(c,[[4,-7],[8,-6],[10,-3],[10,3],[7,6],[4,5],[3,2],[3,-4]],hue);
  rect(c,6,-3,3,6,'#302e42');rect(c,4,-6,4,1,'#eed8ff');rect(c,4,3,2,1,'#6d4d9e');
 }
 c.restore();
}
// Worker sprite: feet remain planted during breathing; torso bends by one pixel.
export function worker(c,r,t,repair){let {x,y}=r.worker;const phase=t*2.6+r.x*.37,low=Math.sin(phase)>.36?1:0,step=repair?Math.floor(t*9)%3:0;const p=r.theme==='forge'?['#a36338','#d29a5e','#49372d']:r.theme==='cloth'?['#517b83','#79b5ae','#2f4c56']:['#72804e','#a1ad71','#434c37'];poly(c,[[x-7,y-1],[x+6,y-1],[x+10,y+4],[x-4,y+4]],'#0b121a88');rect(c,x-5,y-5,4,5,'#2b252b');rect(c,x+1,y-5,4,5,'#2b252b');rect(c,x-6,y-2,5,2,'#644e42');rect(c,x+1,y-2,5,2,'#644e42');let b=y-14+low;rect(c,x-6,b,12,9-low,p[2]);rect(c,x-5,b,10,6,p[0]);rect(c,x-3,b,6,7,p[1]);rect(c,x-4,b+6,8,2,'#583f34');rect(c,x-8,b+1,3,6,'#d2a175');rect(c,x+5,b+1,3,6,'#d2a175');rect(c,x-6,b-9,12,10,'#3a2c2d');rect(c,x-5,b-7,10,7,'#d8aa81');rect(c,x-5,b-9,10,3,'#84654b');rect(c,x-4,b-10,8,2,'#be9965');rect(c,x-3,b-4,1,1,'#2a2b32');rect(c,x+2,b-4,1,1,'#2a2b32');rect(c,x-3,b-1,6,2,'#6f5141');if(repair){rect(c,x-8,b+1-step*2,4,2,'#e1ba8c');drawTool(c,r.theme==='forge'?'hammer':r.theme==='cloth'?'needle':'mallet',x-10,b+1-step*2,-.8+step*.55);}}
export function torch(c,x,y,t,offset=0){
 const k=Math.sin(t*8.7+offset),j=Math.sin(t*12.5+offset),h=Math.round(8+k*1.7);
 // Black iron mount and brass cup, layering orange, amber and a white-hot core.
 rect(c,x-3,y+1,7,3,'#65432f');rect(c,x-2,y+2,5,1,'#db9956');rect(c,x,y+4,2,5,'#644633');
 poly(c,[[x-4,y],[x-4,y-4],[x-2,y-h+2],[x+Math.round(j),y-h-2],[x+2,y-5],[x+4,y-3],[x+3,y+1],[x-2,y+2]],'#bd4d26');
 poly(c,[[x-3,y],[x-3,y-4],[x-1,y-h+2],[x+1,y-4],[x+2,y-h+4],[x+3,y-2],[x+2,y+1],[x-2,y+1]],'#ff9a33');
 poly(c,[[x-2,y],[x-2,y-3],[x,y-6-Math.round(k)],[x+2,y-2],[x+1,y+1]],'#ffd66f');
 rect(c,x-1,y-3,2,4,'#fff6c4');rect(c,x,y-4,1,2,'#fff9e1');
}
export function banner(c,x,y,t,variant=0){rect(c,x-1,y-1,17,2,'#afa484');for(let i=0;i<15;i++){let d=Math.round(Math.sin(t*3+i*.26)*1.2);rect(c,x+i,y+1+d,1,10-Math.floor(Math.abs(i-7)*.38),variant?'#4f777c':'#825273');if(i%4===2)rect(c,x+i,y+3+d,1,3,variant?'#92c0b6':'#bc9a88');}rect(c,x+6,y+3,3,4,'#d0b578');}

// Original pixel-art scenery, drawn once per stage; only small ambient elements animate.
// World y=0..74 is outside the wall; the interior and collision geometry never change.
import {rect,poly} from './art.js?v=0.11.5';
import {WIDTH} from './layout.js?v=0.10.2';
export const EXTERIOR_HEIGHT=75;
const PALETTES=[
 {sky:['#273b53','#50647a','#d69579','#f3c58b'],far:'#6b7082',mid:'#465e64',near:'#36494e',roof:'#514052',light:'#ffe2a8',water:'#698a91'},
 {sky:['#254657','#567e88','#93b5ae','#f1ce90'],far:'#6d9495',mid:'#435f64',near:'#354c4b',roof:'#545251',light:'#ffedb4',water:'#78a6b4'},
 {sky:['#15283b','#304858','#466777','#7d9ba2'],far:'#455967',mid:'#304a55',near:'#233f48',roof:'#3a4655',light:'#ead3a1',water:'#678e9e'},
 {sky:['#302744','#75424d','#bb6652','#ef9d65'],far:'#82535b',mid:'#624b53',near:'#453943',roof:'#653d40',light:'#ffd091',water:'#a16b66'},
 {sky:['#140e26','#32213d','#66394d','#96526b'],far:'#573b57',mid:'#45354b',near:'#302537',roof:'#3b2c42',light:'#ff9e8c',water:'#72506f'}
];
function mountain(c,base,peaks,color){poly(c,[[0,base],...peaks,[WIDTH,base],[WIDTH,75],[0,75]],color);}
function pine(c,x,y,scale,color){const w=2*scale,h=5*scale;rect(c,x,y-2,1,3,color);for(let k=0;k<3;k++)poly(c,[[x,y-h+k*scale*1.7],[x-w-k,y-2+k*scale*.4],[x+w+k,y-2+k*scale*.4]],color);}
function cottage(c,x,y,w,h,p){
 rect(c,x,y,w,h,p.mid);rect(c,x+1,y,w-1,h-1,p.near);
 poly(c,[[x-2,y+1],[x+w/2,y-5],[x+w+2,y+1]],p.roof);
 rect(c,x+w/2-1,y+3,2,2,p.light);rect(c,x+1,y+h-3,2,3,p.roof);
}
function staticVista(c,index){
 const p=PALETTES[index];
 for(let i=0;i<4;i++)rect(c,0,i*12,WIDTH,12,p.sky[i]);
 rect(c,0,48,WIDTH,27,p.sky[3]);
 const sx=[157,50,168,35,166][index],sy=[22,13,19,28,23][index],r=index===4?10:7;
 if(index!==2){rect(c,sx-r,sy-r+2,r*2,r*2-4,p.light);rect(c,sx-r+2,sy-r,r*2-4,r*2,p.light);if(index===4){rect(c,sx-7,sy-3,5,2,'#a66569');rect(c,sx+2,sy+5,6,1,'#a66569');}}
 mountain(c,55,[[0,44],[12,36],[25,43],[45,27],[57,31],[68,44],[91,34],[113,45],[136,25],[145,29],[158,40],[181,31],[204,44]],p.far);
 mountain(c,63,[[0,55],[19,43],[38,52],[60,39],[82,54],[100,43],[129,53],[147,40],[167,52],[187,42],[204,49]],p.mid);
 rect(c,0,58,WIDTH,17,p.near);
 poly(c,[[80,57],[103,58],[110,63],[100,67],[119,75],[73,75],[85,68],[80,64]],p.water);
 for(let i=0;i<20;i++){const x=(i*37+index*13)%204,y=58+(i*11)%15;if(x<74||x>123)pine(c,x,y,1+(i%3)*.4,i%2?p.near:p.mid);}
 for(const [x,y,w,h] of [[33,64,8,7],[45,60,9,8],[59,63,7,7],[137,62,11,9],[152,64,8,6],[174,61,12,9]])cottage(c,x,y,w,h,p);
 // Foreground battlements link the view to the existing cutaway wall.
 rect(c,0,73,WIDTH,2,'#303b43');
 for(let x=0;x<WIDTH;x+=32){rect(c,x,70,17,5,'#3b4c54');rect(c,x,70,17,1,'#8d9792');rect(c,x+2,72,13,1,'#52616b');}
}
export function createExterior(){
 const cache=PALETTES.map((_,i)=>{const a=document.createElement('canvas');a.width=WIDTH;a.height=EXTERIOR_HEIGHT;staticVista(a.getContext('2d'),i);return a;});
 return (c,t,index,reduced=false)=>{
   const i=index%cache.length,p=PALETTES[i],time=reduced?0:t;
   c.save();c.beginPath();c.rect(0,0,WIDTH,EXTERIOR_HEIGHT);c.clip();c.drawImage(cache[i],0,0);
   if(i===2){c.globalAlpha=.5;for(let n=0;n<24;n++){const x=(n*31+Math.floor(time*8))%WIDTH,y=(n*13+Math.floor(time*55))%69;rect(c,x,y,1,4,'#b9d9e5');}}
   else if(i===3){c.globalAlpha=.75;for(let n=0;n<12;n++){const x=(n*41+Math.floor(time*3))%WIDTH,y=30+((n*11-Math.floor(time*11))%30+30)%30;rect(c,x,y,1,1,'#ffb07a');}}
   else if(i===4){for(let n=0;n<12;n++){c.globalAlpha=.45+Math.sin(n*2+time)*.25;rect(c,(n*47+8)%WIDTH,6+n*7%29,1,1,p.light);}}
   else {c.globalAlpha=.65;for(let n=0;n<4;n++){const x=(n*24+Math.floor(time*5)+76)%210,y=42+n%2*4;rect(c,x-2,y,2,1,p.near);rect(c,x,y+1,1,1,p.near);rect(c,x+1,y,2,1,p.near);}}
   c.globalAlpha=1;c.restore();
 };
}

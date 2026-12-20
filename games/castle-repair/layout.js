// All coordinates in the 204 × 430 pixel-art world (displayed 2× at logical size).
export const WIDTH=204, HEIGHT=430, LOGICAL_WIDTH=408, LOGICAL_HEIGHT=860;
export const ROOM_LAYOUT=Object.freeze([
  {id:'forge',x:4,y:104,w:103,h:145,theme:'forge',worker:{x:70,y:208},work:{x:35,y:209},light:{x:28,y:142,r:78,color:[255,155,65]},entry:{x:48,y:104},wait:{x:45,y:188},portal:{x:-12,y:86},exit:{side:'left',x:4,y:188,route:[{x:12,y:188},{x:4,y:188},{x:-4,y:188}],tail:[{x:-12,y:188}]}},
  {id:'cloth',x:118,y:108,w:84,h:95,theme:'cloth',worker:{x:177,y:171},work:{x:144,y:170},light:{x:173,y:127,r:65,color:[255,187,107]},entry:{x:163,y:108},wait:{x:153,y:151},portal:{x:216,y:90},exit:{x:191,y:206,tail:[{x:216,y:206}]}},
  {id:'wood',x:5,y:291,w:58,h:123,theme:'wood',worker:{x:48,y:371},work:{x:25,y:371},light:{x:24,y:325,r:68,color:[255,178,80]},entry:{x:34,y:291},wait:{x:30,y:349},portal:{x:-12,y:273},exit:{x:51,y:417,tail:[{x:51,y:444}]}}
]);
export const ROOM_MULTIPLIERS=Object.freeze({forge:1.1,cloth:1.2,wood:1});
export const STAGES=Object.freeze([
  '王城晨間整備','騎士團緊急召集','暴雨中的歸途','城牆告急','血月最後防線'
]);
// Top-left corner is cut away; all tray draw and collision bounds share it.
export const TRAY=Object.freeze({x:96,y:314,w:106,h:100,chamfer:36,header:16});
export const NEXT_PANEL=Object.freeze({x:175,y:211,w:27,h:100});
export function trayPolygon(inset=0,topInset=inset){
  const {x,y,w,h,chamfer}=TRAY,left=x+inset,top=y+topInset,right=x+w-inset,bottom=y+h-inset;
  const line=x+y+chamfer+Math.SQRT2*inset;
  return [[Math.max(left,line-top),top],[right,top],[right,bottom],[left,bottom],[left,Math.max(top,line-left)]];
}
export const TOOLS=Object.freeze(['hammer','needle','awl','mallet']);
export const fitScale=(w,h)=>Math.min(w/LOGICAL_WIDTH,h/LOGICAL_HEIGHT);
export function roomAt(x,y){return ROOM_LAYOUT.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||null;}

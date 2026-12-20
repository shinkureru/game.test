// All coordinates in the 204 × 430 pixel-art world (displayed 2× at logical size).
export const WIDTH=204, HEIGHT=430, LOGICAL_WIDTH=408, LOGICAL_HEIGHT=860;
export const ROOM_LAYOUT=Object.freeze([
  {id:'forge',x:6,y:108,w:98,h:104,theme:'forge',worker:{x:65,y:177},work:{x:35,y:181},light:{x:28,y:142,r:68,color:[255,155,65]},entry:{x:48,y:108},wait:{x:46,y:166},portal:{x:-12,y:91}},
  {id:'cloth',x:120,y:139,w:82,h:100,theme:'cloth',worker:{x:177,y:204},work:{x:151,y:205},light:{x:173,y:157,r:64,color:[255,187,107]},entry:{x:162,y:139},wait:{x:163,y:187},portal:{x:216,y:119}},
  {id:'wood',x:6,y:310,w:76,h:103,theme:'wood',worker:{x:63,y:375},work:{x:33,y:378},light:{x:28,y:340,r:68,color:[255,178,80]},entry:{x:43,y:310},wait:{x:43,y:363},portal:{x:-12,y:290}}
]);
export const ROOM_MULTIPLIERS=Object.freeze({forge:1.1,cloth:1.2,wood:1});
export const STAGES=Object.freeze([
  '王城晨間整備','騎士團緊急召集','暴雨中的歸途','城牆告急','血月最後防線'
]);
export const TRAY=Object.freeze({x:110,y:320,w:92,h:93});
export const TOOLS=Object.freeze(['hammer','needle','awl','mallet']);
export const fitScale=(w,h)=>Math.min(w/LOGICAL_WIDTH,h/LOGICAL_HEIGHT);
export function roomAt(x,y){return ROOM_LAYOUT.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||null;}

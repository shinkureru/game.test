// All coordinates in the 204 × 430 pixel-art world (displayed 2× at logical size).
export const WIDTH=204, HEIGHT=430, LOGICAL_WIDTH=408, LOGICAL_HEIGHT=860;
export const ROOM_LAYOUT=Object.freeze([
  {id:'forge',x:6,y:121,w:91,h:109,theme:'forge',worker:{x:61,y:191},work:{x:35,y:194},light:{x:28,y:155,r:68,color:[255,155,65]},entry:{x:47,y:121},wait:{x:46,y:179},portal:{x:-12,y:101}},
  {id:'cloth',x:110,y:135,w:92,h:103,theme:'cloth',worker:{x:169,y:200},work:{x:141,y:201},light:{x:165,y:153,r:66,color:[255,187,107]},entry:{x:154,y:135},wait:{x:155,y:183},portal:{x:216,y:109}},
  {id:'wood',x:6,y:279,w:96,h:124,theme:'wood',worker:{x:67,y:366},work:{x:37,y:372},light:{x:30,y:315,r:74,color:[255,178,80]},entry:{x:59,y:279},wait:{x:47,y:349},portal:{x:-12,y:260}}
]);
export const STAGES=Object.freeze([
  '王城晨間整備','騎士團緊急召集','暴雨中的歸途','城牆告急','血月最後防線'
]);
export const TRAY=Object.freeze({x:110,y:320,w:92,h:93});
export const TOOLS=Object.freeze(['hammer','needle','awl','mallet']);
export const fitScale=(w,h)=>Math.min(w/LOGICAL_WIDTH,h/LOGICAL_HEIGHT);
export function roomAt(x,y){return ROOM_LAYOUT.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||null;}

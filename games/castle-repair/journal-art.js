// Original 24px journal illustrations; presentation only.
export function drawJournalIcon(canvas,id){
 const c=canvas.getContext('2d');if(!c)return;
 c.imageSmoothingEnabled=false;
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 rect('#14212a',0,0,24,24);rect('#465255',1,1,22,22);rect('#18262d',2,2,20,20);
 const gold='#d7b66e',light='#f4e2b0',blue='#7babc5',red='#b76b59';
 switch(id){
 case 'royal-day':rect(gold,5,9,14,8);for(const x of [5,11,17])rect(light,x,5,2,6);rect(red,6,17,12,2);break;
 case 'guild-day':rect(gold,5,5,12,5);rect(light,9,10,4,10);rect(blue,16,13,3,7);break;
 case 'night-watch':rect(light,8,4,8,14);rect('#18262d',12,3,6,10);rect(blue,4,19,16,2);break;
 case 'market-day':rect(red,4,5,16,5);rect(gold,6,10,12,9);rect('#18262d',10,13,4,6);break;
 case 'royal-armor':rect(blue,5,5,14,5);rect(gold,7,10,10,10);rect(light,10,6,4,11);break;
 case 'royal-banner':rect(light,5,3,2,18);rect(red,7,4,12,13);rect(gold,11,7,4,6);break;
 case 'royal-saddle':rect('#a77549',5,9,14,8);rect(gold,5,6,4,5);rect(gold,16,6,3,5);rect(light,10,17,4,4);break;
 case 'royal-shield':rect(blue,5,4,14,12);rect(blue,8,16,8,3);rect(blue,11,19,2,2);rect(gold,11,6,2,11);rect(gold,8,9,8,2);break;
 }
}

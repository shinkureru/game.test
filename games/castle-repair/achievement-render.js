import {ACHIEVEMENTS} from './achievement-catalog.js?v=0.16.2';
const rect=(ctx,color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function paint(canvas,index,owned){
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const rim=owned?'#d4a653':'#5b6264',light=owned?'#ffe4a3':'#929a96',inner=owned?'#805829':'#303b40',ribbon=owned?'#b65a47':'#465256';
 rect(c,'#111b22',0,0,24,24);
 rect(c,ribbon,6,15,4,7);rect(c,ribbon,14,15,4,7);
 rect(c,rim,7,2,10,17);rect(c,rim,4,5,16,11);rect(c,inner,6,5,12,11);rect(c,light,7,3,10,2);rect(c,light,5,6,2,7);
 if(index<2){rect(c,light,9,6,8,4);rect(c,light,11,10,2,6);if(index===1)rect(c,light,7,13,3,2);}
 else{rect(c,light,8,7,2,6);rect(c,light,14,7,2,6);rect(c,light,11,5,2,8);rect(c,light,8,12,8,3);if(index===3)rect(c,'#f0a85e',11,9,2,2);}
}
export function renderCollection(list,snapshot){
 const ids=snapshot?.achievementIds;
 const count=document.createElement('p');count.className='collection-count';count.textContent=ids?('已收藏 '+ids.length+' / '+ACHIEVEMENTS.length):'收藏狀態無法讀取';list.append(count);
 for(const [index,a] of ACHIEVEMENTS.entries()){
  const owned=ids?.includes(a.id),row=document.createElement('article');row.className='collection-item';row.dataset.achievement=a.id;row.dataset.owned=String(owned===true);
  const medal=document.createElement('canvas');medal.width=24;medal.height=24;medal.setAttribute('aria-hidden','true');paint(medal,index,owned);
  const copy=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('small'),state=document.createElement('span');
  title.textContent=a.title;detail.textContent=a.description;copy.append(title,detail);
  state.className='collection-state';state.textContent=ids?(owned?'已收藏':'未解鎖'):'—';row.append(medal,copy,state);list.append(row);
 }
}

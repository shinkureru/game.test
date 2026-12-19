import {rect} from './art.js';
import {STAGES} from './layout.js';
import {ROUND_DURATION,STAGE_STATE} from './stage-system.js?v=0.07.0';

// Five small original pixel vignettes, each with a unique silhouette/palette.
const PALETTES=[
  ['#718d94','#dcae70','#9a9485','#42545a','#c78b55'],
  ['#7b6774','#e5b782','#a79b8a','#444355','#c15049'],
  ['#384f68','#96c8dd','#858e9a','#303b54','#588cae'],
  ['#72494a','#ffad65','#99847b','#462b36','#e47642'],
  ['#302842','#f77e71','#78677e','#211c32','#ad4565']
];
export function paintStage(canvas,index){
  const c=canvas.getContext('2d'),[sky,light,stone,shade,accent]=PALETTES[index];
  rect(c,0,0,44,44,shade);rect(c,0,0,44,23,sky);
  rect(c,0,2,44,10,sky);rect(c,28,4,10,10,light);rect(c,26,7,14,4,light);
  for(let x=0;x<44;x+=4)rect(c,x,18+(x*7%9),4,19,shade);
  const towers=index===1?[[5,13,9],[18,19,9],[30,11,9]]:index===3?[[3,22,11],[17,14,11],[31,24,10]]:[[5,17,10],[17,24,12],[30,13,9]];
  for(const [x,y,w] of towers){
    rect(c,x,y,w,39-y,stone);rect(c,x+2,y+2,w-3,39-y,shade);rect(c,x+1,y+1,1,37-y,stone);
    for(let d=0;d<w;d+=4)rect(c,x+d,y-3,3,3,stone);
    rect(c,x+4,y+7,2,5,light);
  }
  rect(c,0,39,44,5,shade);rect(c,20,31,5,8,'#201e27');
  if(index===0||index===1){rect(c,34,3,1,10,shade);rect(c,35,4,7,4,accent);if(index===1){rect(c,9,3,1,10,shade);rect(c,10,4,7,5,accent);}}
  if(index===2){for(let n=0;n<17;n++){const x=(n*17+2)%44,y=(n*11+3)%34;rect(c,x,y,1,3,'#b9d8e3');}}
  if(index===3){for(let n=0;n<9;n++){const x=(n*13+2)%40,y=8+(n*7)%21;rect(c,x,y,1,2,light);}rect(c,4,28,12,2,accent);rect(c,31,33,11,2,accent);}
  if(index===4){rect(c,2,6,2,1,light);rect(c,12,3,1,1,light);rect(c,24,8,1,1,light);rect(c,0,37,44,2,accent);}
}
const fmt=n=>{const s=Math.max(0,Math.ceil(n-1e-8));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
export function createStageUI(root,session,onAction){
  const find=s=>root.querySelector(s),modal=find('#stageModal'),card=find('#stageCard'),button=find('#stageAction'),clock=find('#clockValue'),bar=find('#timeFill'),bonus=find('#timeBonus'),portrait=find('#portrait'),dots=[...root.querySelectorAll('.stage-index i')];
  let lastStage='',bonusUntil=0;
  button.addEventListener('click',onAction);
  function update(t){
    const key=session.round+':'+session.index;
    if(key!==lastStage){lastStage=key;find('#stageName').textContent=session.name;find('#cycleValue').textContent='輪 '+session.round+' · '+(session.index+1)+'/5';dots.forEach((dot,i)=>dot.classList.toggle('current',i===session.index));find('.stage-index').setAttribute('aria-label','第 '+(session.index+1)+' 關，共 '+STAGES.length+' 關');paintStage(portrait,session.index);}
    const value=fmt(session.remaining);if(clock.textContent!==value)clock.textContent=value;
    bar.style.width=Math.min(100,session.remaining/ROUND_DURATION*100)+'%';
    root.dataset.urgent=String(session.state===STAGE_STATE.running&&session.remaining<=8);
    bonus.hidden=t>=bonusUntil;
  }
  function flash(t){bonusUntil=t+.9;bonus.hidden=false;}
  function reset(){bonusUntil=0;bonus.hidden=true;}
  function ready(){
    reset();modal.hidden=false;card.dataset.mode='ready';find('#modalKicker').textContent='第 '+session.round+' 輪 · 第 '+(session.index+1)+' 關';find('#modalTitle').textContent=session.name;
    find('#modalDescription').textContent='30 秒內修繕物品，每件完工延長 2 秒。';find('#resultStats').hidden=true;button.textContent='開始修繕';button.focus({preventScroll:true});
  }
  function results(combo){
    reset();const s=session.lastResult;modal.hidden=false;card.dataset.mode='results';find('#modalKicker').textContent='第 '+s.round+' 輪 · 第 '+(s.index+1)+' 關';find('#modalTitle').textContent='時間到！';find('#modalDescription').textContent=s.name+' · 本關修繕紀錄';
    find('#resultStats').hidden=false;find('#resultCorrect').textContent=s.correct;find('#resultErrors').textContent=s.wrong+s.unavailable+s.miss;find('#resultCompleted').textContent=s.completed;find('#resultBonus').textContent='+'+s.bonus+'s';find('#resultCombo').textContent=String(combo?.current??0);find('#resultBestCombo').textContent=String(combo?.best??0);
    button.textContent=s.index===STAGES.length-1?'進入第 '+(s.round+1)+' 輪':'下一關';button.focus({preventScroll:true});
  }
  return {update,flash,reset,ready,results,hide(){modal.hidden=true;}};
}

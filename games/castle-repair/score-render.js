import {nextGrade,SCORE_RULES} from './score-system.js?v=0.14.6';
import {TallyPlayback} from './score-timeline.js?v=0.10.0';
const fmt=n=>n.toLocaleString('en-US');
const signed=n=>n===0?'0':n<0?'−'+fmt(-n):'+'+fmt(n);
const put=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
const PALETTE={D:'#a7b8be',C:'#cda482',B:'#87cbab',A:'#85cbfb',S:'#e0b3ff',SS:'#ffe0a0'};
const intensities={D:8,C:10,B:12,A:16,S:22,SS:28};
export function paintGradeFX(ctx,model,rank){
  if(!ctx)return;
  ctx.clearRect(0,0,116,100);
  if(!model.stamped||model.impact>=.62)return;
  const p=model.impact/.62,color=PALETTE[rank]??PALETTE.D;
  ctx.save();ctx.globalAlpha=(1-p)*.85;ctx.strokeStyle=color;
  const w=20+Math.floor(p*90),h=12+Math.floor(p*58);
  ctx.strokeRect(58-w/2,50-h/2,w,h);
  const count=intensities[rank]??8;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2+(i%3)*.08,r=(7+p*(26+i%5*6));
    ctx.fillStyle=i%3===0?'#fff6ce':color;
    ctx.fillRect(Math.round(58+Math.cos(a)*r),Math.round(51+Math.sin(a)*r),i%4===0?3:2,i%4===0?3:2);
  }
  ctx.restore();
}
export function createScoreUI(root,{onCue=()=>{},onComplete=()=>{},reduced=()=>false,request=fn=>requestAnimationFrame(fn),cancel=id=>cancelAnimationFrame(id)}={}){
  const find=id=>root.querySelector(id),panel=find('#scorePanel'),hero=find('#scoreHero'),total=find('#resultScore'),
    rank=find('#resultGrade'),fx=find('#gradeFx').getContext('2d'),skip=find('#skipTally'),action=find('#stageAction'),announcement=find('#scoreAnnouncement');
  const rows=['hits','repairs','combo','errors'].map(id=>({row:find('#tally-'+id),qty:find('#qty-'+id),value:find('#value-'+id)}));
  const historySlots=Array.from({length:5},(_,i)=>({slot:find('#history-'+i),label:find('#history-label-'+i),value:find('#history-score-'+i)}));
  let data=null,playback=null,visible=false,frame=null,last=null,complete=false;
  function cancelFrame(){if(frame!==null)cancel(frame);frame=null;last=null;}
  function stop(){cancelFrame();data=null;playback=null;complete=false;panel.hidden=true;skip.hidden=true;action.disabled=false;announcement.textContent='';root.dataset.results='false';}
  function render(model){
    put(total,fmt(model.total));panel.dataset.revealed=String(model.stamped);
    for(const [i,r] of rows.entries()){
      const state=model.rows[i];r.row.dataset.phase=state.phase;put(r.value,state.phase==='pending'?'—':signed(state.value));
    }
    rank.hidden=!model.rankVisible;rank.setAttribute('aria-hidden',String(!model.stamped));
    rank.style.setProperty('--stamp-y',model.y+'px');rank.style.setProperty('--stamp-scale',String(model.scale));
    hero.style.setProperty('--impact-x',model.shake+'px');hero.dataset.stamped=String(model.stamped);
    paintGradeFX(fx,model,data.rank);
  }
  function finish(){
    if(complete)return;complete=true;cancelFrame();skip.hidden=true;action.disabled=false;
    announcement.textContent='本關得分 '+fmt(data.total)+'，評價 '+data.rank+'，命中率 '+data.accuracy+'%。';
    action.focus({preventScroll:true});onComplete();
  }
  function apply(update){
    render(update.model);
    for(const cue of update.cues)onCue(cue,data.rank);
    if(update.model.done)finish();
  }
  function schedule(){if(visible&&data&&!complete&&frame===null)frame=request(tick);}
  function tick(now){
    frame=null;
    if(!visible||!data||complete)return;
    const dt=last===null?0:Math.max(0,(now-last)/1000);last=now;
    apply(playback.update(dt,{skip:reduced()}));schedule();
  }
  function show(result){
    stop();data=result;playback=new TallyPlayback(result);panel.hidden=false;root.dataset.results='true';
    hero.dataset.rank=result.rank;rank.textContent=result.rank;
    rows[0].qty.textContent=fmt(result.correct)+' × '+SCORE_RULES.hit+((result.feverHitBonus+result.blessingHitBonus)>0?' + '+fmt(result.feverHitBonus+result.blessingHitBonus):'');
    rows[1].qty.textContent=fmt(result.completed)+' × '+SCORE_RULES.complete+((result.specialCompleted*SCORE_RULES.complete+result.feverRepairBonus+result.blessingRepairBonus+(result.royalSealBonus??0))>0?' + '+fmt(result.specialCompleted*SCORE_RULES.complete+result.feverRepairBonus+result.blessingRepairBonus+(result.royalSealBonus??0)):'');
    rows[1].row.title='皇家完工 '+(result.royalCompleted??0)+' · 王印 +'+(result.royalSealBonus??0)+' 分 · 精準補修 '+(result.precisionPips??0)+' 格';
    const special=find('#scoreSpecialSummary');if(special){special.hidden=!(result.royalCompleted||result.precisionPips||result.supplyTokens);special.textContent='皇家 '+(result.royalCompleted??0)+' 件 · 王印 +'+(result.royalSealBonus??0)+' · 精準 +'+(result.precisionPips??0)+' 格 · 補給 '+(result.supplyTokens??0)+' 次';}
    rows[2].qty.textContent=fmt(result.localPeak)+'（最多 '+SCORE_RULES.comboCap+'）';
    rows[3].qty.textContent=fmt(result.errors)+' × '+SCORE_RULES.error;
    find('#scoreAccuracy').textContent=result.attempts?result.accuracy+'%':'—';
    find('#scoreBonus').textContent='+'+result.bonus+'s';
    find('#scoreAbandoned').textContent=fmt(result.abandoned??0);
    find('#scoreCurrentCombo').textContent=fmt(result.currentCombo);
    find('#scoreBestCombo').textContent=fmt(result.runBestCombo);
    find('#scoreBlessingBonus').textContent='+'+fmt(result.blessingHitBonus+result.blessingRepairBonus);
    find('#scoreRunTotal').textContent=fmt(result.runTotal);
    find('#scoreRoundTotal').textContent=fmt(result.roundTotal);
    find('#scoreRecord').textContent=fmt(result.best.total)+' · '+result.best.rank;
    find('#scoreRecordLabel').textContent=result.isBest&&result.total>0?'本版新紀錄':'本版最高';
    const next=nextGrade(result.rank),target=find('#scoreTarget');
    target.hidden=!next;target.textContent=next?next.rank+' 評價需 '+fmt(next.score)+' 分 / '+next.accuracy+'% 命中率':'';
    for(const [i,h] of historySlots.entries()){
      const item=result.history[i];h.slot.hidden=!item;
      if(item){h.slot.dataset.rank=item.rank;h.label.textContent=item.round+'-'+(item.index+1)+' '+item.rank;h.value.textContent=fmt(item.total);}
    }
    action.disabled=true;skip.hidden=false;
    render(playback.model);
    if(reduced()&&visible)apply(playback.update(0,{skip:true}));
    else{skip.focus({preventScroll:true});schedule();}
  }
  skip.addEventListener('click',()=>{if(visible&&data&&!complete)apply(playback.update(0,{skip:true}));});
  return {show,hide:stop,get complete(){return complete;},
    setVisible(value){visible=!!value;if(!visible)cancelFrame();else if(data&&!complete){if(reduced())apply(playback.update(0,{skip:true}));else schedule();}}};
}

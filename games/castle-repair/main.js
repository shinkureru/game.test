import {createNextUI} from './next-ui.js?v=0.21-next';
import {createRenderBudget} from './render-budget.js?v=0.20.3';
import {showEventEntrance,clearEventEntrance} from './event-entrance.js?v=0.18.1';
import {stageEventLabel,stageEventKicker,achievementSummary} from './event-presentation.js?v=0.16.3';
import {WORKSHOP_KEY,WorkshopStore} from './workshop-store.js?v=0.20.0';
import {WorkshopRun} from './workshop-run.js?v=0.15.2';
import {createWorkshopUI,workshopMessage} from './workshop-ui.js?v=0.18.0';
import {drawWorkshopBanner} from './workshop-art.js?v=0.15.3';
import {SPECIAL_TOOLS,ROYAL_SEAL_SCORE} from './special-tools.js?v=0.14.6';
import {ROOM_LAYOUT,fitScale} from './layout.js?v=0.21-layout';
import {createExterior} from './exterior.js?v=0.12.6';
import {makeBackdrop,torch,rect,drawTool} from './art.js?v=0.21-layout';
import {createLighting,TORCHES,renderAtmosphere} from './lighting.js?v=0.21-ux-r1';
import {PHYSICS} from './tool-physics.js?v=0.21-pick-badge';
import {createRepairLoop} from './repair-loop.js?v=0.21-next-feedback';
import {bindSwipe} from './tool-input.js?v=0.12.2';
import {activeImpacts} from './impact-render.js?v=0.21-layout';
import {renderTools} from './tool-render.js?v=0.21-pick-badge';
import {TOOL_CUES,demandMatch} from './tool-cues.js?v=0.11.3';
import {TOOL_NAMES} from './items.js?v=0.11.3';
import {OUTCOME} from './repair-system.js?v=0.14.6';
import {ROOM_STATES} from './visitors.js?v=0.21-layout';
import {renderVisitors,createVisitorBubbles} from './visitor-render.js?v=0.21-layout';
import {RepairEffects,renderRepairEffects} from './repair-effects.js?v=0.21-layout';
import {StageSession,STAGE_STATE} from './stage-system.js?v=0.21-room-score';
import {createStageUI} from './stage-render.js?v=0.20.2';
import {ComboTracker} from './combo-system.js?v=0.12.7';
import {createComboUI} from './combo-render.js?v=0.21-pick-motion';
import {CastleAudio} from './audio-system.js?v=0.20.6-r3';
import {ScoreBook,ROOM_BEST_SCORE_KEY} from './score-system.js?v=0.21-room-score';
import {createScoreUI} from './score-render.js?v=0.20.0';
import {BlessingRun} from './blessing-system.js?v=0.13.0';
import {createBlessingUI} from './blessing-render.js?v=0.13.2';
const audio=new CastleAudio(),blessings=new BlessingRun();
const stage=new StageSession(),combo=new ComboTracker(),scores=new ScoreBook({recordKey:ROOM_BEST_SCORE_KEY});
const surface=document.querySelector('#surface');
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const backdrop=makeBackdrop(),light=createLighting(),exterior=createExterior();
const embedded=window.parent!==window;
let tabActive=!embedded,frame=0,last=0,elapsed=0,aim=null,effects=[],statusUntil=0;
const budget=createRenderBudget();
const perf=document.querySelector('#perfReadout');
const qualityButton=document.querySelector('#qualityToggle'),qualityModes=['high','balanced','fast'],qualityNames=['高畫質','平衡','極速'];let qualityIndex=1;
const timings={physics:0,world:0,visitors:0,light:0,tools:0,ui:0};
const sub={fever:0,npc:0,collision:0,supply:0};let steps=0,cut=0,gap=0,audioMs=0;const STEP_BUDGET_MS=6;
function setQuality(){surface.dataset.quality=qualityModes[qualityIndex];qualityButton.textContent=qualityNames[qualityIndex];}
qualityButton.addEventListener('click',()=>{qualityIndex=(qualityIndex+1)%3;setQuality();if(loop)render(elapsed);});setQuality();
document.querySelector('#perfToggle').addEventListener('click',()=>{perf.hidden=!perf.hidden;document.querySelector('#perfToggle').setAttribute('aria-pressed',String(!perf.hidden));});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const updateNext=createNextUI(surface);
const comboUI=createComboUI(surface,combo,()=>reduce.matches);
const scoreUI=createScoreUI(surface,{onComplete:()=>syncWorkshopActions(),reduced:()=>reduce.matches,onCue:(cue,rank)=>{
  audio.play(cue==='row'?'row':'grade');
}});
let comboTime=0,stageToken=0;
const status=document.querySelector('#status'),hitCount=document.querySelector('#hitCount'),missCount=document.querySelector('#missCount'),toolCount=document.querySelector('#toolCount'),deliveryCount=document.querySelector('#deliveryCount');
const roomLabels=new Map(ROOM_LAYOUT.map(r=>[r.id,document.querySelector('[data-room-state="'+r.id+'"]')]));
const showBubbles=createVisitorBubbles(document.querySelector('#visitorBubbles'));
let loop,repairs,visitors,physics,input,repairFx;
const feverPanel=document.querySelector('#feverPanel'),feverFill=document.querySelector('#feverFill'),feverText=document.querySelector('#feverText');
const IDLE='依照房間需求的工具滑出';
const trayHint=document.querySelector('.tray-label span');
const queueLabels=new Map(ROOM_LAYOUT.map(r=>[r.id,document.querySelector('[data-queue-room="'+r.id+'"]')]));
const orderLabels=new Map(ROOM_LAYOUT.map(r=>[r.id,document.querySelector('[data-order-room="'+r.id+'"]')]));
for(const r of ROOM_LAYOUT){
  for(const el of [roomLabels.get(r.id).parentElement,orderLabels.get(r.id)]){
    el.style.setProperty('--room-left',((r.x+2)*2)+'px');
    el.style.setProperty('--room-width',((r.w-4)*2)+'px');
    el.style.setProperty('--room-state-top',((r.y+r.h-(r.id==='wood'?14:9))*2)+'px');
    el.style.setProperty('--room-order-top',((r.y+r.h-(r.id==='wood'?32:26))*2)+'px');
    el.style.setProperty('--room-mult-top',((18-r.h+(r.id==='wood'?14:9))*2)+'px');
  }
}
function say(message,seconds=0){if(status.textContent!==message)status.textContent=message;statusUntil=seconds?elapsed+seconds:0;}
const audioButtons={music:document.querySelector('#musicToggle'),effects:document.querySelector('#effectsToggle')};
function updateAudioButtons(){for(const [channel,button] of Object.entries(audioButtons)){button.setAttribute('aria-pressed',String(audio[channel]));button.textContent=(channel==='music'?'音樂':'音效')+' '+(audio[channel]?'開':'關');}}
for(const [channel,button] of Object.entries(audioButtons))button.addEventListener('click',()=>{audio.toggle(channel);audio.unlock();updateAudioButtons();});
updateAudioButtons();
surface.addEventListener('click',e=>{if(e.target.closest('button:not(:disabled)')){audio.unlock();audio.play('ui');}},true);
const isVisible=()=>tabActive&&!document.hidden;
const workshopStore=new WorkshopStore();
const workshopRun=new WorkshopRun(workshopStore,()=>syncWorkshopActions());
const readyHint=document.querySelector('#workshopReadyHint'),entryButton=document.querySelector('#workshopEntry'),paymentLabel=document.querySelector('#workshopPayment'),achievementLabel=document.querySelector('#achievementSummary'),retryButton=document.querySelector('#workshopRetry'),returnButton=document.querySelector('#returnWorkshop'),stageAction=document.querySelector('#stageAction');
let untrackedFallback=false,readyError='',closeFallback=false,returnToWorkshop=location.hash==='#workshop';
const workshopUI=createWorkshopUI(surface,workshopStore,{canInteract:()=>isVisible()&&stage.state===STAGE_STATE.ready&&!workshopRun.busy,
 onClose:()=>{stageUI.ready();syncWorkshopActions();if(loop)render(0);},
 onSnapshot:()=>{syncWorkshopActions();if(loop&&stage.state===STAGE_STATE.ready)render(0);}});
function useUntracked(){return untrackedFallback||workshopUI.read.status!=='ok'||!workshopStore.writable;}
function syncWorkshopActions(){
 const ready=stage.state===STAGE_STATE.ready,results=stage.state===STAGE_STATE.results,shown=results&&scoreUI.complete&&!blessingUI.active;
 if(ready){
  const save=workshopUI.read.snapshot;
  stageAction.disabled=!isVisible()||workshopRun.busy||workshopUI.busy||workshopUI.active;
  entryButton.disabled=!isVisible()||workshopRun.busy||workshopRun.active;
  stageAction.textContent=useUntracked()?'開始修繕（不記錄）':save?.activeRunId&&!workshopRun.active?'開始新局':'開始修繕';
  readyHint.textContent=readyError||(useUntracked()?(untrackedFallback?'永久存檔暫時無法寫入。':workshopMessage(workshopUI.read.status==='ok'?'lock-unavailable':workshopUI.read.status))+' 本局可不記錄遊玩。':save?.activeRunId&&!workshopRun.active?'前次遊戲未結束；開始新局會取代舊局，已結算代幣保留。':'工坊代幣 '+(save?.balance??0));
 }
 if(results){
  const pay=workshopRun.payment;
  const summary=shown?achievementSummary(pay):'';
  achievementLabel.textContent=summary;achievementLabel.hidden=!summary;
  paymentLabel.hidden=!shown;
  paymentLabel.textContent=workshopRun.busy&&!pay?'工坊代幣結算中…':pay?.status==='ok'?'工坊代幣 +'+pay.credited+' · 餘額 '+pay.snapshot.balance:pay?workshopMessage(pay.status):'等待結算…';
  retryButton.hidden=!(shown&&workshopRun.retryable);returnButton.hidden=!shown;
  retryButton.disabled=workshopRun.busy;returnButton.disabled=workshopRun.busy;
  if(shown)stageAction.disabled=workshopRun.busy;
 }else{achievementLabel.hidden=true;achievementLabel.textContent='';paymentLabel.hidden=true;retryButton.hidden=true;returnButton.hidden=true;}
}
entryButton.addEventListener('click',()=>{if(!workshopRun.active&&isVisible()&&stage.state===STAGE_STATE.ready)workshopUI.open();});
retryButton.addEventListener('click',()=>{if(isVisible()&&stage.state===STAGE_STATE.results&&scoreUI.complete&&!blessingUI.active&&workshopRun.retryable)void workshopRun.retry();});
function reloadWorkshop(){try{history.replaceState(null,'',location.pathname+location.search+'#workshop');}catch{}location.reload();}
returnButton.addEventListener('click',async()=>{
 if(!isVisible()||stage.state!==STAGE_STATE.results||!scoreUI.complete||blessingUI.active||workshopRun.busy)return;
 if(closeFallback){reloadWorkshop();return;}
 const result=await workshopRun.close();
 if(['ok','untracked','stale-run'].includes(result.status)){reloadWorkshop();return;}
 closeFallback=true;paymentLabel.textContent=workshopMessage(result.status)+' 再按結束本局可回準備畫面，保留現有存檔。';
});
async function beginStageRun(){
 if(!isVisible()||stage.state!==STAGE_STATE.ready||workshopUI.active||workshopRun.busy)return;
 if(workshopRun.active){startStage();return;}
 readyError='';
 const result=await workshopRun.begin(workshopUI.read.snapshot,{untracked:useUntracked()});
 if(['ok','untracked'].includes(result.status)){
  if(isVisible()&&stage.state===STAGE_STATE.ready&&!workshopUI.active)startStage();
  return;
 }
 workshopUI.refresh();
 if(!['busy','stale','busy-local'].includes(result.status))untrackedFallback=true;
 readyError=workshopMessage(result.status)+(untrackedFallback?' 再按可不記錄遊玩。':'');
 syncWorkshopActions();
}

const blessingUI=createBlessingUI(surface,{onChoose:(token,id)=>{
  if(!isVisible()||stage.state!==STAGE_STATE.results||!blessingUI.active||!blessings.choose(token,id))return;
  blessingUI.hide();blessingUI.update(blessings);nextStage();
}});
const stageUI=createStageUI(surface,stage,()=>{
  if(!isVisible()||blessingUI.active||workshopUI.active||workshopRun.busy)return;
  if(stage.state===STAGE_STATE.results){
    if(!scoreUI.complete)return;
    if(blessings.pending){scoreUI.hide();blessingUI.show(blessings.pending,blessings);syncWorkshopActions();return;}
    nextStage();return;
  }
  void beginStageRun();
});
function startStage(){
  if(!stage.start())return;
  if(!combo.beginStage(stageToken))throw new Error('Combo stage lifecycle mismatch');
  stageUI.hide();stageUI.update(elapsed);audio.unlock();syncWorkshopActions();sync();audio.stageStart();
  showEventEntrance(document.querySelector('#eventEntrance'),stageToken);
}
function nextStage(){
  if(blessings.pending||!stage.next())return;
  scoreUI.hide();prepareStage();startStage();
}
function updateStats(){
  const stats=repairs.stats;
  hitCount.textContent=String(stats.correct);missCount.textContent=String(stats.wrong+stats.unavailable+stats.miss);deliveryCount.textContent=String(stats.completed);
}
function prepareStage(){
  clearEventEntrance(document.querySelector('#eventEntrance'));input?.dispose();loop?.close();input=null;closeFallback=false;elapsed=0;last=0;aim=null;effects=[];statusUntil=0;repairFx=new RepairEffects();
  const difficulty=stage.difficulty;
  const token=++stageToken;comboUI.clearTransient();
  loop=createRepairLoop({difficulty,stageOrdinal:token,specialTools:true,roomMultipliers:true,assist:true,forecast:true,blessings:blessings.effects,onFever:event=>{if(event.kind==='start'){audio.play('fever');say('FEVER！ 基礎分數 ×2',1.5);}},onVisitor:event=>{audio.visitor(event);if(event.kind==='abandoned')say('客人等不及了…',1.1);},
    onExchange:event=>{effects.push({...event,time:elapsed});if(!aim)say('調度換入 '+TOOL_NAMES[event.type]+' · NEXT 不變',1.1);audio.play('pickup');},
    onRepair:(event,nextChanged)=>{
    if(token!==stageToken||stage.state!==STAGE_STATE.running)return;
    effects.push({...event,time:elapsed});repairFx.add(event,elapsed);updateStats();
    const comboEvent=combo.record(token,event);comboUI.onEvent(comboEvent,comboTime);audio.repair(event,comboEvent);
    const supplyNotice=nextChanged?'補給優先 · NEXT 更新':'補給優先 · NEXT 不變';
    if(event.outcome===OUTCOME.complete){
      if(stage.award(event.visitorId))stageUI.flash(elapsed);
      say((event.commission?'皇家完工！':event.special?'特殊完工！ +250分':'完工！')+(event.royalSealAwarded?' 王印 +'+ROYAL_SEAL_SCORE+'分':event.effectApplied==='precision'?' 精準修補':event.effectApplied==='supply'?' '+supplyNotice:' · '+(event.commission?.name??event.item.name)),1.8);
    }else if(event.outcome===OUTCOME.correct)say((event.effectApplied==='precision'?'精準 +2格 · ':event.effectApplied==='supply'?supplyNotice+' · ':event.effectApplied==='seal'?'王印已加持 · ':'')+event.points+'/'+event.required,1.3);
    else if(event.outcome===OUTCOME.wrong)say('工具不符 · 需要'+TOOL_NAMES[event.item.tool],1.8);
    else if(event.outcome===OUTCOME.unavailable)say('此房間尚未待修',1.5);
    else say('未命中 · 再試一次',1.5);
  }});
  ({visitors,repairs,physics}=loop);
  for(const label of orderLabels.values())delete label.dataset.visitor;
  updateStats();toolCount.textContent=String(physics.bodies.length);say(IDLE);stageUI.reset();stageUI.update(0);document.querySelector('#stageEventKicker').textContent=stageEventKicker(token);const ruleLabel=document.querySelector('#stageEventRule');ruleLabel.textContent=loop.eventRule.label;ruleLabel.dataset.event=loop.eventRule.id??'';ruleLabel.hidden=!loop.eventRule.id;render(0);
}
function enableInput(){
  if(input)return;
  input=bindSwipe(canvas,physics,{onAim:next=>{
    if(next&&!aim)audio.play('pickup');aim=next;if(next){const effect=SPECIAL_TOOLS[next.tool.effect];say(effect?effect.name+' '+TOOL_NAMES[next.tool.type]+' · '+effect.hint:TOOL_NAMES[next.tool.type]+' · 立即滑出');}else if(!statusUntil)say(IDLE);
  },onLaunch:()=>{audio.play('throw');say('工具飛行中…',.8);},onCancel:()=>say(IDLE)});
}
function fit(){
  input?.cancel();
  // Mobile browser resizing can temporarily pan the visual viewport.
  // Position the fixed portrait at its visible center, while preserving
  // deliberate browser pinch zoom (do not counter-scale user zoom).
  const v=window.visualViewport,visible=v&&Math.abs(v.scale-1)<.025;
  const w=visible?v.width:innerWidth,h=visible?v.height:innerHeight;
  if(!(w>0&&h>0))return;
  surface.style.setProperty('--fit',String(fitScale(w,h)));
  surface.style.left=(visible?v.offsetLeft+w/2:w/2)+'px';
  surface.style.top=(visible?v.offsetTop+h/2:h/2)+'px';
}
function render(t){
  const quality=qualityModes[qualityIndex],fast=quality==='fast',quiet=reduce.matches||fast||budget.low;let mark=performance.now();
  ctx.drawImage(backdrop,0,0);const ambient=quiet?0:t;
  exterior(ctx,ambient,stage.index,reduce.matches);
  const equipped=(workshopRun.active?workshopRun.beginResult?.snapshot:workshopUI.read.snapshot)?.equippedByTrack;
  for(const [i,r] of ROOM_LAYOUT.entries())drawWorkshopBanner(ctx,r.x+(i===1?56:12),r.y+5,ambient,i===0?0:1,equipped?.[r.id]);
  timings.world=performance.now()-mark;mark=performance.now();
  renderVisitors(ctx,visitors,t,reduce.matches,id=>repairs.progress(id),repairFx);
  timings.visitors=performance.now()-mark;mark=performance.now();
  light(ctx,ambient,stage.index,quality);
  timings.light=performance.now()-mark;mark=performance.now();
  if(!fast)renderAtmosphere(ctx,ambient,stage.index,quiet);
  for(const [i,p] of TORCHES.entries()){torch(ctx,p.x,p.y,ambient,i*5);for(let n=0;n<(fast?0:4);n++){const phase=(ambient*.72+n*.24+i*.19)%1;ctx.globalAlpha=(1-phase)*.75;rect(ctx,p.x+Math.sin(phase*5+i+n)*4,p.y-5-phase*15,1,1,'#f7ba71');}ctx.globalAlpha=1;}
  const special=physics.bodies.find(b=>b.effect&&b.state!=='entering'),hint=special?SPECIAL_TOOLS[special.effect].name+' · '+SPECIAL_TOOLS[special.effect].hint:'輕觸即滑 · 500ms 超時取消';
  if(trayHint.textContent!==hint)trayHint.textContent=hint;
  const hintColor=special?SPECIAL_TOOLS[special.effect].color:'';
  if(trayHint.dataset.color!==hintColor){trayHint.dataset.color=hintColor;trayHint.style.color=hintColor;}
  renderTools(ctx,physics,aim,effects,t,reduce.matches,(roomId,type)=>repairs.preview(roomId,type));physics.noteRenderedPose();
  renderRepairEffects(ctx,repairFx,t,reduce.matches);
  timings.tools=performance.now()-mark;mark=performance.now();
  showBubbles(visitors);
  comboUI.render(comboTime);updateNext(loop.director.preview);
  const {fever}=loop;if(feverPanel.dataset.active!==String(fever.active))feverPanel.dataset.active=String(fever.active);
  const feverLabel=fever.active?'×2 · '+Math.ceil(fever.remaining)+'s':fever.chain+'/5';
  if(feverText.textContent!==feverLabel)feverText.textContent=feverLabel;
  feverFill.style.transform='scaleX('+(fever.active?fever.remaining/fever.duration:fever.chain/5)+')';
  for(const r of ROOM_LAYOUT){
    const v=visitors.get(r.id),state=v?.state??'empty',el=roomLabels.get(r.id),label=orderLabels.get(r.id);
    if(el.dataset.state!==state){el.dataset.state=state;el.textContent=ROOM_STATES[state];}
    const queue=queueLabels.get(r.id),count=visitors.queueCount(r.id);if(queue.dataset.count!==String(count)){queue.dataset.count=String(count);queue.textContent='候 '+count;queue.setAttribute('aria-label','排隊 '+count+' 人');}
    const visible=state==='waiting'||state==='collecting';if(label.hidden===visible)label.hidden=!visible;
    if(visible){
      const patience=state==='waiting'?Math.max(0,v.patience):visitors.patienceSeconds;
      for(const [key,value] of [['special',!!v.special],['royal',!!v.commission],['sealed',repairs.sealed(r.id)]])if(label.dataset[key]!==String(value))label.dataset[key]=String(value);
      const patienceState=patience<=3?'urgent':patience<=5?'warning':'normal';if(label.dataset.patience!==patienceState)label.dataset.patience=patienceState;
      const patienceRatio=String(Math.round(Math.min(1,patience/visitors.patienceSeconds)*200)/200);if(label.style.getPropertyValue('--patience')!==patienceRatio)label.style.setProperty('--patience',patienceRatio);
      const points=repairs.progress(r.id),type=v.item.tool,cue=TOOL_CUES[type],match=demandMatch(v,null);
      if(label.dataset.match!==match)label.dataset.match=match;
      if(label.dataset.tool!==type){
        label.dataset.tool=type;label.style.setProperty('--tool-color',cue.color);
        label.querySelector('.need-tool').textContent=cue.name;
        const icon=label.querySelector('.need-icon').getContext('2d');icon.clearRect(0,0,32,32);drawTool(icon,type,16,16,-.16,1.16);
      }
      if(label.dataset.visitor!==String(v.id))label.querySelector('.need-item').textContent=v.commission?.name??v.item.name;
      if(label.dataset.points!==String(points)||label.dataset.visitor!==String(v.id)){
        label.dataset.points=String(points);
        label.setAttribute('aria-label',(v.commission?.name??v.item.name)+'，需要'+cue.name+'，維修 '+points+'/3');
      }
      if(label.dataset.visitor!==String(v.id))label.dataset.visitor=String(v.id);
    }
  }
  timings.ui=performance.now()-mark;
}
function finishStage(){
  // Unresolved flights and held tools are abandoned, never counted as errors
  // or carried into the next round.
  input?.dispose();input=null;loop.close();aim=null;
  const result=combo.endStage(stageToken),score=scores.record(stage.lastResult,result);
  if(!score)throw new Error('Score stage lifecycle mismatch');
  const offer=blessings.open(stageToken);
  clearEventEntrance(document.querySelector('#eventEntrance'));stageUI.update(elapsed);stageUI.results();document.querySelector('#modalDescription').textContent=stage.name+' · 本關修繕紀錄'+stageEventLabel(stageToken);if(offer)document.querySelector('#stageAction').textContent='選擇祝福 · 下一關';surface.dataset.running='false';audio.setState(tabActive&&!document.hidden,false);
  audio.beginResults(tabActive&&!document.hidden);void workshopRun.settle(score);scoreUI.show(score);
}
function tick(now){
  frame=0;if(!tabActive||document.hidden||stage.state!==STAGE_STATE.running)return;
  gap=last?now-last:0;let dt=Math.min(gap/1000,PHYSICS.maxFrame);last=now;
  steps=0;for(const k of Object.keys(sub))sub[k]=0;
  // Advance both systems and the clock in lockstep. Only time inside the
  // deadline can produce a repair bonus; a last-moment completion extends it.
  const physicsStart=performance.now();
  while(dt>1e-9&&stage.state===STAGE_STATE.running){
    const step=stage.slice(Math.min(dt,PHYSICS.step));if(step<=0)break;
    elapsed+=step;comboTime+=step;loop.advance(step,perf.hidden?null:sub);dt-=step;steps++;
    if(stage.advance(step,repairs.stats)){finishStage();break;}
    if(dt>1e-9&&performance.now()-physicsStart>=STEP_BUDGET_MS){cut++;break;}
  }
  timings.physics=performance.now()-physicsStart;
  effects=activeImpacts(effects,elapsed);repairFx.advance(elapsed);
  if(statusUntil&&elapsed>=statusUntil&&!aim)say(IDLE);
  const audioStart=performance.now();audio.urgency(stage.remaining,stage.clockRate);audioMs=performance.now()-audioStart;
  const count=String(physics.bodies.length);if(toolCount.textContent!==count)toolCount.textContent=count;
  if(budget.due(now)||stage.state!==STAGE_STATE.running){
    const began=performance.now();stageUI.update(elapsed);render(elapsed);surface.dataset.frames=String((Number(surface.dataset.frames)||0)+1);
    const stats=budget.sample(now,performance.now()-began);if(stats&&!perf.hidden)perf.textContent=Math.round(stats.fps)+' FPS · '+stats.mean.toFixed(1)+' ms 繪製 · '+(stats.low?'節能':'標準')+' | '+Object.entries(timings).map(([k,v])=>k+':'+v.toFixed(1)).join(' ')+' | '+Object.entries(sub).map(([k,v])=>k+':'+v.toFixed(1)).join(' ')+' audio:'+audioMs.toFixed(1)+' steps:'+steps+' cut:'+cut+' gap:'+gap.toFixed(0);
  }
  if(stage.state===STAGE_STATE.running)frame=requestAnimationFrame(tick);
}
function sync(){
  audio.setState(tabActive&&!document.hidden,stage.state===STAGE_STATE.running,stage.state===STAGE_STATE.results);
  scoreUI.setVisible(tabActive&&!document.hidden);
  if(tabActive&&!document.hidden&&stage.state===STAGE_STATE.running){enableInput();if(!frame){last=0;budget.reset();frame=requestAnimationFrame(tick);}}
  else{input?.dispose();input=null;if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
  surface.dataset.running=String(!!frame);surface.dataset.visible=String(isVisible());
  if(stage.state===STAGE_STATE.ready)syncWorkshopActions();
  if(returnToWorkshop&&isVisible()&&stage.state===STAGE_STATE.ready){returnToWorkshop=false;try{history.replaceState(null,'',location.pathname+location.search);}catch{}workshopUI.open();}
}
window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='castle-repair:visibility'||typeof e.data.active!=='boolean')return;tabActive=e.data.active;sync();});
window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);window.addEventListener('blur',()=>input?.cancel());document.addEventListener('visibilitychange',sync);
window.addEventListener('storage',e=>{if(e.key===WORKSHOP_KEY||e.key===null){if(stage.state===STAGE_STATE.ready){readyError='';workshopUI.refresh();}}});
fit();blessingUI.update(blessings);prepareStage();stageUI.ready();syncWorkshopActions();sync();

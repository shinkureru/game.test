import {renderJournal} from './journal-render.js?v=0.18.0';
import {renderCollection} from './achievement-render.js?v=0.16.3';
import {WORKSHOP_TRACKS,WORKSHOP_ITEMS} from './workshop-catalog.js?v=0.15.1';
import {drawWorkshopBanner} from './workshop-art.js?v=0.15.3';
const messages={busy:'其他分頁正在存檔，請稍後再試。',stale:'資料已變更，請確認最新狀態後重試。','stale-run':'本局已由其他分頁取代。','storage-unavailable':'無法使用本機儲存。','storage-error':'本機儲存讀寫失敗，未扣款或發放。','lock-unavailable':'瀏覽器不支援安全寫入；工坊唯讀。','lock-error':'無法取得安全寫入鎖。',corrupt:'存檔格式損毀，保留原始資料。','future-version':'存檔來自較新版本，保留原始資料。','run-active':'請先結束尚未結算的遊戲。',prerequisite:'請先解鎖前一階。',insufficient:'代幣不足。','not-owned':'尚未解鎖。','already-owned':'已解鎖。','revision-limit':'存檔版本已達上限。',invalid:'資料不符規格。','already-settled':'本關已結算，不重複發放。',untracked:'本局未啟用永久紀錄。'};
export const workshopMessage=status=>messages[status]??'目前無法完成操作，請稍後再試。';
const fmt=n=>n.toLocaleString('zh-TW');
export function createWorkshopUI(root,store,{canInteract=()=>true,onClose=()=>{},onSnapshot=()=>{}}={}){
 const find=s=>root.querySelector(s),panel=find('#workshopPanel'),card=find('#stageCard'),balance=find('#workshopBalance'),status=find('#workshopStatus'),tabs=find('#workshopTabs'),list=find('#workshopItems'),defaultButton=find('#workshopDefault'),endButton=find('#workshopEndPrevious'),back=find('#workshopBack');
 let active=false,busy=false,track=WORKSHOP_TRACKS[0].id,confirmation=null,read=store.read();
 const collection='achievements',journal='journal';
 const readOnly=()=>track===collection||track===journal;
 const buttons=[...WORKSHOP_TRACKS,{id:collection,name:'成就'},{id:journal,name:'圖鑑'}].map(t=>{const b=document.createElement('button');b.type='button';b.textContent=t.name;b.dataset.track=t.id;b.addEventListener('click',()=>{if(!allowed())return;track=t.id;confirmation=null;showMessage();render();});tabs.append(b);return b;});
 const allowed=()=>active&&!busy&&canInteract();
 const mutable=()=>allowed()&&read.status==='ok'&&store.writable;
 const purchasing=()=>mutable()&&read.snapshot.activeRunId===null;
 function syncRead(){read=store.read();onSnapshot(read);return read;}
 function showMessage(message=''){status.textContent=message;}
 function refresh(){if(busy)return read;confirmation=null;syncRead();if(active){showMessage();render();}return read;}
 function render(){
  const s=read.snapshot;balance.textContent=s?fmt(s.balance):'—';
  for(const b of buttons){b.setAttribute('aria-pressed',String(b.dataset.track===track));b.disabled=busy;}
  back.disabled=busy;
  if(read.status!=='ok')showMessage(workshopMessage(read.status));
  else if(!store.writable)showMessage(workshopMessage('lock-unavailable'));
  else if(s.activeRunId!==null&&!confirmation)showMessage('先前遊戲仍有紀錄，結束後才能改裝。');
  endButton.hidden=!(s&&s.activeRunId!==null);endButton.disabled=!mutable();
  endButton.textContent=confirmation?.kind==='end'?'確認結束前次遊戲':'結束前次遊戲';
  defaultButton.hidden=readOnly();
  defaultButton.disabled=readOnly()||!purchasing()||s?.equippedByTrack[track]===null;list.replaceChildren();
  if(track===collection){renderCollection(list,s);return;}
  if(track===journal){renderJournal(list,{canInteract:allowed});return;}
  for(const item of WORKSHOP_ITEMS.filter(i=>i.track===track)){
   const owned=s?.unlockIds.includes(item.id)??false,equipped=s?.equippedByTrack[track]===item.id,requires=item.requires&&!s?.unlockIds.includes(item.requires);
   const row=document.createElement('article');row.className='workshop-item';row.dataset.equipped=String(equipped);
   const preview=document.createElement('canvas');preview.width=24;preview.height=20;preview.setAttribute('aria-hidden','true');
   drawWorkshopBanner(preview.getContext('2d'),4,4,0,0,item.id);
   const copy=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('small');
   name.textContent=item.name;detail.textContent='階級 '+item.tier+' · '+(equipped?'使用中':owned?'已解鎖':requires?'需前一階':'外觀限定');copy.append(name,detail);
   const button=document.createElement('button');button.type='button';
   const confirming=confirmation?.kind==='purchase'&&confirmation.id===item.id;
   button.textContent=equipped?'已裝備':owned?'裝備':confirming?'確認 '+item.price:item.price+' 代幣';
   button.disabled=!purchasing()||equipped||(!owned&&(requires||s.balance<item.price));
   button.addEventListener('click',()=>{
    if(!purchasing())return;
    if(owned){void transact(()=>store.equip(track,item.id,read.snapshot.revision),'旗幟已更換。');return;}
    if(!confirming){confirmation={kind:'purchase',id:item.id,revision:read.snapshot.revision};showMessage('確認使用 '+item.price+' 代幣解鎖 '+item.name+'？');render();buttonFocus(item.id);return;}
    const rev=confirmation.revision;void transact(()=>store.purchase(item.id,rev),'已解鎖 '+item.name+'，可立即裝備。');
   });
   button.dataset.item=item.id;row.append(preview,copy,button);list.append(row);
  }
 }
 function buttonFocus(id){list.querySelector('[data-item="'+id+'"]')?.focus({preventScroll:true});}
 async function transact(fn,success){
  if(!allowed())return;busy=true;render();
  const result=await fn();busy=false;confirmation=null;syncRead();showMessage(result.status==='ok'?success:workshopMessage(result.status));render();
 }
 defaultButton.addEventListener('click',()=>{if(!readOnly()&&purchasing())void transact(()=>store.equip(track,null,read.snapshot.revision),'已恢復原始旗幟。');});
 endButton.addEventListener('click',()=>{
  if(!mutable()||read.snapshot.activeRunId===null)return;
  if(confirmation?.kind!=='end'){confirmation={kind:'end',runId:read.snapshot.activeRunId};showMessage('確認結束先前遊戲？已結算代幣將保留。');render();return;}
  const id=confirmation.runId;void transact(()=>store.endRun(id),'前次遊戲已結束，可改裝工坊。');
 });
 back.addEventListener('click',()=>{if(!allowed())return;hide();onClose();});
 function open(){if(!canInteract()||busy)return false;active=true;confirmation=null;syncRead();card.dataset.mode='workshop';find('#modalKicker').textContent='永久收藏';find('#modalTitle').textContent='王城工坊';find('#modalDescription').textContent='收集成就，使用代幣解鎖旗幟。';panel.hidden=false;showMessage();render();back.focus({preventScroll:true});return true;}
 function hide(){active=false;panel.hidden=true;confirmation=null;}
 return {open,hide,refresh,get active(){return active;},get busy(){return busy;},get read(){return read;}};
}

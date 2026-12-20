import {ROOM_MULTIPLIERS} from './layout.js';

const ids=Object.keys(ROOM_MULTIPLIERS);
const fields=['hits','completed','special'];
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export const newRoomLedger=()=>Object.fromEntries(ids.map(id=>[id,{hits:0,completed:0,special:0}]));
// Called only for the deduplicated RepairSystem result, never from an aim or animation.
export function recordRoomEvent(ledger,event){
  if(!['correct','complete'].includes(event.outcome)||!ids.includes(event.roomId))return;
  const row=ledger[event.roomId];row.hits++;
  if(event.outcome==='complete'){row.completed++;if(event.special)row.special++;}
}
export const sealRoomLedger=ledger=>Object.freeze(Object.fromEntries(ids.map(id=>[id,Object.freeze({...ledger[id]})])));
// Multiply base hits and base completion points only. All other bonus rules stay independent.
export function roomBonuses(ledger,stage,hit=100,complete=250){
  if(ledger===undefined)return {hit:0,repair:0};
  if(!ledger||Object.keys(ledger).length!==ids.length)return null;
  const total={hits:0,completed:0,special:0};let h=0,r=0;
  for(const id of ids){
    const row=ledger[id];
    if(!row||Object.keys(row).length!==fields.length||!fields.every(k=>nat(row[k]))||row.special>row.completed||row.completed>row.hits)return null;
    for(const k of fields)total[k]+=row[k];
    const tenths=Math.round((ROOM_MULTIPLIERS[id]-1)*10);
    h+=row.hits*(hit*tenths/10);r+=(row.completed+row.special)*(complete*tenths/10);
  }
  if(total.hits!==stage.correct||total.completed!==stage.completed||total.special!==(stage.specialCompleted??0)||!nat(h)||!nat(r))return null;
  return {hit:h,repair:r};
}

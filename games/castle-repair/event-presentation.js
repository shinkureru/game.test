import {eventForStage} from './event-catalog.js?v=0.16.0';
import {ACHIEVEMENTS} from './achievement-catalog.js?v=0.16.2';
export function stageEventLabel(ordinal){
 const event=eventForStage(ordinal);
 return event?' · '+event.title:'';
}
export function stageEventKicker(ordinal){
 return eventForStage(ordinal)?.title??'王城修補匠';
}
// Never announce eligibility or optimistic writes as permanent ownership.
export function achievementSummary(payment){
 if(payment?.status!=='ok'||!Array.isArray(payment.newAchievementIds))return '';
 const names=ACHIEVEMENTS.filter(a=>payment.newAchievementIds.includes(a.id)&&payment.snapshot?.achievementIds?.includes(a.id)).map(a=>a.title);
 return names.length?'新成就 · '+names.join('、'):'';
}

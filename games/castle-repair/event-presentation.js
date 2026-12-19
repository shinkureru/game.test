import {eventForStage} from './event-catalog.js?v=0.16.0';
import {eligibleAchievements} from './achievement-catalog.js?v=0.16.1';
export function stageEventLabel(ordinal){
 const event=eventForStage(ordinal);
 return event?' · '+event.title:'';
}
export function achievementSummary(score){
 const names=eligibleAchievements(score).map(a=>a.title);
 return names.length?'本關達標（未收藏）：'+names.join('、'):'';
}

// Stage-ordinal-derived, immutable modifiers, independent of score and storage.
import {eventForStage} from './event-catalog.js?v=0.16.0';
const base=Object.freeze({specialChance:.08,supplyMs:0,movementScale:1,arrivalIntervalScale:1});
const rule=(id,label,description,changes)=>Object.freeze({id,label,description,...base,...changes});
export const EVENT_RULES=Object.freeze([
 rule('royal-day','特殊客人 16%','特殊客人出現機率 8% → 16%，同時最多一位。',{specialChance:.16}),
 rule('guild-day','補給快 45ms','工具補給間隔縮短 45ms，最低 700ms。',{supplyMs:45}),
 rule('night-watch','移動快 12%','客人走路、進房與離場速度提高 12%。',{movementScale:1.12}),
 rule('market-day','到達間隔 −15%','新客人到達間隔縮短 15%，最低 550ms。',{arrivalIntervalScale:.85})
]);
const neutral=rule(null,'','',{});
export function eventRuleForId(id){
 return EVENT_RULES.find(rule=>rule.id===id)??neutral;
}
export function stageEventRule(ordinal){
 return eventRuleForId(eventForStage(ordinal)?.id);
}

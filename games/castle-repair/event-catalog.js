// Presentation-only stage events; no gameplay or persistence effects.
export const STAGE_EVENTS=Object.freeze([
 ['royal-day','王城巡禮','王室使節正在巡視工坊。'],
 ['guild-day','工匠集會','各地工匠齊聚王城。'],
 ['night-watch','守夜之約','守衛們準備迎接漫長的一夜。'],
 ['market-day','商旅來訪','遠方商旅帶來新的故事。']
].map(([id,title,description])=>Object.freeze({id,title,description})));
export function eventForStage(ordinal){
 if(!Number.isSafeInteger(ordinal)||ordinal<1)throw new RangeError('invalid stage ordinal');
 return ordinal%3===0?STAGE_EVENTS[(ordinal/3-1)%STAGE_EVENTS.length]:null;
}

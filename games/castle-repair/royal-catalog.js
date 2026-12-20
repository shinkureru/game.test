// Royal commission content contract; no runtime mutation until integration.
export const ROYAL_COMMISSIONS=Object.freeze([
 ['royal-armor','王室儀典胸甲','armor','hammer'],
 ['royal-banner','王室金紋旗','flag','needle'],
 ['royal-saddle','御用戰馬鞍','saddle','awl'],
 ['royal-shield','王室紋章盾','shield','mallet']
].map(([id,name,itemId,tool])=>Object.freeze({id,name,itemId,tool,rarity:'royal'})));
export const ROYAL_RULES=Object.freeze({chance:0.08,maxActive:1,hits:3,timeBonus:2,completionMultiplier:2});
export function commissionFor(itemId){
 return ROYAL_COMMISSIONS.find(c=>c.itemId===itemId)??null;
}

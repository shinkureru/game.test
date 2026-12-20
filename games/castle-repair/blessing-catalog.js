// Run-only blessing content. Each level adds its declared delta; no multipliers.
const card=(id,name,path,rarity,icon,effect,delta,max,unit)=>Object.freeze({id,name,path,rarity,icon,effect,delta,max,unit});
export const BLESSINGS=Object.freeze([
  card('precision','精工印記','精工','common','◆','hitScore',20,3,'每次正確命中 +{n} 分'),
  card('masterwork','匠心之火','精工','rare','✦','repairScore',100,3,'每件完工 +{n} 分'),
  card('royalFavor','王室嘉獎','精工','epic','♛','specialScore',200,2,'每件特殊委託完工額外 +{n} 分'),
  card('hospitality','暖爐之約','後勤','common','⌛','patience',2,2,'客人耐心延長 {n} 秒'),
  card('quickSupply','疾風補給','後勤','rare','➤','supply',25,2,'工具生成間隔縮短 {n}ms（最低 700ms）'),
  card('dispatch','暢行令','後勤','common','⚑','arrival',8,2,'客人移動速度提高 {n}%'),
  card('ember','不熄餘燼','狂熱','rare','✷','feverDuration',2,2,'FEVER 持續時間延長 {n} 秒'),
  card('rhythm','鼓舞節拍','狂熱','epic','♫','feverGap',1,2,'FEVER 完工連鎖容許間隔延長 {n} 秒')
]);
export const RARITY=Object.freeze({
  common:Object.freeze({name:'普通',weight:60}),
  rare:Object.freeze({name:'稀有',weight:30}),
  epic:Object.freeze({name:'史詩',weight:10})
});
export const MAX_PICKS=8, OFFER_SIZE=3;
export const EFFECT_LIMITS=Object.freeze(Object.fromEntries(BLESSINGS.map(c=>[c.effect,c.delta*c.max])));
export const BASE_EFFECTS=Object.freeze(Object.fromEntries(BLESSINGS.map(c=>[c.effect,0])));
export function validEffects(value){
  return !!value&&BLESSINGS.every(c=>Number.isInteger(value[c.effect])&&value[c.effect]>=0&&value[c.effect]<=EFFECT_LIMITS[c.effect]&&value[c.effect]%c.delta===0);
}
export const describe=(card,level=1)=>card.unit.replace('{n}',String(card.delta*level));

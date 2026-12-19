import {TOOLS} from './layout.js';

// One source of truth for repair rules, display names and material categories.
const groups={
  hammer:[['armor','騎士胸甲'],['helmet','頭盔'],['sword','長劍'],['axe','戰斧'],['gauntlet','鐵護手']],
  needle:[['robe','法師長袍'],['flag','旗幟'],['shirt','襯衣'],['cloak','披風'],['sack','布袋']],
  awl:[['leather','皮甲'],['boot','皮靴'],['saddle','馬鞍'],['belt','皮帶'],['quiver','箭袋']],
  mallet:[['shield','木盾'],['bow','長弓'],['staff','法杖'],['spear','矛柄'],['chair','木椅']]
};
export const TOOL_NAMES=Object.freeze({hammer:'鐵錘',needle:'針線組',awl:'皮革剪',mallet:'木工鋸'});
export const ITEMS=Object.freeze(TOOLS.flatMap(tool=>groups[tool].map(([id,name])=>Object.freeze({id,name,tool}))));
export const ITEM_BY_ID=Object.freeze(Object.fromEntries(ITEMS.map(item=>[item.id,item])));
export function createItemBag(random=Math.random){
  let bag=[];
  return ()=>{if(!bag.length){bag=[...ITEMS];for(let i=bag.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.pop();};
}

// Stable, cosmetic-only unlocks. No gameplay reads this catalog except rendering.
export const WORKSHOP_TRACKS=Object.freeze([
  Object.freeze({id:'forge',name:'鍛造工坊',defaultName:'鐵灰旗',room:'forge'}),
  Object.freeze({id:'cloth',name:'裁縫工坊',defaultName:'舊布旗',room:'cloth'}),
  Object.freeze({id:'wood',name:'木工工坊',defaultName:'木棕旗',room:'wood'})
]);
const themes=[
 ['forge',[['赤焰鍛旗','#9c3f38','#ffac63'],['熔金鍛旗','#955e28','#ffe0a0'],['皇家鑄印旗','#6b3f80','#f5d786']]],
 ['cloth',[['霜藍織旗','#335c81','#a2def8'],['銀月織旗','#697990','#e6ecfd'],['星穹織旗','#41377c','#d1b7ff']]],
 ['wood',[['森葉工旗','#3e6846','#a7de92'],['琥珀工旗','#80502e','#f1bd78'],['翡翠工旗','#22635e','#b5f4d1']]]
];
export const WORKSHOP_ITEMS=Object.freeze(themes.flatMap(([track,entries])=>entries.map(([name,color,accent],i)=>Object.freeze({
 id:track+'-'+(i+1),track,tier:i+1,name,price:[10,25,50][i],requires:i?track+'-'+i:null,color,accent
}))));
export function workshopItem(id){return WORKSHOP_ITEMS.find(item=>item.id===id)??null;}
export function workshopTrack(id){return WORKSHOP_TRACKS.find(track=>track.id===id)??null;}

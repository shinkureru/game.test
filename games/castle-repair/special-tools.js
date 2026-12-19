// Base tool IDs and hit geometry never change. The extra effect is stage-local.
export const SPECIAL_TOOL_LIMIT=4;
export const SPECIAL_TOOL_CHANCE=.05;
export const ROYAL_SEAL_SCORE=150;
export const SPECIAL_TOOLS=Object.freeze({
  precision:Object.freeze({name:'精準',hint:'額外修補 1 格',color:'#8eefff',glyph:'+'}),
  seal:Object.freeze({name:'王印',hint:'皇家完工 +150 分',color:'#ffdb80',glyph:'crown'}),
  supply:Object.freeze({name:'補給',hint:'優先補入缺少工具',color:'#a9ef9c',glyph:'arrow'})
});
export class SpecialToolDirector {
  constructor({random=Math.random,flow,physics}){
    this.random=random;this.flow=flow;this.physics=physics;this.issued=0;
  }
  select(type){
    if(this.issued>=SPECIAL_TOOL_LIMIT||[...this.physics.bodies,...this.physics.flights].some(b=>b.effect))return null;
    if(this.random()>=SPECIAL_TOOL_CHANCE)return null;
    const royal=this.flow.activeVisitors.some(v=>v.commission&&v.item.tool===type&&['approaching','tossing','waiting'].includes(v.state));
    const effect=royal?'seal':this.random()<.5?'precision':'supply';
    this.issued++;return effect;
  }
}

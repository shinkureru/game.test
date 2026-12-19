import {TOOL_NAMES} from './items.js?v=0.11.3';
// Same category accent and label for tray, projectile, room demand and aim.
export const TOOL_CUES=Object.freeze(Object.fromEntries(
  Object.entries({hammer:'#E5A34F',needle:'#65B6EF',awl:'#77C995',mallet:'#B695ED'})
    .map(([type,color])=>[type,Object.freeze({name:TOOL_NAMES[type],color})])
));
export function demandMatch(visitor,heldType){
  if(!heldType||visitor?.state!=='waiting')return 'neutral';
  return visitor.item.tool===heldType?'match':'other';
}

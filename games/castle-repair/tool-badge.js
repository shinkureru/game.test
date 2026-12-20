// Shared screen-space geometry for the actual special-tool pixel badge.
// This is a visible affordance, not an expanded physics collision radius.
import {SPECIAL_TOOLS} from './special-tools.js?v=0.14.6';
export const BADGE_HALF=5;
export function specialBadgeCenter(tool){
  if(!Object.hasOwn(SPECIAL_TOOLS,tool.effect))return null;
  return {x:Math.round(tool.x+8),y:Math.round(tool.y-10)};
}
export function specialBadgeContains(tool,x,y){
  const center=specialBadgeCenter(tool);
  return !!center&&x>=center.x-BADGE_HALF&&x<center.x+BADGE_HALF&&y>=center.y-BADGE_HALF&&y<center.y+BADGE_HALF;
}

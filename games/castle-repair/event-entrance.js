import {eventForStage} from './event-catalog.js?v=0.16.0';
import {stageEventRule} from './stage-event-rules.js?v=0.18.0';
export function showEventEntrance(node,ordinal){
 const event=eventForStage(ordinal);
 node.hidden=true;
 node.replaceChildren();delete node.dataset.event;
 if(!event)return false;
 const doc=node.ownerDocument,title=doc.createElement('strong'),description=doc.createElement('small');
 title.textContent=event.title;description.textContent=stageEventRule(ordinal).description;
 node.dataset.event=event.id;node.append(title,description);node.hidden=false;
 return true;
}
export function clearEventEntrance(node){node.hidden=true;node.replaceChildren();delete node.dataset.event;}

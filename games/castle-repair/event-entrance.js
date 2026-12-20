import {eventForStage} from './event-catalog.js?v=0.16.0';
export function showEventEntrance(node,ordinal){
 const event=eventForStage(ordinal);
 node.hidden=true;
 node.replaceChildren();
 if(!event)return false;
 const doc=node.ownerDocument,title=doc.createElement('strong'),description=doc.createElement('small');
 title.textContent=event.title;description.textContent=event.description;
 node.append(title,description);node.hidden=false;
 return true;
}
export function clearEventEntrance(node){node.hidden=true;node.replaceChildren();}

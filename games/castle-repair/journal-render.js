import {drawJournalIcon} from './journal-art.js?v=0.17.2';
import {journalEntries} from './journal-catalog.js?v=0.17.0';
import {eventRuleForId} from './stage-event-rules.js?v=0.18.0';
import {TOOL_NAMES} from './items.js';
export function renderJournal(list,{canInteract=()=>true}={}){
 const doc=list.ownerDocument,nav=doc.createElement('div'),entries=doc.createElement('div');
 nav.className='journal-nav';nav.setAttribute('aria-label','圖鑑分類');entries.className='journal-list';
 const buttons=[['event','王城事件'],['commission','王室委託']].map(([category,label])=>{
  const button=doc.createElement('button');button.type='button';button.dataset.journalCategory=category;button.textContent=label;
  button.addEventListener('click',()=>{if(canInteract())show(category);});nav.append(button);return button;
 });
 function show(category){
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.journalCategory===category));
  entries.replaceChildren();
  for(const entry of journalEntries(category)){
   const row=doc.createElement('article');row.className='journal-entry';row.dataset.journal=entry.id;
   const title=doc.createElement('strong'),story=doc.createElement('small');
   const icon=doc.createElement('canvas');icon.width=24;icon.height=24;icon.setAttribute('aria-hidden','true');drawJournalIcon(icon,entry.id);
   const copy=doc.createElement('div');title.textContent=entry.title;story.textContent=entry.story;copy.append(title,story);
   if(entry.tool){const tool=doc.createElement('small');tool.className='journal-tool';tool.textContent='對應工具：'+TOOL_NAMES[entry.tool];copy.append(tool);}
   if(entry.category==='event'){const detail=doc.createElement('small');detail.className='journal-tool';detail.textContent=eventRuleForId(entry.id).description;copy.append(detail);}
   row.append(icon,copy);entries.append(row);
  }
 }
 list.append(nav,entries);show('event');
}

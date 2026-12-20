import {drawJournalIcon} from './journal-art.js?v=0.17.2';
import {journalEntries} from './journal-catalog.js?v=0.17.0';
export function renderJournal(list){
 const doc=list.ownerDocument;
 for(const [category,label] of [['event','王城事件'],['commission','王室委託']]){
  const heading=doc.createElement('p');heading.className='collection-count';heading.textContent=label;list.append(heading);
  for(const entry of journalEntries(category)){
   const row=doc.createElement('article');row.className='journal-entry';row.dataset.journal=entry.id;
   const title=doc.createElement('strong'),story=doc.createElement('small');
   const icon=doc.createElement('canvas');icon.width=24;icon.height=24;icon.setAttribute('aria-hidden','true');drawJournalIcon(icon,entry.id);
   const copy=doc.createElement('div');title.textContent=entry.title;story.textContent=entry.story;copy.append(title,story);row.append(icon,copy);list.append(row);
  }
 }
}

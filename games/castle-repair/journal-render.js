import {journalEntries} from './journal-catalog.js?v=0.17.0';
export function renderJournal(list){
 const doc=list.ownerDocument;
 for(const [category,label] of [['event','王城事件'],['commission','王室委託']]){
  const heading=doc.createElement('p');heading.className='collection-count';heading.textContent=label;list.append(heading);
  for(const entry of journalEntries(category)){
   const row=doc.createElement('article');row.className='journal-entry';row.dataset.journal=entry.id;
   const title=doc.createElement('strong'),story=doc.createElement('small');
   title.textContent=entry.title;story.textContent=entry.story;row.append(title,story);list.append(row);
  }
 }
}

import {STAGE_EVENTS} from './event-catalog.js';
import {ROYAL_COMMISSIONS} from './royal-catalog.js';
const stories=Object.freeze({
 'royal-day':'巡禮前夕，工坊接獲整備儀典裝備的通知。',
 'guild-day':'遠道而來的工匠交換修補技藝與旅途見聞。',
 'night-watch':'城門即將關閉，守衛趕在入夜前整備裝備。',
 'market-day':'商隊穿越城門，帶來磨損的旅具與異鄉故事。',
 'royal-armor':'為王室儀典整備胸甲，讓金屬重現光澤。',
 'royal-banner':'修復旗幟上的金紋，迎接下一次王室巡禮。',
 'royal-saddle':'檢查御用馬鞍的皮革與接縫。',
 'royal-shield':'修補盾面，保留王室紋章的完整輪廓。'
});
export const JOURNAL_ENTRIES=Object.freeze([
 ...STAGE_EVENTS.map(e=>Object.freeze({id:e.id,title:e.title,category:'event',story:stories[e.id]})),
 ...ROYAL_COMMISSIONS.map(c=>Object.freeze({id:c.id,title:c.name,category:'commission',story:stories[c.id],itemId:c.itemId,tool:c.tool}))
]);
export function journalEntries(category){
 if(category!=='event'&&category!=='commission')throw new RangeError('invalid journal category');
 return Object.freeze(JOURNAL_ENTRIES.filter(e=>e.category===category));
}

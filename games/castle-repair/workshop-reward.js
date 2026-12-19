// Payment is independent of scores, multipliers, FEVER and blessings.
// The only runtime caller uses the immutable result returned by ScoreBook.record.
export const WORKSHOP_REWARD=Object.freeze({orderCap:20,royalPerOrder:2,royalCap:4});
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export function workshopReward(score){
 if(!score||!nat(score.token)||score.token===0||![score.completed,score.royalCompleted,score.specialCompleted,score.correct,score.precisionPips].every(nat))return null;
 if(score.royalCompleted>score.specialCompleted||score.specialCompleted>score.completed||
    score.precisionPips>4||score.precisionPips>score.correct||!nat(score.correct+score.precisionPips)||
    score.completed>Math.floor((score.correct+score.precisionPips)/3))return null;
 return Math.min(WORKSHOP_REWARD.orderCap,score.completed)+Math.min(WORKSHOP_REWARD.royalCap,score.royalCompleted*WORKSHOP_REWARD.royalPerOrder);
}

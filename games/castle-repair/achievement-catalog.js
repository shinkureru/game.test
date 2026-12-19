// Candidate achievements evaluated from genuine settled stage statistics only.
export const ACHIEVEMENTS=Object.freeze([
 ['first-repair','初試身手','completed',1],
 ['ten-repairs','熟練工匠','completed',10],
 ['royal-service','王室信賴','specialCompleted',1],
 ['royal-triple','御用工匠','specialCompleted',3]
].map(([id,title,metric,target])=>Object.freeze({id,title,metric,target})));
export function eligibleAchievements(stage){
 const {completed,specialCompleted}=stage??{};
 if(!Number.isSafeInteger(completed)||completed<0||!Number.isSafeInteger(specialCompleted)||specialCompleted<0||specialCompleted>completed)throw new RangeError('invalid settlement');
 return ACHIEVEMENTS.filter(a=>stage[a.metric]>=a.target);
}

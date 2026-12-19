// Candidate achievements evaluated from genuine settled stage statistics only.
export const ACHIEVEMENTS=Object.freeze([
 ['first-repair','初試身手','completed',1,'單關完成 1 件委託'],
 ['ten-repairs','熟練工匠','completed',10,'單關完成 10 件委託'],
 ['royal-service','王室信賴','royalCompleted',1,'單關完成 1 件皇家委託'],
 ['royal-triple','御用工匠','royalCompleted',3,'單關完成 3 件皇家委託']
].map(([id,title,metric,target,description])=>Object.freeze({id,title,metric,target,description})));
export function eligibleAchievements(stage){
 const {completed,specialCompleted,royalCompleted}=stage??{};
 if(!Number.isSafeInteger(completed)||completed<0||!Number.isSafeInteger(specialCompleted)||specialCompleted<0||specialCompleted>completed||!Number.isSafeInteger(royalCompleted)||royalCompleted<0||royalCompleted>specialCompleted)throw new RangeError('invalid settlement');
 return ACHIEVEMENTS.filter(a=>stage[a.metric]>=a.target);
}

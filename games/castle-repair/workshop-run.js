// Per-page adapter. Never tries to resurrect a run after reload. The store
// guards durable identity; this layer prevents duplicate UI actions and keeps
// an exact retry of the latest genuine score until the player leaves results.
export class WorkshopRun{
 constructor(store,onChange=()=>{}){this.store=store;this.onChange=onChange;this.active=false;this.id=null;this.busy=false;this.claim=null;this.payment=null;this.beginResult=null;}
 async #operate(fn){
  if(this.busy)return {status:'busy-local'};
  this.busy=true;this.onChange();
  try{return await fn();}finally{this.busy=false;this.onChange();}
 }
 async begin(snapshot,{untracked=false}={}){
  if(this.active||this.busy)return {status:'busy-local'};
  return this.#operate(async()=>{
   const result=untracked?{status:'untracked',snapshot}:snapshot?await this.store.beginRun(snapshot.revision,snapshot.activeRunId):{status:'invalid'};
   this.beginResult=result;
   if(result.status==='ok'||result.status==='untracked'){this.active=true;this.id=result.runId??null;}
   return result;
  });
 }
 async settle(score){
  if(!this.active||this.busy||!score||!Number.isSafeInteger(score.token)||score.token<=0||score.token<=(this.claim?.token??0))return {status:'invalid'};
  // ScoreBook returns a sealed object. A copy of immutable primitives is all
  // this adapter keeps, so later animation or caller changes cannot alter it.
  this.claim=Object.freeze({token:score.token,completed:score.completed,royalCompleted:score.royalCompleted,specialCompleted:score.specialCompleted,correct:score.correct,precisionPips:score.precisionPips});
  this.payment=null;
  return this.#pay();
 }
 async #pay(){
  return this.#operate(async()=>{
   this.payment=this.id===null?{status:'untracked',credited:0}:await this.store.settle(this.id,this.claim);
   return this.payment;
  });
 }
 get retryable(){return !!this.claim&&['busy','storage-error','lock-error'].includes(this.payment?.status)&&!this.busy&&this.id!==null;}
 retry(){return this.retryable?this.#pay():Promise.resolve({status:'not-retryable'});}
 async close(){
  if(!this.active||this.busy)return {status:'busy-local'};
  return this.#operate(async()=>{
   const r=this.id===null?{status:'untracked'}:await this.store.endRun(this.id);
   if(['ok','untracked','stale-run'].includes(r.status)){this.active=false;this.id=null;}
   return r;
  });
 }
}

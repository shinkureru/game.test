import {BLESSINGS,RARITY,MAX_PICKS,OFFER_SIZE,BASE_EFFECTS,describe} from './blessing-catalog.js?v=0.13.0';
// One offer per completed stage token; retries return the same immutable offer.
// One choice per offer; no saved state, no effects on the stage that just ended.
export class BlessingRun{
  #levels=new Map();#picks=0;#token=0;#offer=null;
  constructor({random=Math.random}={}){this.random=random;}
  get picks(){return this.#picks;}
  get full(){return this.#picks>=MAX_PICKS;}
  get pending(){return this.#offer;}
  level(id){return this.#levels.get(id)??0;}
  get effects(){
    const effects={...BASE_EFFECTS};
    for(const c of BLESSINGS)effects[c.effect]=c.delta*this.level(c.id);
    return Object.freeze(effects);
  }
  get owned(){return Object.freeze(BLESSINGS.filter(c=>this.level(c.id)).map(c=>Object.freeze({...c,level:this.level(c.id),description:describe(c,this.level(c.id))})));}
  open(token){
    if(!Number.isSafeInteger(token)||token<=0)return null;
    if(token===this.#token)return this.#offer;
    if(this.#offer||token!==this.#token+1)return null;
    this.#token=token;
    if(this.full)return null;
    const pool=BLESSINGS.filter(c=>this.level(c.id)<c.max);
    const choices=[];
    while(pool.length&&choices.length<OFFER_SIZE){
      const total=pool.reduce((n,c)=>n+RARITY[c.rarity].weight,0);
      const raw=this.random(),roll=Number.isFinite(raw)?Math.max(0,Math.min(1-Number.EPSILON,raw)):0;
      let ticket=roll*total,index=0;
      while(index<pool.length-1&&ticket>=RARITY[pool[index].rarity].weight)ticket-=RARITY[pool[index++].rarity].weight;
      const c=pool.splice(index,1)[0],level=this.level(c.id)+1;
      choices.push(Object.freeze({...c,level,description:describe(c,level)}));
    }
    this.#offer=Object.freeze({token,choices:Object.freeze(choices)});
    return this.#offer;
  }
  choose(token,id){
    if(this.#offer?.token!==token||this.full)return null;
    const choice=this.#offer.choices.find(c=>c.id===id);
    if(!choice)return null;
    this.#levels.set(id,choice.level);this.#picks++;this.#offer=null;
    return choice;
  }
}

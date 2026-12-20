import {TOOLS} from './layout.js';
export const NEXT_COUNT=4;

// A reservation, not a speculative preview. Only the scheduled spawn path
// consumes a slot; emergency exchanges use their own explicit type.
export class NextToolQueue{
  #queue=[];
  constructor(plan){
    if(typeof plan!=='function')throw new TypeError('Missing NEXT planner');
    this.plan=plan;
  }
  get preview(){return Object.freeze([...this.#queue]);}
  fill(){
    while(this.#queue.length<NEXT_COUNT){
      const type=this.plan(this.preview);
      if(!TOOLS.includes(type))throw new TypeError('Invalid NEXT tool');
      this.#queue.push(type);
    }
    return this.preview;
  }
  peek(){return this.#queue[0]??null;}
  // A blocked spawn must never consume randomness or change the visible list.
  commit(type){
    if(!this.#queue.length||type!==this.#queue[0])return false;
    this.#queue.shift();return true;
  }
  // Explicit priority event only: advance an existing reservation while
  // retaining relative order of the other planned tools. Never invent a type.
  prioritize(type){
    const index=this.#queue.indexOf(type);
    if(index<=0)return false;
    const [selected]=this.#queue.splice(index,1);this.#queue.unshift(selected);return true;
  }
  reset(){this.#queue.length=0;}
}

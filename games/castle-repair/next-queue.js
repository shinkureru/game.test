import {TOOLS} from './layout.js';
export const NEXT_COUNT=4;

// A reservation, not a speculative preview. Only the scheduled spawn path
// consumes a slot; emergency exchanges use their own explicit type.
export class NextToolQueue{
  #queue=[];
  #view=Object.freeze([]);
  constructor(plan){
    if(typeof plan!=='function')throw new TypeError('Missing NEXT planner');
    this.plan=plan;
  }
  get preview(){return this.#view;}
  #publish(){this.#view=Object.freeze([...this.#queue]);}
  fill(){
    while(this.#queue.length<NEXT_COUNT){
      const type=this.plan(this.preview);
      if(!TOOLS.includes(type))throw new TypeError('Invalid NEXT tool');
      this.#queue.push(type);this.#publish();
    }
    return this.preview;
  }
  peek(){return this.#queue[0]??null;}
  // A blocked spawn must never consume randomness or change the visible list.
  commit(type){
    if(!this.#queue.length||type!==this.#queue[0])return false;
    this.#queue.shift();this.#publish();return true;
  }
  // Explicit priority event only: advance an existing reservation while
  // retaining relative order of the other planned tools. A supply modifier
  // can explicitly insert a needed type not yet reserved, dropping the tail.
  prioritize(type,{insertMissing=false}={}){
    const index=this.#queue.indexOf(type);
    if(index===0||!TOOLS.includes(type))return false;
    if(index<0){
      if(!insertMissing||!this.#queue.length)return false;
      this.#queue.unshift(type);if(this.#queue.length>NEXT_COUNT)this.#queue.pop();this.#publish();return true;
    }
    const [selected]=this.#queue.splice(index,1);this.#queue.unshift(selected);this.#publish();return true;
  }
  reset(){this.#queue.length=0;this.#publish();}
}

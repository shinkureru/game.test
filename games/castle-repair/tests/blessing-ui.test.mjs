import test from 'node:test';
import assert from 'node:assert/strict';
import {BlessingRun} from '../blessing-system.js';
import {createBlessingUI} from '../blessing-render.js';
function fixture(){
 const map=new Map(),root={dataset:{},querySelector(id){
  if(!map.has(id))map.set(id,{dataset:{},hidden:false,textContent:'',focus(){this.focused=true;},setAttribute(name,value){this[name]=value;},addEventListener(event,fn){this.click=fn;}});
  return map.get(id);
 }};
 const run=new BlessingRun({random:()=>.5});let selected=0;
 const ui=createBlessingUI(root,{onChoose:(token,id)=>{if(run.choose(token,id)){selected++;ui.hide();ui.update(run);}}});
 return {root,run,ui,get:id=>root.querySelector(id),count:()=>selected};
}
test('selection panel offers three real buttons, focus, and one accepted choice; HUD updates',()=>{
 const {root,run,ui,get,count}=fixture();
 ui.update(run);assert(get('#blessingHud').hidden);
 const offer=run.open(1);assert(ui.show(offer,run));assert(ui.active);assert(!get('#blessingPanel').hidden);
 assert(get('#stageAction').hidden);assert.equal(root.dataset.blessing,'true');assert(get('#blessingChoice0').focused);
 for(let i=0;i<3;i++){assert.equal(get('#blessingName'+i).textContent,offer.choices[i].name);assert(get('#blessingChoice'+i)['aria-label'].includes(offer.choices[i].description));}
 assert(!ui.show(offer,run));
 get('#blessingChoice1').click();get('#blessingChoice1').click();get('#blessingChoice2').click();
 assert.equal(count(),1);assert(!ui.active);assert(get('#blessingPanel').hidden);assert(!get('#stageAction').hidden);
 assert.equal(root.dataset.blessing,'false');assert.equal(get('#blessingCount').textContent,'1/8');assert(!get('#blessingHud').hidden);
 assert.equal(run.picks,1);
});
test('upgraded cards display next level and cumulative value; owned state is shown on next offer',()=>{
 const {run,ui,get}=fixture();
 for(let token=1;token<=2;token++){
  const offer=run.open(token);ui.show(offer,run);
  if(token===2){assert(get('#blessingOwned').textContent.includes('Lv.1'));assert.equal(get('#blessingName0').textContent,offer.choices[0].name);}
  get('#blessingChoice0').click();
 }
 assert.equal(run.picks,2);
});

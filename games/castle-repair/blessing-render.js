import {MAX_PICKS,RARITY} from './blessing-catalog.js?v=0.13.0';
// Fixed DOM nodes: no HTML injection, no timers, no recreated event listeners.
export function createBlessingUI(root,{onChoose}){
  const find=id=>root.querySelector(id),panel=find('#blessingPanel'),card=find('#stageCard'),actions=find('#stageAction'),
    count=find('#blessingCount'),hud=find('#blessingHud'),owned=find('#blessingOwned');
  const buttons=Array.from({length:3},(_,i)=>find('#blessingChoice'+i));
  let active=null;
  for(const [i,button] of buttons.entries())button.addEventListener('click',()=>{
    const offer=active,choice=offer?.choices[i];if(!choice)return;
    onChoose(offer.token,choice.id);
  });
  function update(run){
    hud.hidden=run.picks===0;count.textContent=run.picks+'/'+MAX_PICKS;
    hud.setAttribute('aria-label','本局祝福 '+run.picks+'/'+MAX_PICKS+'：'+run.owned.map(c=>c.name+' '+c.level+' 級').join('、'));
    const byPath=Object.fromEntries(['精工','後勤','狂熱'].map(path=>[path,run.owned.filter(c=>c.path===path).reduce((n,c)=>n+c.level,0)]));
    find('#blessingPaths').textContent='精 '+byPath['精工']+' · 勤 '+byPath['後勤']+' · 熱 '+byPath['狂熱'];
  }
  function show(offer,run){
    if(!offer||active)return false;
    active=offer;root.dataset.blessing='true';card.dataset.mode='blessing';panel.hidden=false;actions.hidden=true;
    find('#modalKicker').textContent='王城賜福 · 第 '+(run.picks+1)+' / '+MAX_PICKS+' 次';
    find('#modalTitle').textContent='選擇本局祝福';
    find('#modalDescription').textContent='立即選擇一項，下一關開始生效。';
    owned.textContent=run.owned.length?run.owned.map(c=>c.name+' Lv.'+c.level).join(' · '):'尚未取得祝福';
    for(const [i,button] of buttons.entries()){
      const choice=offer.choices[i];button.hidden=!choice;if(!choice)continue;
      button.dataset.rarity=choice.rarity;
      find('#blessingIcon'+i).textContent=choice.icon;
      find('#blessingName'+i).textContent=choice.name;
      find('#blessingMeta'+i).textContent=RARITY[choice.rarity].name+' · '+choice.path+' · Lv.'+choice.level+'/'+choice.max;
      find('#blessingEffect'+i).textContent=choice.description;
      find('#blessingUpgrade'+i).textContent=choice.level===1?'新祝福':'升級 +1';
      button.setAttribute('aria-label',choice.name+'，'+RARITY[choice.rarity].name+'，第 '+choice.level+' 級，'+choice.description);
    }
    buttons[0].focus({preventScroll:true});return true;
  }
  function hide(){
    active=null;panel.hidden=true;actions.hidden=false;root.dataset.blessing='false';
    // The modal is hidden by stageUI once the following stage starts.
  }
  return {show,hide,update,get active(){return !!active;}};
}

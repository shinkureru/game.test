// The glow canvas has a fixed 88×48 pixel budget (the HUD only). All time is
// driven by active simulation time, so the effects pause with the game.
const COLORS=[
  {ink:'#e3dfca',edge:'#82939e',core:'#23313c',spark:'#d8e3da'},
  {ink:'#ffe3a3',edge:'#e5a84f',core:'#372817',spark:'#fff5bf'},
  {ink:'#e2ccff',edge:'#be83ff',core:'#32214e',spark:'#78ebff'},
  {ink:'#fff1cf',edge:'#ff705c',core:'#4d222d',spark:'#ffe8a0'}
];
const JELLY_FRAMES=[[0,1,1],[.0432,1.24,.76],[.1224,.84,1.32],[.2016,1.12,.91],[.2808,.96,1.06],[.36,1,1]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const age=(t,event)=>event?Math.max(0,t-event.time):Infinity;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const wave=(n)=>Math.sin(n)*.5+.5;
function ring(c,x,y,rx,ry,color,alpha){
  c.globalAlpha=alpha;c.strokeStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.stroke();c.globalAlpha=1;
}
export function drawComboFX(c,t,tier,lastHit,milestone,lastBreak,reduced,center=25){
  const w=88,h=48,theme=COLORS[tier],phase=reduced?0:t,pulse=wave(phase*3),cy=28;
  c.clearRect(0,0,w,h);c.save();c.lineWidth=1;c.beginPath();c.rect(0,0,w,h);c.clip();
  // No rectangular background or old HUD frame: effects are centered on the number.
  if(tier){
    ring(c,center,cy,12+tier*4,8+tier*3,theme.edge,.20+.18*pulse);
    for(let i=0;i<4+tier*3;i++){
      const a=phase*(1+tier*.3)+i*2.39996;
      const x=center+Math.cos(a)*(15+tier*4),y=cy+Math.sin(a)*(10+tier*2);
      c.globalAlpha=.25+.45*wave(phase*4+i);rect(c,x,y,i%3===0?2:1,1,i%2?theme.spark:theme.edge);
    }
    c.globalAlpha=1;
  }
  const hitAge=age(t,lastHit),upAge=age(t,milestone),breakAge=age(t,lastBreak);
  if(!reduced&&hitAge<.36){
    const q=hitAge/.36,alpha=1-q;
    ring(c,center,cy,5+q*29,4+q*19,theme.spark,alpha*.75);
    if(q<.6)ring(c,center,cy,4+q*21,3+q*13,theme.edge,alpha*.4);
    for(let i=0;i<(tier>=2?12:6);i++){
      const a=i*2.39996,d=7+q*26;
      c.globalAlpha=alpha*.85;
      rect(c,center+Math.cos(a)*d,cy+Math.sin(a)*d*.65,i%3===0?2:1,2,i%2?theme.spark:theme.edge);
    }
    c.globalAlpha=1;
  }
  if(upAge<.92&&milestone.tier===tier){
    const q=reduced?.3:upAge/.92;
    for(let i=0;i<tier+1;i++){
      const r=clamp(q-i*.10,0,1);
      ring(c,center,cy,5+r*36,5+r*23,i%2?theme.spark:theme.ink,(1-r)*.85);
    }
    if(!reduced)for(let i=0;i<8+tier*6;i++){
      const a=i*2.39996,d=q*(27+tier*8);
      c.globalAlpha=(1-q)*.95;rect(c,center+Math.cos(a)*d,cy+Math.sin(a)*d*.65,i%3===0?3:1,i%4===0?2:1,i%2?theme.spark:theme.edge);
    }
    c.globalAlpha=1;
  }
  if(breakAge<.55)ring(c,center,cy,15,10,'#ff867a',reduced?.5:(1-breakAge/.55)*.9);
  c.restore();
}

const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
export function createComboUI(root,tracker,reduced=()=>false){
  const panel=root.querySelector('#comboPanel'),number=root.querySelector('#comboCount'),best=root.querySelector('#comboBest'),notice=root.querySelector('#comboNotice');
  const canvas=root.querySelector('#comboFx'),c=canvas.getContext('2d');
  let hit=null,milestone=null,broken=null,lastFxKey='';
  const ghost=number.cloneNode(false);ghost.removeAttribute('id');ghost.setAttribute('aria-hidden','true');
  Object.assign(ghost.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none',opacity:'0',transformOrigin:'center',font:'inherit',whiteSpace:'nowrap',zIndex:'-1'});
  number.parentElement.style.position='relative';number.parentElement.insertBefore(ghost,number);
  function onEvent(event,t){
    if(!event)return;
    if(event.kind==='hit'||event.kind==='tier-up'){
      hit={time:t};broken=null;
      if(event.kind==='tier-up')milestone={time:t,tier:event.tier,threshold:event.milestone};
    }else{
      hit=null;milestone=null;if(event.kind==='break')broken={time:t,previous:event.previous};
    }
  }
  function render(t){
    const count=String(tracker.count),tier=tracker.tier;
    setText(number,count);setText(best,String(tracker.best));if(panel.dataset.tier!==String(tier))panel.dataset.tier=String(tier);
    const lowMotion=reduced(),hitAge=age(t,hit),upAge=age(t,milestone),breakAge=age(t,broken);
    const tierActive=milestone&&milestone.tier===tier&&upAge<.92;
    const frames=JELLY_FRAMES;
    let sx=1,sy=1;
    if(!lowMotion&&hitAge<.36){
      for(let i=1;i<frames.length;i++){
        const a=frames[i-1],b=frames[i];
        if(hitAge<=b[0]){const q=(hitAge-a[0])/(b[0]-a[0]);sx=a[1]+(b[1]-a[1])*q;sy=a[2]+(b[2]-a[2])*q;break;}
      }
    }
    const baseSize=Math.min(66,Math.floor(115/(Math.max(2,count.length)*.64)));
    if(number.style.getPropertyValue('--combo-size')!==baseSize+'px')number.style.setProperty('--combo-size',baseSize+'px');
    const transform=`scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    if(number.style.transform!==transform)number.style.transform=transform;
    if(number.style.transformOrigin!=='center center')number.style.transformOrigin='center center';
    const glow=(lowMotion?7:Math.round(5+tier*3+wave(t*6)*5))+'px';
    if(number.style.getPropertyValue('--combo-glow')!==glow)number.style.setProperty('--combo-glow',glow);
    const countColor=tracker.count>=100?'#ff6942':tracker.count>=50?'#ffb642':tracker.count>=20?'#29c45f':tracker.count>=10?'#52b8ff':'#e3c37e';
    if(number.style.getPropertyValue('--combo-ink')!==countColor)number.style.setProperty('--combo-ink',countColor);
    const active=!lowMotion&&hitAge<.33;
    if(active){
      const q=hitAge/.33;
      setText(ghost,count);
      ghost.style.font='900 '+baseSize+'px/1 ui-monospace,monospace';
      ghost.style.color=countColor;
      ghost.style.opacity=String((1-q)*.48);
      ghost.style.transform='scale('+(1+q*.55)+')';
    }else if(ghost.style.opacity!=='0')ghost.style.opacity='0';
    const flash=!lowMotion&&hitAge<.16?'brightness('+(1+(1-hitAge/.16)*.65)+')':'';
    if(number.style.filter!==flash)number.style.filter=flash;
    setText(notice,tierActive?'突破 '+milestone.threshold:breakAge<.55?'連擊中斷':'');
    if(panel.dataset.broken!==String(breakAge<.55))panel.dataset.broken=String(breakAge<.55);
    const moving=!lowMotion&&(tier>0||hitAge<.36||upAge<.92||breakAge<.55);
    const center=4+Math.min(115,(baseSize*.60-4)*count.length)/4;
    const fxKey=[tier,count.length,lowMotion,hitAge<.36?hit?.time:null,upAge<.92,breakAge<.55,moving?Math.floor(t*30):0].join(':');
    if(fxKey!==lastFxKey){lastFxKey=fxKey;drawComboFX(c,t,tier,hit,milestone,broken,lowMotion,center);}
  }
  return {onEvent,render,clearTransient(){hit=null;milestone=null;broken=null;}};
}

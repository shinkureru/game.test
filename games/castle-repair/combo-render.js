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
function outline(c,x,y,w,h,color,alpha){
  c.globalAlpha=alpha;c.strokeStyle=color;c.strokeRect(x+.5,y+.5,w-1,h-1);c.globalAlpha=1;
}
function streak(c,x,y,len,color,a){
  c.globalAlpha=a;rect(c,x,y,len,1,color);c.globalAlpha=1;
}
export function drawComboFX(c,t,tier,lastHit,milestone,lastBreak,reduced){
  const w=88,h=48,theme=COLORS[tier],phase=reduced?0:t,pulse=wave(phase*(tier===3?5:3));
  c.clearRect(0,0,w,h);c.save();c.lineWidth=1;c.beginPath();c.rect(0,0,w,h);c.clip();
  // Dark HUD footing leaves the corridor geometry visible. Only panel edges,
  // not the repair rooms or swipe tray, receive persistent particles.
  // Transparent base: the number sits on the chamfer, not in a second HUD box.
  if(tier){
    c.globalAlpha=.10+pulse*.10;rect(c,1,1,w-2,h-2,theme.core);c.globalAlpha=1;
    outline(c,0,0,w,h,theme.edge,.55+pulse*.3);
    if(tier>=2)outline(c,2,2,w-4,h-4,theme.spark,.16+pulse*.23);
    if(tier===3)outline(c,4,4,w-8,h-8,theme.edge,.22+pulse*.2);
    // Corner brackets at all tiers; more layers and moving perimeter lights
    // at higher tiers. Reduced motion keeps static brackets, no orbit.
    for(const [x,y,dx,dy] of [[1,1,1,1],[86,1,-1,1],[1,46,1,-1],[86,46,-1,-1]]){
      rect(c,x+(dx<0?-5:0),y,6,1,theme.ink);rect(c,x,y+(dy<0?-5:0),1,6,theme.ink);
    }
    if(!reduced)for(let i=0;i<[0,8,14,22][tier];i++){
      const p=((phase*(tier===3?35:18)+i*29.7)%(2*(w+h)));
      let x,y;if(p<w){x=p;y=2;}else if(p<w+h){x=w-3;y=p-w;}else if(p<2*w+h){x=2*w+h-p;y=h-3;}else{x=2;y=2*(w+h)-p;}
      c.globalAlpha=.25+.7*wave(phase*5+i);rect(c,x,y,i%3===0?2:1,1,i%2?theme.spark:theme.edge);c.globalAlpha=1;
    }
    // Each tier has a different motion language in the right half of the HUD.
    // All strokes sit beneath the numbers and remain within the 88×48 frame.
    if(tier===1){
      for(let i=0;i<5;i++){
        const a=phase*1.8+i*2*Math.PI/5,x=70+Math.cos(a)*13,y=25+Math.sin(a)*10;
        c.globalAlpha=.25+.35*wave(phase*4+i);
        rect(c,x-2,y,5,1,theme.edge);rect(c,x,y-2,1,5,theme.spark);
      }
      c.globalAlpha=1;
    }else if(tier===2){
      c.globalAlpha=.18+.24*pulse;c.strokeStyle=theme.edge;c.lineWidth=1;
      c.beginPath();c.ellipse(68,25,16,10,phase*.8,0,Math.PI*2);c.stroke();
      c.strokeStyle=theme.spark;c.globalAlpha=.45+.25*pulse;
      c.beginPath();c.moveTo(85,6);c.lineTo(77,13+wave(phase*6)*3);c.lineTo(82,17);c.lineTo(70,25);c.lineTo(78,28);c.lineTo(69,39);c.stroke();c.globalAlpha=1;
    }else if(tier===3){
      const centerX=70,centerY=24;
      for(let i=0;i<2;i++){
        c.globalAlpha=.22+.15*pulse;c.strokeStyle=i?theme.spark:theme.edge;c.lineWidth=1;
        c.beginPath();c.ellipse(centerX,centerY,11+i*5,7+i*4,(i?-.7:.7)*phase,0,Math.PI*2);c.stroke();
      }
      for(let i=0;i<8;i++){
        const a=phase*1.7+i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a)*.78;
        c.globalAlpha=.3+.28*wave(phase*5+i);c.strokeStyle=i%2?theme.spark:theme.edge;c.lineWidth=1;
        c.beginPath();c.moveTo(centerX+dx*8,centerY+dy*8);c.lineTo(centerX+dx*15,centerY+dy*15);c.stroke();
      }
      c.globalAlpha=.45+.3*pulse;rect(c,centerX-3,centerY,7,1,theme.spark);rect(c,centerX,centerY-3,1,7,theme.spark);c.globalAlpha=1;
    }
    if(tier>=2&&!reduced){
      // Violet energy filaments and the denser gold/crimson tier-3 sparks.
      for(let i=0;i<(tier===3?12:6);i++){
        const x=(i*23+phase*(i%2?18:-13)+w*1000)%w;
        const y=i%2?5+wave(phase*3+i)*5:38+wave(phase*4+i)*5;
        streak(c,x,y,2+i%4,i%2?theme.spark:theme.edge,.18+wave(phase*7+i)*.4);
      }
    }
  }
  const hitAge=age(t,lastHit),upAge=age(t,milestone),breakAge=age(t,lastBreak);
  if(hitAge<.19&&!reduced){const a=(1-hitAge/.19)*.5;outline(c,1,1,w-2,h-2,theme.spark,a);}
  // Bounded, transient hit effects; reuse the existing HUD canvas.
  if(!reduced&&hitAge<.36){
    const q=hitAge/.36,alpha=1-q;
    const cx=25,cy=24;
    c.globalAlpha=alpha*.65;c.strokeStyle=theme.spark;
    c.beginPath();c.ellipse(cx,cy,5+q*29,4+q*19,0,0,Math.PI*2);c.stroke();
    for(let i=0;i<(tier>=2?12:6);i++){
      const a=i*2.39996,d=7+q*26;
      c.globalAlpha=alpha*.85;
      rect(c,cx+Math.cos(a)*d,cy+Math.sin(a)*d*.65,i%3===0?2:1,2,i%2?theme.spark:theme.edge);
    }
    c.globalAlpha=1;
  }
  if(upAge<.92&&milestone.tier===tier){
    const q=upAge/.92;
    if(reduced)outline(c,1,1,w-2,h-2,theme.ink,.8);
    else{
      // A bright impact, expanding rectangular shockwaves and outward rays.
      if(q<.12){c.globalAlpha=(1-q/.12)*.22;rect(c,0,0,w,h,theme.ink);c.globalAlpha=1;}
      for(let ring=0;ring<tier+1;ring++){
        const r=clamp(q-ring*.10,0,1),rw=12+r*100,rh=8+r*60;
        outline(c,(w-rw)/2,(h-rh)/2,rw,rh,ring%2?theme.spark:theme.ink,(1-r)*.85);
      }
      for(let i=0;i<8+tier*6;i++){
        const a=i*2.39996,dist=q*(27+tier*8),x=w/2+Math.cos(a)*dist,y=h/2+Math.sin(a)*dist*.65;
        c.globalAlpha=(1-q)*.95;rect(c,x,y,i%3===0?3:1,i%4===0?2:1,i%2?theme.spark:theme.edge);c.globalAlpha=1;
      }
    }
  }
  if(breakAge<.55){const q=breakAge/.55;outline(c,0,0,w,h,'#ff867a',(1-q)*.9);if(!reduced)for(let i=0;i<7;i++)streak(c,5+i*12,4+i%2*39,4,'#fa796a',(1-q)*.55);}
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
    const fxKey=[tier,lowMotion,hitAge<.36,upAge<.92,breakAge<.55,moving?Math.floor(t*30):0].join(':');
    if(fxKey!==lastFxKey){lastFxKey=fxKey;drawComboFX(c,t,tier,hit,milestone,broken,lowMotion);}
  }
  return {onEvent,render,clearTransient(){hit=null;milestone=null;broken=null;}};
}

// Optional native-Canvas runtime smoke (requires @napi-rs/canvas; NOT a browser test). Run from game directory.
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {pathToFileURL}=require('node:url');
const fs=require('fs'),html=fs.readFileSync('index.html','utf8'),selectors=new Map(),events=new Map(),frame=new Map();
let rafId=0;
const canvasSizes={'#world':[204,430],'#portrait':[44,44],'#comboFx':[88,48],'#gradeFx':[116,100],'.need-icon':[32,32]};
function node(selector=''){const handlers=new Map(),children=new Map(),attrs={};const n={hidden:false,textContent:'',dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{toggle(){}},focus(){},setAttribute(k,v){attrs[k]=v},append(){},addEventListener(k,f){handlers.set(k,f)},removeEventListener(k){handlers.delete(k)},click(){handlers.get('click')?.({target:n})},getBoundingClientRect(){return {left:0,top:0,width:408,height:860}},querySelector(s){if(!children.has(s))children.set(s,node(s));return children.get(s)},querySelectorAll(){return Array.from({length:5},()=>node())}};if(canvasSizes[selector]){const canvas=createCanvas(...canvasSizes[selector]);n.getContext=(...a)=>canvas.getContext(...a);n.width=canvas.width;n.height=canvas.height;}return n;}
function select(s){if(!selectors.has(s)){if(s.startsWith('#'))assert(html.includes('id="'+s.slice(1)+'"'),'missing HTML id '+s);const n=node(s);n.parentElement=node();selectors.set(s,n);}return selectors.get(s);}
const surface=select('#surface');surface.querySelector=select;surface.querySelectorAll=()=>Array.from({length:5},()=>node());
const doc={hidden:false,querySelector:select,createElement(tag){return tag==='canvas'?createCanvas(1,1):node()},addEventListener(k,f){events.set(k,f)}};
const win={addEventListener(k,f){events.set(k,f)}};win.parent=win;
Object.assign(global,{document:doc,window:win,innerWidth:408,innerHeight:860,location:{origin:'http://test'},matchMedia:()=>({matches:true}),requestAnimationFrame:f=>{frame.set(++rafId,f);return rafId},cancelAnimationFrame:id=>frame.delete(id),Audio:class{constructor(){this.paused=true;this.ended=false}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}});
const step=t=>{const current=[...frame.values()];frame.clear();for(const f of current)f(t);};
(async()=>{
 await import(pathToFileURL(process.cwd()+'/main.js').href);
 assert.equal(select('#clockValue').textContent,'00:30');assert.equal(surface.style['--fit'],'1');
 select('#stageAction').click();assert.equal(surface.dataset.running,'true');
 for(let i=1;i<=55;i++)step(i*100);
 assert.notEqual(select('#clockValue').textContent,'00:30');
 const clock=select('#clockValue').textContent;doc.hidden=true;events.get('visibilitychange')();assert.equal(surface.dataset.running,'false');step(30000);assert.equal(select('#clockValue').textContent,clock);
 doc.hidden=false;events.get('visibilitychange')();for(let i=1;i<=310&&surface.dataset.results!=='true';i++)step(30000+i*100);
 assert.equal(surface.dataset.results,'true');assert.equal(select('#resultGrade').textContent,'D');assert.equal(select('#scoreAbandoned').textContent,'6');
 select('#stageAction').click();assert.equal(surface.dataset.blessing,'true');assert.equal(surface.dataset.running,'false');assert.equal(select('#clockValue').textContent,'00:00');
 const first=select('#blessingName0').textContent;assert(first);doc.hidden=true;events.get('visibilitychange')();select('#blessingChoice0').click();assert.equal(surface.dataset.blessing,'true');
 doc.hidden=false;events.get('visibilitychange')();select('#blessingChoice0').click();select('#blessingChoice0').click();
 assert.equal(select('#clockValue').textContent,'00:30');assert.equal(surface.dataset.results,'false');assert.equal(surface.dataset.blessing,'false');assert.equal(select('#blessingCount').textContent,'1/8');assert.equal(surface.dataset.running,'true');
 console.log('Native Canvas + simulated DOM: boot, active time, hidden pause/resume, results and next stage passed');
})().catch(e=>{console.error(e);process.exitCode=1});

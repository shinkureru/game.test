import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch(),base='http://127.0.0.1:8765/';
const key='castle-repair.workshop.v1';
async function scenario(mobile){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
 // Observe genuine HTMLAudioElement playback without replacing play() or its promises.
 await context.addInitScript(()=>{
  const Native=window.Audio;window.castleAudioProbe={elements:[],events:[]};
  const decoded=new WeakMap();
  const fetchNative=window.fetch;const bytes=new WeakMap();
  window.fetch=async function(...args){const response=await fetchNative.apply(window,args);const read=response.arrayBuffer.bind(response);response.arrayBuffer=async()=>{const b=await read();bytes.set(b,response.url);return b;};return response;};
  const proto=AudioContext.prototype,decode=proto.decodeAudioData,create=proto.createBufferSource;
  proto.decodeAudioData=function(b,...args){const src=bytes.get(b);const promise=decode.call(this,b,...args);return promise.then(buffer=>{if(src)decoded.set(buffer,src);return buffer;});};
  proto.createBufferSource=function(){const node=create.call(this);const start=node.start;node.start=function(...args){const result=start.apply(this,args);const src=decoded.get(node.buffer);if(src){const duration=node.buffer.duration;window.castleAudioProbe.events.push({kind:'playing',src,at:performance.now(),duration});node.addEventListener('ended',()=>window.castleAudioProbe.events.push({kind:'ended',src,at:performance.now(),duration}),{once:true});}return result;};return node;};
  window.Audio=new Proxy(Native,{construct(target,args){
   const el=Reflect.construct(target,args);window.castleAudioProbe.elements.push(el);
   for(const kind of ['play','playing','pause','ended','error'])el.addEventListener(kind,()=>window.castleAudioProbe.events.push({kind,src:el.currentSrc||el.src,at:performance.now(),duration:el.duration}));
   return el;
  }});
 });
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(mobile?'mobile':'desktop','page error',e.message);});
 const action=l=>mobile?l.tap():l.click();
 await page.goto(mobile?base:base+'games/castle-repair/',{waitUntil:'domcontentloaded'});
 if(mobile)await action(page.locator('[data-tab="2"]'));
 const game=mobile?page.frameLocator('#castleFrame'):page,find=s=>game.locator(s);
 await find('#stageAction').waitFor({state:'visible'});await find('#surface[data-visible=true]').waitFor({state:'visible'});
 const frame=mobile?page.frames().find(f=>f.url().includes('/games/castle-repair/')):page.mainFrame();
 assert(frame);
 // Seed the exact pre-achievement envelope, no runtime debug grants. The
 // ordinary purchase is the explicit migration; the later repair is real.
 const legacy={schemaVersion:1,revision:7,balance:20,unlockIds:[],equippedByTrack:{forge:null,cloth:null,wood:null},activeRunId:null,lastSettledStageOrdinal:0};
 await frame.evaluate(({key,legacy})=>localStorage.setItem(key,JSON.stringify(legacy)),{key,legacy});
 await action(find('#workshopEntry'));await find('#workshopPanel').waitFor({state:'visible'});assert.equal(await find('#workshopBalance').textContent(),'20');
 await action(find('[data-track="achievements"]'));assert.equal(await find('.collection-item[data-owned=true]').count(),0);
 assert.equal(await find('.collection-item').count(),4);assert.equal(await find('#workshopDefault').isVisible(),false);
 assert.deepEqual(await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),legacy);
 await action(find('[data-track="forge"]'));
 await action(find('[data-item="forge-1"]'));assert.match(await find('#workshopStatus').textContent(),/確認使用 10/);
 await action(find('[data-item="forge-1"]'));await find('[data-item="forge-1"]').filter({hasText:/^裝備$/}).waitFor();
 assert.equal(await find('#workshopBalance').textContent(),'10');
 const migrated=await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(migrated.schemaVersion,2);assert.equal(migrated.revision,8);assert.deepEqual(migrated.achievementIds,[]);
 await action(find('[data-item="forge-1"]'));
 await find('[data-item="forge-1"]').filter({hasText:/^已裝備$/}).waitFor();
 assert.equal(await find('[data-item="forge-2"]').isDisabled(),true);
 const surface=await find('#surface').boundingBox(),panel=await find('#workshopPanel').boundingBox();assert(surface&&panel);assert(panel.y>=surface.y-.5&&panel.y+panel.height<=surface.y+surface.height+.5);
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-'+(mobile?'mobile':'desktop')+'.png'});
 await action(find('#workshopBack'));await find('#stageAction').waitFor({state:'visible'});
 // Observe the real live physics from the browser test only. No debug API in app.
 await frame.evaluate(async()=>{
  const {ToolPhysics,firstRoomHit}=await import('./tool-physics.js?v=0.21-pick-badge');
  const originalSpawn=ToolPhysics.prototype.spawn;
  window.nextSpawnProof=[];
  ToolPhysics.prototype.spawn=function(type,options){
   const shown=document.querySelector('#nextPanel .next-slot')?.dataset.type;
   const result=originalSpawn.call(this,type,options);
   if(type===undefined&&result)window.nextSpawnProof.push({shown,type:result.type});
   return result;
  };
  const original=ToolPhysics.prototype.advance;ToolPhysics.prototype.advance=function(dt){window.workshopPhysics=this;return original.call(this,dt);};
  // Read the actual animated DOM during genuine repairs; do not synthesize
  // combo increments or replace animation methods.
  const number=document.querySelector('#comboCount'),word=document.querySelector('.combo-word');
  const probe={squash:false,stretch:false,ghost:false,wordStable:true,word:getComputedStyle(word).transform};
  const observer=new MutationObserver(()=>{
   const match=number.style.transform.match(/scale\(([^,]+),\s*([^\)]+)\)/);
   if(match){const x=Number(match[1]),y=Number(match[2]);if(x>1.01&&y<.99)probe.squash=true;if(x<.99&&y>1.01)probe.stretch=true;}
   const ghost=number.parentElement.querySelector('[aria-hidden=true]');
   if(Number(ghost?.style.opacity)>.05)probe.ghost=true;
   if(getComputedStyle(word).transform!==probe.word)probe.wordStable=false;
  });
  observer.observe(number.parentElement,{attributes:true,subtree:true,childList:true});
  window.comboMotionProof=()=>{observer.disconnect();return probe;};
  window.workshopTarget=()=>{
   const p=window.workshopPhysics;if(!p||p.flights.length||p.held)return null;
   for(const r of p.rooms){
    const label=document.querySelector('[data-order-room="'+r.id+'"]');if(label.hidden||label.dataset.points==='3')continue;
    for(const b of p.bodies){if(b.state!=='tray'||b.type!==label.dataset.tool)continue;
     const x=r.x+r.w/2,y=r.y+r.h/2;if(firstRoomHit(b.x,b.y,x,y)?.room.id!==r.id)continue;
     return {x:b.x,y:b.y,tx:x,ty:y};
    }
   }return null;
  };
 });
 await action(find('#stageAction'));await find('#stageModal').waitFor({state:'hidden'});
 // The normal NEXT queue is present and pointer-transparent on live UI.
 await find('#nextPanel .next-slot[data-type]').first().waitFor({state:'visible'});
 assert.equal(await find('#nextPanel .next-slot[data-type]').count(),4);
 assert.equal(await find('#nextPanel').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 const nextBounds=await find('#nextPanel').boundingBox(),comboBounds=await find('#comboPanel').boundingBox();
 const nextSurfaceBounds=await find('#surface').boundingBox();
 assert(nextBounds&&comboBounds&&nextSurfaceBounds);
 assert(nextBounds.x+nextBounds.width<=nextSurfaceBounds.x+nextSurfaceBounds.width+.5);
 assert(comboBounds.x+comboBounds.width<=nextBounds.x+.5);
 const word=await find('.combo-word').boundingBox(),trayLabel=await find('.tray-label').boundingBox();
 assert(word&&trayLabel);
 const overlapW=Math.max(0,Math.min(word.x+word.width,trayLabel.x+trayLabel.width)-Math.max(word.x,trayLabel.x));
 const overlapH=Math.max(0,Math.min(word.y+word.height,trayLabel.y+trayLabel.height)-Math.max(word.y,trayLabel.y));
 assert(overlapW*overlapH<1,'static combo word does not cover the tray label');
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-gameplay-'+(mobile?'mobile':'desktop')+'.png'});
 await frame.waitForFunction(()=>window.nextSpawnProof.length>0,{},{timeout:6000});
 const firstRefill=await frame.evaluate(()=>window.nextSpawnProof[0]);
 assert.equal(firstRefill.shown,firstRefill.type,'first ordinary refill matches visible NEXT');
 // Actual selected gameplay BGM must decode and advance after a user gesture.
 await frame.waitForFunction(()=>window.castleAudioProbe.elements.some(a=>a.currentSrc.endsWith('/audio/selected/music.mp3')&&!a.paused&&a.currentTime>.1),{},{timeout:10000});
 if(mobile){
  // Decode every vendored selected MP3/WAV using the real browser decoder.
  const decoded=await frame.evaluate(async()=>{
   const manifest=await (await fetch('./audio/manifest.json')).json(),ctx=new AudioContext();
   try{
    const result=[];
    for(const [cue,item] of Object.entries(manifest.events)){
     if(!item.selectedFile)continue;
     const response=await fetch('./'+item.selectedFile);if(!response.ok)throw Error(cue+' failed HTTP '+response.status);
     const data=await response.arrayBuffer();if(data.byteLength!==item.bytes)throw Error(cue+' byte count mismatch');
     const buffer=await ctx.decodeAudioData(data);if(Math.abs(buffer.duration-item.duration)>.15)throw Error(cue+' duration mismatch');
     result.push(cue);
    }
    return result;
   }finally{await ctx.close();}
  });
  assert.equal(decoded.length,11);
  await action(page.locator('[data-tab="1"]'));
  await frame.waitForFunction(()=>window.castleAudioProbe.elements.filter(a=>a.currentSrc.endsWith('/audio/selected/music.mp3')).every(a=>a.paused));
  await action(page.locator('[data-tab="2"]'));
  await frame.waitForFunction(()=>window.castleAudioProbe.elements.some(a=>a.currentSrc.endsWith('/audio/selected/music.mp3')&&!a.paused));
 }

 const before=await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(before.balance,10);assert(before.activeRunId);assert.deepEqual(before.achievementIds,[]);
 const client=mobile?await context.newCDPSession(page):null;
 const touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y}]:[]});
 // Real browser input, genuine repair completion and actual timer.
 for(let attempts=0;attempts<20;attempts++){
  if(Number(await find('#deliveryCount').textContent())>0)break;
  const candidate=await frame.waitForFunction(()=>window.workshopTarget(),{},{timeout:6000}).then(h=>h.jsonValue());
  const box=await find('#world').boundingBox();
  const a={x:box.x+candidate.x*box.width/204,y:box.y+candidate.y*box.height/430};
  const b={x:box.x+(candidate.x+(candidate.tx-candidate.x)*.55)*box.width/204,y:box.y+(candidate.y+(candidate.ty-candidate.y)*.55)*box.height/430};
  if(mobile){await touch('touchStart',a);await touch('touchMove',b);await touch('touchEnd');}
  else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:2});await page.mouse.up();}
  await page.waitForTimeout(350);
 }
 assert(Number(await find('#deliveryCount').textContent())>0,'genuine repair completed through gameplay');
 // Let the final real hit animate before reading the test-only observation.
 await page.waitForTimeout(380);
 const motion=await frame.evaluate(()=>window.comboMotionProof());
 assert(motion.wordStable,'COMBO text never animates');
 if(mobile)assert(!motion.squash&&!motion.stretch&&!motion.ghost,'reduced motion suppresses jelly and afterimage');
 else assert(motion.squash&&motion.stretch&&motion.ghost,'real combat increments animate number-only jelly and afterimage: '+JSON.stringify(motion));
 for(const path of ['pickup.wav','throw.wav','impact.wav','complete.mp3']){try{await frame.waitForFunction(path=>window.castleAudioProbe.events.some(e=>e.kind==='playing'&&e.src.endsWith('/audio/selected/'+path)),path,{timeout:6000});}catch(e){throw Error('Missing actual cue '+path+'; observed '+JSON.stringify(await frame.evaluate(()=>window.castleAudioProbe.events)),{cause:e});}}

 await find('#scorePanel').waitFor({state:'visible',timeout:65000});
 if(!mobile){
  // Before the rank stamp, neither the description nor the collection notice
  // should disclose the result. Normal motion may still be animating.
  const revealed=await find('#scorePanel').getAttribute('data-revealed');
  if(revealed==='false'){assert.equal(await find('#achievementSummary').isVisible(),false);assert.match(await find('#modalDescription').textContent(),/本關修繕紀錄/);assert(!/^(SS|S|A|B|C|D) ·/.test(await find('#modalDescription').textContent()));}
 }

 await find('#workshopPayment').filter({hasText:/工坊代幣 \+/}).waitFor();
 const after=await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert(after.balance>before.balance);assert.equal(after.lastSettledStageOrdinal,1);assert(after.achievementIds.includes('first-repair'));
 await find('#achievementSummary').filter({hasText:/新成就 · 初試身手/}).waitFor({state:'visible'});
 await frame.waitForFunction(()=>window.castleAudioProbe.elements.some(a=>a.currentSrc.endsWith('/audio/selected/results.mp3')&&!a.paused&&a.currentTime>.05),{},{timeout:10000});
 const tracks=await frame.evaluate(()=>window.castleAudioProbe.events.filter(e=>['playing','ended'].includes(e.kind)&&(e.src.endsWith('/audio/rush/end.ogg')||e.src.endsWith('/audio/selected/results.mp3'))));
 const end=tracks.find(e=>e.kind==='playing'&&e.src.endsWith('/audio/rush/end.ogg')),ended=tracks.find(e=>e.kind==='ended'&&e.src.endsWith('/audio/rush/end.ogg')),resultMusic=tracks.find(e=>e.kind==='playing'&&e.src.endsWith('/audio/selected/results.mp3'));
 assert(end&&ended&&resultMusic&&ended.at>=end.at&&resultMusic.at>=ended.at&&Math.abs(ended.duration-1.758)<.1,'native end cue must finish before selected results track: '+JSON.stringify(tracks));
 assert.equal(await frame.evaluate(()=>window.castleAudioProbe.elements.some(a=>a.currentSrc.endsWith('/audio/selected/music.mp3')&&!a.paused)),false);
 assert.deepEqual(await frame.evaluate(()=>window.castleAudioProbe.events.filter(e=>e.kind==='error'&&e.src.includes('/audio/selected/'))),[]);

 const resultBounds=await find('#stageCard').boundingBox(),surfaceBounds=await find('#surface').boundingBox();
 assert(resultBounds.y>=surfaceBounds.y-.5&&resultBounds.y+resultBounds.height<=surfaceBounds.y+surfaceBounds.height+.5);

 assert.match(await find('#workshopPayment').textContent(),new RegExp('\\+'+(after.balance-before.balance)));
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-result-'+(mobile?'mobile':'desktop')+'.png'});
 await action(find('#returnWorkshop'));await find('#workshopPanel').waitFor({state:'visible',timeout:15000});
 assert.equal(await find('#workshopBalance').textContent(),String(after.balance));
 assert.equal(await find('[data-item="forge-1"]').textContent(),'已裝備');
 const durable=await find('#surface').evaluate((_,k)=>JSON.parse(localStorage.getItem(k)),key);assert.equal(durable.activeRunId,null);assert.equal(durable.balance,after.balance);assert.deepEqual(durable.achievementIds,after.achievementIds);
 await action(find('[data-track="achievements"]'));
 assert.equal(await find('[data-achievement="first-repair"]').getAttribute('data-owned'),'true');
 assert.equal(await find('.collection-item[data-owned=true]').count(),after.achievementIds.length);
 const collectionBounds=await find('#stageCard').boundingBox(),worldBounds=await find('#surface').boundingBox();
 assert(collectionBounds.y>=worldBounds.y-.5&&collectionBounds.y+collectionBounds.height<=worldBounds.y+worldBounds.height+.5);
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-collection-'+(mobile?'mobile':'desktop')+'.png'});

 assert.deepEqual(errors,[]);await context.close();
 console.log((mobile?'mobile parent':'desktop')+' actual repair, persisted reward, purchase/equip, reload passed');
}
async function conflicts(){
 const context=await browser.newContext();const a=await context.newPage(),b=await context.newPage();
 await Promise.all([a.goto(base+'games/castle-repair/'),b.goto(base+'games/castle-repair/')]);
 // Real Web Locks across two same-origin tabs, not an in-memory mock.
 const started=a.evaluate(async()=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.16.2');return new WorkshopStore().beginRun(0,null);
 });
 const competing=b.evaluate(async()=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.16.2');return new WorkshopStore().beginRun(0,null);
 });
 const pair=await Promise.all([started,competing]);assert.equal(pair.filter(r=>r.status==='ok').length,1);assert(pair.some(r=>['busy','stale'].includes(r.status)));
 const run=pair.find(r=>r.status==='ok').runId;
 const pay=page=>page.evaluate(async run=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.16.2');return new WorkshopStore().settle(run,{token:1,completed:1,royalCompleted:0,specialCompleted:0,correct:3,precisionPips:0});
 },run);
 const payments=await Promise.all([pay(a),pay(b)]);assert.equal(payments.filter(r=>r.status==='ok').length,1);
 const save=await a.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(save.balance,1);assert.deepEqual(save.achievementIds,['first-repair']);
 await context.close();console.log('real two-page Web Locks fence passed');
}
// Explicit presentation stress fixture (not a gameplay claim): all four
// medals, special-result details, history and the three result actions.
async function maxReceiptLayout(){
 const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'games/castle-repair/');
 await page.locator('#stageAction').waitFor({state:'visible'});
 await page.evaluate(async()=>{
  const {ScoreBook}=await import('./score-system.js?v=0.14.6');
  const {createScoreUI}=await import('./score-render.js?v=0.15.2');
  const {WorkshopStore}=await import('./workshop-store.js?v=0.16.2');
  const {achievementSummary}=await import('./event-presentation.js?v=0.16.3');
  const root=document.querySelector('#surface'),store=new WorkshopStore(),run=await store.beginRun(0,null),book=new ScoreBook({recordKey:'castle-repair.workshop.layout-fixture'});
  let score;
  for(let i=0;i<5;i++)score=book.record(
   {round:1,index:i,correct:30,completed:10,wrong:0,unavailable:0,miss:0,bonus:20,specialCompleted:3,royalCompleted:3,royalSeals:1,precisionPips:1,supplyTokens:1},
   {token:i+1,correct:30,errors:0,localPeak:30,current:30*(i+1),best:30*(i+1),stageBreaks:0});
  if(!score)throw Error('invalid maximal score fixture');
  const paid=await store.settle(run.runId,score);if(paid.newAchievementIds?.length!==4)throw Error('missing fixture achievements');
  document.querySelector('#stageCard').dataset.mode='results';
  document.querySelector('#modalKicker').textContent='第 1 輪 · 第 5 關';
  document.querySelector('#modalTitle').textContent='時間到！';
  document.querySelector('#modalDescription').textContent='王城守夜 · 本關修繕紀錄 · 王城巡禮';
  const ui=createScoreUI(root,{reduced:()=>true});ui.setVisible(true);ui.show(score);
  const summary=document.querySelector('#achievementSummary');summary.textContent=achievementSummary(paid);summary.hidden=false;
  const payment=document.querySelector('#workshopPayment');payment.textContent='工坊代幣 +14 · 餘額 14';payment.hidden=false;
  document.querySelector('#returnWorkshop').hidden=false;document.querySelector('#workshopRetry').hidden=false;
 });
 const card=await page.locator('#stageCard').boundingBox(),surface=await page.locator('#surface').boundingBox();
 assert(card.y>=surface.y-.5&&card.y+card.height<=surface.y+surface.height+.5,'max result fits small portrait');
 assert.equal(await page.locator('#achievementSummary').isVisible(),true);
 assert.match(await page.locator('#achievementSummary').textContent(),/御用工匠/);
 assert.deepEqual(errors,[]);
 await page.screenshot({path:'/tmp/castle-workshop-max-receipt.png'});await page.close();
}
try{await Promise.all([scenario(false),scenario(true),conflicts(),maxReceiptLayout()]);}finally{await browser.close();}

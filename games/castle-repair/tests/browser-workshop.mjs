import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch(),base='http://127.0.0.1:8765/';
const key='castle-repair.workshop.v1';
async function scenario(mobile){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(mobile?'mobile':'desktop','page error',e.message);});
 const action=l=>mobile?l.tap():l.click();
 await page.goto(mobile?base:base+'games/castle-repair/',{waitUntil:'domcontentloaded'});
 if(mobile)await action(page.locator('[data-tab="2"]'));
 const game=mobile?page.frameLocator('#castleFrame'):page,find=s=>game.locator(s);
 await find('#stageAction').waitFor({state:'visible'});await find('#surface[data-visible=true]').waitFor({state:'visible'});
 const frame=mobile?page.frames().find(f=>f.url().includes('/games/castle-repair/')):page.mainFrame();
 assert(frame);
 // Use production score and store modules to fund the cosmetic UI fixture.
 // The subsequent normal gameplay is not seeded or credited artificially.
 await frame.evaluate(async()=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.15.1');
  const {ScoreBook}=await import('./score-system.js?v=0.14.6');
  const store=new WorkshopStore(),run=await store.beginRun(0,null);
  if(run.status!=='ok')throw Error('Web Locks unavailable in Chromium localhost: '+run.status);
  const result=new ScoreBook({recordKey:'castle-repair.workshop.browser-fixture'}).record(
   {round:1,index:0,correct:60,completed:20,wrong:0,miss:0,unavailable:0,bonus:40,specialCompleted:0,royalCompleted:0},
   {token:1,correct:60,errors:0,localPeak:60,current:60,best:60,stageBreaks:0});
  if(!result)throw Error('invalid result fixture');
  const paid=await store.settle(run.runId,result);if(paid.credited!==20)throw Error('fixture payment');
  if((await store.endRun(run.runId)).status!=='ok')throw Error('fixture close');
 });
 await action(find('#workshopEntry'));await find('#workshopPanel').waitFor({state:'visible'});assert.equal(await find('#workshopBalance').textContent(),'20');
 await action(find('[data-item="forge-1"]'));assert.match(await find('#workshopStatus').textContent(),/確認使用 10/);
 await action(find('[data-item="forge-1"]'));await find('[data-item="forge-1"]').filter({hasText:/^裝備$/}).waitFor();
 assert.equal(await find('#workshopBalance').textContent(),'10');await action(find('[data-item="forge-1"]'));
 await find('[data-item="forge-1"]').filter({hasText:/^已裝備$/}).waitFor();
 assert.equal(await find('[data-item="forge-2"]').isDisabled(),true);
 const surface=await find('#surface').boundingBox(),panel=await find('#workshopPanel').boundingBox();assert(surface&&panel);assert(panel.y>=surface.y-.5&&panel.y+panel.height<=surface.y+surface.height+.5);
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-'+(mobile?'mobile':'desktop')+'.png'});
 await action(find('#workshopBack'));await find('#stageAction').waitFor({state:'visible'});
 // Observe the real live physics from the browser test only. No debug API in app.
 await frame.evaluate(async()=>{
  const {ToolPhysics,firstRoomHit}=await import('./tool-physics.js?v=0.14.4');
  const original=ToolPhysics.prototype.advance;ToolPhysics.prototype.advance=function(dt){window.workshopPhysics=this;return original.call(this,dt);};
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
 const before=await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(before.balance,10);assert(before.activeRunId);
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
 await find('#scorePanel').waitFor({state:'visible',timeout:65000});
 await find('#workshopPayment').filter({hasText:/工坊代幣 \+/}).waitFor();
 const after=await frame.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert(after.balance>before.balance);assert.equal(after.lastSettledStageOrdinal,1);
 assert.match(await find('#workshopPayment').textContent(),new RegExp('\\+'+(after.balance-before.balance)));
 await page.screenshot({animations:'disabled',path:'/tmp/castle-workshop-result-'+(mobile?'mobile':'desktop')+'.png'});
 await action(find('#returnWorkshop'));await find('#workshopPanel').waitFor({state:'visible',timeout:15000});
 assert.equal(await find('#workshopBalance').textContent(),String(after.balance));
 assert.equal(await find('[data-item="forge-1"]').textContent(),'已裝備');
 const durable=await find('#surface').evaluate((_,k)=>JSON.parse(localStorage.getItem(k)),key);assert.equal(durable.activeRunId,null);assert.equal(durable.balance,after.balance);
 assert.deepEqual(errors,[]);await context.close();
 console.log((mobile?'mobile parent':'desktop')+' actual repair, persisted reward, purchase/equip, reload passed');
}
async function conflicts(){
 const context=await browser.newContext();const a=await context.newPage(),b=await context.newPage();
 await Promise.all([a.goto(base+'games/castle-repair/'),b.goto(base+'games/castle-repair/')]);
 // Real Web Locks across two same-origin tabs, not an in-memory mock.
 const started=a.evaluate(async()=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.15.1');return new WorkshopStore().beginRun(0,null);
 });
 const competing=b.evaluate(async()=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.15.1');return new WorkshopStore().beginRun(0,null);
 });
 const pair=await Promise.all([started,competing]);assert.equal(pair.filter(r=>r.status==='ok').length,1);assert(pair.some(r=>['busy','stale'].includes(r.status)));
 const run=pair.find(r=>r.status==='ok').runId;
 const pay=page=>page.evaluate(async run=>{
  const {WorkshopStore}=await import('./workshop-store.js?v=0.15.1');return new WorkshopStore().settle(run,{token:1,completed:1,royalCompleted:0,specialCompleted:0,correct:3,precisionPips:0});
 },run);
 const payments=await Promise.all([pay(a),pay(b)]);assert.equal(payments.filter(r=>r.status==='ok').length,1);
 const save=await a.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(save.balance,1);
 await context.close();console.log('real two-page Web Locks fence passed');
}
try{await Promise.all([scenario(false),scenario(true),conflicts()]);}finally{await browser.close();}

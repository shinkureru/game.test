import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/games/castle-repair/',{waitUntil:'domcontentloaded'});
 // Playwright fixture drives the actual modules, not a production debug route.
 await page.evaluate(async()=>{
  const {ToolPhysics,PHYSICS}=await import('./tool-physics.js?v=0.21-pick-badge');
  const {bindSwipe}=await import('./tool-input.js?v=0.12.2');
  const {renderTools}=await import('./tool-render.js?v=0.21-pick-badge');
  const {makeBackdrop}=await import('./art.js?v=0.21-layout');
  const c=document.createElement('canvas');c.width=204;c.height=430;
  c.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:374px;height:788.333px;z-index:99999;image-rendering:pixelated;touch-action:none';
  document.body.append(c); const ctx=c.getContext('2d');const backdrop=makeBackdrop();
  const hits=[],p=new ToolPhysics({random:()=>.5,chooseEffect:()=>null,onResult:e=>hits.push(e)});
  const b=p.spawn('hammer');b.effect='precision';for(let i=0;i<100;i++)p.advance(PHYSICS.step);
  // Stop integration while holding, so the touch coordinate is repeatable.
  const state={p,b,hits,launches:0,cancels:0};
  const draw=()=>{ctx.drawImage(backdrop,0,0);renderTools(ctx,p,null,[],1,false);};
  state.binding=bindSwipe(c,p,{onLaunch:()=>{state.launches++;for(let i=0;i<150;i++)p.advance(PHYSICS.step);draw();},onCancel:()=>{state.cancels++;draw();}});
  state.point=(x,y)=>{const r=c.getBoundingClientRect();return {x:r.left+x*r.width/204,y:r.top+y*r.height/430};};
  state.draw=draw;state.canvas=c;window.specialProbe=state;draw();
 });
 const client=await page.context().newCDPSession(page);
 const start=await page.evaluate(()=>{const {b,point}=window.specialProbe;return point(b.x,b.y);});
 const target=await page.evaluate(()=>{const {p,point}=window.specialProbe;const r=p.rooms[0];return point(r.x+r.w/2,r.y+r.h/2);});
 const touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y}]:[]});
 await page.screenshot({path:'/tmp/castle-special-precision.png'});
 await touch('touchStart',start);await page.waitForFunction(()=>window.specialProbe.cancels===1);await touch('touchEnd');
 assert.equal(await page.evaluate(()=>window.specialProbe.b.effect),'precision');
 await touch('touchStart',start);await touch('touchMove',{x:start.x+(target.x-start.x)*.3,y:start.y+(target.y-start.y)*.3});await touch('touchEnd');
 await page.waitForFunction(()=>window.specialProbe.launches===1);
 const hits=await page.evaluate(()=>window.specialProbe.hits);
 assert.equal(hits.length,1);assert.equal(hits[0].effect,'precision');assert.equal(hits[0].roomId,'forge');
 // Inspect all modifiers on a real rendered tray, one modifier at a time.
 for(const effect of ['seal','supply']){
  await page.evaluate(effect=>{const {p,draw}=window.specialProbe;for(const b of p.bodies)delete b.effect;p.bodies.find(b=>b.state==='tray').effect=effect;draw();},effect);
  await page.screenshot({path:'/tmp/castle-special-'+effect+'.png'});
 }
 // A renderer-only fixture uses the production clock math at 320x568.
 // Genuine full-stage timing is covered by the seeded live-flight simulations.
 await page.evaluate(async()=>{
  window.specialProbe.binding.dispose();window.specialProbe.canvas.remove();
  const {StageSession}=await import('./stage-system.js?v=0.20.0');
  const {createStageUI}=await import('./stage-render.js?v=0.20.0');
  const s=new StageSession();s.start();for(let i=1;i<=20;i++)s.award(i);
  const ui=createStageUI(document.querySelector('#surface'),s,()=>{});
  ui.hide();s.advance(59.75,{});ui.update(s.elapsed);
  window.rushFixture={s,ui};
 });
 await page.setViewportSize({width:320,height:568});
 await page.waitForFunction(()=>{
   const b=document.querySelector('#surface').getBoundingClientRect(),v=visualViewport;
   const left=v?.offsetLeft??0,top=v?.offsetTop??0,w=v?.width??innerWidth,h=v?.height??innerHeight;
   return Math.abs(innerWidth-320)<=1&&Math.abs(innerHeight-568)<=2&&Math.abs(b.width/b.height-408/860)<.01&&
    b.left>=left-1&&b.top>=top-1&&b.right<=left+w+1&&b.bottom<=top+h+1&&
    document.querySelector('#clockCaption').textContent==='關卡時間';
 },{},{timeout:10000});
 await page.evaluate(()=>{
  const {s,ui}=window.rushFixture;s.advance(.5,{});ui.update(s.elapsed);
 });
 assert.equal(await page.locator('#surface').getAttribute('data-closing-rush'),'true');
 assert.equal(await page.locator('#clockCaption').textContent(),'收工 ×1.75');
 assert.equal(await page.locator('#clockValue').textContent(),'00:10');
 const label=await page.locator('#clockCaption').boundingBox(),clock=await page.locator('.clock').boundingBox(),header=await page.locator('.stage').boundingBox();
 assert(label&&clock&&header);
 assert(label.x>=clock.x-.5&&label.x+label.width<=header.x+header.width+.5,'rush label fits compact mobile clock');
 await page.screenshot({animations:'disabled',path:'/tmp/castle-special-closing-rush-resized.png'});
 const compact=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const compactErrors=[];compact.on('pageerror',e=>compactErrors.push(e.message));
 await compact.goto('http://127.0.0.1:8765/games/castle-repair/',{waitUntil:'networkidle'});
 await compact.evaluate(async()=>{
  const {StageSession}=await import('./stage-system.js?v=0.20.0');
  const {createStageUI}=await import('./stage-render.js?v=0.20.0');
  const s=new StageSession();s.start();for(let i=1;i<=20;i++)s.award(i);
  s.advance(60.25,{});const ui=createStageUI(document.querySelector('#surface'),s,()=>{});ui.hide();ui.update(s.elapsed);
 });
 const compactSurface=await compact.locator('#surface').boundingBox(),compactHeader=await compact.locator('.stage').boundingBox(),compactCaption=await compact.locator('#clockCaption').boundingBox();
 assert(compactSurface&&compactHeader&&compactCaption&&compactSurface.y>=-.5&&compactSurface.x>=-.5&&compactSurface.y+compactSurface.height<=568.5&&compactSurface.x+compactSurface.width<=320.5);
 assert(compactCaption.y>=compactHeader.y-.5&&compactCaption.y+compactCaption.height<=compactHeader.y+compactHeader.height+.5);
 assert.equal(await compact.locator('#clockCaption').textContent(),'收工 ×1.75');assert.deepEqual(compactErrors,[]);
 await compact.screenshot({animations:'disabled',path:'/tmp/castle-special-closing-rush.png'});await compact.close();
 await page.setViewportSize({width:390,height:844});
 // Exercise the actual score renderer with a valid sealed special-effect score.
 await page.evaluate(async()=>{
   const {ScoreBook}=await import('./score-system.js?v=0.14.6');
   const {createScoreUI}=await import('./score-render.js?v=0.14.6');
   const {StageSession}=await import('./stage-system.js?v=0.20.0');
   const {createStageUI}=await import('./stage-render.js?v=0.20.0');
   const session=new StageSession();session.start();session.award(1);session.award(2);
   session.advance(34,{correct:5,completed:2,wrong:0,unavailable:0,miss:0,specialCompleted:1,royalCompleted:1,royalSeals:1,precisionPips:1,supplyTokens:1});
   const stageUI=createStageUI(document.querySelector('#surface'),session,()=>{});stageUI.results();stageUI.update(34);
   const score=new ScoreBook({recordKey:'castle-repair.browser-fixture'}).record(
    {round:1,index:0,correct:5,completed:2,wrong:0,unavailable:0,miss:0,bonus:4,specialCompleted:1,royalCompleted:1,royalSeals:1,precisionPips:1,supplyTokens:1},
    {token:1,correct:5,errors:0,localPeak:5,current:5,best:5,stageBreaks:0});
   if(!score)throw new Error('Invalid score fixture');
   const ui=createScoreUI(document.querySelector('#surface'),{reduced:()=>true});ui.setVisible(true);ui.show(score);
 });
 const summary=page.locator('#scoreSpecialSummary');assert.match(await summary.textContent(),/王印 \+150/);
 assert(await summary.isVisible());assert.equal(await page.locator('#modalTitle').textContent(),'時間到！');
 const summaryBox=await summary.boundingBox(),surfaceBox=await page.locator('#surface').boundingBox();
 assert(summaryBox&&surfaceBox);assert(summaryBox.y+summaryBox.height<=surfaceBox.y+surfaceBox.height);
 await page.screenshot({path:'/tmp/castle-special-score.png'});
 assert.deepEqual(errors,[]);await page.close();console.log('Actual emulated touch: special cancel, directional swipe, swept impact and badge screenshot passed');
}finally{await browser.close();}

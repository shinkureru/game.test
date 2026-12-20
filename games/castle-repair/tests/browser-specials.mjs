import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/games/castle-repair/',{waitUntil:'domcontentloaded'});
 // Playwright fixture drives the actual modules, not a production debug route.
 await page.evaluate(async()=>{
  const {ToolPhysics,PHYSICS,pickupDistance,containsTrayCenter,PICK_TOLERANCE}=await import('./tool-physics.js?v=0.21-pick-badge');
  const {specialBadgeCenter,BADGE_HALF}=await import('./tool-badge.js');
  const {bindSwipe}=await import('./tool-input.js?v=0.12.2');
  const {renderTools}=await import('./tool-render.js?v=0.21-pick-badge');
  const {makeBackdrop}=await import('./art.js?v=0.21-layout');
  const c=document.createElement('canvas');c.width=204;c.height=430;
  c.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:374px;height:788.333px;z-index:99999;image-rendering:pixelated;touch-action:none';
  document.body.append(c); const ctx=c.getContext('2d');const backdrop=makeBackdrop();
  const hits=[],p=new ToolPhysics({random:()=>.5,chooseEffect:()=>null,onResult:e=>hits.push(e)});
  const b=p.spawn('hammer');b.effect='precision';for(let i=0;i<100;i++)p.advance(PHYSICS.step);
  // Deterministic badge-edge fixture, independent of sub-pixel rounding.
  b.angle=0;b.x=Math.round(b.x);b.y=Math.round(b.y);
  // Stop integration while holding, so the touch coordinate is repeatable.
  const state={p,b,hits,launches:0,cancels:0};
  const draw=()=>{ctx.drawImage(backdrop,0,0);renderTools(ctx,p,null,[],1,false);p.noteRenderedPose();};
  state.binding=bindSwipe(c,p,{onLaunch:()=>{state.launches++;for(let i=0;i<150;i++)p.advance(PHYSICS.step);draw();},onCancel:()=>{state.cancels++;draw();}});
  state.point=(x,y)=>{const r=c.getBoundingClientRect();return {x:r.left+x*r.width/204,y:r.top+y*r.height/430};};
  state.draw=draw;state.canvas=c;window.specialProbe=state;draw();
  const center=specialBadgeCenter(b),plain={...b,effect:null};
  // Select a painted badge pixel outside the ordinary outline tolerance.
  let maxDistance=PICK_TOLERANCE.outline+1;
  for(let y=center.y-BADGE_HALF+1;y<center.y+BADGE_HALF;y++)for(let x=center.x-BADGE_HALF+1;x<center.x+BADGE_HALF;x++){
   const distance=pickupDistance(plain,x,y);if(containsTrayCenter(x,y,0)&&distance>maxDistance){state.badge={x,y};maxDistance=distance;}
  }
  if(!state.badge)throw Error('no visible extra badge pixel in fixture');
 });
 const client=await page.context().newCDPSession(page);
 const start=await page.evaluate(()=>{const {b,point}=window.specialProbe;return point(b.x,b.y);});
 const target=await page.evaluate(()=>{const {p,point}=window.specialProbe;const r=p.rooms[0];return point(r.x+r.w/2,r.y+r.h/2);});
 const touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y}]:[]});
 await page.screenshot({path:'/tmp/castle-special-precision.png'});
 await touch('touchStart',start);await page.waitForFunction(()=>window.specialProbe.cancels===1);await touch('touchEnd');
 assert.equal(await page.evaluate(()=>window.specialProbe.b.effect),'precision');
 const badge=await page.evaluate(()=>{const {badge,point}=window.specialProbe;return point(badge.x,badge.y);});
 await touch('touchStart',badge);
 assert.equal(await page.evaluate(()=>window.specialProbe.p.held?.id===window.specialProbe.b.id),true,'touch on the actual badge locks the special tool');
 await touch('touchMove',{x:badge.x+(target.x-start.x)*.3,y:badge.y+(target.y-start.y)*.3});await touch('touchEnd');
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
 await compact.screenshot({animations:'disabled',path:'/tmp/castle-special-closing-rush.png'});
 // Presentation stress only (the real repair flows run in browser-workshop).
 // Drive genuine ComboTracker events through the actual number/FX renderer
 // at compact size, including 3+ digits and both motion extremes.
 await compact.evaluate(async()=>{
  const {ComboTracker}=await import('./combo-system.js?v=0.12.7');
  const {createComboUI}=await import('./combo-render.js?v=0.21-pick-motion');
  const root=document.querySelector('#surface'),number=root.querySelector('#comboCount');
  // Replace only the stopped ready-scene presenter ghost in this isolated fixture.
  number.parentElement.querySelector('[aria-hidden=true]')?.remove();
  const tracker=new ComboTracker();tracker.beginStage(1);
  const ui=createComboUI(root,tracker,()=>false);
  window.comboFixture={tracker,ui};
 });
 for(const count of [1,9,10,29,30,50,99,100,999,1000]){
  const proof=await compact.evaluate(count=>{
   const {tracker,ui}=window.comboFixture,number=document.querySelector('#comboCount'),word=document.querySelector('.combo-word');
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,cx:r.x+r.width/2,cy:r.y+r.height/2};};
   const baseTime=count+1;
   for(let i=tracker.count+1;i<=count;i++)ui.onEvent(tracker.record(1,{id:i,outcome:'correct'}),baseTime);
   const stages=[];
   for(const t of [.0432,.1224,.4]){
    ui.render(baseTime+t);const matrix=new DOMMatrixReadOnly(getComputedStyle(number).transform);
    stages.push({number:rect(number),word:rect(word),sx:matrix.a,sy:matrix.d});
   }
   const settled=rect(number),staticWord=rect(word),tray=rect(document.querySelector('.tray-label')),next=rect(document.querySelector('#nextPanel'));
   return {count:number.textContent,settled,staticWord,tray,next,stages};
  },count);
  assert.equal(proof.count,String(count));
  assert(proof.stages[0].sx>1.2&&proof.stages[0].sy<.8);
  assert(proof.stages[1].sx<.9&&proof.stages[1].sy>1.25);
  assert.equal(proof.stages[2].sx,1);assert.equal(proof.stages[2].sy,1);
  for(const stage of proof.stages){
   assert(Math.abs(stage.number.cx-proof.settled.cx)<.5&&Math.abs(stage.number.cy-proof.settled.cy)<.5,'number bounce stays centered');
   assert.deepEqual(stage.word,proof.staticWord,'COMBO word remains fixed during numeric bounce');
   assert(stage.number.x+stage.number.w<=proof.next.x+.5&&stage.word.x+stage.word.w<=proof.next.x+.5,'combo never covers NEXT');
   const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
   assert(overlap(stage.word,proof.tray)<1,'COMBO word never covers tool-room header');
  }
  if(count===100){
   await compact.evaluate(()=>{const {ui}=window.comboFixture;ui.render(101.1224);});
   await compact.screenshot({path:'/tmp/castle-special-combo-100.png'});
  }
 }
 await compact.close();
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

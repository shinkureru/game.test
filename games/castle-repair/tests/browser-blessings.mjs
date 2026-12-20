import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
const base='http://127.0.0.1:8765/';
async function scenario(mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const action=locator=>mobile?locator.tap():locator.click();
 await page.goto(mobile?base:base+'games/castle-repair/',{waitUntil:'domcontentloaded'});
 if(mobile)await action(page.locator('[data-tab="2"]'));
 const game=mobile?page.frameLocator('#castleFrame'):page;
 const find=s=>game.locator(s);
 await find('#stageAction').waitFor({state:'visible'});
 await action(find('#stageAction'));
 await find('#stageModal').waitFor({state:'hidden'});
 const bounds=await find('#surface').boundingBox();assert(bounds);assert(Math.abs(bounds.width/bounds.height-408/860)<.01);
 await find('#scorePanel').waitFor({state:'visible',timeout:65000});
 if(await find('#skipTally').isVisible())await action(find('#skipTally'));
 await action(find('#stageAction'));
 await find('#blessingPanel').waitFor({state:'visible'});
 assert.equal(await find('#surface').getAttribute('data-running'),'false');
 assert.equal(await find('#clockValue').textContent(),'00:00');
 const names=await find('.blessing-choice .blessing-copy strong').allTextContents();
 assert.equal(names.length,3);assert.equal(new Set(names).size,3);
 const surface=await find('#surface').boundingBox();
 for(let i=0;i<3;i++){
  const card=await find('#blessingChoice'+i).boundingBox();assert(card);
  assert(card.x>=surface.x-.5&&card.y>=surface.y-.5&&card.x+card.width<=surface.x+surface.width+.5&&card.y+card.height<=surface.y+surface.height+.5,'choice inside portrait canvas');
  assert(card.height>=44*surface.height/860);
 }
 await find('#blessingChoice2').evaluate(el=>Promise.all([el,...el.parentElement.children,el.closest('#stageCard')].flatMap(node=>node.getAnimations()).map(animation=>animation.finished.catch(()=>{}))));
 for(let i=0;i<3;i++)assert.equal(await find('#blessingChoice'+i).evaluate(el=>getComputedStyle(el).opacity),'1');
 await page.screenshot({animations:'disabled',path:'/tmp/castle-blessing-'+(mobile?'mobile':'desktop')+'.png'});
 if(mobile){
  await action(page.locator('[data-tab="1"]'));
  await page.waitForTimeout(250);
  await action(page.locator('[data-tab="2"]'));
  await find('#blessingPanel').waitFor({state:'visible'});
  assert.deepEqual(await find('.blessing-choice .blessing-copy strong').allTextContents(),names);
 }
 await action(find('#blessingChoice1'));
 await find('#stageModal').waitFor({state:'hidden'});
 assert.equal(await find('#blessingCount').textContent(),'1/8');
 assert.equal(await find('#surface').getAttribute('data-running'),'true');
 assert.equal(await find('#cycleValue').textContent(),'輪 1 · 2/5');
 assert.equal(await find('#surface').getAttribute('data-blessing'),'false');
 // Genuine stage 3 transition, not a manually injected banner.
 await find('#scorePanel').waitFor({state:'visible',timeout:65000});
 if(await find('#skipTally').isVisible())await action(find('#skipTally'));
 await action(find('#stageAction'));
 await find('#blessingPanel').waitFor({state:'visible'});
 await action(find('#blessingChoice1'));
 await find('#stageModal').waitFor({state:'hidden'});
 assert.equal(await find('#cycleValue').textContent(),'輪 1 · 3/5');
 assert.equal(await find('#surface').getAttribute('data-running'),'true');
 await find('#eventEntrance').waitFor({state:'visible'});
 assert.equal(await find('#eventEntrance strong').textContent(),'王城巡禮');
 assert.equal(await find('#stageEventRule').textContent(),'特殊客人 16%');
 assert.match(await find('#eventEntrance small').textContent(),/8% → 16%/);
 assert.equal(await find('#eventEntrance').evaluate(n=>getComputedStyle(n).pointerEvents),'none');
 await page.screenshot({path:'/tmp/castle-journal-event-'+(mobile?'mobile':'desktop')+'.png'});
 await find('#eventEntrance').waitFor({state:'hidden',timeout:5000});
 assert.notEqual(await find('#clockValue').textContent(),'00:30');
 assert.deepEqual(errors,[]);
 await page.close();console.log(mobile?'Mobile emulation + parent tab passed':'Desktop landscape passed');
}
try{await Promise.all([scenario(true),scenario(false)]);}finally{await browser.close();}

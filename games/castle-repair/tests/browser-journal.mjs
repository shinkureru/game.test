import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 for(const viewport of [{width:320,height:568},{width:1280,height:720}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce',hasTouch:viewport.width===320});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/games/castle-repair/',{waitUntil:'networkidle'});
  await page.locator('#workshopEntry').click();
  const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  await page.locator('#workshopTabs [data-track="journal"]').click();
  const ids=[];
  for(const category of ['event','commission']){
   await page.locator('[data-journal-category="'+category+'"]').click();
   assert.equal(await page.locator('.journal-entry').count(),4);
   assert.equal(await page.locator('.journal-entry canvas').count(),4);
   assert.equal(await page.locator('.journal-tool').count(),category==='commission'?4:0);
   ids.push(...await page.locator('.journal-entry').evaluateAll(nodes=>nodes.map(n=>n.dataset.journal)));
   assert.equal(await page.locator('#workshopDefault').isVisible(),false);
   const surf=await page.locator('#surface').boundingBox();
   for(const selector of ['#stageCard','#workshopBack','.journal-list']){
    const b=await page.locator(selector).boundingBox();assert(b&&b.x>=surf.x-.5&&b.y>=surf.y-.5&&b.x+b.width<=surf.x+surf.width+.5&&b.y+b.height<=surf.y+surf.height+.5,selector+' within surface');
   }
   await page.screenshot({path:'/tmp/castle-journal-'+viewport.width+'-'+category+'.png'});
  }
  assert.equal(new Set(ids).size,8);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before);
  await page.locator('#workshopBack').click();
  assert.equal(await page.locator('#workshopPanel').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}

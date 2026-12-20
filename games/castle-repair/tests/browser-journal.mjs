import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 for(const viewport of [{width:320,height:568},{width:1280,height:720}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/games/castle-repair/',{waitUntil:'networkidle'});
  await page.locator('#workshopEntry').click();
  const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  await page.locator('#workshopTabs [data-track="journal"]').click();
  assert.equal(await page.locator('.journal-entry').count(),8);
  assert.equal(await page.locator('.journal-entry canvas').count(),8);
  assert.equal(await page.locator('#workshopDefault').isVisible(),false);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before);
  await page.screenshot({path:'/tmp/castle-journal-'+viewport.width+'.png'});
  await page.evaluate(async()=>{
   const {showEventEntrance}=await import('./event-entrance.js?v=0.17.3');
   showEventEntrance(document.querySelector('#eventEntrance'),3);
  });
  assert.equal(await page.locator('#eventEntrance strong').textContent(),'王城巡禮');
  assert.equal(await page.locator('#eventEntrance').evaluate(n=>getComputedStyle(n).pointerEvents),'none');
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}

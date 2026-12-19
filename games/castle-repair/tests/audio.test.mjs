import test from 'node:test';
import assert from 'node:assert/strict';
import {CastleAudio} from '../audio-system.js';
function setup(){
  let time=100;const clips=[],data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const makeAudio=src=>{const clip={src,paused:true,ended:false,currentTime:0,plays:0,pause(){this.paused=true},play(){this.paused=false;this.plays++;return Promise.resolve()}};clips.push(clip);return clip;};
  const audio=new CastleAudio({makeAudio,storage,now:()=>time});
  return {audio,clips,storage,advance:()=>time+=100,plays:key=>clips.filter(c=>c.src.endsWith('/'+key)).reduce((n,c)=>n+c.plays,0)};
}
test('music needs visible running stage and user unlock; visibility pauses/resumes without rewinding',()=>{
  const {audio,plays}=setup();audio.setState(true,true);assert.equal(plays('battle.mp3'),0);audio.unlock();assert.equal(plays('battle.mp3'),1);
  audio.bgm.currentTime=9;audio.setState(false,true);assert(audio.bgm.paused);assert.equal(audio.bgm.currentTime,9);audio.setState(true,true);assert.equal(plays('battle.mp3'),2);
  audio.setState(true,false);assert(audio.bgm.paused);
});
test('music and effects switches are independent and persist',()=>{
  const {audio,storage,clips}=setup();audio.setState(true,true);audio.unlock();audio.toggle('music');assert(audio.bgm.paused);assert(audio.play('hammer'));
  audio.toggle('effects');assert(!audio.play('hammer'));assert(clips.every(c=>c.paused));
  const other=new CastleAudio({storage,makeAudio:()=>({paused:true,pause(){}})});assert(!other.music);assert(!other.effects);
});
test('four material hits, completion, failure, and tier events map to distinct files',()=>{
  const {audio,plays}=setup();audio.setState(true,true);audio.unlock();
  for(const type of ['hammer','needle','awl','mallet']){audio.repair({type,outcome:'correct'},{kind:'hit'});assert.equal(plays(type+'.ogg'),1);}
  audio.repair({type:'hammer',outcome:'complete'},{kind:'tier-up',milestone:30});assert.equal(plays('complete.ogg'),1);assert.equal(plays('tier30.ogg'),1);
  for(const milestone of [50,100]){audio.repair({type:'hammer',outcome:'correct'},{kind:'tier-up',milestone});assert.equal(plays('tier'+milestone+'.ogg'),1);}
  audio.repair({outcome:'wrong'},{kind:'break'});assert.equal(plays('error.ogg'),1);
});
test('no hidden effects, bounded overlapping voices, and one countdown cue per second',()=>{
  const {audio,clips,plays,advance}=setup();audio.unlock();assert(!audio.play('drop'));audio.setState(true,true);
  assert(audio.play('drop'));assert(!audio.play('drop'));advance();assert(audio.play('drop'));advance();assert(!audio.play('drop'));
  audio.urgency(4.9);advance();audio.urgency(4.1);assert.equal(plays('tick.ogg'),1);audio.urgency(3.9);assert.equal(plays('tick.ogg'),2);
  audio.setState(false,true);assert(clips.every(c=>c.paused));assert(!audio.play('drop'));
});

test('wall contact uses additional pitched licensed sample; missed throws do not play impact',()=>{
 const {audio,plays,clips,advance}=setup();audio.setState(true,true);audio.unlock();
 audio.repair({kind:'hit',type:'hammer',outcome:'correct'},{kind:'hit'});assert.equal(plays('impact.ogg'),1);assert.equal(plays('hammer.ogg'),1);
 const first=clips.find(c=>c.src.endsWith('/impact.ogg')&&c.plays);assert.equal(first.playbackRate,.82);
 advance();audio.repair({kind:'miss',type:'hammer',outcome:'miss'},{kind:'break'});assert.equal(plays('impact.ogg'),1);assert.equal(plays('error.ogg'),1);
 advance();audio.repair({kind:'hit',type:'awl',outcome:'wrong'},{kind:'break'});assert.equal(plays('impact.ogg'),2);assert.equal(plays('awl.ogg'),0);
});
test('tier milestone briefly ducks music, then recovers; next stage resets volume',()=>{
 const {audio,advance}=setup();audio.setState(true,true);audio.unlock();
 const before=audio.bgm.volume;audio.repair({type:'needle',outcome:'correct'},{kind:'tier-up',milestone:100});
 assert(audio.bgm.volume<before);
 for(let i=0;i<16;i++){advance();audio.urgency(12);}
 assert.equal(audio.bgm.volume,before);
 advance();audio.repair({type:'hammer',outcome:'complete'},{kind:'tier-up',milestone:50});assert(audio.bgm.volume<before);
 audio.stageStart();assert.equal(audio.bgm.volume,before);
});

test('result music is isolated from battle and respects visibility and music preference',()=>{
 const {audio,clips,plays}=setup();audio.setState(true,true);audio.unlock();
 audio.setState(true,false,true);assert(audio.bgm.paused);assert.equal(plays('town.mp3'),1);assert(!audio.resultMusic.paused);
 audio.resultMusic.currentTime=4;audio.setState(false,false,true);assert(audio.resultMusic.paused);
 audio.setState(true,false,true);assert.equal(audio.resultMusic.currentTime,4);
 audio.toggle('music');assert(clips.every(c=>c.paused));audio.stageStart();assert.equal(audio.resultMusic.currentTime,0);
});
test('manifest local fallbacks are present, mapped and do not claim unavailable assets',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const {AUDIO_PATHS}=await import('../audio-catalog.js');
 const data=JSON.parse(await readFile(new URL('../audio/manifest.json',import.meta.url)));
 for(const [cue,item] of Object.entries(data.events)){
  assert.equal(AUDIO_PATHS[cue],'./'+item.fallback);assert.equal(item.selectedFile,null);
  await access(new URL('../'+item.fallback,import.meta.url));
 }
});
test('result reveal cue precedes music, cancelled on next stage or paused when hidden',()=>{
 let timer=null,time=100;const clips=[];
 const makeAudio=src=>{const clip={src,paused:true,ended:false,currentTime:0,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true}};clips.push(clip);return clip;};
 const audio=new CastleAudio({makeAudio,now:()=>time,schedule:fn=>{timer=fn;return 1},unschedule:()=>{timer=null}});
 audio.setState(true,true);audio.unlock();audio.beginResults(true);
 assert(audio.bgm.paused&&audio.resultMusic.paused);assert(clips.some(c=>c.src.endsWith('/end.ogg')&&!c.paused));
 audio.setState(false,false,true);const fire=timer;timer=null;fire();assert(audio.resultMusic.paused);
 audio.setState(true,false,true);assert(!audio.resultMusic.paused);
 time+=200;audio.beginResults(true);assert(timer);audio.stageStart();assert.equal(timer,null);assert(audio.resultMusic.paused);
});

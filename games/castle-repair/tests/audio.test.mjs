import test from 'node:test';
import assert from 'node:assert/strict';
import {CastleAudio,RESULT_REVEAL_DELAY_MS} from '../audio-system.js';
import {AUDIO_PATHS,AUDIO_FALLBACKS,AUDIO_DURATION_MS} from '../audio-catalog.js';
import {createHash} from 'node:crypto';
function setup(){
  let time=100;const clips=[],data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const makeAudio=src=>{const clip={src,paused:true,ended:false,currentTime:0,plays:0,pause(){this.paused=true},play(){this.paused=false;this.plays++;return Promise.resolve()}};clips.push(clip);return clip;};
  const audio=new CastleAudio({makeAudio,storage,now:()=>time});
  return {audio,clips,storage,advance:()=>time+=100,plays:key=>clips.filter(c=>c.src.endsWith('/'+key)).reduce((n,c)=>n+c.plays,0)};
}
test('music needs visible running stage and user unlock; visibility pauses/resumes without rewinding',()=>{
  const {audio,plays}=setup();audio.setState(true,true);assert.equal(plays('music.mp3'),0);audio.unlock();assert.equal(plays('music.mp3'),1);
  audio.bgm.currentTime=9;audio.setState(false,true);assert(audio.bgm.paused);assert.equal(audio.bgm.currentTime,9);audio.setState(true,true);assert.equal(plays('music.mp3'),2);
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
  audio.repair({type:'hammer',outcome:'complete'},{kind:'tier-up',milestone:30});assert.equal(plays('complete.mp3'),1);assert.equal(plays('tier30.ogg'),1);
  for(const milestone of [50,100]){audio.repair({type:'hammer',outcome:'correct'},{kind:'tier-up',milestone});assert.equal(plays('tier'+milestone+'.ogg'),1);}
  audio.repair({outcome:'wrong'},{kind:'break'});assert.equal(plays('error.ogg'),1);
});
test('no hidden effects, bounded overlapping voices, and one countdown cue per second',()=>{
  const {audio,clips,plays,advance}=setup();audio.unlock();assert(!audio.play('drop'));audio.setState(true,true);
  assert(audio.play('drop'));assert(!audio.play('drop'));advance();assert(audio.play('drop'));advance();assert(!audio.play('drop'));
  audio.urgency(4.9);advance();audio.urgency(4.1);assert.equal(plays('tick.mp3'),1);audio.urgency(3.9);assert.equal(plays('tick.mp3'),2);
  audio.setState(false,true);assert(clips.every(c=>c.paused));assert(!audio.play('drop'));
});

test('wall contact uses additional pitched licensed sample; missed throws do not play impact',()=>{
 const {audio,plays,clips,advance}=setup();audio.setState(true,true);audio.unlock();
 audio.repair({kind:'hit',type:'hammer',outcome:'correct'},{kind:'hit'});assert.equal(plays('impact.wav'),1);assert.equal(plays('hammer.ogg'),1);
 const first=clips.find(c=>c.src.endsWith('/impact.wav')&&c.plays);assert.equal(first.playbackRate,.92);
 advance();audio.repair({kind:'miss',type:'hammer',outcome:'miss'},{kind:'break'});assert.equal(plays('impact.wav'),1);assert.equal(plays('error.ogg'),1);
 advance();audio.repair({kind:'hit',type:'awl',outcome:'wrong'},{kind:'break'});assert.equal(plays('impact.wav'),2);assert.equal(plays('awl.ogg'),0);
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
 audio.setState(true,false,true);assert(audio.bgm.paused);assert.equal(plays('results.mp3'),1);assert(!audio.resultMusic.paused);
 audio.resultMusic.currentTime=4;audio.setState(false,false,true);assert(audio.resultMusic.paused);
 audio.setState(true,false,true);assert.equal(audio.resultMusic.currentTime,4);
 audio.toggle('music');assert(clips.every(c=>c.paused));audio.stageStart();assert.equal(audio.resultMusic.currentTime,0);
});
test('manifest selects only verified vendored bytes and retains all fallbacks',async()=>{
 const {readFile,access}=await import('node:fs/promises');
 const data=JSON.parse(await readFile(new URL('../audio/manifest.json',import.meta.url)));
 for(const [cue,item] of Object.entries(data.events)){
  assert.equal(AUDIO_FALLBACKS[cue],'./'+item.fallback);
  await access(new URL('../'+item.fallback,import.meta.url));
  assert.equal(AUDIO_PATHS[cue],'./'+(item.selectedFile??item.fallback));
  if(item.selectedFile){
   assert.equal(item.status,'active-verified-license');assert.equal(item.license,'CC0-1.0');
   const bytes=await readFile(new URL('../'+item.selectedFile,import.meta.url));
   assert.equal(bytes.length,item.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
   assert.equal(AUDIO_DURATION_MS[cue],Math.round(item.duration*1000));
  }else assert.match(item.status,/^blocked-/);
 }
 assert.equal(data.events.music.title,'Fun Little Happy Song');
 assert.equal(Object.values(data.events).filter(i=>i.selectedFile).length,11);
 assert.equal(data.events.end.selectedFile,null);assert.equal(data.events.grade.selectedFile,null);
 assert.equal(RESULT_REVEAL_DELAY_MS,AUDIO_DURATION_MS.end+50);
});
test('result reveal cue precedes music, cancelled on next stage or paused when hidden',()=>{
 let timer=null,time=100;const clips=[];
 const makeAudio=src=>{const clip={src,paused:true,ended:false,currentTime:0,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true}};clips.push(clip);return clip;};
 const audio=new CastleAudio({makeAudio,now:()=>time,schedule:(fn,ms)=>{assert.equal(ms,RESULT_REVEAL_DELAY_MS);timer=fn;return 1},unschedule:()=>{timer=null}});
 audio.setState(true,true);audio.unlock();audio.beginResults(true);
 assert(audio.bgm.paused&&audio.resultMusic.paused);assert(clips.some(c=>c.src.endsWith('/end.ogg')&&!c.paused));
 const fire=timer;audio.setState(false,false,true);assert.equal(timer,null);fire();assert(audio.resultMusic.paused);
 audio.setState(true,false,true);assert(!audio.resultMusic.paused);
 time+=200;audio.beginResults(true);assert(timer);audio.stageStart();assert.equal(timer,null);assert(audio.resultMusic.paused);
});

test('completion uses selected reward instead of material layer and cannot shorten a longer FEVER duck',()=>{
 const {audio,plays,advance}=setup();audio.setState(true,true);audio.unlock();
 audio.play('fever');const until=audio.duckUntil;advance();
 audio.repair({kind:'hit',type:'hammer',outcome:'complete'},null);
 assert.equal(plays('complete.mp3'),1);assert.equal(plays('impact.wav'),1);assert.equal(plays('hammer.ogg'),0);
 assert.equal(audio.duckUntil,until);
 audio.setState(false,true);assert.equal(audio.duckUntil,0);assert.equal(audio.bgm.volume,.30);
});
test('disabling effects during reveal releases result music, obsolete callback cannot reopen next stage',()=>{
 let timer=null;const audio=new CastleAudio({makeAudio:src=>({src,paused:true,ended:false,currentTime:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}}),schedule:fn=>{timer=fn;return 1},unschedule:()=>{}});
 audio.setState(true,true);audio.unlock();audio.beginResults(true);const obsolete=timer;
 assert(audio.resultMusic.paused);audio.toggle('effects');assert(!audio.resultMusic.paused);
 audio.stageStart();audio.setState(true,true);obsolete();assert(audio.resultMusic.paused);assert(!audio.bgm.paused);
});
test('selected media load failure uses only its local licensed fallback once',()=>{
 const listeners=new Map();
 const audio=new CastleAudio({makeAudio:src=>({src,paused:true,ended:false,currentTime:0,plays:0,loads:0,play(){this.paused=false;this.plays++;return Promise.resolve()},pause(){this.paused=true},load(){this.loads++;this.paused=true},addEventListener(name,fn){listeners.set(this,fn)}})});
 audio.setState(true,true);audio.unlock();const el=audio.bgm;assert.equal(el.src,AUDIO_PATHS.music);
 listeners.get(el)();assert.equal(el.src,AUDIO_FALLBACKS.music);assert.equal(el.loads,1);assert.equal(el.plays,2);
 listeners.get(el)();assert.equal(el.loads,1);
});


test('closing-rush countdown uses shorter sample playback only for accelerated ticks',()=>{
 const {audio,clips,advance}=setup();audio.setState(true,true);audio.unlock();
 audio.urgency(4.9);const first=clips.find(c=>c.src.endsWith('/tick.mp3')&&c.plays);assert.equal(first.playbackRate,1);
 advance();audio.urgency(3.9,1.75);const fast=clips.filter(c=>c.src.endsWith('/tick.mp3')).find(c=>c!==first&&c.plays);
 assert.equal(fast.playbackRate,1.85);assert(AUDIO_DURATION_MS.tick/fast.playbackRate<=1000/1.75);
 audio.stageStart();audio.urgency(4.9);assert.equal(first.playbackRate,1);
});

test('native reveal waits for actual end, detaches obsolete listeners and stops failed or timed-out media',()=>{
 let time=100,timer=null;const clips=[];
 const makeAudio=src=>{
  const listeners=new Map();
  const el={src,paused:true,ended:false,currentTime:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},
   addEventListener(kind,fn){if(!listeners.has(kind))listeners.set(kind,new Set());listeners.get(kind).add(fn)},
   removeEventListener(kind,fn){listeners.get(kind)?.delete(fn)},
   emit(kind){for(const fn of [...(listeners.get(kind)??[])])fn()},
   count(kind){return listeners.get(kind)?.size??0}};
  clips.push(el);return el;
 };
 const audio=new CastleAudio({makeAudio,now:()=>time,schedule:(fn,ms)=>{assert(ms>=5000);timer=fn;return 1},unschedule:()=>{timer=null}});
 audio.setState(true,true);audio.unlock();audio.beginResults(true);
 const end=clips.find(c=>c.src.endsWith('/end.ogg')&&!c.paused),obsolete=timer;
 assert(end);assert.equal(end.count('ended'),1);assert(audio.resultMusic.paused);
 time+=RESULT_REVEAL_DELAY_MS+100;assert(audio.resultMusic.paused,'decode delay must not release music');
 end.paused=true;end.ended=true;end.emit('ended');
 assert(!audio.resultMusic.paused);assert.equal(end.count('ended'),0);assert.equal(timer,null);
 audio.stageStart();audio.setState(true,true);obsolete();assert(audio.resultMusic.paused);
 time+=200;audio.beginResults(true);const failed=clips.find(c=>c.src.endsWith('/end.ogg')&&!c.paused);failed.emit('error');
 assert(failed.paused);assert(!audio.resultMusic.paused);assert.equal(failed.count('ended'),0);
 audio.stageStart();audio.setState(true,true);time+=200;audio.beginResults(true);
 const stalled=clips.find(c=>c.src.endsWith('/end.ogg')&&!c.paused);timer();
 assert(stalled.paused);assert(!audio.resultMusic.paused);assert.equal(stalled.count('ended'),0);
});

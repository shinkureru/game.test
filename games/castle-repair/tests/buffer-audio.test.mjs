import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferAudio} from '../buffer-audio.js';
function setup(){let loads=0,starts=0;const context={state:'running',destination:{},decodeAudioData:async b=>b,createGain:()=>({gain:{},connect(){},disconnect(){}}),createBufferSource:()=>({playbackRate:{},connect(){},disconnect(){},start(){starts++},stop(){}})};const engine=new BufferAudio({context,maxVoices:2,fetcher:async()=>{loads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}});return {engine,counts:()=>[loads,starts]};}
test('shared decode and bounded voices',async()=>{const {engine,counts}=setup();const a=engine.clip('a'),b=engine.clip('a'),c=engine.clip('a');await Promise.all([a.play(),b.play(),c.play()]);assert.deepEqual(counts(),[1,2]);assert(c.paused);a.pause();b.pause();assert.equal(engine.active.size,0);});
test('pause invalidates pending decode',async()=>{const {engine,counts}=setup();const a=engine.clip('a');const pending=a.play();a.pause();await pending;assert.deepEqual(counts(),[1,0]);assert(a.paused);});

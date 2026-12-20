import {BufferAudio} from './buffer-audio.js?v=0.20.6-r3';
// Local prerecorded assets only; manifest and hashes in audio/manifest.json.
import {AUDIO_PATHS,AUDIO_FALLBACKS,AUDIO_DURATION_MS} from "./audio-catalog.js?v=0.19.0";
const SFX=Object.freeze({
  pickup:[.38,1],throw:[.38,1],hammer:[.43,1],needle:[.36,1],awl:[.36,1],mallet:[.4,1],
  impact:[.49,1],drop:[.28,1],footstep:[.12,1],error:[.42,.92],complete:[.78,1],
  ui:[.34,1],grade:[.72,1],abandon:[.55,1],special:[.58,1],fever:[.76,1],row:[.16,1],tier30:[.65,1],tier50:[.74,1],tier100:[.84,1],end:[.55,1],tick:[.32,1]
});
const BGM_VOLUME=.30,DUCK_VOLUME=.15,RESULT_VOLUME=.25;
const IMPACT_RATES=Object.freeze({hammer:.92,needle:1.12,awl:1.06,mallet:.96});
const DUCK_MS=Object.freeze({complete:300,special:1000,fever:1250,tier30:520,tier50:1050,tier100:1400});
export const RESULT_REVEAL_DELAY_MS=(AUDIO_DURATION_MS.end??1758)+50;
const key='castle-repair.audio.v1';
const safe=fn=>{try{return fn();}catch{return undefined;}};
const start=el=>{try{Promise.resolve(el.play()).catch(()=>{});}catch{}};
const stop=el=>{safe(()=>el.pause());safe(()=>{el.currentTime=0;});};
export class CastleAudio {
  constructor({makeAudio,storage,now=()=>performance.now(),schedule=(fn,ms)=>setTimeout(fn,ms),unschedule=id=>clearTimeout(id)}={}){
    const Context=globalThis.AudioContext??globalThis.webkitAudioContext;
    this.bufferAudio=!makeAudio&&Context?safe(()=>new BufferAudio({context:new Context()})):null;
    makeAudio??=src=>new Audio(src);
    this.storage=storage??safe(()=>globalThis.localStorage);this.now=now;this.schedule=schedule;this.unschedule=unschedule;this.resultReady=true;this.resultTimer=null;this.resultCleanup=null;this.resultGeneration=0;
    const prefs=safe(()=>JSON.parse(this.storage?.getItem(key)||'{}'))||{};
    this.music=prefs.music!==false;this.effects=prefs.effects!==false;
    this.unlocked=false;this.visible=false;this.running=false;this.results=false;this.last=new Map();this.pool=new Map();this.clock=new Set();this.duckUntil=0;
    const create=(cue,defaultPath)=>{
      const path=AUDIO_PATHS[cue]??defaultPath,fallback=AUDIO_FALLBACKS[cue];
      const el=this.bufferAudio&&cue!=='music'&&cue!=='results'?this.bufferAudio.clip(path):makeAudio(path);
      // A failed selected resource may use its approved local fallback once.
      // Autoplay rejection is not a load error; subsequent gestures retry normally.
      if(fallback&&path!==fallback&&el.addEventListener){
        let reverted=false;
        el.addEventListener('error',()=>{
          if(reverted)return;reverted=true;
          el.src=fallback;
          safe(()=>el.load());
          if(cue==='music'||cue==='results')this.syncMusic();
        });
      }
      return el;
    };
    this.bgm=create('music');this.bgm.preload='metadata';this.bgm.loop=true;this.bgm.volume=BGM_VOLUME;
    this.resultMusic=create('results');this.resultMusic.preload='metadata';this.resultMusic.loop=false;this.resultMusic.volume=RESULT_VOLUME;
    for(const [cue,[volume,rate]] of Object.entries(SFX)){
      this.pool.set(cue,Array.from({length:2},()=>{
        const el=create(cue,cue==='row'?'./audio/tick.ogg':'./audio/rush/'+cue+'.ogg');el.preload=this.bufferAudio?'none':'metadata';el.volume=volume;el.playbackRate=rate;return el;
      }));
    }
  }
  unlock(){this.unlocked=true;if(this.effects&&this.bufferAudio){this.bufferAudio.unlock();if(!this.warmed){this.warmed=true;for(const cue of ['pickup','throw','impact','complete','end','ui'])this.bufferAudio.warm(this.pool.get(cue)[0].src);}}this.syncMusic();}
  syncMusic(){
    if(this.unlocked&&this.visible&&this.running&&!this.results&&this.music){if(this.bgm.paused)start(this.bgm);}
    else safe(()=>this.bgm.pause());
    if(this.unlocked&&this.visible&&this.results&&this.resultReady&&this.music){if(this.resultMusic.paused&&!this.resultMusic.ended)start(this.resultMusic);}
    else safe(()=>this.resultMusic.pause());
  }
  resetDuck(){this.duckUntil=0;if(this.bgm.volume!==BGM_VOLUME)this.bgm.volume=BGM_VOLUME;}
  setState(visible,running,results=false){
    this.visible=!!visible;this.running=!!running;this.results=!!results;
    if(!visible){
      this.stopEffects();this.resetDuck();
      if(this.results&&!this.resultReady){this.cancelReveal();this.resultReady=true;}
    }
    this.syncMusic();
  }
  stopEffects(except=null){for(const [cue,pool] of this.pool)if(cue!==except)for(const el of pool)stop(el);}
  cancelReveal(){
    this.resultGeneration++;
    if(this.resultCleanup){this.resultCleanup();this.resultCleanup=null;}
    if(this.resultTimer!==null){this.unschedule(this.resultTimer);this.resultTimer=null;}
  }
  toggle(channel){
    if(channel!=='music'&&channel!=='effects')return;
    this[channel]=!this[channel];safe(()=>this.storage?.setItem(key,JSON.stringify({music:this.music,effects:this.effects})));
    if(!this.effects){
      this.stopEffects();this.resetDuck();
      if(this.results&&!this.resultReady){this.cancelReveal();this.resultReady=true;}
    }
    this.syncMusic();
  }
  beginResults(visible){
    this.cancelReveal();this.stopEffects();this.resetDuck();stop(this.resultMusic);
    this.resultReady=false;this.setState(visible,false,true);
    const generation=this.resultGeneration;
    const active=()=>generation===this.resultGeneration&&this.results;
    const finish=()=>{
      if(!active())return;
      this.cancelReveal();this.resultReady=true;this.syncMusic();
    };
    // Observe the selected element before requesting playback. Decode/autoplay
    // latency is not part of the audible reveal. If media cannot end normally,
    // a bounded watchdog stops it before releasing the results music.
    const played=this.play('end',1,el=>{
      const abort=()=>{if(active()){stop(el);finish();}};
      if(typeof el.addEventListener==='function'&&typeof el.removeEventListener==='function'){
        el.addEventListener('ended',finish);
        el.addEventListener('error',abort);
        this.resultCleanup=()=>{el.removeEventListener('ended',finish);el.removeEventListener('error',abort);};
        this.resultTimer=this.schedule(abort,Math.max(5000,RESULT_REVEAL_DELAY_MS+2500));
      }else this.resultTimer=this.schedule(abort,RESULT_REVEAL_DELAY_MS);
    });
    if(!played)finish();
  }
  stageStart(){this.cancelReveal();this.resultReady=true;stop(this.resultMusic);this.results=false;this.clock.clear();this.last.clear();this.resetDuck();this.stopEffects('ui');this.syncMusic();}
  play(cue,rateScale=1,onSelected){
    if(!this.unlocked||!this.visible||!this.effects||!this.pool.has(cue))return false;
    const now=this.now();if(now-(this.last.get(cue)??-Infinity)<65)return false;
    const pool=this.pool.get(cue),el=pool.find(a=>a.paused||a.ended);
    if(!el)return false;
    this.last.set(cue,now);safe(()=>{el.currentTime=0;el.playbackRate=SFX[cue][1]*Math.max(.75,Math.min(cue==='tick'?1.85:1.3,rateScale));});onSelected?.(el);start(el);
    if(this.running&&!this.results&&DUCK_MS[cue]){
      this.duckUntil=Math.max(this.duckUntil,now+DUCK_MS[cue]);if(this.bgm.volume!==DUCK_VOLUME)this.bgm.volume=DUCK_VOLUME;
    }
    return true;
  }
  repair(event,combo){
    // Contact uses the selected cue. On a finishing hit, the short completion
    // jingle replaces the material layer so the reward remains audible.
    if(event.kind==='hit')this.play('impact',event.outcome==='wrong'||event.outcome==='unavailable'?.86:IMPACT_RATES[event.type]??1);
    if(event.outcome==='complete')this.play('complete');
    else if(event.outcome==='correct')this.play(event.type);
    else this.play('error');
    if(combo?.kind==='tier-up'&&[30,50,100].includes(combo.milestone))this.play('tier'+combo.milestone);
  }
  visitor(event){
    if(event.kind==='arrived')this.play(event.special?'special':'footstep');
    if(event.kind==='abandoned')this.play('abandon');
    if(event.kind==='landed')this.play('drop');
    if(event.kind==='collected'&&!event.abandoned)this.play('pickup');
  }
  urgency(remaining,clockRate=1){
    if(this.duckUntil){const left=this.duckUntil-this.now();if(left<=0)this.resetDuck();else {const target=DUCK_VOLUME+(BGM_VOLUME-DUCK_VOLUME)*Math.max(0,Math.min(1,1-left/300));if(Math.abs(this.bgm.volume-target)>=.01)this.bgm.volume=target;}}
    const seconds=Math.ceil(remaining);
    if(this.running&&!this.results&&seconds>=1&&seconds<=5&&!this.clock.has(seconds)){this.clock.add(seconds);this.play('tick',clockRate>1?Math.min(1.85,clockRate*1.06):1);}
  }
}

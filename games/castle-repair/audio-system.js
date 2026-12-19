// Only prerecorded, vendored assets (see AUDIO_CREDITS.md).
import {AUDIO_PATHS} from "./audio-catalog.js?v=0.12.1";
const SFX=Object.freeze({
  pickup:[.28,1],throw:[.35,1],hammer:[.58,1],needle:[.45,1],awl:[.45,1],mallet:[.52,1],
  impact:[.36,1],drop:[.32,1],footstep:[.13,1],error:[.42,.92],complete:[.51,1],
  ui:[.32,1],grade:[.8,1],abandon:[.55,1],special:[.65,1],fever:[.74,1],row:[.18,1],tier30:[.65,1],tier50:[.74,1],tier100:[.84,1],end:[.55,1],tick:[.25,1]
});
const BGM_VOLUME=.22,DUCK_VOLUME=.11;
const IMPACT_RATES=Object.freeze({hammer:.82,needle:1.18,awl:1.08,mallet:.94});
const key='castle-repair.audio.v1';
const safe=fn=>{try{return fn();}catch{return undefined;}};
const start=el=>{try{Promise.resolve(el.play()).catch(()=>{});}catch{}};
const stop=el=>{safe(()=>el.pause());safe(()=>{el.currentTime=0;});};
export class CastleAudio {
  constructor({makeAudio=src=>new Audio(src),storage,now=()=>performance.now(),schedule=(fn,ms)=>setTimeout(fn,ms),unschedule=id=>clearTimeout(id)}={}){
    this.storage=storage??safe(()=>globalThis.localStorage);this.now=now;this.schedule=schedule;this.unschedule=unschedule;this.resultReady=true;this.resultTimer=null;
    const prefs=safe(()=>JSON.parse(this.storage?.getItem(key)||'{}'))||{};
    this.music=prefs.music!==false;this.effects=prefs.effects!==false;
    this.unlocked=false;this.visible=false;this.running=false;this.results=false;this.last=new Map();this.pool=new Map();this.clock=new Set();this.duckUntil=0;
    this.bgm=makeAudio(AUDIO_PATHS.music);this.bgm.preload='none';this.bgm.loop=true;this.bgm.volume=BGM_VOLUME;
    this.resultMusic=makeAudio(AUDIO_PATHS.results);this.resultMusic.preload='none';this.resultMusic.loop=false;this.resultMusic.volume=.18;
    for(const [cue,[volume,rate]] of Object.entries(SFX)){
      this.pool.set(cue,Array.from({length:2},()=>{
        const el=makeAudio(AUDIO_PATHS[cue]??(cue==='row'?'./audio/tick.ogg':'./audio/rush/'+cue+'.ogg'));el.preload='auto';el.volume=volume;el.playbackRate=rate;return el;
      }));
    }
  }
  unlock(){this.unlocked=true;this.syncMusic();}
  syncMusic(){
    if(this.unlocked&&this.visible&&this.running&&this.music){if(this.bgm.paused)start(this.bgm);}
    else safe(()=>this.bgm.pause());
    if(this.unlocked&&this.visible&&this.results&&this.resultReady&&this.music){if(this.resultMusic.paused&&!this.resultMusic.ended)start(this.resultMusic);}
    else safe(()=>this.resultMusic.pause());
  }
  setState(visible,running,results=false){
    this.visible=!!visible;this.running=!!running;this.results=!!results;
    if(!visible)this.stopEffects();
    this.syncMusic();
  }
  stopEffects(){for(const pool of this.pool.values())for(const el of pool)stop(el);}
  toggle(channel){
    if(channel!=='music'&&channel!=='effects')return;
    this[channel]=!this[channel];safe(()=>this.storage?.setItem(key,JSON.stringify({music:this.music,effects:this.effects})));
    if(!this.effects)this.stopEffects();this.syncMusic();
  }
  beginResults(visible){
    if(this.resultTimer!==null)this.unschedule(this.resultTimer);
    this.resultReady=false;this.setState(visible,false,true);
    const played=this.play('end');
    if(!played){this.resultReady=true;this.syncMusic();return;}
    // Let the board reveal cue finish before the result track starts. Guard the
    // delayed callback from a subsequent stage; visibility/music still apply.
    this.resultTimer=this.schedule(()=>{this.resultTimer=null;this.resultReady=true;this.syncMusic();},1800);
  }
  stageStart(){if(this.resultTimer!==null){this.unschedule(this.resultTimer);this.resultTimer=null;}this.resultReady=true;stop(this.resultMusic);this.results=false;this.clock.clear();this.last.clear();this.duckUntil=0;this.bgm.volume=BGM_VOLUME;this.stopEffects();this.play('ui');}
  play(cue,rateScale=1){
    if(!this.unlocked||!this.visible||!this.effects||!this.pool.has(cue))return false;
    const now=this.now();if(now-(this.last.get(cue)??-Infinity)<65)return false;
    const pool=this.pool.get(cue),el=pool.find(a=>a.paused||a.ended);
    if(!el)return false;
    this.last.set(cue,now);safe(()=>{el.currentTime=0;el.playbackRate=SFX[cue][1]*Math.max(.75,Math.min(1.3,rateScale));});start(el);return true;
  }
  repair(event,combo){
    // Wall contact is audible even on wrong-room hits, but a miss never
    // produces the positive contact sound. Layer only two short cues per hit.
    if(event.kind==='hit')this.play('impact',event.outcome==='wrong'||event.outcome==='unavailable'?.78:IMPACT_RATES[event.type]??1);
    if(event.outcome==='correct'||event.outcome==='complete'){
      this.play(event.type);
      if(event.outcome==='complete')this.play('complete');
    }else this.play('error');
    if(combo?.kind==='tier-up'&&[30,50,100].includes(combo.milestone)){
      if(this.play('tier'+combo.milestone)){
        this.duckUntil=this.now()+({30:520,50:1050,100:1400}[combo.milestone]);
        this.bgm.volume=DUCK_VOLUME;
      }
    }
  }
  visitor(event){
    if(event.kind==='arrived')this.play(event.special?'special':'footstep');
    if(event.kind==='abandoned')this.play('abandon');
    if(event.kind==='landed')this.play('drop');
    if(event.kind==='collected'&&!event.abandoned)this.play('pickup');
  }
  urgency(remaining){
    if(this.duckUntil){const left=this.duckUntil-this.now();this.bgm.volume=DUCK_VOLUME+(BGM_VOLUME-DUCK_VOLUME)*Math.max(0,Math.min(1,1-left/300));if(left<=0)this.duckUntil=0;}
    const seconds=Math.ceil(remaining);
    if(seconds>=1&&seconds<=5&&!this.clock.has(seconds)){this.clock.add(seconds);this.play('tick');}
  }
}

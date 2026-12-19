// Only prerecorded, vendored CC0 files (see AUDIO_CREDITS.md).
const SFX=Object.freeze({
  pickup:[.32,1],throw:[.36,1],hammer:[.56,1],needle:[.38,1],awl:[.40,1],mallet:[.52,1],
  drop:[.36,1],footstep:[.16,1],error:[.46,.78],complete:[.54,1],
  tier30:[.60,1],tier50:[.74,1],tier100:[.90,1],end:[.60,1],tick:[.25,1]
});
const key='castle-repair.audio.v1';
const safe=fn=>{try{return fn();}catch{return undefined;}};
const start=el=>{try{Promise.resolve(el.play()).catch(()=>{});}catch{}};
const stop=el=>{safe(()=>el.pause());safe(()=>{el.currentTime=0;});};
export class CastleAudio {
  constructor({makeAudio=src=>new Audio(src),storage,now=()=>performance.now()}={}){
    this.storage=storage??safe(()=>globalThis.localStorage);this.now=now;
    const prefs=safe(()=>JSON.parse(this.storage?.getItem(key)||'{}'))||{};
    this.music=prefs.music!==false;this.effects=prefs.effects!==false;
    this.unlocked=false;this.visible=false;this.running=false;this.last=new Map();this.pool=new Map();this.clock=new Set();
    this.bgm=makeAudio('./audio/town.mp3');this.bgm.preload='none';this.bgm.loop=true;this.bgm.volume=.23;
    for(const [cue,[volume,rate]] of Object.entries(SFX)){
      this.pool.set(cue,Array.from({length:2},()=>{
        const el=makeAudio('./audio/'+cue+'.ogg');el.preload='auto';el.volume=volume;el.playbackRate=rate;return el;
      }));
    }
  }
  unlock(){this.unlocked=true;this.syncMusic();}
  syncMusic(){
    if(this.unlocked&&this.visible&&this.running&&this.music){if(this.bgm.paused)start(this.bgm);}
    else safe(()=>this.bgm.pause());
  }
  setState(visible,running){
    this.visible=!!visible;this.running=!!running;
    if(!visible)this.stopEffects();
    this.syncMusic();
  }
  stopEffects(){for(const pool of this.pool.values())for(const el of pool)stop(el);}
  toggle(channel){
    if(channel!=='music'&&channel!=='effects')return;
    this[channel]=!this[channel];safe(()=>this.storage?.setItem(key,JSON.stringify({music:this.music,effects:this.effects})));
    if(!this.effects)this.stopEffects();this.syncMusic();
  }
  stageStart(){this.clock.clear();this.last.clear();this.stopEffects();this.play('pickup');}
  play(cue){
    if(!this.unlocked||!this.visible||!this.effects||!this.pool.has(cue))return false;
    const now=this.now();if(now-(this.last.get(cue)??-Infinity)<65)return false;
    const pool=this.pool.get(cue),el=pool.find(a=>a.paused||a.ended);
    if(!el)return false;
    this.last.set(cue,now);safe(()=>{el.currentTime=0;});start(el);return true;
  }
  repair(event,combo){
    if(event.outcome==='correct'||event.outcome==='complete'){
      this.play(event.type);
      if(event.outcome==='complete')this.play('complete');
    }else this.play('error');
    if(combo?.kind==='tier-up'&&[30,50,100].includes(combo.milestone))this.play('tier'+combo.milestone);
  }
  visitor(event){
    if(event.kind==='arrived')this.play('footstep');
    if(event.kind==='landed')this.play('drop');
    if(event.kind==='collected')this.play('pickup');
  }
  urgency(remaining){
    const seconds=Math.ceil(remaining);
    if(seconds>=1&&seconds<=5&&!this.clock.has(seconds)){this.clock.add(seconds);this.play('tick');}
  }
}

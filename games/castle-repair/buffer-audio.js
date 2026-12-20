// Shared decoded short clips; no HTML media elements for gameplay SFX.
export class BufferAudio {
 constructor({context,fetcher=(...args)=>globalThis.fetch(...args),maxVoices=8}={}){
  this.context=context;this.fetcher=fetcher;this.maxVoices=maxVoices;this.cache=new Map();this.active=new Set();
 }
 unlock(){if(this.context.state!=='running')this.resumePending=Promise.resolve(this.context.resume()).catch(()=>{});}
 warm(src){this.buffer(src).catch(()=>{});}
 buffer(src){
  if(!this.cache.has(src))this.cache.set(src,Promise.resolve().then(()=>this.fetcher(src)).then(r=>{if(!r.ok)throw Error('audio fetch');return r.arrayBuffer();}).then(b=>this.context.decodeAudioData(b)).catch(e=>{this.cache.delete(src);throw e;}));
  return this.cache.get(src);
 }
 clip(src){
  const engine=this,listeners=new Map();let generation=0,node=null,gain=null;
  const emit=name=>{for(const fn of [...(listeners.get(name)??[])])fn();};
  const clip={src,paused:true,ended:false,currentTime:0,volume:1,playbackRate:1,
   addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},
   removeEventListener(name,fn){listeners.get(name)?.delete(fn);},
   load(){},
   pause(){generation++;clip.paused=true;engine.active.delete(clip);if(node){node.onended=null;try{node.stop();}catch{}node.disconnect();gain?.disconnect();node=null;gain=null;}},
   play(){
    clip.pause();clip.paused=false;clip.ended=false;const token=generation,requested=clip.src;
    if(engine.active.size>=engine.maxVoices){clip.paused=true;queueMicrotask(()=>{if(token===generation)emit('ended');});return Promise.resolve();}
    engine.active.add(clip);
    return Promise.all([engine.buffer(requested),engine.resumePending]).then(([buffer])=>{
     if(token!==generation)return;
     if(engine.context.state!=='running'){clip.pause();emit('ended');return;}
     node=engine.context.createBufferSource();gain=engine.context.createGain();node.buffer=buffer;node.playbackRate.value=clip.playbackRate;gain.gain.value=clip.volume;
     node.connect(gain);gain.connect(engine.context.destination);
     node.onended=()=>{if(token!==generation)return;clip.pause();clip.ended=true;emit('ended');};
     node.start();
    }).catch(()=>{if(token!==generation)return;clip.pause();emit('error');});
   }
  };return clip;
 }
}

// Original synthesized cues. No network/audio assets; not the production audio Gate 1 bundle.
const voicings={
 lightning:[880,1760,420],shield:[294,392,587],meteor:[195,123,55],
 ice:[1480,1175,880,660],life:[392,494,659],revive:[220,330,440,660],
 priority:[659,784,1047],community:[131,196,262,523],
 punch:[105,77],slam:[86,62,43],
 giftLightning:[1046,1510,360],giftHug:[196,247,392],giftDonut:[165,122,77,55],giftCone:[1975,1480,1108],
 giftHeart:[440,587,740,587],giftCoffee:[330,392,467],giftRose:[659,831,988],
 gift:[587,880],coffee:[440,523],rose:[659,988],cone:[880,1175],preview:[440,660],
 spark:[523,659],echo:[392,587],cheer:[392,523,659],banner:[262,392,523,659],
 runes:[220,330,523,784],aura:[196,294,392,784],
 eclipse:[147,220,294,587],storm:[165,247,392,659],legend:[131,196,262,392,784],
};
let audio,bus,on=false,last=0,criticalAt={};
const active=new Set();
export const mixStats={played:0,critical:0,dropped:0,peak:0,byName:{}};
export function silence(){
 if(!audio)return;
 for(const {osc,amp} of active){
  amp.gain.cancelScheduledValues(audio.currentTime);
  amp.gain.setTargetAtTime(.0001,audio.currentTime,.006);
  osc.stop(audio.currentTime+.03);
 }
 active.clear();last=audio.currentTime;criticalAt={};
}
export async function toggleAudio(){
 if(on){on=false;silence();bus?.gain.setTargetAtTime(0,audio.currentTime,.025);return false;}
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Context)return false;
 if(!audio){
  audio=new Context();
  bus=audio.createGain();bus.gain.value=0;
  const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=5;
  bus.connect(limiter);limiter.connect(audio.destination);
 }
 await audio.resume();on=true;last=0;
 bus.gain.setTargetAtTime(.65,audio.currentTime,.025);cue('preview');return true;
}
export function audition(name){
 if(!on||!audio)return;
 for(const voice of active){
  if(!voice.preview)continue;
  voice.amp.gain.cancelScheduledValues(audio.currentTime);
  voice.amp.gain.setTargetAtTime(.0001,audio.currentTime,.006);
  voice.osc.stop(audio.currentTime+.03);active.delete(voice);
 }
 cue(name,false,true);
}
export function cue(name,critical=false,preview=false){
 if(!on||!audio)return;
 if(critical){
  // Boss telegraph/strike and Jurus have separate lanes so simultaneous cues stay audible.
  const prev=criticalAt[name]??-Infinity;
  if(audio.currentTime-prev<.12){mixStats.dropped++;return;}
  criticalAt[name]=audio.currentTime;
 }else if(!preview&&audio.currentTime<last){mixStats.dropped++;return;}
 if(!preview)last=audio.currentTime+.13;
 const notes=voicings[name]??voicings.gift;
 if(active.size+notes.length>(critical?24:15)){mixStats.dropped++;return;}
 mixStats.played++;mixStats.byName[name]=(mixStats.byName[name]??0)+1;if(critical)mixStats.critical++;
 const busy=name==='lightning'||name==='meteor'||name==='punch'||name==='slam'||name==='giftLightning'||name==='giftDonut';
 const pad=['banner','runes','aura','eclipse','storm','legend'].includes(name);
 notes.forEach((f,i)=>{
  const start=audio.currentTime+i*(pad?.095:.062);
  const osc=audio.createOscillator(),amp=audio.createGain();
  osc.type=busy?'triangle':pad?'sine':'triangle';
  osc.frequency.setValueAtTime(f,start);
  if(busy)osc.frequency.exponentialRampToValueAtTime(Math.max(35,f*.48),start+.16);
  amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(.085,start+.015);
  amp.gain.exponentialRampToValueAtTime(.0001,start+(pad?.51:.23));
  osc.connect(amp);amp.connect(bus);osc.start(start);osc.stop(start+(pad?.52:.25));
  const voice={osc,amp,preview};active.add(voice);mixStats.peak=Math.max(mixStats.peak,active.size);
  osc.onended=()=>{active.delete(voice);osc.disconnect();amp.disconnect();};
 });
}

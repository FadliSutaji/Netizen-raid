import {synth} from './hybrid-synth.js';
import {stageProfile,scoreBeat} from './stage-score.js';

export const HYBRID_CUE_TYPES=Object.freeze('chat join queue enter replace hit crit dodge hurt ko shield shieldBreak life lifeUsed revive milestone ready ultimate ultimateImpact giftNotice lightning meteor ice priority foot roar telegraph impact bossCharge bossUltimate rage win lose transition ui'.split(' '));
const known=new Set(HYBRID_CUE_TYPES);
const critical=new Set(['telegraph','impact','bossCharge','bossUltimate','rage','ultimate','ultimateImpact','win','lose','transition']);
const texture=new Set(['chat','hit','foot','roar','giftNotice','ui']);
const giftOnly=new Set(['giftNotice','lightning','meteor','ice','priority']);
const variants={chat:3,hit:3,hurt:3,foot:3};
const giftPreviewNotes=Object.freeze({
 giftLightning:[1046,1510,360],giftHug:[196,247,392],giftDonut:[165,122,77,55],giftCone:[1975,1480,1108],
 giftHeart:[440,587,740,587],giftCoffee:[330,392,467],giftRose:[659,831,988],
});
export const GIFT_PREVIEWS=Object.freeze(Object.keys(giftPreviewNotes));
const milestoneThemes=Object.freeze({
 spark:[88],echo:[67,71],cheer:[74,81],banner:[60,64,67],
 runes:[57,64,69],aura:[55,62,67],eclipse:[50,57,62],
 storm:[52,59,67],legend:[48,55,67],
});
const caps={critical:10,status:4,texture:3,nonCritical:6,global:10};
const duckGains={music:.13,status:.052,texture:.046};
const phases={lobby:'Lobi',battle:'Battle',rage:'Rage',result:'Hasil',Lobi:'Lobi',Battle:'Battle',Rage:'Rage',Hasil:'Hasil'};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const densityValue=(n,otherwise=0)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,1):otherwise;

export function createHybridRenderer(ctx,destination=ctx.destination,{clock=globalThis,allowSimulatorGift=false}={}){
 const gain=(to,value=1)=>{const n=ctx.createGain();n.gain.value=value;n.connect(to);return n;};
 const master=gain(destination,.61);
 const buses={music:gain(master),status:gain(master),texture:gain(master),critical:gain(master)};
 const ultimateImpactTrim=gain(buses.critical);
 const musicFade=gain(buses.music);
 const musicPreDuck=gain(musicFade);
 const musicPulse=gain(musicPreDuck,0);
 // Both score layers share additional music-only protection, and stage scores fade independently.
 let profile=stageProfile(2), currentPhase='Lobi', currentDensity=0;
 let active=false,disposed=false,timer=null,nextBeat=0,beat=0,holdUntil=0,duckDepth=0,latestUltimate=-Infinity;
 let sources=new Set(),voices=[];
 const stats={played:0,held:0,ignored:0,peak:0};
 const disconnect=(n)=>{try{n.disconnect();}catch{}};
 function cleanup(row){
  if(!sources.delete(row))return;
  row.src.onended=null;
  disconnect(row.src); row.nodes.forEach(disconnect);
 }
 const own=(group)=>(src,nodes,end)=>{
  const row={src,nodes,end,group};
  sources.add(row);src.onended=()=>cleanup(row);
 };
 const instruments=Object.fromEntries(['status','texture','critical'].map(k=>[k,synth(ctx,buses[k],own('cue'))]));
 const impactInstrument=synth(ctx,ultimateImpactTrim,own('cue'));
 const scoreBase=synth(ctx,musicPreDuck,own('music'));
 const scorePulse=synth(ctx,musicPulse,own('music'));
 const cancel=(p,t)=>{if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(t);else {p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);}};
 const stopGroup=(group)=>{
  for(const row of sources){
   if(group&&group!==row.group)continue;
   try{row.src.stop(ctx.currentTime);}catch{}
   cleanup(row);
  }
 };
 const fadeScore=(show)=>{
  const now=ctx.currentTime,end=now+.035;
  cancel(musicFade.gain,now);
  musicFade.gain.linearRampToValueAtTime(0,end);
  if(show)musicFade.gain.linearRampToValueAtTime(1,end+.18);
  for(const row of sources){
   if(row.group!=='music'||row.end<=end)continue;
   try{row.src.stop(end);row.end=end;}catch{}
  }
 };
 const prune=(now)=>{
  for(const row of sources)if(row.end<=now-.02)cleanup(row);
  voices=voices.filter(v=>v.end>now);
 };
 function endTimer(){
  if(timer!==null){clock.clearInterval(timer);timer=null;}
 }
 function pump(){
  if(!active||disposed||ctx.state!=='running'||currentPhase==='Hasil')return;
  const now=ctx.currentTime;
  prune(now);
  // A delayed tick skips elapsed beats instead of catching up in an unbounded loop.
  if(nextBeat<now)nextBeat=now+.025;
  let ran=0;
  while(nextBeat<=now+.15&&ran<2){
   if(sources.size<105){
    scoreBeat(scoreBase,profile,currentPhase,beat,nextBeat,'base');
    if(currentPhase!=='Lobi')scoreBeat(scorePulse,profile,currentPhase,beat,nextBeat,'pulse');
   }
   nextBeat+=.5;beat++;ran++;
  }
 }
 function syncScore(restart=false){
  if(!active||disposed||ctx.state!=='running'||currentPhase==='Hasil'){
   endTimer();if(restart||currentPhase==='Hasil')fadeScore(false);return;
  }
  if(restart){fadeScore(true);nextBeat=ctx.currentTime+.038;beat=0;}
  if(timer===null){timer=clock.setInterval(pump,45);timer?.unref?.();}
  pump();
 }
 function protect(at,length,density){
  const now=ctx.currentTime, start=Math.max(now,at-.012);
  const depth=.88+.12*density;
  if(start>holdUntil+.17)duckDepth=0;
  duckDepth=Math.max(duckDepth,depth);
  holdUntil=Math.max(holdUntil,at+Math.min(length,.8));
  for(const [name,min] of Object.entries(duckGains)){
   const p=buses[name].gain, level=1-duckDepth*(1-min);
   cancel(p,start);
   p.linearRampToValueAtTime(level,at);
   p.setValueAtTime(level,holdUntil);
   p.linearRampToValueAtTime(1,holdUntil+.17);
  }
  // Original source separately ducks the bed beneath critical cues.
  const bed=musicPreDuck.gain;
  cancel(bed,at);
  bed.linearRampToValueAtTime(.38,at+.035);
  bed.setValueAtTime(.38,at+.24);
  bed.linearRampToValueAtTime(1,at+.65);
 }
 function stage(id,intensity={}){
  const next=stageProfile(id), object=intensity!==null&&typeof intensity==='object';
  const density=densityValue(object?intensity.density:intensity,currentDensity);
  const phase=object?(Object.hasOwn(phases,intensity.phase)?phases[intensity.phase]:currentPhase):(density===0?'Lobi':'Battle');
  const restart=profile.id!==next.id||phase!==currentPhase;
  profile=next;currentPhase=phase;currentDensity=density;
  if(active&&!disposed){
   musicPulse.gain.setTargetAtTime(phase==='Lobi'||phase==='Hasil'?0:density,ctx.currentTime,.10);
   if(restart)syncScore(true);
  }
  return profile;
 }
 function activate(){
  if(disposed||ctx.state!=='running')return false;
  if(!active){
   active=true;
   musicPulse.gain.setTargetAtTime(currentPhase==='Lobi'||currentPhase==='Hasil'?0:currentDensity,ctx.currentTime,.10);
   syncScore(true);
  }
  return true;
 }
 function cue(name,{when,density,variant=0,stageId,origin,simulator,applied,visual,previewName}={}){
  if(disposed||!active||ctx.state!=='running')return {status:'inactive'};
  if(!known.has(name)||(giftOnly.has(name)||origin==='gift')&&
    !(allowSimulatorGift===true&&simulator===true&&(name==='giftNotice'||applied===true))){
   stats.ignored++;return {status:'ignored'};
  }
  const now=ctx.currentTime;
  prune(now);
  const lane=critical.has(name)?'critical':texture.has(name)?'texture':'status';
  const others=voices.filter(v=>v.lane!=='critical').length;
  if(voices.length>=caps.global||voices.filter(v=>v.lane===lane).length>=caps[lane]||
     (lane!=='critical'&&others>=caps.nonCritical)||sources.size>=130){
   stats.held++;return {status:'held'};
  }
  const minimum=now+(lane==='critical'?.012:.003);
  // Cue timestamps are AudioContext seconds; do not hold untrusted far-future jobs.
  const at=typeof when==='number'&&Number.isFinite(when)?clamp(when,minimum,now+.2):minimum;
  const length=name==='giftNotice'&&typeof previewName==='string'&&Object.hasOwn(giftPreviewNotes,previewName)?.62:['win','lose'].includes(name)?1.6:lane==='critical'?1.2:variants[name]||name==='giftNotice'?.28:.52;
  const selected=stageId===undefined?profile:stageProfile(stageId);
  const v=Number.isInteger(variant)?((variant%(variants[name]??1))+(variants[name]??1))%(variants[name]??1):0;
  if(lane==='critical')protect(at,length,densityValue(density,currentDensity));
  if(name==='ultimate')latestUltimate=at;
  if(name==='ultimateImpact'){
   const p=ultimateImpactTrim.gain;
   cancel(p,at);p.setValueAtTime(1,at);
   if(at>=latestUltimate&&at-latestUltimate<.8){
    const tail=Math.max(at+.05,latestUltimate+.8);
    p.setValueAtTime(1,at+.025);
    p.linearRampToValueAtTime(.86,at+.05);
    p.setValueAtTime(.86,tail);
    p.linearRampToValueAtTime(1,tail+.10);
   }
  }
  const instrument=name==='ultimateImpact'?impactInstrument:instruments[lane];
  const custom=previewName&&name==='giftNotice'&&Object.hasOwn(giftPreviewNotes,previewName)?giftPreviewNotes[previewName]:null;
  if(custom){
   const sweep=previewName==='giftLightning'||previewName==='giftDonut';
   custom.forEach((hz,i)=>instrument.voice(at+i*.062,.23,hz,sweep?Math.max(35,hz*.48):hz,.085,'triangle',.015));
  }else instrument.cue(name,at,selected.cueStage,v);
  if(name==='milestone'&&Object.hasOwn(milestoneThemes,visual)){
   milestoneThemes[visual].forEach((n,i)=>instrument.note(at+.15+i*.065,n,.19,.032,'sine',.024));
  }
  voices.push({end:at+length,lane});
  stats.played++;stats.peak=Math.max(stats.peak,voices.length);
  return {status:'play',lane,when:at,length};
 }
 // Cosmetics are a separate capability and cannot trigger combat or bypass lane budgets.
 function preview(name,options={}){
  if(!Object.hasOwn(giftPreviewNotes,name)){stats.ignored++;return {status:'ignored'};}
  return cue('giftNotice',{...options,origin:'gift',simulator:true,previewName:name});
 }
 function stop(){
  active=false;endTimer();stopGroup();voices=[];holdUntil=0;duckDepth=0;latestUltimate=-Infinity;
  const now=ctx.currentTime;
  for(const n of [...Object.values(buses),ultimateImpactTrim,musicFade,musicPreDuck,musicPulse]){
   cancel(n.gain,now);n.gain.setValueAtTime(n===musicPulse?0:1,now);
  }
 }
 function close(){
  if(disposed)return;
  stop();disposed=true;
  [master,...Object.values(buses),ultimateImpactTrim,musicFade,musicPreDuck,musicPulse].forEach(disconnect);
 }
 return {activate,stage,cue,preview,stop,close,stats:()=>({...stats,active:voices.length,nodes:sources.size})};
}

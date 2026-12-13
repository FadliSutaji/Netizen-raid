import {mixPolicy} from './approved-policy.js';
const previews=new Set(['giftLightning','giftHug','giftDonut','giftCone','giftHeart','giftCoffee','giftRose']);
const simOnly=new Set(['lightning','meteor','ice','shield','life','revive','priority','giftNotice']);
const protectedStatus=(name,event,preview)=>preview||name==='milestone'||event.origin==='gift'&&event.applied===true;
const critical=new Set(['telegraph','impact','bossCharge','bossUltimate','rage','ultimate','ultimateImpact','win','lose','transition']);

export function createCHybridTransport(renderer,{offlineSimulator=false}={}){
 let enabled=false,paused=false,scope=null,admit=null,held=new Map(),stageArgs=null,previewSeq=0;
 const stats={played:0,critical:0,peak:0,dropped:0,byName:Object.create(null)};
 function hold(name,event,decision,preview=false){
  const protectedCue=protectedStatus(name,event,preview);
  if(!critical.has(name)&&!protectedCue)return false;
  const old=held.get(event.id);
  if(!old&&held.size>=12)return false;
  held.set(event.id,{name,event,decision,preview,until:old?.until??event.s+(protectedCue?.75:.13)});return true;
 }
 function render(name,event,decision,preview=false){
  const result=renderer.cue(name,{...event,preview,variant:event.variant??decision.variant,priority:decision.lane});
  if(result?.status==='held'){
   if(!hold(name,event,decision,preview))stats.dropped++;
   return result;
  }
  if(result?.status&&result.status!=='play'||result===false){stats.dropped++;return result;}
  stats.played++;stats.byName[name]=(stats.byName[name]??0)+1;
  if(!preview&&critical.has(name))stats.critical++;
  stats.peak=Math.max(stats.peak,decision.active);
  return decision;
 }
 function accept(name,event,preview=false){
  const decision=admit({...event,type:preview?'giftNotice':name},true);
  if(decision.status==='play')return render(name,event,decision,preview);
  if((decision.status==='held'||protectedStatus(name,event,preview)&&decision.status==='merged')&&hold(name,event,null,preview))return {status:'held'};
  stats.dropped++;return decision;
 }
 function tick(next){
  if(!Number.isFinite(next.s)||!Number.isSafeInteger(next.round)||next.round<1||!Number.isSafeInteger(next.session))return;
  if(scope&&next.session<scope.session)return;
  if(!scope||next.session>scope.session){admit=mixPolicy({session:next.session});held.clear();admit.openRound(next.round);}
  else if(next.round>scope.round){admit.openRound(next.round);held.clear();}
  else if(next.round<scope.round||next.s<scope.s)return;
  scope=next;
  if(!enabled||paused)return;
  for(const [id,h] of held){
   if(next.s>h.until){stats.dropped++;held.delete(id);continue;}
   const updated={...h.event,s:next.s};
   const result=h.decision?render(h.name,updated,h.decision,h.preview):accept(h.name,updated,h.preview);
   if(result?.status!=='held')held.delete(id);
  }
 }
 function cue(name,event){
  if(!enabled||paused||!scope||event.session!==scope.session||event.round!==scope.round||!Number.isFinite(event.s))return;
  if((simOnly.has(name)||event.origin==='gift')&&(!offlineSimulator||event.simulator!==true||event.applied!==true))return;
  if(held.has(event.id))return {status:'held'};
  return accept(name,event);
 }
 function preview(name){
  if(!offlineSimulator||!enabled||paused||!scope||!previews.has(name))return;
  return accept(name,{...scope,id:'preview:'+scope.session+':'+(++previewSeq),simulator:true,origin:'gift'},true);
 }
 function activate(){enabled=true;if(!paused){renderer.activate();if(stageArgs)renderer.stage(...stageArgs);}}
 function stop(){paused=true;held.clear();admit?.flushPlayback();renderer.stop();}
 function resume(){paused=false;if(enabled){renderer.activate();if(stageArgs)renderer.stage(...stageArgs);}}
 function stage(...args){stageArgs=args;renderer.stage(...args);}
 function mute(){enabled=false;held.clear();admit?.flushPlayback();renderer.stop();}
 function close(){mute();renderer.close();}
 return {tick,cue,preview,activate,stop,resume,stage,mute,close,stats};
}

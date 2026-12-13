// C Hybrid v0.2.1 admission, with realtime voice flush and retryable held milestones / gift notices.
const variants={chat:3,hit:3,hurt:3,foot:3};
const critical=new Set(['telegraph','impact','bossCharge','bossUltimate','rage','ultimate','ultimateImpact','win','lose','transition']);
const soft=new Set(['chat','hit','foot','roar','giftNotice','ui']);
const giftEffects=new Set(['lightning','meteor','ice','priority']);
const cooldown={chat:.4,join:.5,queue:.25,enter:.12,replace:.22,hurt:.22,ko:.45,foot:.35,roar:1.4,giftNotice:.5};
const types='chat join queue enter replace hit crit dodge hurt ko shield shieldBreak life lifeUsed revive milestone ready ultimate ultimateImpact giftNotice lightning meteor ice priority foot roar telegraph impact bossCharge bossUltimate rage win lose transition ui'.split(' ');
const voiceCaps={global:10,critical:10,status:4,texture:3,nonCritical:6};
const giftOnly=event=>giftEffects.has(event.type)||event.type==='giftNotice'||event.origin==='gift';
const validGift=event=>!giftOnly(event)||event.simulator===true&&(event.type==='giftNotice'||event.applied===true);
const criticalIdsPerRound=256;
function mixPolicy({session}={}){
  const seen=new Set(), last=new Map(), rotations=new Map();
  const criticalSeen=new Set();
  let active=[],hits=[],epoch=1,outcomePlayed=false,now=0;
  function admit(event,reserveCriticalHit=false){
    const {type,id,round}=event;
    if(event.session!==undefined&&event.session!==session)return {status:"foreignSession"};
    if(!types.includes(type)||!validGift(event))return {status:'ignored'};
    const outcome=type==='win'||type==='lose';
    const isCritical=critical.has(type);
    let deferredSeen;
    if(isCritical){
      if(!Number.isSafeInteger(round)||round<1||!(typeof id==='string'&&id.length>0&&id.length<=128||Number.isSafeInteger(id)))return {status:'unidentified'};
      if(round<epoch)return {status:'stale'};
      if(round>epoch)return {status:'futureRound'};
      if(criticalSeen.has(id)||outcome&&outcomePlayed)return {status:'duplicate'};
      if(criticalSeen.size>=criticalIdsPerRound)return {status:'identityCapacity'};

    }else if(id!==undefined&&id!==null){
      const key=JSON.stringify([round,id]);
      if(seen.has(key))return {status:'duplicate'};
      if(type==='milestone'||type==='giftNotice'||event.origin==='gift')deferredSeen=key;
      else {
        seen.add(key);
        if(seen.size>4096)seen.delete(seen.values().next().value);
      }
    }
    const s=Math.max(now,event.s);
    now=s;
    if(s-(last.get(type)??-Infinity)<(cooldown[type]??(critical.has(type)||type==='hit'||type==='crit'?0:.18)))return {status:'merged'};
    hits=hits.filter(time=>s-time<1);
    if((type==='hit'||type==='crit')&&hits.length>=(type==='hit'&&reserveCriticalHit?2:3))return {status:'merged'};
    const lane=critical.has(type)?'critical':soft.has(type)?'texture':'status';
    active=active.filter(voice=>voice.end>s);
    const nonCritical=active.filter(voice=>voice.lane!=='critical').length;
    if(active.length>=voiceCaps.global||active.filter(voice=>voice.lane===lane).length>=voiceCaps[lane]||
      (lane!=='critical'&&nonCritical>=voiceCaps.nonCritical))return {status:'held'};
    if(deferredSeen!==undefined){
      seen.add(deferredSeen);
      if(seen.size>4096)seen.delete(seen.values().next().value);
    }
    if(isCritical)criticalSeen.add(id);
    if(outcome)outcomePlayed=true;
    last.set(type,s);
    if(type==='hit'||type==='crit')hits.push(s);
    const variant=rotations.get(type)??0;
    rotations.set(type,(variant+1)%(variants[type]??1));
    const length=['win','lose'].includes(type)?1.6:critical.has(type)?1.2:variants[type]||type==='giftNotice'?.28:.52;
    active.push({lane,end:s+length});
    return {status:'play',variant,active:active.length,length,lane};
  }
  admit.openRound=round=>{
    if(!Number.isSafeInteger(round)||round<=epoch)return false;
    epoch=round;
    criticalSeen.clear();
    outcomePlayed=false;
    return true;
  };
  // Muting/BRB terminates the actual audio voices. Do not clear played IDs or outcomes.
  admit.flushPlayback=()=>{active=[];hits=[];last.clear();};
  return admit;
}
function activityMix(events,duration){
  const activity=new Set(['chat','hit','crit','hurt','dodge','enter','replace']);
  const seen=new Set(), bins=new Uint16Array(Math.ceil(duration*4));
  for(const event of events){
    const slot=Math.floor(event.s*4);
    if(slot<0||slot>=bins.length||!activity.has(event.type)||seen.has(event.id))continue;
    seen.add(event.id);
    bins[slot]++;
  }
  let speed=0,level=0,dense=false;
  return Array.from(bins,(count,index)=>{
    speed=.70*speed+.30*count*4;
    if(speed>=10)dense=true;
    else if(speed<=4)dense=false;
    level+=(Number(dense)-level)*(dense?.32:.14);
    if(level<.015)level=0;
    return {s:index/4,level,dense};
  });
}

export {mixPolicy,activityMix};

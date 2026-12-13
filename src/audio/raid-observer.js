const committed={
 punch:'impact',slam:'bossUltimate',rare:'enter',lightning:'lightning',meteor:'meteor',ice:'ice',
 shield:'shield',revive:'revive',priority:'priority',life:'life',
};
const gift=new Set(['lightning','meteor','ice','shield','revive','priority','life']);
const urgent=new Set(['telegraph','bossCharge','impact','bossUltimate','ultimate','ultimateImpact','rage','win','lose','transition']);
const crew=p=>({id:p.id,flash:p.flash,dodge:p.dodge,hurt:p.hurtAt,shield:p.shield,down:p.down,crit:p.crit,hp:p.hp});
const maxId=raid=>Math.max(0,raid.effectId??0);

// Observe authoritative state without changing timers, randomness, damage, rules or event arrays.
// Transport is separate: all gift origins are explicitly tagged simulator/applied.
export function createRaidAudioObserver(renderer){
 let source,session=0,round=0,seq=0,highest=0,threshold=0,likes=0,paused=false,stageKey,prior;
 let pending=[],queue=[],queueIds=new Set(),queueRevision;
 function observe(sim){
  const r=sim.raid;
  if(source!==r){
   if(source){renderer.stop();renderer.resume?.();}
   source=r;session++;round=r.round;seq=0;highest=0;threshold=sim.latest?.n??0;likes=sim.likes;
   paused=false;prior=null;stageKey=undefined;pending=[];queue=[];queueIds=new Set();queueRevision=undefined;
  }
  if(sim.brb){
   if(!paused)renderer.stop();
   paused=true;pending=[];highest=maxId(r);threshold=sim.latest?.n??threshold;likes=sim.likes;
   return;
  }
  const resumed=paused;
  if(resumed){renderer.resume?.();paused=false;prior=null;stageKey=undefined;}
  const members=r.slots.map(p=>p&&crew(p));
  const queueChanged=r.queueRevision===undefined||queueRevision!==r.queueRevision;
  if(queueChanged){queue=r.queue.map(p=>p.id);queueIds=new Set(queue);queueRevision=r.queueRevision;}
  const active=members.filter(Boolean).length;
  const rage=r.hp>0&&r.hp<r.max*.25&&!r.breakUntil;
  const phase=r.breakUntil?'result':rage?'rage':active?'battle':'lobby';
  const density=Math.min(1,Math.max(0,active/30));
  const now=r.time;
  const changedRound=round!==r.round;
  if(changedRound){round=r.round;pending=[];}
  const activeHistory=new Set((prior?.members??[]).filter(Boolean).map(p=>p.id));
  const known=id=>activeHistory.has(id)||prior?.queueIds.has(id);
  renderer.tick?.({session,round,s:now});
  const events=[];
  const push=(name,key,extra={})=>events.push({
   name,id:session+':'+round+':'+key,session,round,s:now,stageId:r.stage.id,density,
   priority:urgent.has(name)?'critical':undefined,...extra,
  });
  const one=(name,data)=>push(name,'obs'+(++seq),data);
  if(changedRound)one('transition');
  if(!resumed){
   members.forEach((p,i)=>{
    if(!p)return;
    const old=prior?.members[i];
    if(old?.id!==p.id){
     if(!known(p.id))one('join');
     one(old?'replace':'enter');
     return;
    }
    if(p.flash!=null&&p.flash!==old.flash)one(p.crit?'crit':'hit');
    if(p.dodge!=null&&p.dodge!==old.dodge)one('dodge');
    if(p.hurt!=null&&p.hurt!==old.hurt)one('hurt');
    if(old.shield>0&&p.shield===0)one('shieldBreak');
    if(p.down>now&&!old.down)one('ko');
   });
   if(queueChanged||!prior)for(const id of queue)if(!known(id)){one('join');one('queue');}
  }
  if(r.windup&&!prior?.windup&&!resumed){
   one(r.windup.area?'bossCharge':'telegraph');
   if(r.hits%3===0)one('roar');
  }
  if(r.bossMoving&&(!prior?.moveAt||now-prior.moveAt>=.38))one('foot');
  if(rage&&!prior?.rage&&!resumed)one('rage');
  if(r.breakUntil&&!prior?.result&&!resumed)one(r.hp>0?'lose':'win');
  const armed=r.energy>=r.likeGoal;
  if(armed&&!prior?.armed&&!resumed)one('ready');
  if((sim.latest?.n??0)>threshold){
   threshold=sim.latest.n;one('milestone',{milestone:threshold,variant:sim.earned.length-1,visual:sim.latest.visual});
  }else if(sim.likes>likes&&!resumed&&!armed){
   // Existing approved light UI texture acknowledges low-volume likes; transport coalesces rapidly repeated input.
   one('ui');
  }
  likes=sim.likes;
  for(const f of r.effects){
   if(f.id<=highest)continue;
   const key='effect'+f.id;
   if(f.kind==='community'){
    push('ultimate',key+':charge',{effectId:f.id});
    pending.push({id:f.id,at:now+.18,round});
   }else{
    const consumed=f.kind==='life'&&!!f.target;
    const name=consumed?'lifeUsed':committed[f.kind];
    if(name)push(name,key,{effectId:f.id,...(!consumed&&gift.has(f.kind)?{origin:'gift',simulator:true,applied:true}:{})});
   }
  }
  highest=Math.max(highest,maxId(r));
  for(const p of pending)if(p.round===round&&p.at<=now)push('ultimateImpact','effect'+p.id+':impact',{effectId:p.id});
  pending=pending.filter(p=>p.round===round&&p.at>now);
  const key=r.stage.id+':'+phase+':'+active;
  if(key!==stageKey){renderer.stage(r.stage.id,{phase,density});stageKey=key;}
  for(const e of events.sort((a,b)=>Number(urgent.has(b.name))-Number(urgent.has(a.name))))renderer.cue(e.name,e);
  prior={members,queueIds,windup:r.windup,moveAt:events.some(e=>e.name==='foot')?now:prior?.moveAt,rage,armed,result:!!r.breakUntil};
 }
 return {observe};
}

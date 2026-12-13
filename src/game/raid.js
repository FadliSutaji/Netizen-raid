import {stages,stageOrder} from "./stages.js";

export const giftSkills={JURUS:'Petir',PERISAI:'Perisai',METEOR:'Meteor',KRISTAL:'Kristal Es',NYAWA:'Nyawa',BANGKIT:'Hidup kembali',PRIORITAS:'Prioritas'};

// Give the opening crowd a bounded HP-scaling window.
const OPENING_SCALE_SECONDS = 8;
export const QUEUE_LIMIT = 256;
const ACCOUNT_LIMIT = 1024;
const EVENT_LIMIT = 4096;
export const ACTIVITY_TTL = 15 * 60;
// Expected round length increases with the number of real participants.
function bossHealth(real,stage) {
 const dps = 1.15 * (real * 10 + Math.max(0, 12-real) * 3);
 const seconds = real <= 5 ? 105 : real <= 10 ? 130 + (real-6)*1.25 : real <= 20 ? 135 + (real-10)*2 : 157 + (real-20)*.8;
 return Math.round(dps * seconds * 0.8 * (1 + 0.005 * (stage - 1)));
}
const NPC_NAMES = ["NPC Aurora","NPC Bima","NPC Candra","NPC Damar","NPC Elang","NPC Fajar","NPC Galih","NPC Hanan","NPC Indra","NPC Jati","NPC Kencana","NPC Langit"];

export class Raid {
 get bossPhase(){
  const hp=this.hp/this.max;
  return hp<=.15?'last-stand':hp<=.40?'enraged':hp<=.70?'aggressive':'normal';
 }
 bossCadence(phase=this.bossPhase){
  // A late-stage modifier increases pressure; all phases retain the telegraph window.
  return ({normal:3.14,aggressive:2.98,enraged:2.76,'last-stand':2.47})[phase] - (this.stage.id-1)*.012;
 }
 constructor(random=Math.random){this.random=random;this.chatOrder=0;this.people=new Map();this.queue=[];this.queueRevision=0;this.queued=new Set();this.slots=Array(30).fill(null);this.time=0;this.round=0;this.energy=0;this.likeGoal=1000;this.effects=[];this.effectId=0;this.giftMap={};this.nextUlt=0;this.log=[];this.pending=0;this.events=new Set();this.npcs=NPC_NAMES.map(id=>({id,npc:true,lives:0,bank:0,turns:0}));this.start()}
 effect(kind,label,target=null,amount=0){
   this.effects.push({id:++this.effectId,kind,label,target,amount,at:this.time});
   if(this.effects.length>16)this.effects.shift();
 }
 addLikes(count){this.totalLikes=Math.min(Number.MAX_SAFE_INTEGER,(this.totalLikes??0)+count);this.energy=Math.min(this.likeGoal*3-1,this.energy+count);}
 castGift(id,skill){
   const damage={JURUS:150,METEOR:220,KRISTAL:100}[skill];
   if(this.breakUntil||this.hp<=0)this.pending+=damage;
   else this.hp=Math.max(0,this.hp-damage);
   if(skill==='KRISTAL'&&!this.windup&&!this.breakUntil)this.swing+=.65;
   this.effect({JURUS:'lightning',METEOR:'meteor',KRISTAL:'ice'}[skill],id+' · '+giftSkills[skill],null,damage);
   return this.note(id+' · '+giftSkills[skill]+' · '+damage);
 }
 note(s){this.log.unshift(s);this.log.length=Math.min(12,this.log.length);return s}
 start(stageId){
   const previous=stageOrder.indexOf(this.stage?.id);
   const next=stageId??stageOrder[(previous+1)%stageOrder.length];
   this.stage=stages.find(stage=>stage.id===next);
   this.eclipse=this.stage.id===2;
   this.bossName=this.stage.boss;
   this.round++;
   this.until=this.time+210;this.breakUntil=0;this.initializing=true;this.fill();this.initializing=false;this.max=bossHealth(this.slots.filter(p=>p&&!p.npc).length,this.stage.id);this.openingScaleGoal=this.max;this.scaleUntil=this.time+OPENING_SCALE_SECONDS;this.hp=Math.max(0,this.max-this.pending);this.pending=0;this.swing=this.time+4;this.hits=0;this.windup=null;this.lastStrike=null;this.bossPosition={x:50,y:43};this.bossMoving=false}
 account(id){if(!this.people.has(id))this.people.set(id,{id,lives:0,bank:0,turns:0});return this.people.get(id)}
 fill(){
  if(this.breakUntil)return;
  while(this.queue.length&&this.time-this.queue[0].lastActive>=ACTIVITY_TTL){this.queued.delete(this.queue.shift().id);this.queueRevision++;}
  // Each arriving real player replaces a filler until the baseline is all real.
  const real=this.slots.filter(p=>p&&!p.npc).length;
  let excess=Math.min(this.queue.length,Math.max(0,12-real));
  for(let i=this.slots.length-1;i>=0&&excess;i--){if(this.slots[i]?.npc){this.slots[i]=null;excess--;}}
  // Real players always precede fillers, including when all slots are occupied.
  while(this.queue.length&&!this.slots.includes(null)){
   const i=this.slots.findIndex(p=>p?.npc);
   if(i<0)break;
   this.slots[i]=null;
  }
  if(this.windup&&!this.slots.includes(this.windup.target)){
   this.windup=null;
   this.swing=Math.max(this.swing,this.time+1.65);
  }
  for(let i=0;i<30;i++){
   if(this.slots[i])continue;
   while(this.queue.length&&this.time-this.queue[0].lastActive>=ACTIVITY_TTL){this.queued.delete(this.queue.shift().id);this.queueRevision++;}
   let p=this.queue.shift();
   if(p){this.queued.delete(p.id);this.queueRevision++;}
   else {
    if(this.slots.filter(Boolean).length>=12)break;
    p=this.npcs.find(n=>!this.slots.includes(n));
    if(!p)break;
   }
   this.slots[i]=p;
   
   if(p.rare===undefined){p.rare=!p.npc&&this.random()<.01;if(p.rare)this.effect("rare",p.id+" • Kesatria Fajar");}
   Object.assign(p,{hp:100,shield:Math.min(100,20+p.bank),bank:0,down:0,spent:false,born:this.time,speech:null,next:this.time+.2+this.random(),flash:-10,blockAt:-10,hurtAt:-10});
  }
  if(!this.initializing && this.time<this.scaleUntil){
   const desired=bossHealth(this.slots.filter(p=>p&&!p.npc).length,this.stage.id);
   this.openingScaleGoal=Math.max(this.openingScaleGoal,desired);
  }
 }
 leave(i){let p=this.slots[i];if(!p)return;if(!p.npc){if(++p.turns===2)p.lives=Math.min(2,p.lives+1);if(this.time-p.lastActive<ACTIVITY_TTL&&!this.queued.has(p.id)){this.queue.push(p);this.queued.add(p.id);this.queueRevision++;}}this.slots[i]=null}
 chat(id,text,eventId){
   const user=id.trim().toLowerCase();
   const message=text.trim().replace(/\s+/gu,' ');
   if(!user||!message)return 'Isi akun dan komentar';
   const result=this.event(user,'JOIN',eventId);
   return result;
 }
 event(id,cmd,eventId){if(!['JOIN','SUKA'].includes(cmd.trim().toUpperCase()))return 'Efek gift terkunci pada Free Raid';if(eventId&&this.events.has(eventId))return 'Sudah diproses';if(eventId){this.events.add(eventId);if(this.events.size>EVENT_LIMIT)this.events.delete(this.events.values().next().value);}id=id.trim().toLowerCase();if(!id||id.length>128)return 'Isi nama akun';cmd=cmd.trim().toUpperCase();
 if(cmd==='SUKA'){this.addLikes(250);return '+250 suka';}
 let p=this.people.get(id);
 if(p)p.lastActive=this.time;
 if(p&&this.slots.includes(p))return 'Sudah di arena';
 if(this.queued.has(id))return 'Sudah mengantre';
 if(this.queue.length>=QUEUE_LIMIT){const fresh=this.queue.filter(person=>this.time-person.lastActive<ACTIVITY_TTL);if(fresh.length!==this.queue.length){this.queue=fresh;this.queued=new Set(fresh.map(person=>person.id));this.queueRevision++;}if(this.queue.length>=QUEUE_LIMIT)return 'Antrean penuh, coba lagi nanti';}
 if(p){this.people.delete(id);this.people.set(id,p);}
 else {
  if(this.people.size>=ACCOUNT_LIMIT){
   const expired=[...this.people].find(([key,value])=>!this.queued.has(key)&&!this.slots.includes(value));
   if(!expired)return 'Kapasitas akun penuh';
   this.people.delete(expired[0]);
  }
  p=this.account(id);
 }
 p.lastActive=this.time;
 switch(cmd){
 case 'JOIN':this.queue.push(p);this.queued.add(id);this.queueRevision++;this.fill();return this.slots.includes(p)?'Masuk arena':'Posisi '+this.queue.length;
 case 'SUKA':this.addLikes(250);return '+250 suka';
 case 'JURUS':case 'METEOR':case 'KRISTAL':return this.castGift(id,cmd);
 case 'PERISAI':{
   const k=this.slots.includes(p)&&!p.down?'shield':'bank';
   p[k]=Math.min(100,p[k]+50);
   this.effect('shield',k==='bank'?id+' · Perisai dicadangkan':id+' · Perisai',k==='shield'?p:null);
   return 'Perisai '+p[k];
 }
 case 'BANGKIT':if(this.slots.includes(p)&&p.down&&this.time<p.down&&!p.spent){p.hp=100;p.down=0;p.spent=true;p.shield=p.bank;p.bank=0;this.effect('revive',id+' · Hidup kembali',p);return this.note(id+' hidup kembali')} 
 case 'NYAWA':if(p.lives<2){p.lives++;this.effect('life',id+' · +1 nyawa cadangan');}else{this.effect('life',id+' · Cadangan nyawa penuh');}return 'Cadangan nyawa '+p.lives;
 default:return 'Komentar biasa'}
 }
 attack(p){p.cast=((p.cast??-1)+1)%3;p.crit=this.random()<.15;this.hp=Math.max(this.hits?0:1,this.hp-(p.crit?2:1)*(p.npc?3:10)*(p.rare?1.1:1));p.flash=this.time}
 damage(p,n){if(p.down||this.time-p.born<3)return;if(this.random()<.1){p.dodge=this.time;return}let block=Math.min(n,p.shield);if(block)p.blockAt=this.time;if(n>block)p.hurtAt=this.time;p.shield-=block;p.hp=Math.max(0,p.hp-n+block);if(!p.hp){if(p.lives){p.lives--;p.hp=100;this.effect('life',p.id+' · Nyawa cadangan dipakai',p)}else{p.down=this.time+5;this.note(p.id+' gugur')}}}
 tick(dt){this.time+=dt;
 if(!this.breakUntil&&this.hp>0&&this.time<=this.scaleUntil&&this.max<this.openingScaleGoal){
  // Grow early-round HP in small steps; preserve inflicted damage and never extend the round.
  const grow=Math.min(this.openingScaleGoal-this.max,this.openingScaleGoal*.44*dt);
  this.max+=grow;this.hp+=grow;
 }
 while(this.effects.length&&this.time-this.effects[0].at>2.8)this.effects.shift();if(this.breakUntil){if(this.time>=this.breakUntil)this.start();return}if(!this.hp||this.time>=this.until){this.note(this.hp?'Waktu habis':'Monster dikalahkan');this.slots.forEach((p,i)=>{if(p)this.leave(i)});this.breakUntil=this.time+3;return}
 this.slots.forEach((p,i)=>{if(!p)return;if(p.down){if(this.time>=p.down)this.leave(i)}else if(this.time>=p.next){p.next=this.time+1;this.attack(p)}});this.fill();
 const fighters=this.slots.filter(p=>p&&!p.down);
 const phase=this.bossPhase;
 const untilStrike=this.swing-this.time;
 if (!this.windup && fighters.length && untilStrike<=1.65 && this.hp>0) {
   const target=fighters[Math.floor(this.random()*fighters.length)];
   const slot=this.slots.indexOf(target);
   const angle=(slot<10?slot/10:(slot-10)/20)*Math.PI*2;
   const destination={x:50+Math.cos(angle)*18,y:45+Math.sin(angle)*14};
   this.windup={area:(this.hits+1)%5===0||phase==='last-stand'||(phase==='enraged'&&(this.hits+1)%3===0),target,destination};
 }
 this.bossMoving=false;
 if(this.windup && untilStrike>.65){
   const {x,y}=this.bossPosition;
   const dx=this.windup.destination.x-x,dy=this.windup.destination.y-y;
   const distance=Math.hypot(dx,dy);
   const step=Math.min(distance,42*dt);
   if(step>0){
     this.bossPosition={x:x+dx/distance*step,y:y+dy/distance*step};
     this.bossMoving=true;
   }
 }
 if(this.time>=this.swing && this.windup && this.hp>0){
   const {area,target}=this.windup;
   this.hits++;
   this.effect(area?'slam':'punch',area?'Gelombang '+this.bossName:'Serangan '+this.bossName,area?null:target);
   const base=this.hits%5===0?65:area?24:38;
   const pressure=({normal:1,aggressive:1.02,enraged:1.06,'last-stand':1.1})[phase]+(this.stage.id-1)*.007;
   for (const p of area?fighters:fighters.filter(p=>p===target)) this.damage(p,Math.round(base*pressure));
   this.lastStrike={at:this.time,area,target};
   this.windup=null;
   this.swing=this.time+this.bossCadence(phase);
 }
 if(this.time>=this.swing && !fighters.length){this.windup=null;this.swing=this.time+.9}
 if(this.energy>=this.likeGoal&&this.time>=this.nextUlt&&this.hp>0){this.energy-=this.likeGoal;this.nextUlt=this.time+10;this.hp=Math.max(this.hits?0:1,this.hp-250);this.effect("community","Jurus Bersama",null,250);this.note('Jurus Bersama Â· 250')}
 }}





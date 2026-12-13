import {stages,stageOrder} from "./stages.js";

export const giftSkills={JURUS:'Petir',PERISAI:'Perisai',METEOR:'Meteor',KRISTAL:'Kristal Es',NYAWA:'Nyawa',BANGKIT:'Hidup kembali',PRIORITAS:'Prioritas'};

// Give the opening crowd a bounded HP-scaling window.
const OPENING_SCALE_SECONDS = 8;

export class Raid {
 constructor(random=Math.random,{offlineSimulator=false}={}){this.offlineSimulator=offlineSimulator===true;this.random=random;this.chatOrder=0;this.people=new Map();this.queue=[];this.priorityUsed=new Set();this.lastPriority=false;this.prioritySeq=0;this.supporterHall=[];this.slots=Array(30).fill(null);this.time=0;this.round=0;this.energy=0;this.likeGoal=1000;this.effects=[];this.effectId=0;this.giftMap={};this.nextUlt=0;this.log=[];this.pending=0;this.events=new Set();this.openingScaleRound=null;this.openingScaleUntil=null;this.start()}
 effect(kind,label,target=null,amount=0){
   this.effects.push({id:++this.effectId,kind,label,target,amount,at:this.time});
   if(this.effects.length>16)this.effects.shift();
 }
 addLikes(count){this.energy=Math.min(this.likeGoal*3-1,this.energy+count);}
 castGift(id,skill){
   if(!this.offlineSimulator)return 'Skill gift terkunci';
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
   this.until=this.time+75;this.breakUntil=0;this.fill();this.max=160*Math.max(1,this.slots.filter(Boolean).length);this.scaledSlots=Math.max(1,this.slots.filter(Boolean).length);this.scaleUntil=this.time+4;this.hp=Math.max(0,this.max-this.pending);this.pending=0;this.swing=this.time+4;this.hits=0;this.windup=null;this.lastStrike=null;this.bossPosition={x:50,y:43};this.bossMoving=false}
 account(id){if(!this.people.has(id))this.people.set(id,{id,lives:0,bank:0,turns:0});return this.people.get(id)}
 fill(){if(this.breakUntil)return;for(let i=0;i<30&&this.queue.length;i++){if(this.slots[i])continue;let pi=this.queue.findIndex(x=>x.priorityOrder!=null), ni=this.queue.findIndex(x=>x.priorityOrder==null);let priority=pi>=0&&(ni<0||!this.lastPriority);let index=priority?pi:ni;if(priority){for(let j=pi+1;j<this.queue.length;j++)if(this.queue[j].priorityOrder!=null&&this.queue[j].priorityOrder<this.queue[index].priorityOrder)index=j;}let p=this.queue.splice(index,1)[0];delete p.priorityOrder;if(priority)this.priorityUsed.delete(p.id);this.lastPriority=priority;this.slots[i]=p;if(priority&&this.offlineSimulator){p.supporterUntil=this.time+3.25;this.recordSupporter(p.id,'deployment');this.effect('supporterDeploy',p.id,p);}else delete p.supporterUntil;if(this.openingScaleRound===null){this.openingScaleRound=this.round;this.openingScaleUntil=this.time+OPENING_SCALE_SECONDS;this.until=this.time+75;this.swing=this.time+4}if(this.round===this.openingScaleRound?this.time<this.openingScaleUntil:!this.hits){const count=this.slots.filter(Boolean).length;if(count>this.scaledSlots){this.max+=160*(count-this.scaledSlots);this.hp+=160*(count-this.scaledSlots);this.scaledSlots=count}}if(p.rare===undefined){p.rare=this.random()<.01;if(p.rare)this.effect("rare",p.id+" · Kesatria Fajar");}Object.assign(p,{hp:100,shield:Math.min(100,20+p.bank),bank:0,down:0,spent:false,born:this.time,speech:null,next:this.time+.2+this.random(),flash:-10,blockAt:-10,hurtAt:-10})}}
 recordSupporter(id,kind){
  if(!this.offlineSimulator||!this.people.has(id)||!['gift','deployment'].includes(kind))return;
  const i=this.supporterHall.findIndex(x=>x.id===id);
  const row=i===-1?{id,gifts:0,deployments:0}:this.supporterHall.splice(i,1)[0];
  row[kind==='gift'?'gifts':'deployments']++;
  this.supporterHall.unshift(row);
  if(this.supporterHall.length>12)this.supporterHall.length=12;
 }
 leave(i){let p=this.slots[i];if(++p.turns===2)p.lives=Math.min(2,p.lives+1);this.slots[i]=null}
 chat(id,text,eventId){
   const user=id.trim().toLowerCase();
   const message=text.trim().replace(/\s+/gu,' ');
   if(!user||!message)return 'Isi akun dan komentar';
   if(message.toUpperCase()==='JOIN')return this.event(user,'JOIN',eventId);
   return 'Komentar disembunyikan pada Free Raid';
   const player=this.people.get(user);
   if(!player||!this.slots.includes(player))return 'Komentar tampil setelah masuk arena';
   if(eventId&&this.events.has(eventId))return 'Sudah diproses';
   if(eventId)this.events.add(eventId);
   player.speech={order:++this.chatOrder,text:Array.from(message).slice(0,80).join(''),until:this.time+4};
   return 'Komentar tampil di arena';
 }
 event(id,cmd,eventId){if(!['JOIN','SUKA'].includes(cmd.trim().toUpperCase()))return 'Efek gift terkunci pada Free Raid';if(eventId&&this.events.has(eventId))return 'Sudah diproses';if(eventId)this.events.add(eventId);id=id.trim().toLowerCase();if(!id)return 'Isi nama akun';return this.#apply(id,cmd.trim().toUpperCase());}
 simulateAbility(id,cmd){
   if(!this.offlineSimulator||!Object.hasOwn(giftSkills,cmd))return {ok:false,message:'Skill gift terkunci'};
   id=typeof id==='string'?id.trim().toLowerCase():'';
   if(!id||this.breakUntil||this.hp<=0)return {ok:false,message:'Pilih target atau mulai ronde baru'};
   const p=this.people.get(id), active=this.slots.includes(p);
   if(cmd==='PRIORITAS'&&(!p||!this.queue.includes(p)||this.priorityUsed.has(id)))return {ok:false,message:'Prioritas sudah aktif; pilih pemain yang sedang mengantre'};
   if(['PERISAI','NYAWA','BANGKIT'].includes(cmd)&&!active)return {ok:false,message:'Pilih petarung aktif'};
   if(cmd==='BANGKIT'&&(!p.down||p.down<=this.time||p.spent))return {ok:false,message:'Target belum gugur atau sudah memakai revive'};
   if(cmd==='NYAWA'&&p.lives>=2)return {ok:false,message:'Cadangan nyawa penuh'};
   if(cmd==='PERISAI'&&(p.down?p.bank:p.shield)>=100)return {ok:false,message:'Perisai penuh'};
   const message=this.#apply(id,cmd);
   if(cmd==='PRIORITAS')this.effect('priority',id+' · Prioritas Antrean');
   return {ok:true,message};
 }
 #apply(id,cmd){let p=this.account(id),active=this.slots.includes(p),q=this.queue.indexOf(p);
 switch(cmd){
 case 'JOIN':case 'PRIORITAS':if(active)return 'Sudah di arena';if(q>=0&&cmd==='JOIN')return 'Sudah mengantre';if(cmd==='JOIN')this.queue.push(p);else {p.priorityOrder=++this.prioritySeq;this.priorityUsed.add(id);}this.fill();return this.slots.includes(p)?'Masuk arena':'Mengantre';
 case 'SUKA':this.addLikes(250);return '+250 suka';
 case 'JURUS':case 'METEOR':case 'KRISTAL':return this.castGift(id,cmd);
 case 'PERISAI':{
   const k=active&&!p.down?'shield':'bank';
   p[k]=Math.min(100,p[k]+50);
   this.effect('shield',k==='bank'?id+' · Perisai dicadangkan':id+' · Perisai',k==='shield'?p:null);
   return 'Perisai '+p[k];
 }
 case 'BANGKIT':if(active&&p.down&&this.time<p.down&&!p.spent){p.hp=100;p.down=0;p.spent=true;p.shield=p.bank;p.bank=0;this.effect('revive',id+' · Hidup kembali',p);return this.note(id+' hidup kembali')} 
 case 'NYAWA':if(p.lives<2){p.lives++;this.effect('life',id+' · +1 nyawa cadangan');}else{this.effect('life',id+' · Cadangan nyawa penuh');}return 'Cadangan nyawa '+p.lives;
 default:return 'Komentar biasa'}
 }
 attack(p){p.cast=((p.cast??-1)+1)%3;p.crit=this.random()<.15;this.hp=Math.max(this.hits?0:1,this.hp-(p.crit?20:10)*(p.rare?3:1));p.flash=this.time}
 damage(p,n){if(p.down||this.time-p.born<3)return;if(this.random()<.1){p.dodge=this.time;return}let block=Math.min(n,p.shield);if(block)p.blockAt=this.time;if(n>block)p.hurtAt=this.time;p.shield-=block;p.hp=Math.max(0,p.hp-n+block);if(!p.hp){if(p.lives){p.lives--;p.hp=100;this.effect('life',p.id+' · Nyawa cadangan dipakai',p)}else{p.down=this.time+5;this.note(p.id+' gugur')}}}
 tick(dt){this.time+=dt;while(this.effects.length&&this.time-this.effects[0].at>2.8)this.effects.shift();if(this.breakUntil){if(this.time>=this.breakUntil)this.start();return}if(!this.hp||this.time>=this.until){this.note(this.hp?'Waktu habis':'Monster dikalahkan');this.slots.forEach((p,i)=>{if(p)this.leave(i)});this.breakUntil=this.time+3;return}
 this.slots.forEach((p,i)=>{if(!p)return;if(p.down){if(this.time>=p.down)this.leave(i)}else if(this.time>=p.next){p.next=this.time+1;this.attack(p)}});this.fill();
 const fighters=this.slots.filter(p=>p&&!p.down);
 const untilStrike=this.swing-this.time;
 if (!this.windup && fighters.length && untilStrike<=1.65 && this.hp>0) {
   const target=fighters[Math.floor(this.random()*fighters.length)];
   const slot=this.slots.indexOf(target);
   const angle=(slot<10?slot/10:(slot-10)/20)*Math.PI*2;
   const destination={x:50+Math.cos(angle)*18,y:45+Math.sin(angle)*14};
   this.windup={area:(this.hits+1)%5===0||this.hp<this.max*.25,target,destination};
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
   for (const p of area?fighters:fighters.filter(p=>p===target)) this.damage(p,this.hits%5===0?65:area?24:38);
   this.lastStrike={at:this.time,area,target};
   this.windup=null;
   this.swing=this.time+(this.hp<this.max*.25?2:3);
 }
 if(this.time>=this.swing && !fighters.length){this.windup=null;this.swing=this.time+.9}
 if(this.energy>=this.likeGoal&&this.time>=this.nextUlt&&this.hp>0){this.energy-=this.likeGoal;this.nextUlt=this.time+10;this.hp=Math.max(this.hits?0:1,this.hp-250);this.effect("community","Jurus Bersama",null,250);this.note('Jurus Bersama Â· 250')}
 }}


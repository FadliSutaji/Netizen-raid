import {Raid} from '../game/raid.js';
import {normalizeLike} from '../hooks/like-payload.js';
import {BalanceTrial} from './balance.js';
import {GiftMappings,GIFT_FIXTURES} from './supporter.js';
export {normalizeLike};

export const MILESTONES=[
 [100,'Percikan Pertama','#a4e9ff','spark'],[250,'Gema Arena','#cbadff','echo'],
 [500,'Sorak Pertama','#ffe59c','cheer'],[1000,'Tim Terbangun','#8eecc5','banner'],
 [5000,'Gema Persekutuan','#b5b8ff','runes'],[10000,'Cahaya Benteng','#85e3ff','aura'],
 [25000,'Langit Gerhana','#ffaac9','eclipse'],[50000,'Badai Fajar','#ffc083','storm'],
 [100000,'Legenda Raid','#ffdc73','legend'],[250000,'Penjaga Gerbang','#a9e9ff','aura'],
 [500000,'Ordo Fajar','#e7b4ff','runes'],[1000000,'Satu Juta Sorakan','#fff1a7','legend'],
].map(([n,label,color,visual])=>({n,label,color,visual}));
export const PUBLIC_CATALOG=GIFT_FIXTURES;
const safe=n=>Number.isSafeInteger(n)&&n>0;
export class Simulator{
 constructor(random=Math.random){this.random=random;this.generation=0;this.balance='legacy';this.gifts=new GiftMappings();this.reset();}
 reset(){
  this.raid=new Raid(this.random,{offlineSimulator:true});this.trial=new BalanceTrial();
  this.likes=0;this.earned=[];this.latest=null;this.celebrateUntil=0;this.brb=false;this.seq=0;
  this.room=null;this.roomTotal=null;this.sourceMode=null;this.ids=new Set();this.giftReceipts=new Set();this.generation++;
 }
 add(n){
  if(this.brb||!safe(n))return [];
  const before=this.likes;
  this.likes+=Math.min(n,Number.MAX_SAFE_INTEGER-before);
  this.raid.addLikes(Math.min(n,this.raid.likeGoal*3-1));
  const crossed=MILESTONES.filter(x=>x.n>before&&x.n<=this.likes);
  if(crossed.length){
   this.earned.push(...crossed);this.latest=crossed.at(-1);this.celebrateUntil=this.raid.time+4;
  }
  return crossed;
 }
 ingest(p,schema,generation=this.generation){
  if(this.brb||generation!==this.generation)return [];
  const event=normalizeLike(p,schema);
  if(!event||(this.sourceMode&&this.sourceMode!==event.kind))return [];
  this.sourceMode=event.kind;
  if(event.kind==='delta'){
   if(this.ids.has(event.id))return [];
   if(this.ids.size>=4096)this.ids.delete(this.ids.values().next().value);
   this.ids.add(event.id);return this.add(event.count);
  }
  if(this.room&&event.room!==this.room)return [];
  this.room=event.room;
  if(this.roomTotal===null){this.roomTotal=event.total;return [];}
  if(event.total<=this.roomTotal)return [];
  const n=event.total-this.roomTotal;this.roomTotal=event.total;return this.add(n);
 }
 reconnect(){this.roomTotal=null;}
 step(dt){if(!this.brb&&Number.isFinite(dt)&&dt>0){this.trial.expire(this.raid);this.raid.tick(dt);this.trial.expire(this.raid);}}
 setBrb(active){this.brb=!!active;}
 stage(id){
  if(this.brb)return;
  this.raid.effects.length=0;this.raid.start(id);this.trial.expire(this.raid);
 }
 nextRound(){if(!this.brb)this.stage(undefined);}
 join(n){
  if(this.brb||!safe(n))return;
  for(let i=0;i<Math.min(n,32);i++)this.raid.chat('qa'+(++this.seq),'JOIN');
 }
 fillQaRoom(){
  if(this.brb)return;
  if(this.raid.breakUntil||this.raid.hp<=0)this.nextRound();
  const present=this.raid.slots.filter(Boolean).length+this.raid.queue.length;
  this.join(Math.max(0,32-present));
 }
 selectBalance(mode){this.balance=mode==='bounded'?'bounded':'legacy';this.reset();}
 skill(skill,id){return this.brb?{ok:false,message:'BRB aktif · event simulasi ditolak'}:this.balance==='bounded'&&skill!=='PRIORITAS'?this.trial.cast(this.raid,skill,id):this.raid.simulateAbility(id,skill);}
 mappingRows(){return this.gifts.rows();}
 setGiftMapping(id,value){return this.gifts.edit(id,value);}
 saveGiftCatalogMetadata(id,metadata){return this.gifts.evidence(id,metadata);}
 get meteorGiftName(){return this.gifts.rows().find(x=>x.skill==='METEOR'&&x.enabled&&['SIM_SPINNING_SOCCER','SIM_OVERREACT'].includes(x.id))?.name??'Spinning Soccer';}
 set meteorGiftName(name){
  const row=GIFT_FIXTURES.find(x=>x.name===name&&x.skill==='METEOR');
  if(row)this.gifts.edit(row.id,{enabled:true,skill:'METEOR'});
 }
 simulateGift(fixtureId,id){
  if(this.brb||!this.raid.offlineSimulator)return {ok:false,message:'Skill gift terkunci'};
  const row=this.gifts.get(fixtureId);
  if(!row?.enabled)return {ok:false,message:'Fixture gift belum dipetakan atau nonaktif'};
  const target=typeof id==='string'?id.trim().toLowerCase():'';
  if(!this.raid.people.has(target))return {ok:false,message:'Pilih target simulasi'};
  const result=this.skill(row.skill,target);
  if(result.ok)this.raid.recordSupporter(target,'gift');
  return result;
 }
 simulateNamedGift(name,id){
  const row=GIFT_FIXTURES.find(x=>x.name===name);
  return row?this.simulateGift(row.id,id):{ok:false,message:'Nama fixture gift belum dipetakan'};
 }
 ingestGift(packet,id,generation=this.generation){
  if(this.brb||generation!==this.generation||!packet)return {status:'ditolak'};
  const {giftId,sender,streakId,giftType,repeatCount,repeatEnd,eventId}=packet;
  const row=this.gifts.get(giftId);
  if(!row?.enabled)return {status:'ID simulasi tidak dikenal'};
  const who=typeof sender==='string'?sender.trim().toLowerCase():'';
  if(!who||who.length>80)return {status:'ditolak'};
  const streak=giftType===1, receipt=streak?streakId:eventId;
  if(typeof receipt!=='string'||!receipt.trim()||receipt.length>100||streak&&!safe(repeatCount))return {status:'ditolak'};
  if(streak&&repeatEnd!==true&&repeatEnd!==1)return {status:'menunggu final'};
  const key=JSON.stringify([who,receipt.trim(),row.id]);
  if(this.giftReceipts.has(key))return {status:'duplikat'};
  if(this.giftReceipts.size>=512)return {status:'batas receipt tercapai; reset sesi'};
  this.giftReceipts.add(key);
  const result=this.simulateGift(row.id,id);
  return {status:result.ok?'diterapkan':'apresiasi saja',quantity:streak?repeatCount:1};
 }
 prepareRevive(id){
  if(this.brb)return false;
  const p=this.raid.people.get(id);
  if(!p||!this.raid.slots.includes(p))return false;
  Object.assign(p,{hp:0,down:this.raid.time+10,spent:false});
  return true;
 }
}

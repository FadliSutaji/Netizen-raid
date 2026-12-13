// QA hypothesis, independent of gift price and disabled in Free Raid.
const offensive={JURUS:['lightning','Petir',150],METEOR:['meteor','Meteor',220],KRISTAL:['ice','Kristal Es',100]};
const skills=new Set(['JURUS','METEOR','KRISTAL','PERISAI','NYAWA','BANGKIT','PRIORITAS']);
export function balanceFor(n){
 return n<=5?{damageMax:.04,shield:15,duration:4,ice:.30,cooldown:12,max:1}
 :n<=15?{damageMax:.05,shield:24,duration:5,ice:.45,cooldown:10,max:2}
 :{damageMax:.05,shield:34,duration:6,ice:.60,cooldown:8,max:2};
}
const no=message=>({ok:false,message});
export class BalanceTrial{
 constructor(){this.round=null;this.count=new Map();this.last=new Map();this.damage=0;this.shields=new Map();}
 expire(raid){
  for(const [id,x] of this.shields){
   if(x.round===raid.round&&raid.time<x.until)continue;
   if(x.p.born===x.born)x.p.shield=Math.min(x.p.shield,x.base);
   this.shields.delete(id);
  }
 }
 cast(raid,skill,id){
  if(!raid.offlineSimulator)return no('Skill gift terkunci');
  this.expire(raid);
  if(!skills.has(skill)||!id||raid.breakUntil||raid.hp<=0)return no('Ronde atau target tidak valid');
  if(this.round!==raid.round){this.round=raid.round;this.count.clear();this.last.clear();this.damage=0;}
  const p=raid.people.get(id);
  const n=raid.slots.filter(x=>x&&!x.down).length, band=balanceFor(n);
  if(!n)return no('Belum ada petarung aktif');
  const count=this.count.get(skill)??0;
  if(count>=band.max||(['NYAWA','BANGKIT','PRIORITAS'].includes(skill)&&count>=1))return no('Batas skill ronde tercapai');
  if(raid.time-(this.last.get(skill)??-Infinity)<band.cooldown)return no('Skill masih cooldown');
  let message;
  if(offensive[skill]){
   if(!raid.hits)return no('Tunggu serangan bos pertama');
   const [kind,label,base]=offensive[skill];
   const damage=Math.min(base,Math.floor(raid.max*band.damageMax),Math.floor(raid.max*.10)-this.damage,raid.hp-1);
   if(damage<=0)return no('Batas damage ronde atau HP minimum tercapai');
   raid.hp-=damage;this.damage+=damage;
   if(skill==='KRISTAL'&&!raid.windup)raid.swing+=band.ice;
   raid.effect(kind,id+' · '+label,null,damage);
   message=label+' · '+damage+' damage · balance uji';
  }else if(skill==='PERISAI'){
   if(!raid.slots.includes(p)||p.down)return no('Pilih petarung aktif');
   if(this.shields.has(id)||p.shield>=100)return no('Perisai masih aktif atau penuh');
   const base=p.shield; p.shield=Math.min(100,base+band.shield);
   this.shields.set(id,{p,born:p.born,base,round:raid.round,until:raid.time+band.duration});
   raid.effect('shield',id+' · Perisai sementara',p);
   message='Perisai +'+(p.shield-base)+' · '+band.duration+' dtk';
  }else{
   const result=raid.simulateAbility(id,skill);
   if(!result.ok)return result;
   message=result.message;
  }
  this.count.set(skill,count+1);this.last.set(skill,raid.time);
  return {ok:true,message};
 }
}

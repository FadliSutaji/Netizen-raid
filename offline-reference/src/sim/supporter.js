export const SKILLS=Object.freeze(['PRIORITAS','JURUS','PERISAI','KRISTAL','BANGKIT','NYAWA','METEOR']);
export const GIFT_FIXTURES=Object.freeze([
 ['SIM_ROSE','Rose',1,'PRIORITAS','✿','#ff869e','petals','giftRose','Kelopak Apresiasi'],
 ['SIM_BLUE_LIGHTNING','Blue Lightning',1,'JURUS','ϟ','#a6d9ff','bolt','giftLightning','Muatan Langit'],
 ['SIM_POWER_HUG','Power Hug',1,'PERISAI','⬡','#83ebcf','ward','giftHug','Peluk Pelindung'],
 ['SIM_ICE_CREAM','Ice Cream Cone',1,'KRISTAL','❄','#baedff','frost','giftCone','Kristal Dingin'],
 ['SIM_COFFEE','Coffee',1,'BANGKIT','☕','#ffcf93','steam','giftCoffee','Uap Penyemangat'],
 ['SIM_FINGER_HEART','Finger Heart',5,'NYAWA','♥','#ffa3cb','hearts','giftHeart','Denyut Dukungan'],
 ['SIM_SPINNING_SOCCER','Spinning Soccer',5,'METEOR','◉','#ffae71','comet','giftDonut','Orbit Bara'],
 ['SIM_OVERREACT','Overreact',5,'METEOR','◉','#ffae71','comet','giftDonut','Orbit Bara'],
].map(([id,name,coins,skill,icon,color,look,cue,note])=>Object.freeze({id,name,coins,skill,icon,color,look,cue,note})));
const otherMeteor={SIM_SPINNING_SOCCER:'SIM_OVERREACT',SIM_OVERREACT:'SIM_SPINNING_SOCCER'};
export const canonicalGiftFixture=id=>id==='SIM_PERISAI'?'SIM_POWER_HUG':id;
export class GiftMappings {
 #rows=new Map(GIFT_FIXTURES.map(x=>[x.id,{...x,enabled:x.id!=='SIM_OVERREACT',catalogGiftId:'',catalogCoins:null,catalogSource:''}]));
 rows(){return [...this.#rows.values()].map(x=>({...x}));}
 get(id){const row=this.#rows.get(canonicalGiftFixture(id));return row&&{...row};}
 edit(id,next={}){
  const row=this.#rows.get(id);
  if(!row||!next||typeof next!=='object')return false;
  if(next.skill!==undefined&&!SKILLS.includes(next.skill))return false;
  if(next.enabled!==undefined&&typeof next.enabled!=='boolean')return false;
  if(next.skill!==undefined)row.skill=next.skill;
  if(next.enabled!==undefined)row.enabled=next.enabled;
  if(next.enabled===true&&Object.hasOwn(otherMeteor,id))this.#rows.get(otherMeteor[id]).enabled=false;
  return true;
 }
 evidence(id,{giftId,coins,source}={}){
  const row=this.#rows.get(id);
  if(!row||typeof giftId!=='string'||typeof source!=='string')return false;
  const cleanId=giftId.trim(), cleanSource=source.trim();
  if(!cleanId&&!cleanSource&&(coins==null||coins==='')){Object.assign(row,{catalogGiftId:'',catalogCoins:null,catalogSource:''});return true;}
  if(!/^[1-9][0-9]{0,19}$/.test(cleanId)||!cleanSource||cleanSource.length>140||!Number.isSafeInteger(coins)||coins<1||coins>1000000)return false;
  Object.assign(row,{catalogGiftId:cleanId,catalogCoins:coins,catalogSource:cleanSource});
  return true;
 }
}
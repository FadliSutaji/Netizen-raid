const valid=n=>Number.isSafeInteger(n)&&n>0;
const identifier=x=>typeof x==='string'?x.trim():Number.isSafeInteger(x)?String(x):'';
export function likeMessageId(p){
 if(!p||typeof p!=='object')return '';
 const aliases=[p.msgId,p.messageId,p.common?.msgId].filter(x=>x!=null).map(identifier);
 return aliases.length&&aliases[0]&&aliases.every(x=>x===aliases[0])?aliases[0]:'';
}
export function normalizeLike(p,schema){
 if(!p||typeof p!=='object')return null;
 if(schema==='verified-room-total'){
  const room=identifier(p.roomId);
  return room&&Number.isSafeInteger(p.total)&&p.total>=0?{kind:'total',room,total:p.total}:null;
 }
 const id=likeMessageId(p);
 if(!id||!['legacy-delta','current-delta'].includes(schema))return null;
 if(p.likeCount!==undefined&&p.count!==undefined&&p.likeCount!==p.count)return null;
 const count=schema==='legacy-delta'?p.likeCount:p.count;
 return valid(count)?{kind:'delta',id,count}:null;
}

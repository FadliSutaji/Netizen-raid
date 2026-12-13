import {useEffect,useRef,useState} from 'react';

// Local, bounded dedup for Free Raid transport only. Never shares or evicts critical engine IDs.
const FREE_EVENT_LIMIT=4096,GIFT_RECEIPT_LIMIT=512;
function alreadySeen(history,key,limit){
 if(!key)return false;
 if(history.has(key))return true;
 history.add(key);
 if(history.size>limit)history.delete(history.values().next().value);
 return false;
}
const disconnected='Terputus. Periksa TikFinity Desktop lalu coba lagi.';

// Pausing freezes the simulation clock, not JOIN/likes reception.
export function useTikFinity(raid){
 const [status,setStatus]=useState('Belum terhubung');
 const [connected,setConnected]=useState(false);
 const socket=useRef(null);
 const joins=useRef(new Set()),likes=useRef(new Set()),giftReceipts=useRef(new Set());
 useEffect(()=>()=>{const ws=socket.current;socket.current=null;ws?.close();},[]);
 function connect(){
 if(socket.current){const ws=socket.current;socket.current=null;setConnected(false);setStatus(disconnected);ws.close();return;}
 const ws=new WebSocket('ws://127.0.0.1:21213/');
 socket.current=ws;setStatus('Menghubungkan…');
 ws.onopen=()=>{if(socket.current!==ws)return;setConnected(true);setStatus('Terhubung. Menunggu event LIVE.');};
 ws.onclose=()=>{if(socket.current!==ws)return;socket.current=null;setConnected(false);setStatus(disconnected);};
 ws.onmessage=({data})=>{
 if(socket.current!==ws)return;
 let packet;try{packet=JSON.parse(data);}catch{return;}
 const {event,data:p}=packet??{};
 if(!p)return;
 const rawId=p.msgId??p.messageId??p.common?.msgId;
 const id=typeof rawId==='string'?rawId.trim():Number.isSafeInteger(rawId)?String(rawId):'';
 if(event==='chat'){
 const user=String(p.uniqueId??p.user?.uniqueId??'').trim();
 const message=String(p.comment??'').trim();
 if(!user||!message)return;
 if(message.toUpperCase()==='JOIN'&&alreadySeen(joins.current,id&&String(id),FREE_EVENT_LIMIT))return;
 const result=raid.chat(user,message);
 const photo=p.profilePictureUrl??p.user?.profilePictureUrl;
 const player=raid.people.get(user.toLowerCase());
 if(!player)return;
 if(typeof photo==='string'&&/^https?:\/\//i.test(photo))player.photo=photo;
 setStatus(user+' · '+result);
 }
 if(event==='gift'){
 const user=String(p.uniqueId??p.user?.uniqueId??'').trim().toLowerCase();
 const giftId=String(p.giftId??p.giftDetails?.giftId??'').trim();
 const streak=(p.giftType??p.giftDetails?.giftType)==1;
 const allowed=Object.values(raid.giftMap).some(value=>/^\d+$/.test(value)&&value===giftId);
 if(!user||!giftId){setStatus('Gift ditolak: identitas pengirim atau gift ID tidak ada');return;}
 if(!allowed){setStatus('Gift diterima, ditolak: gift ID tidak ada di allowlist');return;}
 const key=streak&&p.groupId?'tf-streak:'+user+':'+giftId+':'+p.groupId:id?'tf-gift:'+id:undefined;
 if(!key){setStatus('Gift diterima, ditolak: ID event tidak ada');return;}
 if(giftReceipts.current.has(key)){setStatus('Gift duplikat diabaikan');return;}
 if(streak&&!(p.repeatEnd===true||p.repeatEnd===1)){setStatus('Gift diterima, streak digabung');return;}
 alreadySeen(giftReceipts.current,key,GIFT_RECEIPT_LIMIT);
 setStatus('Gift diterima; efek gameplay dan kosmetik terkunci pada Free Raid');
 return;
 }
 if(event==='like'){
 const count=Number(p.likeCount);
 if(!Number.isSafeInteger(count)||count<1)return;
 if(!id){setStatus('Suka belum dihitung: ID event tidak ada');return;}
 if(alreadySeen(likes.current,id,FREE_EVENT_LIMIT))return;
 raid.addLikes(count);setStatus('+'+count+' suka diterima');
 }
 };
 }
 return {connect,connected,status};
}


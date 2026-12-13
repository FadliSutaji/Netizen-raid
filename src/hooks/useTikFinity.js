import {useEffect,useRef,useState} from 'react';

const LIMIT=4096, GIFT_LIMIT=512, TYPES=['member','chat','like','share','follow','gift'];
const OBSERVED_TYPES=[...TYPES,'roomUser','subscribe'];
const handle=value=>typeof value==='string'?value.trim().replace(/^@/,'').toLowerCase():'';
const disconnected='Terputus. Periksa TikFinity Desktop lalu coba lagi.';
const emptyDiagnostics=()=>({counts:Object.fromEntries(OBSERVED_TYPES.map(t=>[t,0])),missingIdentity:0,accepted:0,rejected:0,duplicate:0,ignored:0,malformed:0,history:[]});

// Aggregate diagnostics never retain account names, message contents, IDs or photos.
export function useTikFinity(raid,onStats=()=>{}){
 const [status,setStatus]=useState('Belum terhubung');
 const [connected,setConnected]=useState(false);
 const [diagnostics,setDiagnostics]=useState(emptyDiagnostics);
 const socket=useRef(null), joins=useRef(new Set()), likes=useRef(new Set()), giftReceipts=useRef(new Set()), diag=useRef(emptyDiagnostics());
 function record(type,outcome,missing=false){
  const d=diag.current;
  if(OBSERVED_TYPES.includes(type))d.counts[type]++;
  if(missing)d.missingIdentity++;
  d[outcome]++;
  d.history.push({type,outcome,missingIdentity:missing});
  if(d.history.length>50)d.history.shift();
  setDiagnostics({ ...d, counts:{...d.counts},history:[...d.history] });
 }
 const excludedHost=useRef(null);
 if(excludedHost.current===null){
  try{excludedHost.current=handle(localStorage.getItem('netizen.excludedHost'));}
  catch{excludedHost.current='';}
 }
 function configureHost(value){
  excludedHost.current=handle(value);
  try{localStorage.setItem('netizen.excludedHost',excludedHost.current);}catch{}
  setStatus(excludedHost.current?'Pengecualian host disimpan. Berlaku untuk registrasi berikutnya.':'Pengecualian host dikosongkan.');
 }
 function remember(set,key,limit){set.add(key);if(set.size>limit)set.delete(set.values().next().value);}
 // Both verified recovery and transport use the same registration and identity dedup path.
 function register(user){
  const normalized=handle(user);
  if(!normalized||normalized.length>128||!/^[-.\p{L}\p{N}_]+$/u.test(normalized))return 'rejected';
  if(normalized===excludedHost.current)return 'ignored';
  const existing=raid.people.get(normalized);
  if(existing&&(raid.slots.includes(existing)||raid.queued.has(normalized))){existing.lastActive=raid.time;return 'duplicate';}
  const result=raid.chat(normalized,'JOIN');
  if(result.startsWith('Antrean penuh')||result.startsWith('Kapasitas akun')||result.startsWith('Isi nama'))return 'rejected';
  if(typeof onStats==='function')onStats();
  return 'accepted';
 }
 function recover(user,verified,observedType){
  const missing=!handle(user);
  const outcome=verified===true&&TYPES.includes(observedType)?register(user):'rejected';
  record(TYPES.includes(observedType)?'manual/'+observedType:'manual',outcome,missing);
  setStatus(outcome==='accepted'?'Pemulihan masuk berhasil':outcome==='duplicate'?'Akun sudah di arena atau antrean':'Pemulihan ditolak. Verifikasi akun dan periksa kapasitas.');
  return outcome;
 }
 useEffect(()=>()=>{const ws=socket.current;socket.current=null;ws?.close();},[]);
 function connect(){
  if(socket.current){const ws=socket.current;socket.current=null;setConnected(false);setStatus(disconnected);ws.close();return;}
  const ws=new WebSocket('ws://127.0.0.1:21213/');socket.current=ws;setStatus('Menghubungkan.');
  ws.onopen=()=>{if(socket.current!==ws)return;setConnected(true);setStatus('Terhubung. Menunggu event LIVE.');};
  ws.onclose=()=>{if(socket.current!==ws)return;socket.current=null;setConnected(false);setStatus(disconnected);};
  ws.onmessage=({data})=>{
   if(socket.current!==ws)return;
   let packet;try{packet=JSON.parse(data);}catch{record('packet','malformed');return;}
   const {event,data:p}=packet??{};
   if(typeof event!=='string'||!p||typeof p!=='object'||Array.isArray(p)){record('packet','malformed');return;}
   if(!TYPES.includes(event)){record(OBSERVED_TYPES.includes(event)?event:'other','ignored');return;}
   const candidate=p.uniqueId??p.user?.uniqueId;
   const user=handle(candidate);
   const rawId=p.msgId??p.messageId??p.common?.msgId;
   const id=typeof rawId==='string'?rawId.trim():Number.isSafeInteger(rawId)?String(rawId):'';
   const key=id&&id.length<=160?event+':'+id:'';
   let outcome;
   if(event==='like'&&id&&likes.current.has(id)){record(event,'duplicate',!user);return;}
   if(key&&joins.current.has(key))outcome='duplicate';
   else {
    outcome=register(user);
    if(key&&outcome!=='rejected')remember(joins.current,key,LIMIT);
   }
   record(event,outcome,!user);
   if(user&&outcome!=='rejected'){
    const photo=p.profilePictureUrl??p.user?.profilePictureUrl;
    const player=raid.people.get(user.toLowerCase());
    if(player&&typeof photo==='string'&&/^https?:\/\//i.test(photo)&&player.photo!==photo){player.photo=photo;if(typeof onStats==='function')onStats();}
   }
   if(event==='gift'){
    const giftId=String(p.giftId??p.giftDetails?.giftId??'').trim(), streak=(p.giftType??p.giftDetails?.giftType)==1;
    const allowed=Object.values(raid.giftMap).some(value=>/^\d+$/.test(value)&&value===giftId);
    if(!user||!giftId){setStatus('Gift ditolak: identitas pengirim atau gift ID tidak ada');return;}
    if(!allowed){setStatus('Gift diterima, ditolak: gift ID tidak ada di allowlist');return;}
    const giftKey=streak&&p.groupId?'tf-streak:'+user.toLowerCase()+':'+giftId+':'+p.groupId:id?'tf-gift:'+id:undefined;
    if(!giftKey){setStatus('Gift diterima, ditolak: ID event tidak ada');return;}
    if(giftReceipts.current.has(giftKey)){setStatus('Gift duplikat diabaikan');return;}
    if(streak&&!(p.repeatEnd===true||p.repeatEnd===1)){setStatus('Gift diterima, streak digabung');return;}
    remember(giftReceipts.current,giftKey,GIFT_LIMIT);setStatus('Gift diterima; efek gameplay dan kosmetik terkunci pada Free Raid');return;
   }
   if(event==='like'){
    const count=Number(p.likeCount);if(!Number.isSafeInteger(count)||count<1)return;
    if(!id){setStatus('Suka belum dihitung: ID event tidak ada');return;}
    if(id.length>160||likes.current.has(id))return;
    if(likes.current.size>=262144){setStatus('Batas ID suka sesi tercapai');return;}
    likes.current.add(id);raid.addLikes(count);if(typeof onStats==='function')onStats();setStatus('+'+count+' suka diterima');return;
   }
   setStatus(outcome==='accepted'?'Penonton masuk arena atau antrean':outcome==='duplicate'?'Penonton sudah terdaftar':'Event tanpa identitas atau antrean penuh');
  };
 }
 return {connect,connected,status,diagnostics,recover,configureHost,excludedHost:excludedHost.current,fixtureLocked:()=>!!socket.current};
}


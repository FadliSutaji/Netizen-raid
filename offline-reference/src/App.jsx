import React,{useEffect,useState,useRef} from 'react';
import {Raid} from './game/raid';
import Arena from './components/Arena';
import HostPanel from './components/HostPanel';
import {useTikFinity} from './hooks/useTikFinity';

export default function App(){
 const [raid]=useState(()=>new Raid());
 const [,refresh]=useState(0);
 const [paused,setPaused]=useState(false),[broadcast,setBroadcast]=useState(false);
 const [account,setAccount]=useState('fadli'),[comment,setComment]=useState('JOIN');
 const [reply,setReply]=useState('Kirim JOIN untuk masuk arena.');
 const batch=useRef(0),pauseRef=useRef(false);
 const {status,connected,connect}=useTikFinity(raid);
 useEffect(()=>{
 let id,last=performance.now();
 function tick(now){if(!pauseRef.current){raid.tick(Math.min(.15,(now-last)/1000));refresh(n=>n+1);}last=now;id=requestAnimationFrame(tick);}
 id=requestAnimationFrame(tick);
 function esc(e){if(e.key==='Escape')setBroadcast(false);}
 window.addEventListener('keydown',esc);
 return ()=>{cancelAnimationFrame(id);window.removeEventListener('keydown',esc);};
 },[raid]);
 function act(cmd){setReply(paused?'Lanjutkan simulasi dulu':raid.event(account,cmd));}
 function sendChat(message){setReply(paused?'Lanjutkan simulasi dulu':raid.chat(account,message));}
 function demo(n){if(!paused)for(let i=0;i<n;i++)raid.event('bot'+(++batch.current),'JOIN');}
 useEffect(()=>{document.body.classList.toggle('broadcast',broadcast);},[broadcast]);
 return <main><Arena {...{raid,broadcast,setBroadcast,setAccount}}/><HostPanel {...{raid,paused,setBroadcast,connect,connected,status,account,setAccount,comment,setComment,act,sendChat,reply,demo}} pause={()=>{pauseRef.current=!paused;setPaused(!paused);}}/></main>;
}

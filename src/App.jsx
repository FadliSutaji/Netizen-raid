import React,{useEffect,useState,useRef} from 'react';
import {Raid} from './game/raid';
import Arena from './components/Arena';
import HostPanel from './components/HostPanel';
import {useTikFinity} from './hooks/useTikFinity';

import {createGameAudio} from './audio/game-audio.js';
import {createHybridRenderer} from './audio/hybrid-renderer.js';
import {audioSnapshot} from './game/likes.js';

export default function App(){
 const [session,setSession]=useState(0);
 return <Pilot key={session} reset={()=>setSession(n=>n+1)}/>;
}
function Pilot({reset}){
 const clockReset=useRef(0);
 const [audio]=useState(()=>createGameAudio({
  offlineSimulator:false,
  createRenderer:ctx=>createHybridRenderer(ctx,ctx.destination)
 }));
 const [sound,setSound]=useState(false);
 const [raid]=useState(()=>new Raid());
 const [,refresh]=useState(0);
 const [paused,setPaused]=useState(false),[broadcast,setBroadcast]=useState(()=>['arena','cinema','hybrid'].includes(new URLSearchParams(location.search).get('portrait')));
 const [account,setAccount]=useState('fadli'),[comment,setComment]=useState('JOIN');
 const [reply,setReply]=useState('Kirim JOIN untuk masuk arena.');
 const batch=useRef(0),pauseRef=useRef(false);
 const dirty=useRef(false);
 const {status,connected,connect,fixtureLocked,diagnostics,recover,configureHost,excludedHost}=useTikFinity(raid,()=>{dirty.current=true;});
 useEffect(()=>{
 let id,last=performance.now(),debt=0,paint=last;
 audio.observe(audioSnapshot(raid,false));
 function tick(now){
  if(clockReset.current>last){last=clockReset.current;debt=0;}
  const elapsed=Math.max(0,(now-last)/1000);
  last=now;
  if(!pauseRef.current){
   debt=Math.min(1,debt+elapsed);
   while(debt>=1/60){
    raid.tick(1/60);
    audio.observe(audioSnapshot(raid,false));
    debt-=1/60;
   }
  } else {
   debt=0;
   audio.observe(audioSnapshot(raid,true));
  }
  if(now-paint>=1000/30-1&&(!pauseRef.current||dirty.current)){
   dirty.current=false;
   paint=now;
   refresh(n=>n+1);
  }
  id=requestAnimationFrame(tick);
 }
 id=requestAnimationFrame(tick);
 function esc(e){if(e.key==='Escape')setBroadcast(false);}
 window.addEventListener('keydown',esc);
 return ()=>{cancelAnimationFrame(id);void audio.dispose();window.removeEventListener('keydown',esc);};
 },[raid,audio]);
 function act(cmd){if(fixtureLocked())return;setReply(paused?'Lanjutkan simulasi dulu':raid.event(account,cmd));}
 function sendChat(message){if(fixtureLocked())return;setReply(paused?'Lanjutkan simulasi dulu':raid.chat(account,message));}
 function demo(n){if(!paused&&!fixtureLocked())for(let i=0;i<n;i++)raid.event('bot'+(++batch.current),'JOIN');}
 useEffect(()=>{document.body.classList.toggle('broadcast',broadcast);},[broadcast]);
 return <main><Arena {...{raid,broadcast,setBroadcast,setAccount}}/><HostPanel syntheticLocked={fixtureLocked()} audioControls={<><button onClick={async()=>{try{setSound(await audio.toggle());}catch{setReply("Audio belum diizinkan.");}}}>{sound?"Mute audio":"Nyalakan audio"}</button><button onClick={reset}>Reset sesi</button><p>Total suka sesi { (raid.totalLikes??0).toLocaleString("id-ID") }</p></>} {...{raid,paused,setBroadcast,connect,connected,status,diagnostics,recover,configureHost,excludedHost,account,setAccount,comment,setComment,act,sendChat,reply,demo}} pause={()=>{clockReset.current=performance.now();pauseRef.current=!paused;setPaused(!paused);}}/></main>;
}



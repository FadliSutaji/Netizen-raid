import React from 'react';

import {stages} from '../game/stages';

export default function HostPanel({raid,paused,pause,setBroadcast,connect,connected,status,account,setAccount,comment,setComment,act,sendChat,reply,demo}){
 return <aside className="host-panel" aria-label="Meja pemandu">
 <div className="host-heading"><h1>Meja pemandu</h1><p><strong>{raid.slots.filter(Boolean).length}/30</strong> petarung · {raid.people.size} akun</p></div>
 <div className="host-actions"><button className="host-primary" onClick={()=>setBroadcast(true)}>Tampilkan arena siaran</button><button onClick={connect}>{connected?'Putuskan TikFinity':'Hubungkan TikFinity'}</button></div><output className="connection-status" aria-live="polite">{status}</output>
 <section className="host-section" aria-labelledby="test-title"><h2 id="test-title">Uji interaksi</h2>
 <label>Akun simulasi<input value={account} maxLength={24} onChange={e=>setAccount(e.target.value)}/></label>
 <form onSubmit={e=>{e.preventDefault();sendChat(comment);}}><label>Komentar<input value={comment} maxLength={80} onChange={e=>setComment(e.target.value)}/></label>
 <div id="commands"><button>Kirim komentar</button></div></form>
 <output aria-live="polite">{reply}</output><div className="host-gifts">
 <button onClick={()=>act('SUKA')}>+250 suka</button><span>Efek gift terkunci · Free Raid</span>
 </div></section>
 <details><summary>Pengaturan gift dan suka</summary>
 <label>Target suka per Jurus Bersama<input type="number" min="1" max="1000000" defaultValue={raid.likeGoal} onBlur={e=>{
  raid.likeGoal=Math.min(1000000,Math.max(1,Math.floor(Number(e.target.value)||1000)));
  raid.energy=Math.min(raid.energy,raid.likeGoal*3-1);
  e.target.value=raid.likeGoal;
 }}/></label>
 </details>
 <section className="host-section" aria-labelledby="session-title"><h2 id="session-title">Arena dan sesi</h2><label className="stage-preview">Uji stage <select value={raid.stage.id} disabled={paused||connected} onChange={e=>{
  raid.effects.length=0;
  raid.start(Number(e.target.value));
 }}>
 {stages.map(stage=><option key={stage.id} value={stage.id}>{stage.name}</option>)}
 </select></label>
 <div className="host-queue"><h3>Antrean <strong>{raid.queue.length}</strong></h3><p>{raid.queue.slice(0,5).map(p=>p.id).join(' → ')||'Kosong'}</p></div>
 <h3>Aktivitas arena</h3><div id="feed">{raid.log.slice(0,4).join('\n')||'Pertarungan dimulai'}</div>
 <button type="button" disabled={paused||connected||!!raid.breakUntil} onClick={()=>{
   demo(raid.slots.filter(p=>!p).length);
   const messages=['Ayo tim!','Tanduknya gede banget','Gas dari kiri','Aku jaga sini','Perisaiku siap'];
   raid.slots.forEach((player,i)=>{if(player)raid.chat(player.id,messages[i%messages.length]);});
 }}>Uji 30 komentar serentak</button>
 <section id="controls"><button onClick={pause}>{paused?'Lanjutkan':'Jeda'}</button><button onClick={()=>demo(12)}>+12 bot</button><button onClick={()=>demo(1000)}>+1.000 bot</button></section></section>
 </aside>;
}

import React, {useState} from 'react';

import {stages} from '../game/stages';

export default function HostPanel({syntheticLocked,audioControls,raid,paused,pause,setBroadcast,connect,connected,status,diagnostics,recover,configureHost,excludedHost,account,setAccount,comment,setComment,act,sendChat,reply,demo}){
 const [recoveryUser,setRecoveryUser]=useState(''),[recoveryType,setRecoveryType]=useState(''),[verified,setVerified]=useState(false),[recoveryResult,setRecoveryResult]=useState('');
 return <aside className="host-panel" aria-label="Meja pemandu">
 <div className="host-heading"><h1>Meja pemandu</h1><p><strong>{raid.slots.filter(Boolean).length}/30</strong> petarung · {raid.people.size} akun</p></div>
 <div className="host-actions"><button className="host-primary" onClick={()=>setBroadcast(true)}>Tampilkan arena siaran</button><button onClick={connect}>{connected?'Putuskan TikFinity':'Hubungkan TikFinity'}</button></div><output className="connection-status" aria-live="polite">{status}</output>
 <details className="host-section"><summary>Diagnostik masuk</summary>
 <p>Event: {Object.entries(diagnostics.counts).map(([type,n])=>`${type}: ${n}`).join(' · ')}</p>
 <p>Masuk: {diagnostics.accepted} · Sudah terdaftar: {diagnostics.duplicate} · Ditolak: {diagnostics.rejected} · Identitas kosong: {diagnostics.missingIdentity} · Diabaikan: {diagnostics.ignored} · Paket tak valid: {diagnostics.malformed}</p>
 <p>Riwayat terakhir: {diagnostics.history.map(item=>`${item.type}: ${item.outcome}`).join(' · ')||'Belum ada event'}</p>
 <form onSubmit={e=>{e.preventDefault();configureHost(new FormData(e.currentTarget).get('host'));}}>
  <label>Akun host dikecualikan<input name="host" defaultValue={excludedHost} maxLength={128} placeholder="@username host"/></label>
  <button>Simpan pengecualian</button>
 </form>
 <form onSubmit={e=>{e.preventDefault();setRecoveryResult(recover(recoveryUser,verified,recoveryType));setVerified(false);}}>
 <label>Akun yang terlihat di LIVE<input value={recoveryUser} maxLength={128} onChange={e=>{setRecoveryUser(e.target.value);setVerified(false);}}/></label>
 <label>Event yang terlihat di LIVE<select value={recoveryType} onChange={e=>{setRecoveryType(e.target.value);setVerified(false);}}>
 <option value="">Pilih event yang benar-benar terlihat</option><option value="chat">Komentar</option><option value="member">Tiba di LIVE</option><option value="like">Suka dengan identitas</option><option value="follow">Follow</option><option value="share">Share</option><option value="gift">Gift</option>
 </select></label>
 <label><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> Saya sudah memeriksa username dan event ini di LIVE</label>
 <button disabled={!verified||!recoveryUser.trim()||!recoveryType}>Pulihkan masuk</button><output aria-live="polite">{recoveryResult}</output>
 </form></details>
 <section className="host-section" aria-labelledby="test-title"><h2 id="test-title">Uji interaksi</h2>
 <label>Akun simulasi<input value={account} maxLength={24} onChange={e=>setAccount(e.target.value)}/></label>
 <form onSubmit={e=>{e.preventDefault();sendChat(comment);}}><label>Komentar<input value={comment} maxLength={80} onChange={e=>setComment(e.target.value)}/></label>
 <div id="commands"><button disabled={syntheticLocked||paused}>Kirim komentar</button></div></form>
 <output aria-live="polite">{reply}</output><div className="host-gifts">
 <button disabled={syntheticLocked||paused} onClick={()=>act('SUKA')}>+250 suka</button><span>Efek gift terkunci · Free Raid</span>
 </div></section>
 <details><summary>Pengaturan gift dan suka</summary>
 <label>Target suka per Jurus Bersama<input type="number" min="1" max="1000000" defaultValue={raid.likeGoal} onBlur={e=>{
  raid.likeGoal=Math.min(1000000,Math.max(1,Math.floor(Number(e.target.value)||1000)));
  raid.energy=Math.min(raid.energy,raid.likeGoal*3-1);
  e.target.value=raid.likeGoal;
 }}/></label>
 </details>
 <section className="host-section">{audioControls}</section><section className="host-section" aria-labelledby="session-title"><h2 id="session-title">Arena dan sesi</h2><label className="stage-preview">Uji stage <select value={raid.stage.id} disabled={paused||connected} onChange={e=>{
  raid.effects.length=0;
  raid.start(Number(e.target.value));
 }}>
 {stages.map(stage=><option key={stage.id} value={stage.id}>{stage.name}</option>)}
 </select></label>
 <div className="host-queue"><h3>Antrean <strong>{raid.queue.length}</strong></h3><p>{raid.queue.slice(0,5).map(p=>p.id).join(' → ')||'Kosong'}</p></div>
 <h3>Aktivitas arena</h3><div id="feed">{raid.log.slice(0,4).join('\n')||'Pertarungan dimulai'}</div>
 <button type="button" disabled={paused||syntheticLocked||!!raid.breakUntil} onClick={()=>{
   demo(raid.slots.filter(p=>!p).length);
   const messages=['Ayo tim!','Tanduknya gede banget','Gas dari kiri','Aku jaga sini','Perisaiku siap'];
   raid.slots.forEach((player,i)=>{if(player)raid.chat(player.id,messages[i%messages.length]);});
 }}>Uji 30 komentar serentak</button>
 <section id="controls"><button onClick={pause}>{paused?'Lanjutkan':'Jeda'}</button><button disabled={syntheticLocked||paused} onClick={()=>demo(12)}>+12 bot</button><button disabled={syntheticLocked||paused} onClick={()=>demo(1000)}>+1.000 bot</button></section></section>
 </aside>;
}


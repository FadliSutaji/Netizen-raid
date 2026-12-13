import React,{useEffect,useRef,useState} from 'react';
import Arena from '../components/Arena';
import {stages} from '../game/stages.js';
import {Simulator,MILESTONES} from './session.js';
import {GiftCatalog,GiftMappingEditor,SupporterSpotlight,SupporterHall} from './SupporterControls.jsx';
import Fx,{skillFx} from './Fx.jsx';
import {balanceFor} from './balance.js';
import {createGameAudio} from '../audio/game-audio.js';
import {createHybridRenderer} from '../audio/hybrid-renderer.js';
const fmt=n=>n.toLocaleString('id-ID');
const abilities=[
 ['JURUS','Petir','150 damage','ϟ','lightning'],['PERISAI','Perisai','+50 perisai · maks. 100','⬡','shield'],
 ['METEOR','Meteor','220 damage','✦','meteor'],['KRISTAL','Kristal Es','100 damage · jeda boss kondisional','❄','ice'],
 ['NYAWA','Nyawa Tambahan','+1 cadangan · maks. 2','♥','life'],
 ['BANGKIT','Hidup Kembali','Pulihkan petarung yang sedang gugur','✚','revive'],
 ['PRIORITAS','Prioritas Antrean','Rose 1 koin · antrean prioritas FIFO, satu kali masuk · simulasi','⇡','priority'],
];
export default function SimulatorApp(){
 const [sim]=useState(()=>{const x=new Simulator();x.join(12);return x;});
 const [audio]=useState(()=>createGameAudio({createRenderer:ctx=>createHybridRenderer(ctx,ctx.destination,{allowSimulatorGift:true})}));
 const mixStats=audio.stats;
 const [target,setTarget]=useState('qa1'),[custom,setCustom]=useState('700'),[photo,setPhoto]=useState('');
 const [sound,setSound]=useState(false),[busy,setBusy]=useState(false),[preview,setPreview]=useState(null);
 const [status,setStatus]=useState('Pilih skill atau tambahkan likes untuk memulai.');
 const [,rerender]=useState(0),refresh=()=>rerender(n=>n+1);
 const scenario=useRef(null),previewSeq=useRef(0);
 const burstTimer=useRef(null),previewTimer=useRef(null),runTimer=useRef(null);
 const stop=()=>{clearInterval(runTimer.current);runTimer.current=null;setBusy(false);};
 useEffect(()=>{
  let frame,last=performance.now(),prev=0;
  function tick(now){
   sim.step(Math.min(.12,Math.max(0,(now-last)/1000)));last=now;
   const drill=scenario.current;
   if(drill&&!sim.brb){
    const r=sim.raid;
    if(!drill.fire&&r.time>=3.6&&drill.n===30){sim.skill('PERISAI','qa1');drill.fire=true;}
    if(!drill.hit&&r.hits>0){
     drill.hit=true;sim.add(drill.n===30?1100:drill.n===10?1000:100);
     if(drill.n===30)drill.giftAt=r.time+.28;
     setStatus(drill.n===30?'Ramai: bos menyerang · gift Petir · +1.100 suka · Jurus Bersama menyusul.':drill.n===10?'Normal: sepuluh petarung · serangan bos · +1.000 suka · Jurus Bersama menyusul.':'Sepi: satu petarung · serangan bos · milestone 100 suka.');
    }
    if(drill.giftAt&&r.time>=drill.giftAt){sim.skill('JURUS','qa1');drill.giftAt=null;}
    if(!drill.million&&drill.n===30&&r.time>6&&r.hits>0){
     drill.million=true;sim.add(998900);
     setStatus('Ramai: 1.000.000 suka sesi · milestone tidak menaikkan damage.');
    }
    if(r.time>10||r.round>drill.round)scenario.current=null;
   }
   audio.observe(sim);
   if(now-prev>34){prev=now;refresh();}
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);clearInterval(runTimer.current);clearTimeout(burstTimer.current);clearTimeout(previewTimer.current);void audio.dispose();};
 },[sim,audio]);
 function likes(n){
  if(sim.brb){setStatus('BRB aktif · likes simulasi ditolak.');return;}
  if(!Number.isSafeInteger(n)||n<1||n>1000000){setStatus('Masukkan angka bulat antara 1 dan 1.000.000.');return;}
  const m=sim.add(n);
  audio.observe(sim);
  setStatus(m.length?`+${fmt(n)} suka · ${m.at(-1).label}`:`+${fmt(n)} suka simulasi`);
  refresh();
 }
 function continuous(){
  if(busy){stop();return;}if(sim.brb)return;
  let left=12;setBusy(true);
  runTimer.current=setInterval(()=>{if(!sim.brb)likes(25);if(!--left||sim.brb)stop();},500);
 }
 function burst(){
  if(sim.brb)return;
  stop();clearTimeout(burstTimer.current);likes(10000);
 }
 function choose(k){
  const res=sim.skill(k,target);
  // Same authoritative effect sends its cue and visual highlight.
  audio.observe(sim);
  setStatus(res.message);refresh();
 }
 function toggleBrb(){
  scenario.current=null;stop();clearTimeout(burstTimer.current);setPreview(null);
  sim.setBrb(!sim.brb);audio.observe(sim);setStatus(sim.brb?'BRB aktif · event baru ditolak.':'Ronde dilanjutkan; event BRB tidak diputar ulang.');refresh();
 }
 function startDrill(n){
  if(sim.brb)return;
  stop();setPreview(null);sim.reset();sim.join(n);audio.observe(sim);
  setTarget('qa1');scenario.current={n,round:sim.raid.round};setStatus('Skenario '+n+' pemain · mulai');refresh();
 }
 const latestFx=sim.raid.effects.filter(e=>skillFx[e.kind]&&sim.raid.time-e.at<1.35).at(-1);
 const fx=latestFx?skillFx[latestFx.kind]:null;
 const entrance=sim.raid.effects.findLast(e=>e.kind==='supporterDeploy'&&sim.raid.time-e.at<2.6&&sim.raid.slots.includes(e.target));
 const giftRows=sim.mappingRows();
 function previewFixture(row){
  if(sim.brb)return;
  clearTimeout(previewTimer.current);setPreview({...row,seq:++previewSeq.current});audio.preview(row.cue);
  previewTimer.current=setTimeout(()=>setPreview(null),1750);setStatus('Preview apresiasi: '+row.name+' · '+row.note);
 }
 function applyFixture(row){
  const result=sim.simulateGift(row.id,target);audio.observe(sim);
  if(result.ok&&row.skill==='PRIORITAS')audio.preview(row.cue);
  setStatus(row.name+' · '+result.message);refresh();
 }
 const band=balanceFor(sim.raid.slots.filter(x=>x&&!x.down).length);
 const r=sim.raid, next=MILESTONES.find(x=>x.n>sim.likes),previous=sim.earned.at(-1)?.n??0;
 const progress=next?(sim.likes-previous)/(next.n-previous):1;
 const celebrate=!sim.brb&&sim.latest&&r.time<sim.celebrateUntil?sim.latest:null;
 return <main className="sim-shell">
  <div className="sim-left">
   <header className="sim-title"><span>NETIZEN RAID / QA</span><strong>SIMULATOR OFFLINE</strong></header>
   <div className="sim-board">
    <Arena raid={r} broadcast={false} setBroadcast={()=>{}} setAccount={setTarget}/>
    {celebrate&&<div className="sim-celebrate" key={celebrate.n} data-look={celebrate.visual} style={{'--glow':celebrate.color}}>
      <i/><p><b>{celebrate.label}</b><span>{fmt(celebrate.n)} suka sesi</span></p>
    </div>}
    {fx&&!sim.brb&&!(r.windup&&r.swing-r.time<.65)&&<Fx key={latestFx.id} look={fx[0]} color={fx[1]} label={fx[2]} />}
    {preview&&!sim.brb&&<Fx key={preview.seq} lane="gift" look={preview.look} color={preview.color} label={preview.note} detail={preview.name+' · apresiasi saja'} />}
    {entrance&&!sim.brb&&!(r.windup&&r.swing-r.time<.65)&&<SupporterSpotlight key={entrance.id} event={entrance}/>}
    {sim.brb&&<div className="sim-brb"><b>SEBENTAR LAGI</b><span>BRB · simulasi dijeda</span></div>}
   </div>
  </div>
  <aside className="sim-console" aria-label="Kontrol simulator">
   <header><span>MODE UJI</span><h1>Interactive Raid</h1><p>Tidak terhubung ke TikTok atau TikFinity. Tidak ada gift, likes, atau transaksi sungguhan.</p></header>
   <div className="sim-buttons sim-toolbar">
    <button className="sim-accent" onClick={async()=>{try{setSound(await audio.toggle());}catch{setStatus('Browser belum mengizinkan audio.');}}}>{sound?'Matikan audio uji':'Nyalakan audio uji'}</button>
    <button onClick={toggleBrb}>{sim.brb?'Lanjut dari BRB':'Masuk BRB'}</button>
    <button onClick={()=>{scenario.current=null;stop();clearTimeout(burstTimer.current);setPreview(null);sim.reset();sim.join(12);audio.observe(sim);setTarget('qa1');setStatus('Sesi simulasi baru.');refresh();}}>Reset sesi</button>
   </div>
   <section className="sim-section" aria-label="Skenario human QA">
    <h2>QA Audio C Hybrid</h2>
    <div className="sim-buttons"><button onClick={()=>startDrill(1)}>Uji sepi · 1 pemain</button><button onClick={()=>startDrill(10)}>Uji normal · 10 pemain</button><button onClick={()=>startDrill(30)}>Uji ramai · 30 pemain</button></div>
    <label>Profil gameplay<select aria-label="Profil gameplay" value={sim.balance} onChange={e=>{scenario.current=null;stop();setPreview(null);sim.selectBalance(e.target.value);sim.join(12);audio.observe(sim);setTarget('qa1');setStatus('Profil diubah; sesi uji dimulai ulang.');refresh();}}>
     <option value="legacy">Baseline QA pertama</option><option value="bounded">Eksperimen balance berbatas</option>
    </select></label>
    {sim.balance==='bounded'&&<p className="sim-caption">Damage maks. {Math.round(band.damageMax*100)}% per hit dan 10% per ronde, tidak last hit. Perisai +{band.shield} / {band.duration} dtk · cooldown {band.cooldown} dtk · cap {band.max} per skill.</p>}
    <p className="sim-caption" id="mix-stats" data-cues={JSON.stringify(mixStats.byName)}>C Hybrid: {mixStats.played} cue · {mixStats.critical} prioritas · peak {mixStats.peak}/10 suara.</p>
   </section>
   <section aria-label="Progress likes" className="sim-section">
    <h2>Likes & Jurus Bersama</h2>
    <div className="sim-meters">
     <div><span>Suka kumulatif sesi</span><strong id="session-likes">{fmt(sim.likes)}</strong></div>
     <div><span>Energi tempur</span><strong id="combat-energy">{fmt(r.energy)} / {fmt(r.likeGoal)}</strong></div>
    </div>
    <label className="sim-next">{next?`Milestone berikut: ${fmt(next.n)} · ${next.label}`:'Semua milestone prototipe tercapai'}<progress aria-label="Progress milestone sesi" max="1" value={progress}/></label>
    <div className="sim-buttons">
     {[1,100,250,1000,5000,10000].map(n=><button key={n} onClick={()=>likes(n)}>+{fmt(n)} suka</button>)}
     <button onClick={continuous}>{busy?'Stop likes kontinu':'Likes kontinu · +25 / 0,5 dtk'}</button>
     <button onClick={burst}>Burst +10.000</button>
    </div>
    <form className="sim-inline" onSubmit={e=>{e.preventDefault();likes(Number(custom));}}>
     <label>Jumlah custom<input type="number" min="1" max="1000000" step="1" value={custom} onChange={e=>setCustom(e.target.value)}/></label><button>Tambahkan</button>
    </form>
    <p className="sim-caption">Milestone tidak memberi damage. Jurus memakai 1.000 energi · 250 damage · jeda 10 dtk. Buffer maks. 2.999.</p>
    <div className="sim-achievements" aria-label="Achievement tercapai">{sim.earned.map(m=><span key={m.n} title={m.label}>{fmt(m.n)}</span>)}</div>
   </section>
   <section className="sim-section">
    <h2>Uji kemampuan</h2>
    <div className="sim-inline"><label>Target petarung<select value={target} onChange={e=>setTarget(e.target.value)}>{[...r.people.keys()].map(id=><option key={id}>{id}</option>)}</select></label>
     <button onClick={()=>{setStatus(sim.prepareRevive(target)?`${target} gugur untuk uji revive (10 dtk)`:'Pilih petarung aktif, bukan antrean.');refresh();}}>Siapkan target gugur</button>
    </div>
    <div className="sim-abilities">{abilities.map(([key,name,desc,icon])=><button key={key} onClick={()=>choose(key)}><b aria-hidden="true">{icon}</b><span>{name}<small>{sim.balance==='bounded'?'Eksperimen · batas aktif':desc}</small></span></button>)}</div>
    <div className="sim-buttons"><button onClick={()=>{sim.fillQaRoom();if(!r.slots.some(x=>x?.id===target)&&r.slots.some(Boolean))setTarget(r.slots.find(Boolean).id);refresh();}}>Isi 30 + 2 antre</button>
     <button onClick={()=>likes(Math.max(1,r.likeGoal-Math.min(r.energy,r.likeGoal-1)))}>Siapkan Jurus Bersama</button>
     <button onClick={()=>{sim.nextRound();refresh();}}>Ronde berikut</button></div>
    <label>Stage uji<select aria-label="Stage uji" value={r.stage.id} onChange={e=>{sim.stage(Number(e.target.value));refresh();}}>{stages.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
    <div className="sim-inline"><label>Foto profil fixture (data URL lokal)<input value={photo} onChange={e=>setPhoto(e.target.value)} placeholder="data:image/..." /></label><button onClick={()=>{const p=r.people.get(target);if(p){p.photo=/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(photo)?photo:'';refresh();}}}>Terapkan foto target</button></div><div className="sim-caption"><b>Antrean biasa</b><ol>{r.queue.filter(p=>p.priorityOrder==null).map((p,i)=><li key={p.id}><span>{i+1}. {p.photo?<img src={p.photo} alt="" width="24" height="24" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.nextSibling.hidden=false;}}/>:null}<span hidden={!!p.photo} aria-hidden="true">{p.id.slice(0,2).toUpperCase()}</span> {p.id}</span></li>)}</ol><b>Antrean prioritas Rose</b><ol>{r.queue.filter(p=>p.priorityOrder!=null).sort((a,b)=>a.priorityOrder-b.priorityOrder).map((p,i)=><li key={p.id}><span>{i+1}. {p.photo?<img src={p.photo} alt="" width="24" height="24" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.nextSibling.hidden=false;}}/>:null}<span hidden={!!p.photo} aria-hidden="true">{p.id.slice(0,2).toUpperCase()}</span> {p.id}</span></li>)}</ol><p>Masuk bergantian 1:1 saat kedua antrean terisi; petarung aktif tetap di arena.</p></div><p className="sim-caption" id="qa-queue">{r.slots.filter(Boolean).length}/30 petarung · antre: {r.queue.slice(0,5).map(p=>p.id).join(' → ')||'kosong'}</p>
   </section>
   <section className="sim-section">
    <h2>Preview gift · offline</h2><div className="sim-buttons">
      {giftRows.filter(row=>row.enabled).map(row=><button key={row.id} type="button" disabled={sim.brb} onClick={()=>previewFixture(row)}>Preview {row.name}</button>)}
    </div>
    <button onClick={()=>{
      const base={giftId:'SIM_PERISAI',sender:'uji',streakId:'shield-'+sim.giftReceipts.size,giftType:1};
      sim.ingestGift({...base,repeatCount:1,repeatEnd:false},target);
      sim.ingestGift({...base,repeatCount:2,repeatEnd:false},target);
      const final={...base,repeatCount:5,repeatEnd:true}, result=sim.ingestGift(final,target), replay=sim.ingestGift(final,target);
      audio.observe(sim);
      setStatus('Streak ×5 · '+result.status+' · replay: '+replay.status);refresh();
    }}>Uji streak Perisai ×5</button>
   </section>
   <GiftCatalog rows={giftRows} brb={sim.brb} preview={previewFixture}/>
   <GiftMappingEditor rows={giftRows} brb={sim.brb} previewFixture={previewFixture} applyFixture={applyFixture}
     editMapping={(id,patch)=>{setStatus(sim.setGiftMapping(id,patch)?'Mapping simulasi diperbarui.':'Mapping simulasi ditolak.');refresh();}}
     saveEvidence={(id,row)=>{setStatus(sim.saveGiftCatalogMetadata(id,row)?'Catatan metadata disimpan untuk sesi ini.':'Isi ID angka, koin valid, dan sumber, atau kosongkan ketiganya.');refresh();}}/>
   <SupporterHall supporters={r.supporterHall}/>
   <output role="status" className="sim-status">{status}</output>
  </aside>
 </main>;
}

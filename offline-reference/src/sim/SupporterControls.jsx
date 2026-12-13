import React,{useState} from 'react';
import {SKILLS} from './supporter.js';

const skillNames={PRIORITAS:'Priority Deployment',JURUS:'Lightning Strike',PERISAI:'Shield',KRISTAL:'Freeze',BANGKIT:'Revive',NYAWA:'Extra Life',METEOR:'Meteor Strike'};
const rowOrFirst=(rows,id)=>rows.find(x=>x.id===id)??rows[0];
function EvidenceForm({row,saveEvidence,brb}){
 const [giftId,setGiftId]=useState(row.catalogGiftId);
 const [coins,setCoins]=useState(row.catalogCoins??'');
 const [source,setSource]=useState(row.catalogSource);
 return <form className="supporter-evidence" onSubmit={e=>{
  e.preventDefault();
  saveEvidence?.(row.id,{giftId,coins:coins===''?null:Number(coins),source});
 }}>
   <label>ID katalog teramati<input inputMode="numeric" maxLength={20} value={giftId} onChange={e=>setGiftId(e.target.value)} placeholder="Kosong jika belum terverifikasi"/></label>
   <label>Koin katalog teramati<input type="number" min="1" max="1000000" value={coins} onChange={e=>setCoins(e.target.value)}/></label>
   <label>Sumber bukti<input maxLength={140} value={source} onChange={e=>setSource(e.target.value)} placeholder="Sumber + region/tanggal"/></label>
   <button type="submit" disabled={brb}>Simpan catatan</button>
 </form>;
}
export function GiftMappingEditor({rows,brb,applyFixture,previewFixture,editMapping,saveEvidence}){
 const [selected,setSelected]=useState(rows[0]?.id);
 const row=rowOrFirst(rows,selected);
 if(!row)return null;
 return <section className="sim-section supporter-editor" aria-label="Gift Mapping Editor">
  <h2>Gift Mapping Editor</h2>
  <p className="sim-caption">Simulasi offline. ID SIM mengaktifkan fixture; ID katalog adalah metadata saja dan tidak terhubung ke LIVE. Harga kandidat dapat berubah.</p>
  <div className="supporter-config">
   <label>Gift kandidat<select value={row.id} onChange={e=>setSelected(e.target.value)}>
    {rows.map(x=><option key={x.id} value={x.id}>{x.name} · {x.coins} koin kandidat · {x.enabled?'aktif':'nonaktif'}</option>)}
   </select></label>
   <p><code>{row.id}</code></p>
   <label>Skill simulasi<select disabled={brb} value={row.skill} onChange={e=>editMapping?.(row.id,{skill:e.target.value})}>
    {SKILLS.map(x=><option key={x} value={x}>{skillNames[x]}</option>)}
   </select></label>
   <label><input type="checkbox" disabled={brb} checked={row.enabled} onChange={e=>editMapping?.(row.id,{enabled:e.target.checked})}/> Fixture aktif</label>
  </div>
  <div className="sim-buttons supporter-actions">
   <button type="button" disabled={brb||!row.enabled} onClick={()=>applyFixture?.(row)}>Fallback manual: simulasikan {row.name}</button>
   <button type="button" disabled={brb} onClick={()=>previewFixture?.(row)}>Preview SFX + VFX</button>
  </div>
  <p className="sim-caption">Aktifkan Spinning Soccer atau Overreact sebagai alternatif satu sama lain. Pengujian tidak membutuhkan gift sungguhan.</p>
  <details><summary>Data katalog (tidak dipakai untuk giliran atau efek)</summary>
   <p className="sim-caption">{row.catalogGiftId?'Catatan bukti operator; bukan verifikasi otomatis.':'Belum ada ID katalog terverifikasi pada sesi ini.'}</p>
   <EvidenceForm row={row} key={row.id} saveEvidence={saveEvidence} brb={brb}/>
  </details>
 </section>;
}
export function SupporterSpotlight({event}){
 if(!event?.target)return null;
 return <div className="supporter-spotlight" role="status" aria-label="Hero Spotlight">
  <i aria-hidden="true"/><p><b>Hero Entrance</b><strong>{event.target.id}</strong><small>Hero Spotlight · Priority Deployment</small></p>
 </div>;
}
export function SupporterHall({supporters}){
 return <section className="sim-section supporter-hall" aria-labelledby="supporter-hall-title">
  <h2 id="supporter-hall-title">Supporter Hall of Fame</h2>
  <p className="sim-caption">12 supporter terakhir di sesi offline saja. Tidak ada papan peringkat pembelian.</p>
  {supporters.length?<ol>{supporters.map(row=><li key={row.id}><b>{row.id}</b><span>{row.gifts} fixture · {row.deployments} deployment</span></li>)}</ol>:<p>Belum ada supporter pada sesi ini.</p>}
 </section>;
}
const catalog = {
 PRIORITAS:['🌹','Priority','Antre prioritas untuk satu deployment'],
 JURUS:['⚡','Attack','Serang boss dengan petir'],
 KRISTAL:['❄','Attack','Damage dan jeda boss sesuai profil simulasi'],
 METEOR:['☄','Attack','Hantaman meteor ke boss'],
 PERISAI:['🛡','Survival','Tahan damage dengan perisai'],
 BANGKIT:['☕','Survival','Bangkitkan petarung yang tumbang'],
 NYAWA:['💗','Survival','Tambah satu nyawa'],
};
export function GiftCatalog({rows,brb,preview}){
 const [category,setCategory]=useState('Priority');
 return <section className="sim-section" aria-labelledby="gift-catalog">
  <h2 id="gift-catalog">Gift Catalog</h2>
  <p className="sim-caption">Simulasi offline · Ikon ilustrasi · Harga kandidat, belum terverifikasi untuk akun TikTok.</p>
  <div className="sim-buttons" aria-label="Kategori gift">
   {['Priority','Attack','Survival'].map(name=><button key={name} type="button" aria-pressed={name===category} onClick={()=>setCategory(name)}>{name}</button>)}
  </div>
  <ul className="gift-carousel" tabIndex={0} aria-label="Geser kartu gift">{rows.filter(row=>catalog[row.skill]?.[1]===category).map(row=>{
   const [icon,,benefit]=catalog[row.skill];
   return <li key={row.id}><span aria-hidden="true">{icon} </span><strong>{row.name}</strong> · {row.coins} koin kandidat · {skillNames[row.skill]}<br/>
    <small>{benefit}{row.enabled?'':' · Alternatif nonaktif'}</small>{' '}
    <button type="button" disabled={brb} onClick={()=>preview(row)}>Preview</button>
   </li>;
  })}</ul>
 </section>;
}

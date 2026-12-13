import React from 'react';
import Sprite,{umbra,fajar,gerhanaFighters} from './Sprite';
import {latestMilestone} from '../game/likes.js';
import {stageArt} from '../assets/stages';
const backgrounds=Object.fromEntries(Object.entries(stageArt).map(([id,art])=>[id,{backgroundImage:'url('+art.arena+')'}]));
import ArenaAtmosphere from './ArenaAtmosphere';
import BattleEffects from './BattleEffects';
import EventHighlights from './EventHighlights';
import {bossAtlas,bossClips,fighters} from '../assets/sprites';

const portrait='hybrid';
const params=typeof location==='undefined'?new URLSearchParams():new URLSearchParams(location.search);
const offset=(name,fallback,max)=>params.has(name)
 ? Math.min(max,Math.max(0,Number(params.get(name))||0)) : fallback;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export default function Arena({raid,broadcast,setBroadcast,setAccount}){
 const {time:t,slots,windup,lastStrike,stage}=raid;
 const art=stageArt[stage.id];
 const viewers=slots.filter(player=>player&&!player.npc);
 const waiting=raid.queue.filter(player=>!player.npc);
 const preview=waiting.slice(0,4);
 const [notice,setNotice]=React.useState(null);
 const seen=React.useRef({players:new Set(),queue:new Set(),at:-Infinity});
 React.useEffect(()=>{
  const previous=seen.current;
  const playerIds=new Set(viewers.map(player=>player.id));
  const queueIds=new Set(waiting.map(player=>player.id));
  const joined=viewers.find(player=>!previous.players.has(player.id));
  const queued=waiting.find(player=>!previous.queue.has(player.id)&&!previous.players.has(player.id));
  const now=performance.now();
  if(now-previous.at>2500&&(joined||queued)){
   setNotice({label:joined?((joined.turns??0)>0?'Kembali bertempur':previous.queue.has(joined.id)?'Mendapat slot':'Terdeteksi · masuk arena'):'Masuk antrean',name:(joined||queued).id,until:now+2800});
   previous.at=now;
  }

  previous.players=playerIds; previous.queue=queueIds;
 },[raid.queueRevision,viewers.map(p=>p.id).join('|')]);
 React.useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(null),Math.max(0,notice.until-performance.now()));return()=>clearTimeout(timer)},[notice]);
 const milestone=latestMilestone(raid.totalLikes??0);
 const [milestoneVisible,setMilestoneVisible]=React.useState(false);
 React.useEffect(()=>{
  if(!milestone)return;
  setMilestoneVisible(true);
  const expires=setTimeout(()=>setMilestoneVisible(false),4000);
  return ()=>clearTimeout(expires);
 },[milestone?.n]);
 const animatedBoss=raid.eclipse||!!art;
 const recent=lastStrike&&t-lastStrike.at<.7;
 function angle(i){return (i<10?i/10:(i-10)/20)*Math.PI*2;}
 function fighterPosition(p){
 const i=slots.indexOf(p);
 if(i<0)return null;
 const k=p.rare?0:i%3,phase=t-p.flash,striking=phase>=0&&phase<.68,hurt=t-p.hurtAt<.4;
 const heading=angle(i)+.14*Math.sin((k===1&&striking?p.flash:t)*.48+i);
 const lunge=(k===0&&striking?3*Math.sin(phase/.68*Math.PI):0)-(k===0&&hurt?2:0);
 const x=50+Math.cos(heading)*((i<10?25:42)-lunge),y=47+Math.sin(heading)*((i<10?24:43)-lunge);
 return {x,y};
 }
 const speakers=slots.filter(p=>p?.speech?.until>t);
 const crowded=speakers.length>3;
 const latest=crowded?speakers.sort((a,b)=>b.speech.order-a.speech.order).slice(0,3):[];
 const fighting=slots.some(p=>p&&!p.down)&&!raid.breakUntil;
 const {x:bx,y:by}=raid.bossPosition;
 let clip=0, frame=1+(t*30)%36;
 if(fighting&&raid.bossMoving){clip=1;frame=40+(t*30)%32;}
 else if(fighting&&windup&&raid.swing-t<=.65){clip=windup.area?3:2;frame=(clip===3?139:92)-(raid.swing-t)*30;}
 else if(fighting&&recent){clip=lastStrike.area?3:2;frame=(clip===3?139:92)+(t-lastStrike.at)*30;}
 const sequence=bossClips[clip];
 const tile=bossClips.slice(0,clip).flat().length+clamp(Math.floor((frame-sequence[0])/3),0,sequence.length-1);
 const incoming=fighting&&windup&&raid.swing-t<=.65;
 const call=raid.breakUntil?(raid.hp?'Waktu habis':raid.bossName+' tumbang'):incoming?(windup?.area?'Minggir! Hantaman arena':raid.bossName+' bersiap menyerang'):fighting?(raid.hp<raid.max*.25?raid.bossName+' mengamuk':''):'Ketik JOIN atau beri komentar untuk ikut';
 return <section id="stage" data-stage={stage.id} data-portrait={broadcast?portrait:undefined}
 data-crowd={viewers.length>=20?'dense':viewers.length<=5?'sparse':'medium'}
 data-beat={raid.breakUntil?(raid.hp?'defeat':'victory'):incoming&&windup.area?'ultimate':raid.hp<raid.max*.25?'rage':'battle'} className={raid.eclipse?"gerhana":undefined} style={{...backgrounds[stage.id],'--hud-top':offset('top',8,18)+'%','--hud-bottom':offset('bottom',6,38)+'%'}} onDoubleClick={()=>setBroadcast(!broadcast)}>
 <div className="broadcast-safe-hud">
 <header className="live-masthead"><b>NETIZEN<span> RAID</span></b><span className="live-clock">R{raid.round} <strong>{Math.max(0,Math.ceil(raid.until-t))} dtk</strong></span></header>
 <div className="bossbar" data-safe-ui="boss"><small className="stage-name">{stage.name}</small><div className="boss-line"><b>{raid.bossName}</b><strong>{Math.ceil(100*raid.hp/raid.max)}%</strong></div><progress aria-label="HP bos" value={raid.hp/raid.max}/></div>

 {broadcast&&call&&<div className="boss-warning" role="status">{call}</div>}
 <div className="safe-queue" data-safe-ui="queue" aria-label="Pemain dan antrean">
  <div className="safe-queue-top"><strong>{viewers.length}/30<span className="broadcast-npc"> pemain · {slots.filter(p=>p?.npc).length} NPC</span></strong><span>{waiting.length?'NEXT FIGHTERS':'SLOT TERSEDIA'}</span></div>
  {preview.length>0&&<ol>{preview.map((p,i)=><li key={p.id}><span className="queue-place">{i+1}</span><span className="queue-avatar" aria-hidden="true"><span className="queue-initial">{p.id.slice(0,1).toUpperCase()}</span>{p.photo&&<img key={p.photo} src={p.photo} alt="" decoding="async" draggable={false} onError={e=>{e.currentTarget.style.display='none'}}/>}</span><span className="queue-name" title={p.id}>{p.id}</span></li>)}</ol>}
  {waiting.length>4&&<small>+{waiting.length-4} antre</small>}
 </div>
 {notice&&<div className="deployment-notice" role="status"><b>{notice.label}</b><span>{notice.name}</span></div>}
 <footer data-safe-ui="community" className={raid.effects.some(e=>e.kind==='community'&&t-e.at<2.8)?'community-highlight':undefined}>{crowded&&<div className="crowd-chat"><div>Obrolan arena <strong>{speakers.length} petarung</strong></div><ol>{latest.map(p=><li key={p.id}><b>{p.id}</b> {p.speech.text}</li>)}</ol></div>}<b>Kekuatan Bersama</b><span>{raid.energy} / {raid.likeGoal.toLocaleString('id-ID')}</span><progress aria-label="Kekuatan bersama" value={Math.min(1,raid.energy/raid.likeGoal)}/><small>Total suka {(raid.totalLikes??0).toLocaleString("id-ID")}</small><small className="broadcast-cta" data-safe-ui="cta"><kbd>KOMENTAR UNTUK IKUT MAIN</kbd> <i>·</i> TAP UNTUK BANTU KALAHKAN BOSS</small><small className="broadcast-gift-note">Main gratis · Gift TikTok sukarela</small></footer>
 </div>
 <ArenaAtmosphere stage={stage.id}/>
 <div id="field">
 {incoming&&windup.area&&<div className="slam-warning" style={{left:bx+'%',top:by+'%'}}/>}{!broadcast&&<div id="raid-call">{call}</div>}
 <div id="boss" className="animated" style={{left:bx+'%',top:by+'%',zIndex:Math.round(by+8)}}><Sprite image={art?.boss??(raid.eclipse?umbra:bossAtlas)} col={animatedBoss?clamp(Math.round((frame-sequence[0])/(sequence.at(-1)-sequence[0])*7),0,7):tile%8} row={animatedBoss?clip:Math.floor(tile/8)} rows={animatedBoss?4:7}/></div>
 {slots.map((p,i)=>{
 if(!p)return null;
 const k=p.rare?0:i%3, skill=p.cast??0, phase=t-p.flash;
 const striking=phase>=0&&phase<.68, blocking=t-p.blockAt<.4, hurt=t-p.hurtAt<.4;
 let pose=0,progress=((t+i*.17)%1);
 if(striking){pose=k===2?1+skill:1;progress=phase/.68;}
 if(k===0&&(blocking||hurt)){pose=blocking?2:3;progress=(t-(blocking?p.blockAt:p.hurtAt))/.4;}
 if(p.down){pose=0;progress=0;}
 const {x,y}=fighterPosition(p);
 const speech=p.speech&&p.speech.until>t?p.speech.text:null;
 const localFighter=art&&!p.rare&&k===stage.role;
 const u=(phase-(k===1?.43:.32))/.31;
 const fx=['tebas','panah','api','petir','gelombang'][k===2?skill+2:k];
 const travel=fx==='panah'||fx==='api'?u:1;
 const portrait=[[164,490],[79,545],[150,650],[570,540],[698,529],[841,562],[62,777],[203,785],[320,798],[533,780],[668,781],[807,784]][i%12];
 return <React.Fragment key={p.id}><div className={'fighter'+(p.npc?' npc-fighter':'')+(p.shield?' shield':'')+(blocking?' blocking':'')+(p.down?' down':'')} title={localFighter?stage.hero:undefined} style={{left:x+'%',top:y+'%',zIndex:Math.round(y)}} onClick={()=>setAccount(p.id)}>
 <span className="tag">{p.npc&&<b className="npc-badge">NPC</b>}<i style={{width:14,height:14,verticalAlign:'middle',backgroundSize:'470.5px 836px',backgroundPosition:(7-portrait[0]/2)+'px '+(7-portrait[1]/2)+'px',...(p.photo?{backgroundImage:'url('+JSON.stringify(p.photo)+')',backgroundSize:'cover',backgroundPosition:'center'}:{})}}/> {p.rare?"★ ":""}{p.id.slice(0,9)}{p.down?' ⌛'+Math.ceil(p.down-t):p.lives?' ♥'+p.lives:''}<em style={{width:p.hp+'%'}}/></span>
 {!crowded&&speech&&<span className="fighter-chat" style={{left:x>72?'auto':x<28?0:'50%',right:x>72?0:'auto',transform:x<28||x>72?'none':'translateX(-50%)'}}>{speech}</span>}
 <Sprite image={localFighter?art.hero:p.rare?fajar:raid.eclipse?gerhanaFighters:fighters} col={clamp(Math.floor(progress*8),0,7)} row={localFighter?(p.down?0:blocking?3:striking?2:1):p.rare?(striking?2:p.down?0:1):[0,4,6][k]+pose} rows={localFighter||p.rare?4:10} mirror={bx<x}/>
 </div>{!p.down&&u>=0&&u<=1&&<div className={'shot fx '+fx} style={{left:(x+(bx-x)*travel)+'%',top:(y+(by-y)*travel)+'%',opacity:travel===1?1-u:1,transform:'translate(-50%,-50%) rotate('+((fx==='panah'||fx==='api')?Math.atan2((by-y)*1.5,bx-x)*180/Math.PI:0)+'deg) scale('+(fx==='gelombang'?.35+2*u:1)+')'}}/>}</React.Fragment>;
 })}
 <BattleEffects effects={raid.effects} time={t} bossX={bx} bossY={by} fighterPosition={fighterPosition}/>
 <EventHighlights effects={raid.effects} time={t}/>
 {milestone&&(!broadcast||milestoneVisible)&&<div key={milestone.n} className="pilot-milestone" data-look={milestone.visual} style={{'--glow':milestone.color}}><i/><p><b>{milestone.label}</b><span>{milestone.n.toLocaleString('id-ID')} suka sesi</span></p></div>}
 </div>
 </section>;
}


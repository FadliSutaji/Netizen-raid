import React from 'react';
import Sprite,{umbra,fajar,gerhanaFighters} from './Sprite';
import {stageArt} from '../assets/stages';
import ArenaAtmosphere from './ArenaAtmosphere';
import BattleEffects from './BattleEffects';
import EventHighlights from './EventHighlights';
import {bossAtlas,bossClips,fighters} from '../assets/sprites';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export default function Arena({raid,broadcast,setBroadcast,setAccount}){
 const {time:t,slots,windup,lastStrike,stage}=raid;
 const art=stageArt[stage.id];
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
 const call=raid.breakUntil?(raid.hp?'Waktu habis':raid.bossName+' tumbang'):incoming?(windup?.area?'Minggir! Hantaman arena':raid.bossName+' bersiap menyerang'):fighting?(raid.hp<raid.max*.25?raid.bossName+' mengamuk':''):'Ketik JOIN di chat TikTok';
 return <section id="stage" data-stage={stage.id} className={raid.eclipse?"gerhana":undefined} style={art?{backgroundImage:"url("+art.arena+")"}:undefined} onDoubleClick={()=>setBroadcast(!broadcast)}>
 <header className="live-masthead"><b>NETIZEN<span> RAID</span></b><span className="live-clock">R{raid.round} <strong>{Math.max(0,Math.ceil(raid.until-t))} dtk</strong></span></header>
 <div className="bossbar"><small className="stage-name">{stage.name}</small><div className="boss-line"><b>{raid.bossName}</b><strong>{Math.ceil(100*raid.hp/raid.max)}%</strong></div><progress aria-label="HP bos" value={raid.hp/raid.max}/></div>
 <ArenaAtmosphere stage={stage.id}/>
 <div id="field">
 {incoming&&windup.area&&<div className="slam-warning" style={{left:bx+'%',top:by+'%'}}/>}<div id="raid-call">{call}</div>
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
 return <React.Fragment key={p.id}><div className={'fighter'+(p.shield?' shield':'')+(blocking?' blocking':'')+(p.down?' down':'')+(p.supporterUntil>t?' supporter-aura':'')} data-supporter={p.supporterUntil>t?'active':undefined} title={localFighter?stage.hero:undefined} style={{left:x+'%',top:y+'%',zIndex:Math.round(y)}} onClick={()=>setAccount(p.id)}>
 <span className="tag"><i style={{width:14,height:14,verticalAlign:'middle',backgroundSize:'470.5px 836px',backgroundPosition:(7-portrait[0]/2)+'px '+(7-portrait[1]/2)+'px',...(p.photo?{backgroundImage:'url('+JSON.stringify(p.photo)+')',backgroundSize:'cover',backgroundPosition:'center'}:{})}}/> {p.rare?"★ ":""}{p.id.slice(0,9)}{p.down?' ⌛'+Math.ceil(p.down-t):p.lives?' ♥'+p.lives:''}<em style={{width:p.hp+'%'}}/></span>
 {!crowded&&speech&&<span className="fighter-chat" style={{left:x>72?'auto':x<28?0:'50%',right:x>72?0:'auto',transform:x<28||x>72?'none':'translateX(-50%)'}}>{speech}</span>}
 <Sprite image={localFighter?art.hero:p.rare?fajar:raid.eclipse?gerhanaFighters:fighters} col={clamp(Math.floor(progress*8),0,7)} row={localFighter?(p.down?0:blocking?3:striking?2:1):p.rare?(striking?2:p.down?0:1):[0,4,6][k]+pose} rows={localFighter||p.rare?4:10} mirror={bx<x}/>
 </div>{!p.down&&u>=0&&u<=1&&<div className={'shot fx '+fx} style={{left:(x+(bx-x)*travel)+'%',top:(y+(by-y)*travel)+'%',opacity:travel===1?1-u:1,transform:'translate(-50%,-50%) rotate('+((fx==='panah'||fx==='api')?Math.atan2((by-y)*1.5,bx-x)*180/Math.PI:0)+'deg) scale('+(fx==='gelombang'?.35+2*u:1)+')'}}/>}</React.Fragment>;
 })}
 <BattleEffects effects={raid.effects} time={t} bossX={bx} bossY={by} fighterPosition={fighterPosition}/>
 <EventHighlights effects={raid.effects} time={t}/>
 </div><footer className={raid.effects.some(e=>e.kind==='community'&&t-e.at<2.8)?'community-highlight':undefined}>{crowded&&<div className="crowd-chat"><div>Obrolan arena <strong>{speakers.length} petarung</strong></div><ol>{latest.map(p=><li key={p.id}><b>{p.id}</b> {p.speech.text}</li>)}</ol></div>}<b>Kekuatan Bersama</b><span>{raid.energy} / {raid.likeGoal.toLocaleString('id-ID')}</span><progress aria-label="Kekuatan bersama" value={Math.min(1,raid.energy/raid.likeGoal)}/><small>Ketik <kbd>JOIN</kbd> untuk ikut <i>·</i> Ngobrol lewat chat</small></footer>
 </section>;
}

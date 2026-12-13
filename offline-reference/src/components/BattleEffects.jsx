import React from 'react';
import atlas from '../assets/effects.webp';

const kinds={
 punch:[0,100,.55],slam:[1,350,1],lightning:[2,220,.8],
 shield:[3,104,1],meteor:[4,226,1],ice:[5,190,.9],community:[6,340,1.3]
};
const backgroundImage='url('+atlas+')';
export default function BattleEffects({effects,time,bossX,bossY,fighterPosition}){
 return <>
 {effects.map(e=>{
  if(e.kind==='shield'&&!e.target)return null;
  const age=time-e.at;
  if(['revive','life','priority'].includes(e.kind)){
   if(age>=1.3)return null;
   const spot=e.target?fighterPosition(e.target):null;
   const color={revive:'#a2ebb0',life:'#ff91a8',priority:'#f2ce90'}[e.kind];
   return <div key={e.id} data-effect={e.kind} className="battle-fx" style={{left:(spot?.x??50)+'%',top:(spot?.y??55)+'%',fontSize:'clamp(21px,8cqw,50px)',color,opacity:1-age/1.3,translate:'0 '+(-age*30)+'px',textShadow:'0 0 14px '+color}}>{{revive:'✚',life:'♥',priority:'⇡'}[e.kind]}</div>;
  }
  if(!kinds[e.kind])return null;
  const [row,size,duration]=kinds[e.kind];
  if(age>=duration)return null;
  const frame=Math.min(7,Math.floor(age/duration*8));
  const spot=e.target?fighterPosition(e.target):null;
  const x=spot?.x??bossX,y=spot?.y??bossY;
  return <div key={e.id} data-effect={e.kind} className="battle-fx" style={{left:x+'%',top:y+'%',width:'min('+size+'px,'+(size/4)+'cqw)',opacity:Math.min(1,(1-age/duration)*2.6)}}>
   <div className="battle-fx-art" style={{backgroundImage,backgroundPosition:frame*100/7+'% '+row*100/6+'%'}}/>
   {e.amount>0&&age<.9&&<b className="battle-fx-damage" style={{translate:'-50% '+(-age*28)+'px'}}>−{e.amount}</b>}
  </div>;
 })}
 </>;
}

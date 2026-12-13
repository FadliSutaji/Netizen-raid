import React from 'react';

const styles={
 priority:['⇡','PRIORITAS ANTREAN','#f2ce90'],
 rare:['★','KESATRIA FAJAR','#ffdb78'],
 shield:['⬡','PERISAI','#82ebd6'],
 life:['♥','NYAWA','#ff91a8'],
 revive:['✚','BANGKIT','#a2ebb0'],
 lightning:['ϟ','PETIR','#ceb5ff'],
 meteor:['✦','METEOR','#ffc083'],
 ice:['❄','KRISTAL ES','#afd8ff'],
 community:['✦','TARGET SUKA TERCAPAI','#ffe591'],
};
export default function EventHighlights({effects,time}){
 const visible=effects.filter(e=>styles[e.kind]&&time-e.at<2.8).slice(-2).reverse();
 return <div className="event-highlights" aria-live="polite">
 {visible.map(event=>{
  const [icon,title,color]=styles[event.kind];
  const label=event.kind==='community'?'Jurus Bersama · '+event.amount+' damage':event.label+(event.amount?' · '+event.amount+' damage':'');
  return <div key={event.id} className="event-highlight" data-highlight={event.kind} style={{'--event-color':color,opacity:Math.min(1,(2.8-time+event.at)*4)}}>
   <span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{label}</small></div>
  </div>;
 })}
 </div>;
}

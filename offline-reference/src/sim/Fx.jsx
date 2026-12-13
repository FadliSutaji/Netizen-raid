import React from 'react';

const series={
 bolt:'M12 122 L48 42 L74 69 L99 4 L93 62 L127 41 L105 112 L61 144 L72 89 L31 118',
 ward:'M118 14 L206 45 V105 Q190 164 118 202 Q46 164 30 105 V45 Z',
 comet:'M26 16 Q82 18 153 100 Q122 118 116 153 Q62 87 26 16 Z',
 frost:'M118 8 L167 63 L156 147 L118 192 L80 147 L69 63 Z',
 hearts:'M118 172 C91 149 49 116 49 82 C49 45 96 40 118 74 C140 40 187 45 187 82 C187 116 145 149 118 172 Z',
 steam:'M64 162 Q118 184 172 162 L178 101 H58 Z M174 106 Q224 94 197 136 L172 139 M100 89 Q130 58 106 46 Q80 34 105 16 M130 88 Q163 56 136 38',
 petals:'M118 110 Q70 109 80 54 Q118 62 118 110 Q119 62 156 54 Q172 104 118 110 Q168 77 194 126 Q154 146 118 110 Q158 152 119 184 Q80 163 118 110 Q72 153 43 120 Q72 83 118 110 Z',
 rise:'M118 14 L142 67 L196 91 L142 118 L118 177 L92 118 L39 91 L92 67 Z M118 37 V147 M62 91 H173',
 queue:'M37 131 L118 42 L199 131 M37 167 L118 78 L199 167',
};
export const skillFx={
 lightning:['bolt','#b0caff','Petir · Retakan Langit'],
 shield:['ward','#82ebd6','Perisai · Benteng Terbentuk'],
 meteor:['comet','#ffc083','Meteor · Hantaman Bara'],
 ice:['frost','#afd8ff','Kristal Es · Pecah Beku'],
 life:['hearts','#ff91b5','Nyawa Tambahan · Denyut Cadangan'],
 revive:['rise','#9ffaac','Hidup Kembali · Cahaya Bangkit'],
 priority:['queue','#f7d89b','Prioritas · Giliran Naik'],
 community:['rise','#ffe591','Jurus Bersama · Serangan Tim'],
};
export default function Fx({look,color,label,detail,lane='skill'}){
 return <div className="v2-fx" data-look={look} data-lane={lane} style={{'--fx':color}} aria-hidden="true">
  <div className="v2-sigil">
   <svg viewBox="0 0 236 236" fill="none" focusable="false">
    <circle className="v2-rim" cx="118" cy="118" r="100"/><circle className="v2-runes" cx="118" cy="118" r="111"/>
    <path className="v2-echo" d={series[look]}/><path className="v2-symbol" d={series[look]}/>
    {Array.from({length:8},(_,i)=><circle className="v2-spark" key={i} cx={118+Math.cos(i*Math.PI/4)*79} cy={118+Math.sin(i*Math.PI/4)*79} r={2+i%3} style={{'--i':i}}/>)}
   </svg>
  </div>
  {lane==='gift'&&<div className="v2-toast"><strong>{label}</strong><span>{detail}</span></div>}
 </div>;
}

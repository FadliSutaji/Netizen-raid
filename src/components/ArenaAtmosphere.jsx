import React from 'react';

const colors={
 3:'#ffaf64',4:'#d5e49a',5:'#c4edf5',6:'#e5bd80',7:'#a6dfd5',
 8:'#cfabd9',9:'#e8d6ab',10:'#b3adff',11:'#bbcd83',12:'#ffda8d'
};
const gaps=[9,32,51,72,89,21];
export default function ArenaAtmosphere({stage}){
 const color=colors[stage];
 if(!color)return null;
 return <div className="arena-atmosphere" aria-hidden="true" style={{'--mote-color':color}}>
  {gaps.map((y,i)=><i key={y} style={{
   '--mote-x':(i%2===0?7+(i%3)*4:92-(i%3)*4)+'%',
   '--mote-y':y+'%',
   '--mote-time':(5+i%4)+'s',
   '--mote-delay':(-i*1.43)+'s',
   '--mote-drift':(i%2===0?9:-9)+'px'
  }}/>)}
 </div>;
}

import {Raid} from './src/game/raid.js';import {stageOrder} from './src/game/stages.js';
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const cohorts=[[0,0,90,120],[1,5,90,120],[6,10,120,150],[11,20,120,180],[21,30,150,180]];
const rows=[];for(const [low,high,lo,hi] of cohorts){
 let min=Infinity,max=0,tested=0,below=0,above=0,timeouts=0,examples=[];
 for (let n=low;n<=high;n++)for(const stage of stageOrder)for(let seed=1;seed<=12;seed++){
  const r=new Raid(rng(seed*733+n*13));if(stage!==1)r.start(stage);
  for(let i=0;i<n;i++)r.event('p'+i,'JOIN');
  while(r.hp>0&&!r.breakUntil&&r.time<211)r.tick(1/30);
  tested++;min=Math.min(min,r.time);max=Math.max(max,r.time);
  const timeout=r.hp>0;
  if(timeout)timeouts++; if(r.time<lo)below++; if(r.time>hi)above++;
  if((timeout||r.time<lo||r.time>hi)&&examples.length<6)examples.push({n,stage,seed,time:r.time.toFixed(2),timeout});
 }
 rows.push({range:[low,high],target:[lo,hi],tested,min:+min.toFixed(2),max:+max.toFixed(2),below,above,timeouts,examples});
}
console.log(JSON.stringify(rows,null,2));if(rows.some(r=>r.below||r.above||r.timeouts))process.exitCode=1;
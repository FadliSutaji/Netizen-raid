import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulator} from './src/sim/session.js';
import {createRaidAudioObserver} from './src/audio/raid-observer.js';

function fixture(){
 const sim=new Simulator(()=>.5), played=[], stages=[], stops=[];
 const observer=createRaidAudioObserver({
  cue(name,event){played.push({name,...event})}, stage(...args){stages.push(args)}, stop(){stops.push(true)}
 });
 const poll=()=>observer.observe(sim);
 poll();
 return {sim,observer,poll,played,stages,stops};
}
test('observable game admissions distinguish join, arena entry and queue',()=>{
 const {sim,poll,played}=fixture();
 sim.join(32);poll();poll();
 for(const [name,count] of [['join',32],['enter',30],['queue',2]]){
  assert.equal(played.filter(e=>e.name===name).length,count,name);
 }
});
test('committed gifts sync to engine effect ID; rejected or replayed gifts do not emit',()=>{
 const {sim,poll,played}=fixture();sim.join(1);poll();
 for(const [skill,name] of [['JURUS','lightning'],['PERISAI','shield'],['METEOR','meteor'],['KRISTAL','ice'],['NYAWA','life'],['BANGKIT','revive']]){
  if(skill==='BANGKIT')sim.prepareRevive('qa1');
  assert.equal(sim.skill(skill,'qa1').ok,true);poll();poll();
  const e=played.filter(e=>e.name===name);
  assert.equal(e.length,1,skill);assert.equal(e[0].effectId,sim.raid.effects.at(-1).id);
  assert.equal(e[0].simulator,true);assert.equal(e[0].applied,true);
  if(skill==='METEOR')sim.raid.hp=sim.raid.max; // keep fixture independent of burst damage
 }
 assert.equal(sim.skill('BANGKIT','qa1').ok,false);poll();
 assert.equal(played.filter(e=>e.name==='revive').length,1);
});
test('coalesces multi-threshold likes feedback separately from Jurus charge and hit',()=>{
 const {sim,poll,played}=fixture();sim.join(2);poll();
 sim.add(1000000);poll();
 for(let i=0;i<40;i++){sim.step(.02);poll();}
 const milestone=played.filter(e=>e.name==='milestone');
 assert.equal(milestone.length,1);assert.equal(milestone[0].milestone,1000000);
 for(const cue of ['ultimate','ultimateImpact'])assert.equal(played.filter(e=>e.name===cue).length,1,cue);
 const ult=played.filter(e=>e.name.startsWith('ultimate'));
 assert.notEqual(ult[0].id,ult[1].id);
 assert.equal(ult[0].effectId,ult[1].effectId);
});
test('BRB disarms, resume does not replay effects; reset opens a distinct session',()=>{
 const {sim,poll,played,stops}=fixture();
 sim.join(2);poll();sim.skill('PERISAI','qa1');poll();
 sim.setBrb(true);poll();sim.setBrb(false);poll();
 assert.equal(stops.length,1);
 sim.reset();poll();sim.join(2);poll();sim.skill('PERISAI','qa1');poll();
 const shield=played.filter(e=>e.name==='shield');
 assert.equal(shield.length,2);assert.notEqual(shield[0].session,shield[1].session);
 assert.notEqual(shield[0].id,shield[1].id);
});
test('uses authoritative selected stage and distinct idle, combat and rage intensities',()=>{
 const {sim,poll,stages}=fixture();sim.join(2);poll();
 for(let id=1;id<=12;id++){sim.stage(id);poll();}
 sim.raid.hp=sim.raid.max*.2;poll();
 assert.deepEqual([...new Set(stages.map(x=>x[0]))].sort((a,b)=>a-b), Array.from({length:12},(_,i)=>i+1));
 assert.ok(stages.some(x=>x[1].phase==='lobby'));assert.ok(stages.some(x=>x[1].phase==='battle'));
 assert.equal(stages.at(-1)[1].phase,'rage');
});
test('30-player engine emits one boss windup and impact, and observer never writes game state',()=>{
 const {sim,poll,played}=fixture();sim.join(30);
 for(let i=0;i<210;i++){
  sim.step(.02);
  const r=sim.raid,before=JSON.stringify({slots:r.slots,queue:r.queue,hp:r.hp,energy:r.energy,effects:r.effects});
  poll();poll();
  assert.equal(JSON.stringify({slots:r.slots,queue:r.queue,hp:r.hp,energy:r.energy,effects:r.effects}),before);
 }
 for(const name of ['telegraph','impact'])assert.equal(played.filter(e=>e.name===name).length,1,name);
});
test('Jurus-ready stays separate from likes texture and actual Jurus audio',()=>{
 const {sim,poll,played}=fixture();sim.join(5);poll();
 sim.add(1);poll();
 sim.add(999);poll();
 sim.add(1);poll();
 const pre=played.map(x=>x.name);
 assert.equal(pre.filter(x=>x==='ready').length,1);
 assert.equal(pre.filter(x=>x==='ultimate').length,0);
 assert.ok(pre.includes('milestone'));assert.ok(pre.includes('ui'));
 sim.step(.02);poll();
 assert.equal(played.filter(x=>x.name==='ultimate').length,1);
});
test('finalized offline shield streak plays one cast from the first committed receipt',()=>{
 const {sim,poll,played}=fixture();sim.join(1);poll();
 const packet={giftId:'SIM_PERISAI',sender:'qa',giftType:1,repeatCount:5,streakId:'x'};
 assert.equal(sim.ingestGift({...packet,repeatEnd:false},'qa1').status,'menunggu final');poll();
 assert.equal(played.filter(x=>x.name==='shield').length,0);
 assert.equal(sim.ingestGift({...packet,repeatEnd:true},'qa1').status,'diterapkan');poll();
 assert.equal(sim.ingestGift({...packet,repeatEnd:true},'qa1').status,'duplikat');poll();
 assert.equal(played.filter(x=>x.name==='shield').length,1);
});

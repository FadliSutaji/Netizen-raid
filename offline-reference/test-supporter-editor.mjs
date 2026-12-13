import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulator} from './src/sim/session.js';
import {Raid} from './src/game/raid.js';
import {createRaidAudioObserver} from './src/audio/raid-observer.js';

test('offline editor defaults to seven SIM routes, two Meteor candidates and no real ID aliases',()=>{
 const s=new Simulator(()=>.5), rows=s.mappingRows();
 assert.deepEqual(rows.filter(x=>x.enabled).map(x=>[x.name,x.coins,x.skill]),[
  ['Rose',1,'PRIORITAS'],['Blue Lightning',1,'JURUS'],['Power Hug',1,'PERISAI'],
  ['Ice Cream Cone',1,'KRISTAL'],['Coffee',1,'BANGKIT'],['Finger Heart',5,'NYAWA'],
  ['Spinning Soccer',5,'METEOR'],
 ]);
 assert.equal(rows.find(x=>x.name==='Overreact').enabled,false);
 assert.ok(rows.every(x=>x.id.startsWith('SIM_')&&x.catalogGiftId===''));
 assert.ok(!rows.some(x=>x.name==='Doughnut'));
});

test('operator edits stay in simulator session; metadata cannot enable numeric events',()=>{
 const s=new Simulator(()=>.5);s.join(5);
 assert.equal(s.setGiftMapping('5655',{enabled:true}),false);
 assert.equal(s.setGiftMapping('SIM_BLUE_LIGHTNING',{skill:'BOGUS'}),false);
 assert.equal(s.setGiftMapping('SIM_BLUE_LIGHTNING',{skill:'PERISAI'}),true);
 assert.equal(s.saveGiftCatalogMetadata('SIM_BLUE_LIGHTNING',{giftId:'12345',coins:1,source:'Synthetic unit evidence'}),true);
 assert.equal(s.mappingRows().find(x=>x.id==='SIM_BLUE_LIGHTNING').catalogGiftId,'12345');
 const p=s.raid.people.get('qa1'), hp=s.raid.hp;
 assert.equal(s.simulateGift('12345','qa1').ok,false);
 assert.equal(s.simulateGift('SIM_BLUE_LIGHTNING','qa1').ok,true);
 assert.equal(s.raid.hp,hp);
 assert.equal(p.shield,70);
 s.reset();
 assert.equal(s.mappingRows().find(x=>x.id==='SIM_BLUE_LIGHTNING').skill,'PERISAI');
});

test('Rose marks one priority slot, alternates with regular FIFO and spotlights only actual deployment',()=>{
 const s=new Simulator(()=>.5);s.join(32);s.join(2);
 assert.equal(s.simulateGift('SIM_ROSE','qa33').ok,true);
 assert.equal(s.simulateGift('SIM_ROSE','qa32').ok,true);
 assert.equal(s.simulateGift('SIM_ROSE','qa33').ok,false);
 assert.equal(s.simulateGift('SIM_ROSE','qa1').ok,false);
 const r=s.raid;
 assert.ok(!r.effects.some(e=>e.kind==='supporterDeploy'));
 assert.equal(r.slots.filter(Boolean).length,30);
 const out=[];
 const seen=[];
 const observer=createRaidAudioObserver({stage(){},tick(){},cue(name,e){seen.push([name,e]);}});
 observer.observe(s);
 for(let i=0;i<4;i++){r.slots[i]=null;r.fill();out.push(r.slots[i].id);observer.observe(s);}
 assert.deepEqual(out,['qa33','qa31','qa32','qa34']);
 assert.deepEqual(r.effects.filter(e=>e.kind==='supporterDeploy').map(e=>e.target.id),['qa33','qa32']);
 assert.equal(r.slots[0].supporterUntil>r.time,true);
 assert.equal(r.slots[1].supporterUntil,undefined);
 assert.equal(r.supporterHall.find(h=>h.id==='qa33').deployments,1);
 assert.equal(seen.filter(([name,e])=>name==='priority'&&e.origin==='gift'&&e.applied).length,2);
});

test('each configured fixture dispatches one existing skill; alt Meteor retains combat effect; no gift in BRB',()=>{
 const s=new Simulator(()=>.5);s.join(10);
 assert.ok(s.simulateGift('SIM_BLUE_LIGHTNING','qa1').ok);
 assert.ok(s.simulateGift('SIM_POWER_HUG','qa1').ok);
 assert.ok(s.simulateGift('SIM_ICE_CREAM','qa1').ok);
 assert.ok(s.prepareRevive('qa2'));
 assert.ok(s.simulateGift('SIM_COFFEE','qa2').ok);
 assert.ok(s.simulateGift('SIM_FINGER_HEART','qa1').ok);
 assert.equal(s.simulateGift('SIM_OVERREACT','qa1').ok,false);
 assert.equal(s.simulateGift('SIM_DOUGHNUT','qa1').ok,false);
 assert.ok(s.simulateGift('SIM_SPINNING_SOCCER','qa1').ok);
 s.meteorGiftName='Overreact';
 assert.equal(s.simulateGift('SIM_SPINNING_SOCCER','qa1').ok,false);
 assert.ok(s.simulateGift('SIM_OVERREACT','qa1').ok);
 assert.equal(s.raid.effects.filter(e=>e.kind==='meteor').length,2);
 assert.equal(s.raid.effects.some(e=>e.kind==='lightning'),true);
 assert.equal(s.raid.effects.some(e=>e.kind==='ice'),true);
 assert.equal(s.raid.effects.some(e=>e.kind==='revive'),true);
 s.setBrb(true);assert.equal(s.simulateGift('SIM_FINGER_HEART','qa1').ok,false);
});

test('offline receipts dedup, unknown fixture fallback is safe, and Hall of Fame is bounded/reset',()=>{
 const s=new Simulator(()=>.5);s.join(30);
 const event={giftId:'SIM_PERISAI',sender:'fixture-sender',streakId:'test-streak',giftType:1,repeatCount:5,repeatEnd:true};
 assert.equal(s.ingestGift(event,'qa1').status,'diterapkan');
 assert.equal(s.ingestGift({...event,giftId:'SIM_POWER_HUG'},'qa1').status,'duplikat');
 assert.equal(s.ingestGift({...event,giftId:'12345'},'qa1').status,'ID simulasi tidak dikenal');
 for(let i=2;i<=30;i++)assert.ok(s.simulateGift('SIM_FINGER_HEART','qa'+i).ok);
 assert.ok(s.raid.supporterHall.length<=12);
 assert.equal(s.raid.supporterHall[0].id,'qa30');
 s.reset();assert.equal(s.raid.supporterHall.length,0);
 const raid=new Raid(()=>.5);
 assert.equal(raid.simulateAbility('qa1','PRIORITAS').ok,false);
 assert.equal(raid.event('qa1','METEOR'),'Efek gift terkunci pada Free Raid');
});
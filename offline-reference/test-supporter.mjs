import assert from 'node:assert/strict';
import {Simulator} from './src/sim/session.js';
const s=new Simulator(()=>.5);s.join(32);s.join(2);
const r=s.raid;
assert.equal(r.slots.filter(Boolean).length,30);
assert.equal(s.skill('PRIORITAS','qa33').ok,true);
assert.equal(s.skill('PRIORITAS','qa32').ok,true);
assert.equal(s.skill('PRIORITAS','qa33').ok,false);
assert.equal(r.slots.filter(Boolean).length,30);
const out=[];
for(let i=0;i<4;i++){r.slots[i]=null;r.fill();out.push(r.slots[i].id)}
assert.deepEqual(out,['qa33','qa31','qa32','qa34']);
r.slots[0]=r.account('replacement');r.chat('qa33','JOIN');assert.equal(s.skill('PRIORITAS','qa33').ok,true);assert.equal(s.skill('PRIORITAS','qa33').ok,false);
for(const skill of ['JURUS','PERISAI','METEOR','KRISTAL','NYAWA','BANGKIT']) assert.equal(typeof s.skill(skill,'qa1').ok,'boolean');
const m=new Simulator(()=>.5);m.join(10);const hp=m.raid.hp;
assert.equal(m.simulateNamedGift('Overreact','qa1').ok,false);
assert.equal(m.simulateNamedGift('Spinning Soccer','qa1').ok,true);
assert(m.raid.hp<hp);assert(m.raid.effects.some(e=>e.kind==='meteor'));
m.meteorGiftName='Overreact';assert.equal(m.simulateNamedGift('Spinning Soccer','qa1').ok,false);
assert.equal(m.simulateNamedGift('Overreact','qa1').ok,true);
console.log('supporter offline queue and named Meteor tests passed');




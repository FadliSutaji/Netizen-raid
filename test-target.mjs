
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
test('NPC target count 0 1 5 10 12 30 viewers',()=>{
 for(const count of [0,1,5,10,12,30]){
  const r=new Raid(()=>.5);for(let i=0;i<count;i++)r.chat('p'+i,'halo');
  assert.equal(r.slots.filter(p=>p&&!p.npc).length,count);
  assert.equal(r.slots.filter(p=>p?.npc).length,Math.max(0,12-count));
 }
});
test('auto rotation preserves queued order and disables gift gameplay',()=>{
 const r=new Raid(()=>.5);for(let i=0;i<31;i++)r.chat('p'+i,'hello');
 const previous=r.hp;r.event('p0','METEOR');assert.equal(r.hp,previous);
 assert.equal(r.queue[0].id,'p30');const leaving=r.slots[0].id;r.leave(0);r.fill();
 assert.equal(r.slots[0].id,'p30');assert.equal(r.queue.at(-1).id,leaving);
});



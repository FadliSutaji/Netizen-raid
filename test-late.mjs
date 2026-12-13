import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
const r=new Raid(()=>.5);for(let i=0;i<20*60;i++)r.tick(1/60);
const {hp,max,until}=r;for(let i=0;i<31;i++)r.chat('p'+i,'JOIN');
assert.equal(r.hp,hp);assert.equal(r.max,max);assert.equal(r.until,until);
assert.equal(r.slots.filter(p=>p&&!p.npc).length,30);assert.equal(r.queue[0].id,'p30');
console.log('late entrants, preserved boss HP and next-fighter FIFO PASS');
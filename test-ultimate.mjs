import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
const r=new Raid(()=>.5);r.event('free','JOIN');r.hp=100;r.addLikes(1000);r.tick(.016);
assert.equal(r.hp,1);assert.equal(r.hits,0);assert.ok(r.effects.some(e=>e.kind==='community'));
for(let i=0;i<600&&!r.hits;i++)r.tick(1/60);assert.ok(r.hits>=1);
const late=new Raid(()=>.5);for(let i=0;i<20*60;i++)late.tick(1/60);late.hp=100;late.addLikes(1000);late.tick(.016);
assert.equal(late.hp,0);assert.ok(late.effects.some(e=>e.kind==='community'));
console.log('Jurus cannot skip the first boss strike; remains effective after the strike PASS');
import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
for (const count of [1,5,15,30]) {
 const r=new Raid(()=>0.5);
 for(let i=0;i<count;i++)r.event('p'+i,'JOIN');
 for(let i=0;i<270;i++)r.tick(1/60);
 assert.ok(r.hits>=1,'boss must attack first '+count);
 assert.ok(r.hp>0,'boss must survive first attack '+count);
}
const solo=new Raid(()=>0.05);solo.event('p','JOIN');for(let i=0;i<75*60&&solo.hp>0;i++)solo.tick(1/60);
assert.equal(solo.hp,0,'solo can win with favorable RNG');
console.log('balance PASS');


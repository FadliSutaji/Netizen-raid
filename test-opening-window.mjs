import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
const make=()=>new Raid(()=>.5);
const advance=(r,t)=>{while(r.time+1e-6<t)r.tick(Math.min(1/60,t-r.time))};
const join=(r,n,from=0)=>{for(let i=from;i<from+n;i++)r.chat('qa'+i,'halo','join'+i)};
test('opening crowd scales up without erasing damage or resetting time',()=>{
 const r=make();join(r,1);advance(r,5);assert.ok(r.hits>=1);
 const {hp,max,until}=r;join(r,30,1);
 assert.equal(r.max,max);advance(r,5.05);assert.ok(r.max>max);assert.ok(r.max-r.hp+1e-8>=max-hp);assert.equal(r.until,until);
 assert.equal(r.slots.filter(Boolean).length,30);assert.equal(r.queue.length,1);
});
test('NPCs start a real fight without waiting for people',()=>{
 const r=make();const hp=r.hp;advance(r,20);assert.ok(r.hits>0);assert.ok(r.hp<hp);
 const before=r.hp;join(r,5);assert.equal(r.hp,before);assert.equal(r.slots.filter(p=>p&&!p.npc).length,5);
});
test('late join cannot heal after the fixed opening window',()=>{
 const r=make();join(r,1);advance(r,5);const a=r.max;join(r,1,1);advance(r,5.05);assert.ok(r.max>a);
 advance(r,8.1);const {hp,max,until}=r;join(r,3,2);assert.equal(r.hp,hp);assert.equal(r.max,max);assert.equal(r.until,until);
});
test('subsequent round uses its own fixed opening window',()=>{
 const r=make();join(r,1);r.start();advance(r,8.1);assert.ok(r.hits>=1);
 const {hp,max}=r;join(r,4,1);assert.equal(r.hp,hp);assert.equal(r.max,max);
});
test('stage change carries participants forward without a repeated comment',()=>{
 const r=make();join(r,5);r.hp=0;r.tick(1/30);advance(r,r.breakUntil+.1);
 assert.equal(r.round,2);assert.equal(r.slots.filter(p=>p&&!p.npc).length,5);
});
test('a first viewer in the final second can enter and auto-rejoin without resetting the timer',()=>{
 const r=make();r.hp=r.max=1e9;advance(r,r.until-1);const {until}=r;join(r,1);assert.equal(r.until,until);
 assert.ok(r.slots.some(p=>p?.id==='qa0'));advance(r,until+3.2);
 assert.equal(r.round,2);assert.ok(r.slots.some(p=>p?.id==='qa0'));
});
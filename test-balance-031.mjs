import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
import {stageOrder} from './src/game/stages.js';
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function advance(r,t){while(r.time<t && !r.breakUntil)r.tick(1/30)}
function trial(n,seed,stage=1){const r=new Raid(rng(seed));if(stage!==1)r.start(stage);for(let i=0;i<n;i++)r.event('p'+i,'JOIN');while(r.hp>0&&!r.breakUntil&&r.time<210)r.tick(1/30);return {time:r.time,hp:r.hp,timeout:r.time>=r.until};}
for(const [n,lo,hi] of [[0,90,120],[1,90,120],[5,90,120],[10,120,150],[20,120,180],[30,150,180]]){let min=Infinity,max=0;for(let seed=1;seed<=100;seed++){const t=trial(n,seed);min=Math.min(min,t.time);max=Math.max(max,t.time);assert.ok(!t.timeout&&t.time>=lo&&t.time<=hi,`${n} ${seed}: ${JSON.stringify(t)}`)}console.log(`${n}: ${min.toFixed(1)}–${max.toFixed(1)}s`)}
for(const stage of stageOrder){const t=trial(10,7,stage);assert.ok(t.time>=120&&t.time<=150,`stage ${stage}: ${t.time}`)}
const real=new Raid(()=>.5);real.hits=1;real.hp=1000;real.attack({npc:false});const realDamage=1000-real.hp;real.hp=1000;real.attack({npc:true});assert.ok(1000-real.hp<realDamage);
const r=new Raid(()=>.5);r.event('one','JOIN');advance(r,5);let hp=r.hp,max=r.max;r.event('two','JOIN');assert.equal(r.max,max);r.tick(1/60);assert.ok(r.max>max);assert.ok(r.max-r.hp+1e-8>=max-hp,'opening scaling preserves damage');advance(r,9);hp=r.hp;max=r.max;r.event('late','JOIN');assert.equal(r.max,max);assert.equal(r.hp,hp,'late arrivals do not heal boss');
console.log('seeded balance, stages, NPC damage, and late join PASS');
const ending=new Raid(()=>.5);ending.event('early','JOIN');ending.hp=ending.max=1e9;advance(ending,ending.until-1);const endingHp=ending.hp,endingMax=ending.max;ending.event('last-second','JOIN');assert.equal(ending.hp,endingHp);assert.equal(ending.max,endingMax);assert.ok(ending.until-ending.time<=1.1);advance(ending,ending.until+0.1);assert.ok(ending.breakUntil,'late join does not reset round deadline');

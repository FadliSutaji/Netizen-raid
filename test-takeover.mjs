import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Raid} from './src/game/raid.js';
test('boss phase boundaries: 100–70, 70–40, 40–15, 15–0',()=>{
 const raid=new Raid(()=>.5);
 for(const [p,phase] of [[1,'normal'],[.71,'normal'],[.70,'aggressive'],[.41,'aggressive'],[.40,'enraged'],[.16,'enraged'],[.15,'last-stand'],[0,'last-stand']]){
  raid.hp=raid.max*p;assert.equal(raid.bossPhase,phase,p);
 }
});
test('stage changes health and phase pressure without altering existing audio cue names',()=>{
 const r=new Raid(()=>.5);
 r.start(1);const low=r.max;
 r.start(12);const high=r.max;assert.ok(high>low);
 function strike(hp){r.hp=r.max*hp;r.swing=r.time;r.windup={area:false,target:r.slots[0],destination:r.bossPosition};r.tick(.05);assert.equal(r.effects.at(-1)?.kind,'punch');return r.swing-r.time}
 assert.ok(strike(.1)<strike(.9));
});
test('forged Free Raid ability is inert through the public event input',()=>{
 const r=new Raid(()=>.5);const hp=r.hp,q=r.queue.length;
 for(const skill of ['JURUS','METEOR','KRISTAL','PERISAI','BANGKIT','NYAWA','PRIORITAS'])assert.match(r.event('test',skill),/terkunci/);
 assert.equal(r.hp,hp);assert.equal(r.queue.length,q);assert.equal(r.people.size,0);
});
test('opening arrivals do not make boss HP jump; scale eases in without erasing damage',()=>{
 const r=new Raid(()=>.5);while(r.time<4.5)r.tick(1/60);
 const max=r.max,hp=r.hp,deadline=r.until;
 for(let i=0;i<28;i++)r.event('open'+i,'JOIN');
 assert.equal(r.max,max);assert.equal(r.hp,hp);
 r.tick(1/60);
 assert.ok(r.max>max && r.max-max<1000,'scale increases gradually per fixed tick');
 assert.ok(r.max-r.hp>=max-hp);
 assert.equal(r.until,deadline);
 while(r.time<8.25)r.tick(1/60);
 const locked={max:r.max,hp:r.hp};r.event('late','JOIN');
 assert.equal(r.max,locked.max);assert.equal(r.hp,locked.hp);
});

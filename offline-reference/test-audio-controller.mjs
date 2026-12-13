import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGameAudio} from './src/audio/game-audio.js';
import {Simulator} from './src/sim/session.js';

function setup(){
 const trace=[];
 const ctx={state:'suspended',async resume(){this.state='running';trace.push('resume')},async close(){this.state='closed';trace.push('close')}};
 const controller=createGameAudio({getContext:()=>ctx,createRenderer:()=>({
  activate(){trace.push('activate')},stage(id){trace.push('stage:'+id)},stop(){trace.push('stop')},
  close(){trace.push('disposed')},cue(name){trace.push(name)},preview(name){trace.push('preview:'+name)}
 })});
 return {controller,trace,sim:new Simulator(()=>.5)};
}
test('browser lens: no audio graph until gesture; no stale events on unlock',async()=>{
 const {controller,trace,sim}=setup();
 controller.observe(sim);sim.join(12);controller.observe(sim);
 assert.deepEqual(trace,[]);
 assert.equal(await controller.toggle(),true);
 assert.ok(trace.includes('stage:2'));
 assert.ok(!trace.includes('join'));
 sim.skill('PERISAI','qa1');controller.observe(sim);
 assert.ok(trace.includes('shield'));
 assert.equal(await controller.toggle(),false);
 const cutoff=trace.length;
 sim.skill('KRISTAL','qa1');controller.observe(sim);
 assert.equal(trace.length,cutoff);
 await controller.dispose();
 assert.ok(trace.includes('close'));
});
test('BRB cannot audition a cosmetic receipt and returns on resume',async()=>{
 const {controller,trace,sim}=setup(); controller.observe(sim); await controller.toggle();
 sim.setBrb(true);controller.observe(sim);controller.preview('giftRose');
 assert.ok(!trace.includes('preview:giftRose'));
 sim.setBrb(false);controller.observe(sim);controller.preview('giftRose');
 assert.ok(trace.includes('preview:giftRose'));
});

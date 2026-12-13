import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCHybridTransport} from './src/audio/transport.js';
function rig(){
 const output=[];
 const t=createCHybridTransport({activate(){output.push('activate')},stop(){output.push('stop')},cue(name,event){output.push({name,...event})},stage(){},close(){}},{offlineSimulator:true});
 const scope=(s=0,round=1,session=1)=>t.tick({s,round,session});
 const cue=(name,id,s=0,round=1,session=1,extra={})=>t.cue(name,{name,id,round,session,s,stageId:2,...extra});
 t.activate();scope();
 return {t,scope,cue,output};
}
test('a critical receipt stays single after 5,000 other events and across BRB in same round',()=>{
 const {t,scope,cue,output}=rig();
 cue('telegraph','boss:1');
 for(let i=1;i<=5000;i++){scope(i/300);cue('chat','chat'+i,i/300);}
 t.stop();t.resume();scope(17);cue('telegraph','boss:1',17);
 assert.equal(output.filter(x=>x.name==='telegraph').length,1);
});
test('outside session and past and future rounds cannot commit audio',()=>{
 const {scope,cue,output}=rig();scope(5,2);
 cue('telegraph','a',5,1);cue('telegraph','b',5,3);cue('telegraph','c',5,2,2);
 assert.equal(output.filter(x=>x.name==='telegraph').length,0);
 cue('telegraph','d',5,2);
 assert.equal(output.filter(x=>x.name==='telegraph').length,1);
});
test('gift effects only from offline committed events, plus non-game cosmetic preview whitelist',()=>{
 const {t,cue,output}=rig();
 cue('meteor','unauthorized');
 cue('meteor','not-applied',0,1,1,{origin:'gift',simulator:true});
 cue('meteor','offline',0,1,1,{origin:'gift',simulator:true,applied:true});
 t.preview('giftDonut');t.preview('meteor');
 assert.equal(output.filter(x=>x.name==='meteor').length,1);
 assert.equal(output.filter(x=>x.name==='giftDonut'&&x.preview).length,1);
});
test('keeps milestone variant from the engine observer and a separate Jurus cue',()=>{
 const {cue,output}=rig();
 cue('milestone','million',0,1,1,{milestone:1000000,variant:11});
 cue('ultimate','phase1');cue('ultimateImpact','phase2');
 assert.ok(output.some(x=>x.name==='milestone'&&x.variant===11));
 assert.equal(output.filter(x=>x.name?.startsWith('ultimate')).length,2);
});
test('active voice budget is bounded; expired overload cues do not replay',()=>{
 const {scope,cue,output}=rig();
 for(let i=0;i<60;i++)cue('telegraph',i);
 assert.equal(output.filter(x=>x.name==='telegraph').length,10);
 scope(3);
 assert.equal(output.filter(x=>x.name==='telegraph').length,10);
});
test('critical renderer reservation mismatch retries once without re-admitting the already-reserved identity',()=>{
 const seen=[];let attempts=0;
 const t=createCHybridTransport({activate(){},stop(){},cue(name,e){attempts++;if(attempts===1)return {status:'held'};seen.push(e.id);return {status:'play'};},stage(){},close(){}});
 t.activate();t.tick({s:1,session:1,round:1});
 t.cue('telegraph',{s:1,id:'cue',session:1,round:1});
 assert.deepEqual(seen,[]);
 t.tick({s:1.02,session:1,round:1});t.tick({s:1.03,session:1,round:1});
 assert.deepEqual(seen,['cue']);
 t.cue('telegraph',{s:1.04,id:'cue',session:1,round:1});
 assert.equal(attempts,2);
});
test('BRB resets physical voice budget but retains authoritative round dedup',()=>{
 const {t,scope,cue,output}=rig();
 for(let i=1;i<=10;i++)cue('telegraph','old'+i);
 t.stop();t.resume();scope(.04);
 cue('telegraph','old1',.04);cue('impact','new',.04);
 assert.equal(output.filter(x=>x.name==='telegraph').length,10);
 assert.equal(output.filter(x=>x.name==='impact').length,1);
});
test('a one-time milestone survives a full status lane and remains separate from Jurus',()=>{
 const {scope,cue,output}=rig();
 for(const name of ['enter','shieldBreak','dodge','crit'])cue(name,name);
 assert.equal(cue('milestone','tier-1000')?.status,'held');
 cue('ultimate','jurus');
 assert.equal(output.filter(x=>x.name==='ultimate').length,1);
 scope(.3);scope(.55);scope(.65);
 cue('milestone','tier-1000',.65);
 assert.equal(output.filter(x=>x.name==='milestone').length,1);
});
test('explicit simulator preview survives momentary texture load without issuing gameplay',()=>{
 const {t,scope,cue,output}=rig();
 for(const name of ['chat','hit','foot'])cue(name,name);
 t.preview('giftCone');
 assert.equal(output.filter(x=>x.name==='giftCone').length,0);
 scope(.31);scope(.62);scope(.72);
 assert.equal(output.filter(x=>x.name==='giftCone'&&x.preview).length,1);
 assert.equal(output.filter(x=>x.name==='ice').length,0);
});
test('an applied gift skill survives a full status lane without multiplying the receipt',()=>{
 const {scope,cue,output}=rig();
 for(const name of ['enter','shieldBreak','dodge','crit'])cue(name,name);
 const receipt={origin:'gift',simulator:true,applied:true};
 assert.equal(cue('lightning','effect:skill',0,1,1,receipt)?.status,'held');
 assert.equal(output.filter(x=>x.name==='lightning').length,0);
 scope(.55);scope(.61);
 cue('lightning','effect:skill',.62,1,1,receipt);
 assert.equal(output.filter(x=>x.name==='lightning').length,1);
});

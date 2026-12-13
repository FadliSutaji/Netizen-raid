import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHybridRenderer} from './src/audio/hybrid-renderer.js';
import {STAGE_PROFILES,stageProfile} from './src/audio/stage-score.js';

function fake(){
 const sources=[], parameters=[], timers=new Map(); let timerId=0;
 const param=(name)=>({name,value:0,automation:[],...Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues','cancelAndHoldAtTime'].map(k=>[k,function(...args){this.automation.push([k,...args]);if(k==='setValueAtTime')this.value=args[0];return this;}]))});
 const node=()=>({connected:true,connect(x){return x},disconnect(){this.connected=false}});
 const src=kind=>{const o=Object.assign(node(),{kind,frequency:param(kind+'-frequency'),start(t){this.startAt=t},stop(t){this.stops??=[];this.stops.push(t)}});sources.push(o);return o;};
 const ctx={sampleRate:8000,currentTime:0,state:'suspended',destination:node(),createGain(){const gain=param('gain');parameters.push(gain);return {...node(),gain}},createOscillator:()=>src('osc'),createBufferSource:()=>src('buf'),createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),createBiquadFilter:()=>({...node(),frequency:param('filter'),Q:param('q')})};
 return {ctx,sources,parameters,timers,clock:{setInterval(fn){timers.set(++timerId,fn);return timerId},clearInterval(id){timers.delete(id)}}};
}
test('exact two source stage identities plus ten distinct fallback scores, phase selectable',()=>{
 assert.equal(Object.keys(STAGE_PROFILES).length,12);
 assert.equal(new Set(Object.values(STAGE_PROFILES).map(p=>p.root)).size,12);
 assert.equal(new Set(Object.values(STAGE_PROFILES).map(p=>p.name)).size,12);
 assert.equal(stageProfile(1).cueStage,'Lumut');
 assert.equal(stageProfile(2).cueStage,'Gerhana');
 assert.equal(stageProfile(999),stageProfile(2));
});
test('factory and stage selection inert; activation starts one scheduler; stop/close clean',()=>{
 const h=fake(); const r=createHybridRenderer(h.ctx,h.ctx.destination,{clock:h.clock});
 r.stage(1,{phase:'battle',density:.6});
 assert.equal(h.sources.length,0); assert.equal(h.timers.size,0);
 assert.equal(r.activate(),false);
 h.ctx.state='running';
 assert.equal(r.activate(),true); assert.ok(h.sources.length);assert.equal(h.timers.size,1);
 r.stage(2,{phase:'rage',density:1});assert.equal(h.timers.size,1);
 r.stop(); assert.equal(h.timers.size,0); assert.equal(r.cue('hit').status,'inactive');
 assert.ok(h.sources.every(s=>s.stops.length>=2));
 r.activate();assert.equal(h.timers.size,1);r.close();assert.equal(h.timers.size,0);
 assert.equal(r.activate(),false);
});
test('original telegraph cues pre-duck, retain exact pitch recipes, cap active admissions',()=>{
 const h=fake();h.ctx.state='running';const r=createHybridRenderer(h.ctx,h.ctx.destination,{clock:h.clock});
 r.stage(2,{phase:'result',density:1});r.activate();
 assert.equal(h.sources.length,0);
 assert.equal(r.cue('unknown').status,'ignored');
 const m=r.cue('telegraph',{when:0,density:1,stageId:2});
 assert.equal(m.status,'play');assert.ok(m.when>=.012);
 assert.deepEqual(h.sources.filter(n=>n.kind==='osc').map(x=>x.frequency.value),[87]);
 for(const gain of [.13,.052,.046])assert.ok(h.parameters.some(p=>p.automation.some(([k,v])=>k==='linearRampToValueAtTime'&&Math.abs(gain-v)<1e-9)));
 for(let i=0;i<9;i++)assert.equal(r.cue('impact',{when:0,stageId:2}).status,'play');
 assert.equal(r.cue('impact',{when:0,stageId:2}).status,'held');
 h.ctx.currentTime=2;assert.equal(r.cue('impact',{stageId:1}).status,'play');
 r.close();
});
test('gift cues rejected by default even if passed directly to the renderer',()=>{
 const h=fake();h.ctx.state='running';const r=createHybridRenderer(h.ctx,h.ctx.destination,{clock:h.clock});
 r.stage(2,{phase:'result'});r.activate();
 assert.equal(r.cue('giftNotice').status,'ignored');
 assert.equal(r.cue('lightning',{simulator:true,applied:true}).status,'ignored');
 assert.equal(r.cue('shield',{origin:'gift',simulator:true,applied:true}).status,'ignored');
 assert.equal(h.sources.length,0);
 r.close();
});

test('seven distinct gift previews run only in simulator-enabled renderer, with normal admission',()=>{
 const a=fake(),b=fake();a.ctx.state='running';b.ctx.state='running';
 const publicR=createHybridRenderer(a.ctx,a.ctx.destination,{clock:a.clock});
 const simR=createHybridRenderer(b.ctx,b.ctx.destination,{clock:b.clock,allowSimulatorGift:true});
 for(const r of [publicR,simR]){r.stage(2,{phase:'result'});r.activate();}
 const names=['giftLightning','giftHug','giftDonut','giftCone','giftHeart','giftCoffee','giftRose'];
 const first=[];
 for(const n of names){
  assert.equal(publicR.preview(n).status,'ignored');
  b.ctx.currentTime+=2;
  const i=b.sources.length;
  assert.equal(simR.preview(n).status,'play');
  first.push(b.sources[i].frequency.value);
 }
 assert.equal(new Set(first).size,7);
 assert.equal(simR.preview('unknown').status,'ignored');
 publicR.close();simR.close();
});
test('approved milestone remains exact by default; opted-in visual theme adds distinct tones',()=>{
 const h=fake();h.ctx.state='running';const r=createHybridRenderer(h.ctx,h.ctx.destination,{clock:h.clock});
 r.stage(2,{phase:'result'});r.activate();
 const play=options=>{h.ctx.currentTime+=2;const i=h.sources.length;assert.equal(r.cue('milestone',options).status,'play');return h.sources.slice(i).map(x=>x.frequency.value)};
 const legacy=play({});
 assert.equal(legacy.length,2);
 assert.deepEqual(play({visual:'invalid'}),legacy);
 const echo=play({visual:'echo'}), storm=play({visual:'storm'});
 assert.deepEqual(echo.slice(0,legacy.length),legacy);
 assert.notDeepEqual(echo,storm);
 r.close();
});

test('paired Jurus preserves initial impact onset, then trims only overlapping tail',()=>{
 const h=fake();h.ctx.state='running';const r=createHybridRenderer(h.ctx,h.ctx.destination,{clock:h.clock});
 r.stage(2,{phase:'result'});r.activate();
 h.ctx.currentTime=1;
 const onset=r.cue('ultimate',{when:1.03});
 h.ctx.currentTime=1.27;
 const impact=r.cue('ultimateImpact',{when:1.33});
 assert.ok(impact.when-onset.when<.8);
 const envelope=h.parameters.find(p=>p.automation.some(([k,v])=>k==='linearRampToValueAtTime'&&v===.86));
 assert.ok(envelope);
 assert.ok(envelope.automation.some(([k,v,t])=>k==='setValueAtTime'&&v===1&&Math.abs(t-impact.when-.025)<1e-9));
 const priorTrims=envelope.automation.filter(([k,v])=>k==='linearRampToValueAtTime'&&v===.86).length;
 h.ctx.currentTime=2.5;
 r.cue('ultimateImpact',{when:2.53});
 assert.equal(envelope.automation.filter(([k,v])=>k==='linearRampToValueAtTime'&&v===.86).length,priorTrims);
 r.close();
});

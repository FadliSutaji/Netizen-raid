// Exact v0.2.1 recipes ported from ED47E7…A0E1; only source ownership hooks added.
export function synth(ctx, destination, track=()=>{}) {
  const hz = n => 440*2**((n-69)/12);
  function voice(t, duration, from, to, level, wave='sine', attack=.008) {
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level,t+attack);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration-.002);
    gain.gain.linearRampToValueAtTime(0,t+duration);
    osc.connect(gain).connect(destination);
    track(osc,[gain],t+duration); osc.start(t); osc.stop(t+duration);
  }
  const note=(t,n,d,v,w,a)=>voice(t,d,hz(n),hz(n),v,w,a);
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  let seed=91;
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed/2147483648-1;
  }
  function wash(t,d,f,q,v,a=.015,to=f) {
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    src.buffer=noise; src.loop=true;
    filter.type='bandpass'; filter.Q.value=q;
    filter.frequency.setValueAtTime(f,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+d);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(v,t+a);
    gain.gain.exponentialRampToValueAtTime(.00001,t+d-.002);
    gain.gain.linearRampToValueAtTime(0,t+d);
    src.connect(filter).connect(gain).connect(destination);
    track(src,[filter,gain],t+d); src.start(t); src.stop(t+d);
  }
  function cue(type,t,stage,variant=0) {
    const stone=stage==='Lumut';
    switch(type) {
      case 'join': note(t,81,.09,.12,'triangle'); note(t,93,.045,.04); break;
      case 'enter': [69,72,76].forEach((n,i)=>note(t+i*.058,n,.24,.12,'triangle')); break;
      case 'chat': note(t,[84,86,88][variant],.063,.042,'triangle'); break;
      case 'queue': [76,71].forEach((n,i)=>note(t+i*.085,n,.22,.079,'sine')); break;
      case 'replace': [64,69,76].forEach((n,i)=>note(t+i*.06,n,.23,.092,'triangle')); break;
      case 'hit': wash(t,.075,[1030,1320,1150][variant],1.1,.075); voice(t,.085,[170,190,207][variant],90,.045); break;
      case 'crit': wash(t,.14,1560,1.2,.13); note(t,81,.18,.11,'triangle'); break;
      case 'dodge': wash(t,.23,620,2,.13,.06,1800); break;
      case 'hurt': voice(t,.19,[194,208,181][variant],82,.129,'triangle'); wash(t,.115,470,1,.11); break;
      case 'ko': voice(t,.38,130,58,.18,'triangle'); note(t,48,.43,.08,'sine',.03); break;
      case 'shield': [72,79,84].forEach((n,i)=>note(t+i*.045,n,.34,.084,'sine')); break;
      case 'shieldBreak': wash(t,.22,2200,2,.24,.008,770); voice(t,.15,520,130,.07,'triangle'); break;
      case 'life': [69,76,84].forEach((n,i)=>note(t+i*.09,n,.25,.082,'triangle')); break;
      case 'lifeUsed': [76,69,72].forEach((n,i)=>note(t+i*.1,n,.21,.095,'sine')); break;
      case 'revive': wash(t,.5,330,2,.10,.18,1900); [57,64,69,72].forEach((n,i)=>note(t+i*.075,n,.28,.085,'triangle')); break;
      case 'milestone': note(t,72,.17,.095,'sine'); note(t+.08,79,.18,.062,'triangle'); break;
      case 'ready': [72,76,84].forEach((n,i)=>note(t+i*.075,n,.25,.094,'sine')); break;
      case 'giftNotice': note(t,67,.11,.043,'sine'); break;
      case 'lightning': wash(t,.27,2900,1.3,.26,.01,580); voice(t,.21,375,62,.15,'sawtooth'); break;
      case 'meteor': wash(t,.42,470,1,.18,.12,190); voice(t+.13,.36,145,38,.24,'triangle'); break;
      case 'ice': [83,78,90].forEach((n,i)=>note(t+i*.048,n,.22,.10,'triangle')); wash(t,.31,1870,3,.11); break;
      case 'priority': [62,67,71].forEach((n,i)=>note(t+i*.06,n,.20,.085,'sine')); break;
      case 'foot': voice(t,.23,[89,104,116][variant],42,stone?.12:.09,'triangle'); wash(t,.21,stone?650:340,1,.10); break;
      case 'roar': voice(t,.48,stone?89:115,59,.13,'triangle',.12); wash(t,.49,stone?465:315,2,.19,.15,220); break;
      case 'bossCharge': cue('telegraph',t,stage); voice(t,.86,59,96,.11,'triangle',.41); break;
      case 'bossUltimate': cue('impact',t,stage); voice(t,.81,88,34,.21,'triangle'); wash(t,.64,520,1,.20); break;
      case 'rage': voice(t,.75,70,45,.21,'triangle'); wash(t,.82,380,3,.24,.18,620); note(t,47,.70,.075,'sawtooth',.07); break;
      case 'ultimateImpact': voice(t,.66,125,44,.22,'triangle'); wash(t,.68,690,.7,.23); break;
      case 'transition': wash(t,.79,270,2,.15,.28,1550); note(t+.28,64,.38,.08,'sine'); break;
      case 'ui': note(t,76,.095,.06,'triangle'); break;
      case 'telegraph':
        if(stone) [0,.28].forEach(o=>{voice(t+o,.23,240,97,.16,'triangle'); wash(t+o,.20,510,1,.12);});
        else {wash(t,.82,160,2,.25,.42,1480); voice(t,.73,87,164,.15,'sawtooth',.31);}
        break;
      case 'impact':
        voice(t,.43,stone?129:96,42,.28,'triangle'); wash(t,.48,stone?620:980,.9,.29);
        if(stone) wash(t+.12,.36,420,1.7,.12);
        break;
      case 'ultimate':
        [0,.095,.19].forEach((offset,i)=>{note(t+offset,[57,60,64][i],.56,.11,'triangle'); note(t+offset,[69,72,76][i],.37,.065,'sine');});
        wash(t,.44,300,1.2,.18,.27,2000);

        break;
      case 'win':
      case 'lose': {
        const melody=type==='win'?[69,72,76]:[69,67,64];
        melody.forEach((n,i)=>{const start=t+i*.19; note(start,n,i===2?1.15:.39,.15,'triangle'); note(start,n-12,.64,.08,'sine',.045); note(start,n+7,.62,.035,'sine',.045);});
        break;
      }
    }
  }
  function bed(t,beat,stage,adaptive,phase) {
    if(phase==='Hasil') return;
    const stone=stage==='Lumut', root=stone?38:33, step=beat%8;
    if(step===0 || step===4) {
      note(t,root,1.88,.12,'sine',.24);
      note(t,root+7,1.88,.035,'triangle',.36);
      wash(t,1.9,stone?790:260,stone?7:1,.095,.4,stone?480:490);
    }
    if(stone && step===3) voice(t,.18,820,440,.031,'sine');
  }
  function rhythm(t,beat,stage,phase){
    if(phase==='Lobi'||phase==='Hasil')return;
    const root=stage==='Lumut'?38:33,step=beat%8;
    note(t,root+12+[0,0,3,0,7,3,0,10][step],.40,.086,'triangle',.018);
    if(step%2===0) voice(t,.19,94,43,.13,'sine');
    if(phase==='Rage') {
      note(t,root+24+[0,3,7,3][step%4],.38,.043,'sawtooth',.035);
      wash(t,.21,1020,1.1,.055);
    }
  }
  return {cue,bed,rhythm,note,wash,voice};
}

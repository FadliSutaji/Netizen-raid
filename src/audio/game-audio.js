import {createCHybridTransport} from './transport.js';
import {createRaidAudioObserver} from './raid-observer.js';

// Do not obtain the audio device until the player explicitly enables audio.
export function createGameAudio({createRenderer,offlineSimulator=true,getContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()}){
 let ctx=null,output=null,desired=false,serial=0,disposed=false;
 const sink={
  activate:()=>output?.activate(),stop:()=>output?.stop(),close:()=>output?.close(),
  stage:(...args)=>output?.stage(...args),cue:(name,event)=>event.preview&&output?.preview ? output.preview(name,event) : output?.cue(name,event)
 };
 const transport=createCHybridTransport(sink,{offlineSimulator});
 const observer=createRaidAudioObserver(transport);
 async function toggle(){
  if(disposed)return false;
  const request=++serial;
  desired=!desired;
  if(!desired){transport.mute();return false;}
  try {
   if(!ctx){ctx=getContext();output=createRenderer(ctx);}
   await ctx.resume();
   if(request!==serial||!desired||disposed)return false;
   transport.activate();return true;
  }catch(error){
   if(request===serial){desired=false;transport.mute();}
   if(ctx&&!output){try{await ctx.close();}catch{}ctx=null;}
   throw error;
  }
 }
 async function dispose(){
  if(disposed)return;
  disposed=true;serial++;desired=false;transport.close();
  if(ctx&&ctx.state!=='closed')await ctx.close();
  ctx=null;output=null;
 }
 return {observe:observer.observe,preview:transport.preview,toggle,dispose,stats:transport.stats};
}

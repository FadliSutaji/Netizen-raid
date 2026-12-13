import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {Raid} from './src/game/raid.js';
const source=(await readFile(new URL('./src/hooks/useTikFinity.js',import.meta.url),'utf8')).replace(/^import[^\n]+\n/,'').replace('export function','function');
function setup(){
 const peers=[],statuses=[],refs=[];
 class Socket{
  constructor(){peers.push(this)}
  close(){this.onclose?.()}
  send(event,data){this.onmessage?.({data:JSON.stringify({event,data})})}
 }
 const use=vm.runInNewContext(source+'\nuseTikFinity',{WebSocket:Socket,useEffect:()=>{},useRef:current=>{const ref={current};refs.push(ref);return ref},useState:v=>[v,n=>statuses.push(n)]});
 const raid=new Raid(()=>.5),paused={current:false},api=use(raid,paused);
 const connect=()=>{api.connect();const ws=peers.at(-1);ws.onopen();return ws;};
 return {raid,paused,api,connect,statuses,refs};
}
test('stale WebSocket handlers cannot add fighters or clobber current status',()=>{
 const {raid,connect,statuses}=setup(),old=connect();
 old.close();const current=connect();const status=statuses.at(-1);
 old.onopen();old.send('chat',{uniqueId:'stale',comment:'JOIN',msgId:'s1'});old.onclose();
 assert.equal(statuses.at(-1),status);assert.equal(raid.people.has('stale'),false);
 current.send('chat',{uniqueId:'current',comment:'JOIN',msgId:'s2'});
 assert.ok(raid.people.has('current'));
});
test('likes and gift receipt history is bounded without touching critical engine IDs',()=>{
 const {raid,connect,refs}=setup(),ws=connect();raid.events.add('critical:opening');
 for(let i=0;i<4400;i++)ws.send('like',{msgId:'like'+i,likeCount:1});
 raid.giftMap.JURUS='123';
 for(let i=0;i<600;i++)ws.send('gift',{msgId:'g'+i,uniqueId:'viewer',giftId:123});
 assert.deepEqual([...raid.events],['critical:opening']);
 const sizes=refs.map(r=>r.current).filter(v=>v&&typeof v.has==='function').map(v=>v.size).sort((a,b)=>a-b);
 assert.deepEqual(sizes,[512,600,4400]);
});
test('Free Raid gift registers sender but adds no gift effects, even during pause and reconnect',()=>{
 const {raid,connect,paused,statuses}=setup(),ws=connect();paused.current=true;
 const snapshot=()=>JSON.stringify([raid.hp,raid.max,raid.energy,raid.effects,raid.slots,raid.queue,Array.from(raid.people),raid.pending,raid.log,raid.nextUlt,Array.from(raid.events)]);
 ws.send('gift',{msgId:'default',uniqueId:'viewer',giftId:123});
 assert.ok(raid.people.has('viewer'));assert.match(statuses.at(-1),/allowlist/);
 const before=snapshot();
 raid.giftMap.JURUS='123';
 for(const n of [1,2,5,5])ws.send('gift',{msgId:'g'+n,groupId:'group',giftType:1,repeatCount:n,repeatEnd:n===5,uniqueId:'viewer',giftId:123});
 assert.match(statuses.at(-1),/duplikat/);
 ws.close();const next=connect();
 next.send('gift',{msgId:'g5',groupId:'group',giftType:1,repeatCount:5,repeatEnd:1,uniqueId:'viewer',giftId:123});
 assert.match(statuses.at(-1),/duplikat/);assert.equal(snapshot(),before);
 next.send('chat',{msgId:'join',uniqueId:'viewer',comment:'JOIN'});assert.ok(raid.people.has('viewer'));
 next.send('like',{msgId:'like',likeCount:7});assert.equal(raid.energy,7);
});
test('likes without a stable event identity cannot be replayed into one Jurus Bersama',()=>{
 const {raid,connect,statuses}=setup();const a=connect();
 a.send('like',{likeCount:600});a.close();const b=connect();
 b.send('like',{likeCount:600});assert.equal(raid.energy,0);
 assert.match(statuses.at(-1),/ID event tidak ada/);
 b.send('like',{common:{msgId:'nested-stable'},likeCount:600});
 b.send('like',{common:{msgId:'nested-stable'},likeCount:600});
 assert.equal(raid.energy,600);
});

test('likes replay past former FIFO limit stays rejected after reconnect',()=>{
 const {raid,connect,api}=setup(),first=connect();
 assert.equal(api.fixtureLocked(),true);
 first.send('like',{msgId:'old',likeCount:100});
 for(let i=0;i<4096;i++)first.send('like',{msgId:'new'+i,likeCount:1});
 first.close();
 assert.equal(api.fixtureLocked(),false);
 const second=connect();
 second.send('like',{msgId:'old',likeCount:100});
 assert.equal(raid.totalLikes,4196);
});


test('engagement senders register, while aggregate and unknown events do not',()=>{
 const {raid,connect}=setup(),ws=connect();
 for(const [event,name] of [['chat','chatuser'],['like','likeuser'],['share','shareuser'],['follow','followuser'],['gift','giftuser'],['member','memberuser']]){
  ws.send(event,{user:{uniqueId:name},comment:'hello',likeCount:1,giftId:'123',msgId:'event-'+name});
  assert.ok(raid.people.has(name),event);
 }
 ws.send('roomUser',{uniqueId:'aggregate',msgId:'agg'});
 ws.send('unknown',{uniqueId:'unknown',msgId:'unknown'});
 ws.send('chat',{comment:'JOIN',nickname:'no-identity'});
 assert.equal(raid.people.has('aggregate'),false);
 assert.equal(raid.people.has('unknown'),false);
 assert.equal(raid.people.has('no-identity'),false);
});
test('documented explicit JOIN and repeated engagement do not create duplicate fighters',()=>{
 const {raid,connect}=setup(),ws=connect();
 ws.send('chat',{uniqueId:'Viewer',comment:' JOIN ',msgId:'j1'});
 ws.send('chat',{uniqueId:'Viewer',comment:' JOIN ',msgId:'j1'});
 ws.send('share',{uniqueId:'Viewer',msgId:'s1'});
 assert.equal(raid.slots.filter(p=>p?.id==='viewer').length,1);
 assert.equal(raid.queue.length,0);
});

test('verified manual recovery shares registration dedup and diagnostics contain no personal data',()=>{
 const {raid,connect,api,refs}=setup(), ws=connect();
 assert.equal(api.recover('SecretUser',false),'rejected');
 assert.equal(raid.people.has('secretuser'),false);
 assert.equal(api.recover('SecretUser',true),'rejected');
 assert.equal(api.recover('SecretUser',true,'roomUser'),'rejected');
 assert.equal(api.recover('SecretUser',true,'chat'),'accepted');
 ws.send('chat',{uniqueId:'SecretUser',comment:'JOIN',msgId:'private-event'});
 assert.equal(api.recover('SECRETUSER',true,'chat'),'duplicate');
 ws.send('member',{nickname:'Private nickname'});
 for(let i=0;i<60;i++)ws.send('follow',{uniqueId:'SecretUser',msgId:'private-'+i});
 const diag=refs.map(r=>r.current).find(v=>v?.counts&&v?.history);
 assert.equal(diag.counts.chat,1);assert.equal(diag.counts.member,1);assert.equal(diag.counts.follow,60);
 assert.equal(diag.missingIdentity,1);assert.equal(diag.history.length,50);
 assert.doesNotMatch(JSON.stringify(diag),/SecretUser|secretuser|Private nickname|private-/);
 assert.equal(raid.slots.filter(p=>p?.id==='secretuser').length,1);
});

test('websocket diagnostics distinguish aggregates and bad envelopes without exposing payloads',()=>{
 const {connect,refs}=setup(),ws=connect();
 ws.send('roomUser',{uniqueId:'secret-aggregate',msgId:'private-id'});
 ws.send('unofficial-type',{comment:'sensitive raw content'});
 ws.onmessage({data:'not-json'});
 ws.send('chat',null);
 const d=refs.map(r=>r.current).find(v=>v?.counts&&v?.history);
 assert.equal(d.ignored,2);assert.equal(d.malformed,2);assert.equal(d.counts.roomUser,1);
 assert.doesNotMatch(JSON.stringify(d),/secret|private|unofficial|sensitive|not-json/);
});
test('manual handle with @ matches transport registration and stale like cannot restore expired account',()=>{
 const {raid,connect,api}=setup();let ws=connect();
 assert.equal(api.recover('@Viewer',true,'like'),'accepted');
 ws.send('like',{uniqueId:'Viewer',likeCount:100,msgId:'old-like'});
 assert.equal(raid.people.size,1);
 raid.slots=raid.slots.map(p=>p?.id==='viewer'?null:p);raid.people.delete('viewer');
 for(let i=0;i<4400;i++)ws.send('chat',{uniqueId:'other',comment:'hi',msgId:'churn-'+i});
 ws.close();ws=connect();ws.send('like',{uniqueId:'Viewer',likeCount:100,msgId:'old-like'});
 assert.equal(raid.people.has('viewer'),false);
 assert.equal(raid.totalLikes,100);
});

test('configured host cannot join through any adapter event or verified recovery, but likes remain counted',()=>{
 const {raid,api,connect}=setup(), socket=connect();
 api.configureHost(' @HOST_TEST ');
 for(const event of ['member','like','chat','follow','share','gift']){
  socket.send(event,{uniqueId:'Host_Test',msgId:event,likeCount:7,comment:'JOIN'});
 }
 assert.equal(raid.people.has('host_test'),false);
 assert.equal(raid.energy,7);
 assert.equal(api.recover('@host_test',true,'chat'),'ignored');
 api.configureHost('');
 socket.send('chat',{uniqueId:'host_test',msgId:'fresh',comment:'JOIN'});
 assert.equal(raid.people.has('host_test'),true);
});

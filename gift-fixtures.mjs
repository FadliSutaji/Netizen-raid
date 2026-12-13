import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {Raid} from './src/game/raid.js';
const source=(await readFile('./src/hooks/useTikFinity.js','utf8')).replace(/^import[^\n]+\n/,'').replace('export function','function');
let statuses=[],peers=[];
class MockSocket{constructor(){peers.push(this)} close(){this.onclose()} send(event,data){this.onmessage({data:JSON.stringify({event,data})})}}
const hook=vm.runInNewContext(source+'\nuseTikFinity',{WebSocket:MockSocket,useEffect:()=>{},useRef:value=>({current:value}),useState:value=>[value,next=>statuses.push(next)]});
const r=new Raid(()=>.5),paused={current:false};r.giftMap.JURUS='123';
let api=hook(r,paused);api.connect();let s=peers[0];s.onopen();
s.send('chat',{uniqueId:'viewer',comment:'JOIN',msgId:'join1',profilePictureUrl:'https://example.invalid/a.png'});
assert.equal(r.slots.filter(Boolean).length,1);assert.equal(r.people.get('viewer').photo,'https://example.invalid/a.png');
s.send('like',{msgId:'like1',likeCount:100});assert.equal(r.energy,100);
const old=r.hp;
for(const n of [1,2,5,5])s.send('gift',{uniqueId:'viewer',giftId:123,giftType:1,groupId:'group',repeatCount:n,repeatEnd:n===5,msgId:'g'+n});
assert.equal(r.hp,old,'Free Raid gift must not cause damage');
s.send('gift',{uniqueId:'viewer',giftId:999,msgId:'unknown'});assert.equal(r.hp,old);
s.send('gift',{uniqueId:'viewer',giftId:123});assert.equal(r.hp,old);
for(let i=0;i<500;i++)s.send('gift',{uniqueId:'viewer',giftId:123,msgId:'burst'+i});
assert.equal(r.hp,old);
s.close();api.connect();s=peers.at(-1);s.onopen();s.send('gift',{uniqueId:'viewer',giftId:123,giftType:1,groupId:'group',repeatCount:5,repeatEnd:1,msgId:'g5'});assert.equal(r.hp,old);
r.start();const roundHP=r.hp;s.send('gift',{uniqueId:'viewer',giftId:123,giftType:1,groupId:'group',repeatCount:5,repeatEnd:1,msgId:'g5'});assert.equal(r.hp,roundHP);
paused.current=true;s.send('chat',{uniqueId:'paused-user',comment:'JOIN',msgId:'paused-join'});assert.equal(r.people.has('paused-user'),true);const beforeLikes=r.energy;s.send('like',{msgId:'paused-like',likeCount:10});assert.equal(r.energy,beforeLikes+10);const pausedHP=r.hp;s.send('gift',{uniqueId:'viewer',giftId:123,msgId:'paused-gift'});assert.equal(r.hp,pausedHP);paused.current=false;
console.log('PASS Free Raid gift cannot change HP, JOIN/likes, streak replay, unknown/missing ID, 500 burst, reconnect, next round');


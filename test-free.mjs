import assert from 'node:assert/strict';
import {Raid} from './src/game/raid.js';
let raid=new Raid(()=>.5); raid.event('a','JOIN'); const hp=raid.hp;
for(const skill of ['JURUS','METEOR','KRISTAL','PERISAI','NYAWA','BANGKIT','PRIORITAS']) raid.event('x',skill,'gift-'+skill);
assert.equal(raid.hp,hp); assert.equal(raid.people.has('x'),false);
raid.chat('a','toxic'); assert.equal(raid.people.get('a').speech,null);
console.log('free and moderation PASS');


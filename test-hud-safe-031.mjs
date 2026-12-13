import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

const require=createRequire(import.meta.url);
const out=buildSync({stdin:{contents:
'import React from "react";\nimport {renderToStaticMarkup} from "react-dom/server";\nimport Arena from "./src/components/Arena.jsx";\nimport {Raid} from "./src/game/raid.js";\nexport function markup(n){const raid=new Raid(()=>.5);for(let i=0;i<n;i++)raid.chat("viewer"+String(i).padStart(2,"0"),"hi");if(n>30)raid.people.get("viewer30").photo="https://example.invalid/qa.png";return renderToStaticMarkup(<Arena raid={raid} broadcast setBroadcast={()=>{}} setAccount={()=>{}}/>);}',
loader:'jsx',resolveDir:fileURLToPath(new URL('.',import.meta.url))},bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom/server'],loader:{'.webp':'dataurl'}}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports','require',out)(mod,mod.exports,require);
const {markup}=mod.exports;

test('boss HP, queue, community meter and CTA are inside the single broadcast HUD separate from field',()=>{
 const html=markup(37);
 const start=html.indexOf('class="broadcast-safe-hud"'), end=html.indexOf('id="field"');
 assert.ok(start>=0&&end>start,'explicit broadcast HUD missing or appears after gameplay field');
 const hud=html.slice(start,end);
 for(const id of ['boss','queue','community','cta']) assert.match(hud,new RegExp('data-safe-ui="'+id+'"'));
 assert.match(hud,/aria-label="HP bos"/);
 assert.match(hud,/aria-label="Kekuatan bersama"/);
 assert.match(hud,/KOMENTAR UNTUK IKUT MAIN/);
});
test('full queue shows four ordered names, real avatar and initials, plus exact overflow',()=>{
 const html=markup(37);
 const start=html.indexOf('class="safe-queue"');
 const end=html.indexOf('</ol>',start);
 const queue=html.slice(start,end);
 assert.ok(start>=0&&end>start);
 for(let i=30;i<34;i++)assert.match(queue,new RegExp('viewer'+i));
 assert.ok(!queue.includes('viewer34'));
 assert.ok(queue.indexOf('viewer30')<queue.indexOf('viewer31'));
 assert.match(queue,/class="queue-avatar"/);
 assert.match(queue,/class="queue-initial"/);
 assert.match(html,/\+3 antre/);
 assert.match(markup(0),/SLOT TERSEDIA/);
});
test('broadcast safe zone is responsive and excludes vulnerable right and lower overlays',()=>{
 const css=readFileSync(new URL('./src/styles/presentation.css',import.meta.url),'utf8');
 assert.match(css,/--nr-safe-right:\s*(2[0-9]|3[0-5])%/);
 assert.match(css,/--nr-safe-bottom:\s*(3[0-9]|4[0-5])%/);
 assert.match(css,/body\.broadcast\s+#stage\s+\.broadcast-safe-hud\s*\{/);
 assert.match(css,/\.safe-queue\s+ol\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s);
});
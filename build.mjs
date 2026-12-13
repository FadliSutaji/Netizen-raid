import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';

const {outputFiles} = await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,loader:{'.webp':'dataurl'},
  define:{'process.env.NODE_ENV':'"production"'},outdir:'dist',write:false});
const css=outputFiles.find(file=>file.path.endsWith('.css')).text;
const js=outputFiles.find(file=>file.path.endsWith('.js')).text;
await mkdir('dist',{recursive:true});
await writeFile('dist/index.html', `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Netizen Raid</title><style>${css}</style><div id="root"></div><script>${js.replace(/<\/script/gi,'<\\/script')}</script></html>`);

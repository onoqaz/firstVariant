#!/usr/bin/env node
// Build an editable Bleed document and an SVG from an authored layer spec.
// Bleed is a development tool only: no runtime dependency or network sharing.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const [source,output,editable]=process.argv.slice(2);
if(!source||!output||!output.endsWith('.svg'))throw new Error('Usage: BLEED_BIN=bleed node tools/bleed-design.mjs layers.json output.svg [editable.bleed]');
const config=JSON.parse(fs.readFileSync(source,'utf8'));
if(config.schema!==1||!config.name||!config.frame||!Array.isArray(config.layers)||!config.layers.length)throw new Error('Invalid diagram declaration');
const names=config.layers.map(x=>x.name);
if(names.some(x=>!x)||new Set(names).size!==names.length)throw new Error('Layer names must be unique');
const bin=process.env.BLEED_BIN||'bleed',work=fs.mkdtempSync(path.join(os.tmpdir(),'contact-bleed-'));
const doc=path.join(work,'diagram.bleed'),svg=path.join(work,'diagram.svg');
const run=args=>{
 const r=spawnSync(bin,args,{encoding:'utf8',maxBuffer:64*1024*1024});
 if(r.error||r.status!==0)throw new Error('Bleed '+args[0]+': '+(r.error?.message||r.stderr||r.stdout));
 return r.stdout.trim();
};
const rpc=(name,params)=>{
 const reply=JSON.parse(run(['--file',doc,'exec',name,JSON.stringify(params)]));
 if(!reply.ok)throw new Error(name+': '+JSON.stringify(reply.error));
 return reply.result;
};
const writeChanged=(target,bytes)=>{
 fs.mkdirSync(path.dirname(path.resolve(target)),{recursive:true});
 if(fs.existsSync(target)&&fs.readFileSync(target).equals(bytes))return false;
 fs.writeFileSync(target,bytes);return true;
};
try{
 run(['new',doc,'--sample','empty','--name',config.name]);
 const info=rpc('doc.info',{}),root=rpc('node.create',{...config.frame,kind:'frame',parent:info.active_page}).id;
 for(const layer of config.layers)rpc('node.create',{...layer,parent:root});
 run(['--file',doc,'--out',svg]);
 const bytes=fs.readFileSync(svg);
 if(!bytes.toString('utf8').includes('<svg')||!bytes.length)throw new Error('Missing SVG output');
 const changed=writeChanged(output,bytes);
 if(editable)writeChanged(editable,fs.readFileSync(doc));
 console.log(JSON.stringify({name:config.name,tool:run(['--version']),layers:names.length,svgBytes:bytes.length,changed,editable:!!editable}));
}finally{fs.rmSync(work,{recursive:true,force:true});}

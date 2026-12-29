import {defineConfig} from '@playwright/test';
import {readdirSync} from 'node:fs';
import path from 'node:path';
const projects=readdirSync(new URL('./system/',import.meta.url)).filter(n=>/^[a-z-]+\.spec\.mjs$/.test(n)).sort().map(spec=>({name:spec.replace('.spec.mjs',''),spec}));
if(!projects.length)throw Error('Missing actual system scenarios');
const selected=process.argv.slice(2).flatMap((arg,i,args)=>arg==='--project'?[args[i+1]]:arg.startsWith('--project=')?[arg.slice('--project='.length)]:[]).filter(Boolean);
const explicit=process.env.CONTACT_SYSTEM_PROJECT;
if(explicit&&!projects.some(p=>p.name===explicit))throw Error('Unknown system project '+explicit);
const name=explicit||(selected.length===1&&projects.some(p=>p.name===selected[0])?selected[0]:'all');
const output=path.resolve(process.env.ARTIFACTS||'../artifacts','system',name);
export default defineConfig({
 testDir:'./system',projects:projects.map(p=>({name:p.name,testMatch:p.spec,outputDir:path.join(output,'results',p.name)})),
 workers:1,retries:0,timeout:720000,expect:{timeout:15000},forbidOnly:true,
 reporter:[['line'],['json',{outputFile:path.join(output,'result.json')}],['html',{outputFolder:path.join(output,'report'),open:'never'}]],
 use:{baseURL:process.env.BASE_URL||'http://web/',viewport:{width:1440,height:900},
 launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']},
 trace:'retain-on-failure',screenshot:'only-on-failure'}
});

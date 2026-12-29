import { defineConfig } from '@playwright/test';
import path from 'node:path';

import {projects} from './family/projectRegistry.mjs';
const names=projects.map(p=>p.name);
// Playwright's standard JSON reporter is global, so a named matrix invocation
// has its own output file. Running without --project yields one aggregate report.
const selected=process.argv.slice(2).flatMap((arg,i,args)=>arg==='--project'?[args[i+1]]:arg.startsWith('--project=')?[arg.slice('--project='.length)]:[]).filter(Boolean);
const reportName=selected.length===1&&names.includes(selected[0])?selected[0]:'all';
const root=path.resolve(process.env.ARTIFACTS||'../artifacts','family');
const output=path.join(root,reportName);
const workers=Number(process.env.CONTACT_FAMILY_WORKERS||2);
if(!Number.isSafeInteger(workers)||workers<1||workers>4)throw new Error('CONTACT_FAMILY_WORKERS must be 1–4');
export default defineConfig({
 testDir:'./family',
 projects:projects.map(({name,spec})=>({name,testMatch:spec,outputDir:path.join(output,'results',name)})),
 workers,
 retries:0,
 timeout:180000,
 expect:{timeout:15000},
 forbidOnly:true,
 reporter:[['line'],['json',{outputFile:path.join(output,'result.json')}],['html',{outputFolder:path.join(output,'report'),open:'never'}]],
 use:{
  baseURL:process.env.BASE_URL||'http://web/',
  viewport:{width:1440,height:900},
  launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']},
  trace:'retain-on-failure',
  screenshot:'only-on-failure'
 }
});

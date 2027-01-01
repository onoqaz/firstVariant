import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {watchErrors,playerSlots,openPanel} from '../family/support.mjs';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {openCar,sandboxReady as ready,debugSandboxCase as debugCase,sandboxControls as controls} from './sandboxSupport.mjs';
import {summarizeActionLog} from '../../tools/action_log_report.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('Whole vehicle journal: public attempts, visible readings, independent debug and normal order',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 await ready(page);await acceptFirstOrder(page,{touch:true});await openCar(page,true);
 await tap('sandbox-start');await state('noCrank');await tap('sandbox-zone-starting');
 await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');await tap('lab-diagram-batteryPlus');await tap('lab-diagram-batteryMinus');
 const display=await id('lab-meter-reading').innerText();expect(display).toMatch(/^\d+\.\d\d В$/);
 await tap('lab-record');await tap('lab-mode-off');await tap('sandbox-start');
 await tap('sandbox-retry');await tap('sandbox-start');await state('noCrank');
 await tap('sandbox-start');await tap('panel-close');await openPanel(page);
 const normal=await playerSlots(page);
 const download=async()=>{const pending=page.waitForEvent('download');await id('export-action-log').tap();const d=await pending;expect(d.suggestedFilename()).toBe('contact-actions.json');return JSON.parse(await readFile(await d.path(),'utf8'));};
 const first=await download();
 const events=first.events.filter(e=>e.context.scope==='sandbox');
 expect(events.length).toBeGreaterThan(10);
 expect([...new Set(events.map(e=>e.context.attempt))]).toEqual([1,2]);
 expect(events.every(e=>e.context.orderUid===null&&e.context.complaint==='noStart')).toBe(true);
 const obs=events.find(e=>e.name==='sandboxWork'&&e.detail.recorded===true);
 expect(obs?.detail.observed).toEqual({value:parseFloat(display),unit:'В'});
 expect(obs.context).toMatchObject({meterMode:'V',red:'batteryPlus',black:'batteryMinus',attempt:1});
 expect(events.some(e=>e.name==='sandbox-zone'&&e.detail.view==='starting')).toBe(true);
 expect(first.events.some(e=>e.name==='start'&&e.context.orderUid==='order.0001'&&!e.context.scope)).toBe(true);
 const initialReport=summarizeActionLog(first);
 const normalGroups=initialReport.sessions.flatMap(s=>s.sandboxAttempts).filter(g=>g.mode==='normal');
 expect(normalGroups.map(g=>g.attempt)).toEqual([1,2]);
 expect(normalGroups[0].sandboxOperations.record).toBe(1);
 expect(normalGroups[0].observations.some(o=>o.recorded===true&&o.value===parseFloat(display))).toBe(true);

 // New independent debug session: removed coil, same manual meter display.
 await debugCase(page,1,'Не заводится');await tap('sandbox-power');await tap('sandbox-zone-ignition');await tap('sandbox-ignition-remove-coil');
 await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');
 await expect(id('lab-meter-reading')).toHaveText('OL');await tap('lab-record');
 await testInfo.attach('sandbox-journal-visible-meter',{body:await page.screenshot(),contentType:'image/png'});
 await tap('panel-close');await openPanel(page);
 const exportFile=await download(),debug=exportFile.events.filter(e=>e.mode==='debug'&&e.context.scope==='sandbox');
 expect(debug.some(e=>e.detail?.meterDisplay==='OL'&&e.context.meterMode==='ohm')).toBe(true);
 expect(debug.every(e=>e.context.orderUid===null&&e.context.complaint==='noStart')).toBe(true);
 for(const event of exportFile.events){
  const raw=JSON.stringify(event);expect(raw).not.toMatch(/"caseUid"|"raisedReady"|"lampReady"|"chargeReady"|sandbox\.noStart\.|sandbox\.rough\./);
 }
 const report=summarizeActionLog(exportFile),groups=report.sessions.flatMap(s=>s.sandboxAttempts);
 expect(groups.filter(g=>g.mode==='normal').map(g=>g.attempt)).toEqual([1,2]);
 expect(groups.some(g=>g.mode==='debug'&&g.meterDisplays?.OL>0)).toBe(true);
 expect(report.sessions.flatMap(s=>s.orders).every(g=>!g.actionCounts.sandboxWork)).toBe(true);
 // A derivation of the real legacy-format action stays separate too.
 const legacy=JSON.parse(JSON.stringify(first));for(const e of legacy.events)if(e.context.scope==='sandbox'){delete e.context.scope;delete e.context.attempt;delete e.context.complaint;e.context.orderUid='order.0001';}
 expect(summarizeActionLog(legacy).sessions.flatMap(s=>s.sandboxAttempts).some(g=>g.scope==='sandbox-legacy'&&g.attempt===null)).toBe(true);
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

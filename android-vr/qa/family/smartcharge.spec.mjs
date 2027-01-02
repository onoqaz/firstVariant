import {test} from '@playwright/test';
import {pulseArchiveTest} from './pulse-archive.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
pulseArchiveTest('L2-SCG-A: Ford Smart Charge independent GENCOM and GENMON',{project:'smartcharge',caseId:'L2-SCG-A',position:[-.38,1.40,1.34],label:'Smart Charge · учебный адаптер',dialog:'Smart Charge · сигналы зарядки',diagram:'Smart Charge: GENCOM, GENMON и отдельная линия контроля напряжения',model:'vehicle.model.ford-focus-ii-hwda',style:'ford-focus-ii',body:'hatchback',transmission:'manual',passport:['HWDA','74 кВт','150','iB5'],monitorFault:'Резервный режим'});

import {test} from '@playwright/test';
import {pulseArchiveTest} from './pulse-archive.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
pulseArchiveTest('L2-EGS-A: Mercedes 722.6 separate N2/N3 signals and external contact repair',{project:'egs',caseId:'L2-EGS-A',position:[1.04,1.23,.58],label:'АКПП · разъём и сигналы EGS',dialog:'АКПП 722.6 · контроль сигналов',diagram:'722.6: отдельные каналы N2 и N3 до EGS',model:'vehicle.model.mercedes-w210-e320',style:'mercedes-w210',body:'sedan',passport:['M112.941','165 кВт','315','V-образный','722.6','Две свечи на цилиндр'],monitorFault:'ограничено'});

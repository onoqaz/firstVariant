import {test} from '@playwright/test';
import {pulseArchiveTest} from './pulse-archive.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
pulseArchiveTest('L2-IDS-A: Honda dual sequential ignition, second command and dry response path',{project:'idsi',caseId:'L2-IDS-A',position:[-.38,1.40,1.34],label:'i-DSI · учебный адаптер',dialog:'Зажигание i-DSI · два события',diagram:'i-DSI: два события и отдельный отклик второго канала',model:'vehicle.model.honda-fit-gd1-l13a',style:'honda-fit-gd1',body:'hatchback',passport:['L13A','63 кВт','119','Multimatic S','две свечи'],monitorFault:'второй отклик отсутствует'});

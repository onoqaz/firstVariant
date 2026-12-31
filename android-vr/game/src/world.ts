import {createWorldProjection,placeLabel,rotatingNpcClearance,masterAnchor,sandboxVehicleAnchor,type PlaceUid} from './data/worldCatalog';
import {text as canonicalText,type TextUid} from './data/texts';
import type {PresentationPort} from './data/presentationPort';
import {customerFor} from './orders';
import {homeContains,homeCanWalk} from './homeAccess';
import {villageContains,villageCanWalk} from './villageAccess';
import {PURCHASE_JOBS,purchaseInitial,PURCHASE_LABELS,type PurchaseSource} from './purchaseCareer';
import {purchaseUnlocked} from './model';
import {complaint,isStarterCase,compatUnlocked,type GameState} from './model';
export type WorldInteract='villageMap'|'villageLamp'|'villageExchange'|'homeJournal'|'reception'|'mechanic'|'client'|'yardBoard'|'cabinet'|'kettle'|'newspaper'|'testWall'|'shopkeeper'|'busStop'|'streetNotice'|'cafeMenu'|'cafeAdapter'|'arkady'|'tamara'|'lena'|'pavel'|'salvageBoard'|'compatBench'|'bench'|'advancedLab'|'tuningDesk'|'donorNew'|'donorUsed'|'donor24'|'donorRevision'|'buyer'|'seller'|'purchaseHistory'|'purchaseScan'|'purchaseCondition'|'purchaseCost';
export type Zone=string;
export function zoneUid(z:number,x=0):PlaceUid{return z<5.70&&homeContains(x,z)?'place.home':z<5.70&&villageContains(x,z)?'place.square':x< -4.5&&z>=8.0&&z<13.3?'place.inspection':x>24.5?'place.salvage':x>9.1?(x>15.4&&x<20.45&&z>10.55?'place.shop':x>10.1&&x<14.55&&z>10.55?'place.cafe':'place.street'):z>5.45?'place.yard':'place.box';}
export function zone(z:number,x=0):Zone{return placeLabel(zoneUid(z,x));}
type Rect=readonly [number,number,number,number];
// Axis-aligned footprints expanded by roughly 0.2 m for the avatar.
const obstacles:Rect[]=[
 [-1.15,1.15,-3.1,1.30], // car
 [-4.55,-2.52,-3.63,-.85], // workbench
 [-4.45,-3.02,-.42,.92], // cabinet
 [2.9,4.45,-5.06,-2.50], // shelves
 [2.54,4.55,2.87,4.42], // reception desk
 [masterAnchor.x-.45,masterAnchor.x+.45,masterAnchor.z-.45,masterAnchor.z+.45], // master
 [2.45,3.35,4.55,5.1],
 [2.6,3.5,-.9,.0], // Arkady by calibration console
 [3.57,4.34,-.94,.05], // physical calibration desk
 [-4.15,-3.25,8.1,9.0], // mechanic
 [4.5,5.40,8.1,9.0], // customer
 [sandboxVehicleAnchor.x-1.1,sandboxVehicleAnchor.x+1.1,sandboxVehicleAnchor.z-.08,sandboxVehicleAnchor.z+4.2], // diagnostic customer car
 [5.7,8.3,10.0,13.2], // scrap bin and parts pallet
 [-8.65,-6.25,10.3,12.65], // bench and tyres
 [-6.75,-5.65,6.8,7.8], // rag box
 [1.2,3,12.45,13.0], // notice board
 [10,13.05,10.3,10.75],[14.35,14.75,10.3,10.75], // cafe front and doorway
 [9.9,10.25,10.35,14.9],[14.55,14.9,10.35,14.9],[10,14.75,14.6,15.0], // side/back walls
 [10.5,12.4,13.45,14.25], // cafe counter
 [10.65,11.95,11.4,12.6], // table
 [12.1,12.95,12.2,13.0], // Lena
 [10.8,11.7,14.0,14.55], // Tamara
 [15.15,17.1,10.3,10.75],[18.65,20.8,10.3,10.75], // shop front and doorway
 [15.05,15.45,10.35,15.0],[20.45,20.85,10.35,15.0],[15.15,20.8,14.6,15.0],
 [16.0,19.95,12.85,13.4], // shop counter
 [18.9,19.65,13.5,14.25], // merchant
 [21.4,22.3,10.6,12.3], // bus stop bench
 [24.0,24.5,5.7,6.9],[24.0,24.5,9.5,15.0], // salvage gate and fence
 [26.0,27.2,10.3,12.9],[28.3,29.7,10.3,12.9], // two donor shells
 [31.3,34.5,10.6,12.9], // labelled parts rack and tyres
 [31.6,34.4,6.1,7.0], // desk and crates
 [25.1,25.9,12.7,14.7], // pallets
 [29.05,30.05,6.1,7.0], // return crate
 [-8.3,-6.1,8.1,10.55], // pre-purchase car footprint
 [-5.85,-4.9,12.05,12.8] // independent report desk
];
export function canWalk(x:number,z:number):boolean {
 if(homeContains(x,z))return homeCanWalk(x,z);
 if(villageContains(x,z))return villageCanWalk(x,z);
 // Two actual openings: garage door and pedestrian side gate.
 const inside=z>=-5.10&&z<=5.45&&Math.abs(x)<4.34;
 const gate=z>=5.10&&z<=5.70&&Math.abs(x)<3.91;
 const yard=z>=5.70&&z<13.50&&Math.abs(x)<8.75;
 const pedestrianGate=x>=8.7&&x<=9.5&&z>=6.9&&z<=9.4;
 const street=x>=9.5&&x<24.25&&z>=5.7&&z<15.0;
 const salvageGate=x>=24.0&&x<=24.6&&z>=6.9&&z<=9.5;
 const salvage=x>=24.5&&x<34.8&&z>=5.95&&z<14.65;
 if(!(inside||gate||yard||pedestrianGate||street||salvageGate||salvage))return false;
 if(x>=8.75&&x<=9.5&&(z<6.9||z>9.4))return false;
 if(z>=5.10&&z<=5.70&&Math.abs(x)>=3.91)return false;
 if(rotatingNpcClearance().some(([nx,nz])=>Math.hypot(x-nx,z-nz)<.65))return false; // camera clearance around rotating NPCs
 return !obstacles.some(([x1,x2,z1,z2])=>x>=x1&&x<=x2&&z>=z1&&z<=z2);
}
export function worldLine(id:WorldInteract,s:GameState,presentation?:PresentationPort):{name:string;line:string}{
 const text=(uid:TextUid)=>canonicalText(uid,presentation),{npcLabel,clientLabel,buyerLabel,worldObjectLabel}=createWorldProjection(text);
 switch(id){
  case 'villageMap':return {name:worldObjectLabel('villageMap','dialogue'),line:text('text.world.object.villageMap.line.read')};
  case 'villageLamp':return {name:worldObjectLabel('villageLamp','dialogue'),line:text('text.world.object.villageLamp.line.read')};
  case 'villageExchange':return {name:worldObjectLabel('villageExchange','dialogue'),line:text('text.world.object.villageExchange.line.read')};
  case 'homeJournal':return {name:worldObjectLabel('homeJournal','dialogue'),line:text('text.world.object.homeJournal.line.read')};
  case 'reception':return {name:npcLabel('reception','dialogue'),line:s.phase==='intro'?text('text.npc.reception.line.intro'):s.phase==='done'?text('text.npc.reception.line.donePrefix')+s.cash+text('text.npc.reception.line.doneSuffix'):s.phase==='repair'?text('text.npc.reception.line.repair'):text('text.npc.reception.line.complaintPrefix')+complaint(s.variant,presentation)+text('text.npc.reception.line.complaintSuffix')};
  case 'mechanic':return {name:npcLabel('mechanic','dialogue'),line:s.phase==='done'?text('text.npc.mechanic.line.done'):s.phase==='intro'?text('text.npc.mechanic.line.intro'):isStarterCase(s.variant)?text('text.npc.mechanic.line.starter'):text('text.npc.mechanic.line.default')};
  case 'client':return {name:clientLabel(customerFor(s.seed,presentation)[0]),line:s.phase==='done'?text('text.npc.client.line.done'):customerFor(s.seed,presentation)[3]};
  case 'buyer':{
   const j=PURCHASE_JOBS[(s.purchaseCareer||purchaseInitial()).index];return {name:buyerLabel(j.customer),line:purchaseUnlocked(s)?j.description:text('text.npc.buyer.line.locked')};
  }
  case 'seller':case 'purchaseHistory':case 'purchaseScan':case 'purchaseCondition':case 'purchaseCost':{
   const source=({seller:'offer',purchaseHistory:'history',purchaseScan:'scan',purchaseCondition:'condition',purchaseCost:'cost'} as const)[id] as PurchaseSource;
   return {name:PURCHASE_LABELS[source],line:purchaseUnlocked(s)&&s.purchaseCareer?.stage==='work'?text('text.world.purchase.line.recorded'):text('text.world.purchase.line.locked')};
  }
  case 'yardBoard':return {name:worldObjectLabel('yardBoard','dialogue'),line:text('text.world.object.yardBoard.line.read')};
  case 'cabinet':return {name:worldObjectLabel('cabinet','dialogue'),line:s.tool?text('text.world.object.cabinet.line.held'):text('text.world.object.cabinet.line.available')};
  case 'kettle':return {name:worldObjectLabel('kettle','dialogue'),line:text('text.world.object.kettle.line.read')};
  case 'newspaper':return {name:worldObjectLabel('newspaper','dialogue'),line:text('text.world.object.newspaper.line.read')};
  case 'tamara':return {name:npcLabel('tamara','dialogue'),line:s.cafeQuest?.phase==='done'?text('text.npc.tamara.line.done'):text('text.npc.tamara.line.intro')};
  case 'lena':return {name:npcLabel('lena','dialogue'),line:s.cafeQuest?.phase==='done'?text('text.npc.lena.line.done'):text('text.npc.lena.line.request')};
  case 'arkady':return {name:npcLabel('arkady','dialogue'),line:s.tuningCareer?.reports.length===2?text('text.npc.arkady.line.complete'):s.xp>=900&&s.advancedBadges?.includes('tuning')?text('text.npc.arkady.line.unlocked'):text('text.npc.arkady.line.locked')};
  case 'shopkeeper':return {name:npcLabel('shopkeeper','dialogue'),line:compatUnlocked(s)?text('text.npc.shopkeeper.line.expert'):s.ownedLamp?text('text.npc.shopkeeper.line.ownedLamp'):text('text.npc.shopkeeper.line.intro')};
  case 'busStop':return {name:worldObjectLabel('busStop','dialogue'),line:text('text.world.object.busStop.line.read')};
  case 'streetNotice':return {name:worldObjectLabel('streetNotice','dialogue'),line:text('text.world.object.streetNotice.line.read')};
  case 'cafeAdapter':return {name:worldObjectLabel('cafeAdapter','dialogue'),line:text('text.world.object.cafeAdapter.line.read')};
  case 'cafeMenu':return {name:worldObjectLabel('cafeMenu','dialogue'),line:text('text.world.object.cafeMenu.line.read')};
  case 'pavel':return {name:npcLabel('pavel','dialogue'),line:compatUnlocked(s)?text('text.npc.pavel.line.unlocked'):text('text.npc.pavel.line.locked')};
  case 'salvageBoard':return {name:worldObjectLabel('salvageBoard','dialogue'),line:text('text.world.object.salvageBoard.line.read')};
  case 'bench':return {name:worldObjectLabel('bench','dialogue'),line:text('text.world.object.bench.line')};
  case 'advancedLab':return {name:worldObjectLabel('advancedLab','dialogue'),line:text('text.world.object.advancedLab.line')};
  case 'tuningDesk':return {name:worldObjectLabel('tuningDesk','dialogue'),line:text('text.world.object.tuningDesk.line')};
  case 'compatBench':return {name:worldObjectLabel('compatBench','dialogue'),line:text('text.world.donorJournal.line')};
  case 'donorNew':case 'donorUsed':case 'donor24':case 'donorRevision':return {name:worldObjectLabel(id==='donor24'?'donorTwentyFour':id,'dialogue'),line:text('text.world.donorJournal.line')};
  case 'testWall':return {name:worldObjectLabel('testWall','dialogue'),line:s.phase==='done'?text('text.world.object.testWall.line.done'):text('text.world.object.testWall.line.pending')};
 }
}

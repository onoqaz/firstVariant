import {isTiming} from './engineEvidenceModel';
import {isNtc} from './ntcModel';
import {customerFor} from './orders';
import {PURCHASE_JOBS,purchaseInitial,PURCHASE_LABELS,type PurchaseSource} from './purchaseCareer';
import {purchaseUnlocked} from './model';
import {complaint,isOpenCase,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,compatUnlocked,type GameState} from './model';
export type WorldInteract='reception'|'mechanic'|'client'|'yardBoard'|'cabinet'|'kettle'|'newspaper'|'testWall'|'shopkeeper'|'busStop'|'streetNotice'|'cafeMenu'|'arkady'|'tamara'|'lena'|'pavel'|'salvageBoard'|'donorNew'|'donorUsed'|'donor24'|'donorRevision'|'buyer'|'seller'|'purchaseHistory'|'purchaseScan'|'purchaseCondition'|'purchaseCost';
export type Zone='Бокс № 1'|'Двор СТО'|'Улица Мира'|'Запчасти «Радиатор»'|'Кафе «У поворота»'|'Разборка «Вторая жизнь»'|'Площадка осмотра';
export function zone(z:number,x=0):Zone{return x< -4.5&&z>=8.0&&z<13.3?'Площадка осмотра':x>24.5?'Разборка «Вторая жизнь»':x>9.1?(x>15.4&&x<20.45&&z>10.55?'Запчасти «Радиатор»':x>10.1&&x<14.55&&z>10.55?'Кафе «У поворота»':'Улица Мира'):z>5.45?'Двор СТО':'Бокс № 1';}
type Rect=readonly [number,number,number,number];
// Axis-aligned footprints expanded by roughly 0.2 m for the avatar.
const obstacles:Rect[]=[
 [-1.15,1.15,-3.1,1.30], // car
 [-4.55,-2.52,-3.63,-.85], // workbench
 [-4.45,-3.02,-.42,.92], // cabinet
 [2.9,4.45,-5.06,-2.50], // shelves
 [2.54,4.55,2.87,4.42], // reception desk
 [-3.40,-2.50,1.45,2.35], // master
 [2.45,3.35,4.55,5.1],
 [2.6,3.5,-.9,.0], // Arkady by calibration console // receptionist
 [-4.15,-3.25,8.1,9.0], // mechanic
 [4.5,5.40,8.1,9.0], // customer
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
 if([[12.52,12.55],[11.26,14.27],[32.4,8.9],[-5.0,9.45],[-5.35,10.95]].some(([nx,nz])=>Math.hypot(x-nx,z-nz)<.65))return false; // camera clearance around rotating NPCs
 return !obstacles.some(([x1,x2,z1,z2])=>x>=x1&&x<=x2&&z>=z1&&z<=z2);
}
export function worldLine(id:WorldInteract,s:GameState):{name:string;line:string}{
 switch(id){
  case 'reception':return {name:'Наташа · приёмка',line:s.phase==='intro'?'Ищешь работу? Из города программистов не ждут, зато электрики нужны. Игорь Саныч в боксе, обещал показать первый заказ.':s.phase==='done'?'Отметила выдачу. '+s.cash+' ₽ заработано за смену. Новый заказ на доске.':s.phase==='repair'?'Ремонт согласован. Лишние детали не списываем.':'Записала жалобу: '+complaint(s.variant)+'. Это со слов клиента, а не диагноз.'};
  case 'mechanic':return {name:'Дима · механик',line:s.phase==='done'?'Хорошо, что не стал менять исправную лампу. Доказательство есть — значит, доверяю.':s.phase==='intro'?'Я Дима. Сначала осмотр, потом прибор. Мастер в боксе; тут все начинают с простого.':isStarterCase(s.variant)?'Я готов проверить механическую часть отдельно. Сначала сравни электрическое питание под пусковой нагрузкой.':'Проверяй разъёмы и условия появления симптома. Я бы сначала убедился, что лампа исправна, а дальше твоя электрическая часть.'};
  case 'client':return {name:isTiming(s.variant)?customerFor(s.seed)[0]+' · клиент':isNtc(s.variant)?customerFor(s.seed)[0]+' · клиент':isSensorCase(s.variant)?'Арсен · клиент':isBodyCase(s.variant)?'Руслан · клиент':isChargeCase(s.variant)?'Вера · клиент':isSleepCase(s.variant)?'Вера · клиент':isSignalCase(s.variant)?'Борис · клиент':isMixtureCase(s.variant)?'Арсен · клиент':isRelayCase(s.variant)?'Ольга · клиент':isStarterCase(s.variant)?'Руслан · клиент':isOpenCase(s.variant)?'Вера · клиент':'Ольга · клиент',line:s.phase==='done'?'Спасибо. Мне теперь важно понять, что именно было проверено, а не услышать «машина исправна».':isTiming(s.variant)?'Угол не хочу менять вслепую. Сначала докажите причину.':isNtc(s.variant)?'Сканер показывает низкую температуру. Хочу знать, что именно не так.':isSensorCase(s.variant)?'Сканер сообщает о входе A. Хочу доказательство прежде, чем менять датчики или контроллер.':isBodyCase(s.variant)?'Стекло то работает, то нет. Хочу доказательство, а не новую дорогую деталь.':isChargeCase(s.variant)?'После поездок батарея всё равно слабая.':isSleepCase(s.variant)?'После стоянки батарея опять села. Не хочу покупать новую без доказательства.':isSignalCase(s.variant)?'Мотор работает неровно. Не хочу менять катушку без проверки.':isMixtureCase(s.variant)?'Мотор неровно работает. Не хочу менять датчики наугад.':isRelayCase(s.variant)?'Обе фары перестали включаться. Не могла же разом сгореть пара ламп?':isStarterCase(s.variant)?'Стартер крутит вяло. Хочу понять причину до покупки деталей.':isOpenCase(s.variant)?'Правая вообще не работает. Проверили лампочку, она целая. Не хочу покупать новую наугад.':'Правая фара слабее левой. Лампочку недавно меняли, но ничего не изменилось.'};
  case 'buyer':{
   const j=PURCHASE_JOBS[(s.purchaseCareer||purchaseInitial()).index];return {name:j.customer+' · покупатель',line:purchaseUnlocked(s)?j.description:'Нужен независимый осмотр, но Игорь Саныч пока просит выполнить 4 основных заказа и набрать 400 XP.'};
  }
  case 'seller':case 'purchaseHistory':case 'purchaseScan':case 'purchaseCondition':case 'purchaseCost':{
   const source=({seller:'offer',purchaseHistory:'history',purchaseScan:'scan',purchaseCondition:'condition',purchaseCost:'cost'} as const)[id] as PurchaseSource;
   return {name:PURCHASE_LABELS[source],line:purchaseUnlocked(s)&&s.purchaseCareer?.stage==='work'?'Сведения добавлены в текущий независимый отчёт. Сравни их с другими источниками.':'Сначала согласуй заказ с покупателем на площадке осмотра.'};
  }
  case 'yardBoard':return {name:'Доска у ворот',line:'СТО «Контакт». Бокс №1 — диагностика. Запчасти «Радиатор» на улице Мира за боковой калиткой. Въезд только с разрешения мастера. Площадка контроля света у дальней стены. Независимый осмотр автомобилей — слева во дворе, у припаркованного седана.'};
  case 'cabinet':return {name:'Шкаф инструмента',line:s.tool?'Мультиметр сейчас у тебя. Верни его на верстак после работы.':'Мультиметр на верстаке, слева от стенда. Остальное оборудование будет доступно после обучения.'};
  case 'kettle':return {name:'Чайник',line:'Чайник старше половины оборудования. На крышке записка: «Кто последний, тот наливает воду. И.С.»'};
  case 'newspaper':return {name:'Газета «Берёзовский вестник»',line:'Объявления: требуется автоэлектрик, ученик с техническим образованием. В соседней колонке вакансия программиста вычеркнута — предприятие перевело поддержку в город.'};
  case 'tamara':return {name:'Тамара · кафе',line:s.cafeQuest?.phase==='done'?'Лена довольна. Ничего, скоро весь посёлок будет ходить к тебе со своими проводами.':'Заходи, программист. Лена у столика, у неё какой-то кабель капризничает. Чай бесплатно для разговоров, голодом здесь не караем.'};
  case 'lena':return {name:'Лена · студентка',line:s.cafeQuest?.phase==='done'?'Спасибо. Теперь я запишу условия и показания перед заменой. Могу помочь идеями для КПК.':'У моего USB-адаптера пропадает питание при другом положении кабеля. Не хочу сразу покупать устройство. Проверим?'};
  case 'arkady':return {name:'Аркадий · калибровка',line:s.tuningCareer?.reports.length===2?'Ты умеешь не только подобрать карту, но и отказаться, если мотор неисправен. Это важнее лишней выручки.':s.xp>=900&&s.advancedBadges?.includes('tuning')?'Есть два заказа. Сначала согласуем цель и эталон, затем сравним показания в трёх режимах.':'Пройди основную диагностику до 900 XP и упражнение чип-тюнинга. Затем дам отдельные заказы.'};
  case 'shopkeeper':return {name:'Сергей · «Радиатор»',line:compatUnlocked(s)?'Теперь ты мастер. В сумке есть каталог доноров; проверим взаимозаменяемость, а не будем продавать наугад.':s.ownedLamp?'Контролька уже твоя. На контрольных клеммах фары проверяй под нагрузкой, а место неисправности доказывай измерением.':'Нужна деталь или пока ищешь причину? Возьми контрольную лампу, если деньги после заказа есть. Не покупай лишнего.'};
  case 'busStop':return {name:'Остановка «Механическая»',line:'Расписание: районный автобус 07:20, 12:10, 18:30 (вымышленное игровое). Дальше по улице — разборка «Вторая жизнь». Автобус пока не ходит.'};
  case 'streetNotice':return {name:'Улица Мира · объявления',line:'Местное СТО принимает ученика; магазин «Радиатор» рядом. Кафе «У поворота» открыто; поговори с Тамарой и Леной. За остановкой — разборка «Вторая жизнь».'};
  case 'cafeMenu':return {name:'Кафе «У поворота»',line:'На двери мелом: чай, пирожок, гречка. Зал открыт, загляни на чай и поговори с людьми.'};
  case 'pavel':return {name:'Павел · Вторая жизнь',line:compatUnlocked(s)?'Теперь можешь выбрать экземпляр из журнала для текущего экспертного заказа. Номер детали не гарантирует состояние конкретного экземпляра.':'Смотри на маркировку, ревизию и историю. Каталог открыт для осмотра, но экспертные заказы пока закрыты.'};
  case 'salvageBoard':return {name:'Правила разборки',line:'Снятые детали маркируют и хранят отдельно; неизвестное происхождение отмечают как неизвестное. Возвращённые детали не выдаются за проверенные. Здесь нет работ с обязательной безопасностью.'};
  case 'donorNew':case 'donorUsed':case 'donor24':case 'donorRevision':return {name:'Журнал Павла',line:'Маркировка экземпляра связана с паспортом каталога; осмотр не заменяет испытания.'};
  case 'testWall':return {name:'Площадка проверки света',line:s.phase==='done'?'Заказ уже прошёл контроль. В реальном сервисе свет проверяют по регламенту и заводским данным.':'После ремонта повтори исходное условие в боксе. Эта площадка — ориентир будущего контроля света; автомобиль пока неподвижен.'};
 }
}

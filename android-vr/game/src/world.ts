import {complaint,isOpenCase,isStarterCase,type GameState} from './model';
export type WorldInteract='reception'|'mechanic'|'client'|'yardBoard'|'cabinet'|'kettle'|'newspaper'|'testWall';
export type Zone='Бокс № 1'|'Двор СТО';
export function zone(z:number):Zone{return z>5.45?'Двор СТО':'Бокс № 1';}
type Rect=readonly [number,number,number,number];
// Axis-aligned footprints expanded by roughly 0.2 m for the avatar.
const obstacles:Rect[]=[
 [-1.15,1.15,-3.1,1.30], // car
 [-4.55,-2.52,-3.63,-.85], // workbench
 [-4.45,-3.02,-.42,.92], // cabinet
 [2.9,4.45,-5.06,-2.50], // shelves
 [2.54,4.55,2.87,4.42], // reception desk
 [-3.40,-2.50,1.45,2.35], // master
 [2.45,3.35,4.55,5.1], // receptionist
 [-4.15,-3.25,8.1,9.0], // mechanic
 [4.5,5.40,8.1,9.0], // customer
 [5.7,8.3,10.0,13.2], // scrap bin and parts pallet
 [-8.65,-6.25,10.3,12.65], // bench and tyres
 [-6.75,-5.65,6.8,7.8], // rag box
 [1.2,3,12.45,13.0] // notice board
];
export function canWalk(x:number,z:number):boolean {
 // Leave the box only through the open garage doorway. Yard perimeter is closed.
 const inside=z>=-5.10&&z<=5.45&&Math.abs(x)<4.34;
 const gate=z>=5.10&&z<=5.70&&Math.abs(x)<3.91;
 const yard=z>=5.70&&z<13.50&&Math.abs(x)<8.75;
 if(!(inside||gate||yard))return false;
 if(z>=5.10&&z<=5.70&&Math.abs(x)>=3.91)return false;
 return !obstacles.some(([x1,x2,z1,z2])=>x>=x1&&x<=x2&&z>=z1&&z<=z2);
}
export function worldLine(id:WorldInteract,s:GameState):{name:string;line:string}{
 switch(id){
  case 'reception':return {name:'Наташа · приёмка',line:s.phase==='intro'?'Ищешь работу? Из города программистов не ждут, зато электрики нужны. Игорь Саныч в боксе, обещал показать первый заказ.':s.phase==='done'?'Отметила выдачу. '+s.cash+' ₽ заработано за смену. Новый заказ на доске.':s.phase==='repair'?'Ремонт согласован. Лишние детали не списываем.':'Записала жалобу: '+complaint(s.variant)+'. Это со слов клиента, а не диагноз.'};
  case 'mechanic':return {name:'Дима · механик',line:s.phase==='done'?'Хорошо, что не стал менять исправную лампу. Доказательство есть — значит, доверяю.':s.phase==='intro'?'Я Дима. Сначала осмотр, потом прибор. Мастер в боксе; тут все начинают с простого.':isStarterCase(s.variant)?'Я готов проверить механическую часть отдельно. Сначала сравни электрическое питание под учебной пусковой нагрузкой.':'Проверяй разъёмы и условия появления симптома. Я бы сначала убедился, что лампа исправна, а дальше твоя электрическая часть.'};
  case 'client':return {name:isStarterCase(s.variant)?'Руслан · клиент':isOpenCase(s.variant)?'Вера · клиент':'Ольга · клиент',line:s.phase==='done'?'Спасибо. Мне теперь важно понять, что именно было проверено, а не услышать «машина исправна».':isStarterCase(s.variant)?'Стартер крутит вяло. Хочу понять причину до покупки деталей.':isOpenCase(s.variant)?'Правая вообще не работает. Проверили лампочку, она целая. Не хочу покупать новую наугад.':'Правая фара слабее левой. Лампочку недавно меняли, но ничего не изменилось.'};
  case 'yardBoard':return {name:'Доска у ворот',line:'СТО «Контакт». Бокс №1 — диагностика. Запчасти «Радиатор» за поворотом (пока закрыто). Въезд только с разрешения мастера. Площадка контроля света у дальней стены.'};
  case 'cabinet':return {name:'Шкаф инструмента',line:s.tool?'Мультиметр сейчас у тебя. Верни его на верстак после работы.':'Мультиметр на верстаке, слева от учебного стенда. Остальное оборудование будет доступно после обучения.'};
  case 'kettle':return {name:'Чайник',line:'Чайник старше половины оборудования. На крышке записка: «Кто последний, тот наливает воду. И.С.»'};
  case 'newspaper':return {name:'Газета «Берёзовский вестник»',line:'Объявления: требуется автоэлектрик, ученик с техническим образованием. В соседней колонке вакансия программиста вычеркнута — предприятие перевело поддержку в город.'};
  case 'testWall':return {name:'Площадка проверки света',line:s.phase==='done'?'Заказ уже прошёл контроль. В реальном сервисе свет проверяют по регламенту и заводским данным.':'После ремонта повтори исходное условие в боксе. Эта площадка — ориентир будущего контроля света; автомобиль пока неподвижен.'};
 }
}

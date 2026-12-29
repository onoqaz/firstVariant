import {SKILLS,familyUnlocked} from './data/orderCatalog';
export {SKILLS} from './data/orderCatalog';
import {completedSeeds,FAULTS,CAMPAIGN_ORDER,compatUnlocked,purchaseUnlocked,type GameState} from './model';
export const rankFor=(xp:number)=>xp>=700?'Диагност-стажёр':xp>=400?'Автоэлектрик-ученик':'Ученик';
export type Milestone={id:string;title:string;requirement:string;unlocked:boolean;remaining:string};
export function careerOverview(s:GameState){
 const done=completedSeeds(s),total=FAULTS.length,xp=s.xp,count=done.length,percent=Math.round(100*count/total);
 const systems=SKILLS.map(skill=>({...skill,done:skill.cases.filter(seed=>done.includes(seed)).length,total:skill.cases.length}));
 const started=systems.filter(skill=>skill.done>0).length,completeSystems=systems.filter(skill=>skill.done===skill.total).length;
 const tuning=!!s.advancedBadges?.includes('tuning'),rank=rankFor(xp),compat=compatUnlocked(s);
 const milestones:Milestone[]=[
  {id:'practice',title:'Повторение заказов',requirement:'1 основной заказ',unlocked:count>=1,remaining:count>=1?'Доступно в КПК':'Закрой первый заказ'},
  {id:'rank400',title:'Автоэлектрик-ученик',requirement:'400 XP',unlocked:xp>=400,remaining:xp>=400?'Звание получено':'Ещё '+(400-xp)+' XP'},
  {id:'purchase',title:'Осмотр перед покупкой',requirement:'4 заказа + 400 XP',unlocked:purchaseUnlocked(s),remaining:purchaseUnlocked(s)?'Доступно: площадка во дворе СТО':[count<4?'Ещё '+(4-count)+' основных заказов':'',xp<400?'Ещё '+(400-xp)+' XP':''].filter(Boolean).join(' · ')},
  {id:'rank700',title:'Диагност-стажёр',requirement:'700 XP',unlocked:xp>=700,remaining:xp>=700?'Звание получено':'Ещё '+(700-xp)+' XP'},
  {id:'tuning',title:'Чип-тюнинг',requirement:'900 XP + лаборатория тюнинга',unlocked:xp>=900&&tuning,remaining:xp>=900&&tuning?'Доступно: Стенд → Калибровка':[xp<900?'Ещё '+(900-xp)+' XP':'',!tuning?'Пройди лабораторию тюнинга':''].filter(Boolean).join(' · ')},
  {id:'compat',title:'Колхозим по уму',requirement:'20 заказов + 2000 XP',unlocked:compat,remaining:compat?'Доступно: донорский каталог':[count<20?'Ещё '+(20-count)+' основных заказов':'',xp<2000?'Ещё '+(2000-xp)+' XP':''].filter(Boolean).join(' · ')},
  {id:'timing',title:'Момент искры',requirement:'Оба заказа смеси и оба заказа сигналов',unlocked:familyUnlocked('timing',new Set(done)),remaining:familyUnlocked('timing',new Set(done))?'Доступны два заказа УОЗ':'Закрой смесь и анализ формы сигнала'},
  {id:'chapter',title:'Базовый этап завершён',requirement:total+' основных заказов',unlocked:count===total,remaining:count===total?'Все базовые заказы закрыты':'Осталось '+(total-count)+' основных заказов'}
 ];
 const next=milestones.find(m=>!m.unlocked);
 const segments=CAMPAIGN_ORDER.map(seed=>({seed,done:done.includes(seed)}));
 return {done,count,total,percent,systems,started,completeSystems,rank,milestones,next,segments,documented:(s.history||[]).filter(h=>done.includes(h.seed)).map(h=>h.seed).filter((id,i,a)=>a.indexOf(id)===i).length};
}

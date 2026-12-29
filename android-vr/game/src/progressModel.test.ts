import {describe,it,expect} from 'vitest';
import {initialState,reduce,type GameState} from './model';
import {careerOverview,rankFor} from './progressModel';
describe('career progress based on actual completed order IDs, not the card number',()=>{
 it('three varied orders mean 12% of chapter, three systems tried, not three fully mastered',()=>{
  const s:GameState={...initialState(13),completed:[0,4,17],xp:300};
  const x=careerOverview(s);
  expect(x.count).toBe(3);expect(x.total).toBe(25);expect(x.percent).toBe(12);
  expect(x.started).toBe(3);expect(x.completeSystems).toBe(0);
  expect(x.rank).toBe('Ученик');expect(x.next?.id).toBe('rank400');expect(x.next?.remaining).toBe('Ещё 100 XP');
  expect(x.segments.filter(a=>a.done)).toHaveLength(3);
 });
 it('rank and specialization prerequisites are independent of completion and XP',()=>{
  const s:GameState={...initialState(8),completed:[0,4,17],xp:900,advancedBadges:[]};
  const x=careerOverview(s);
  expect(x.count).toBe(3);expect(rankFor(s.xp)).toBe('Диагност-стажёр');
  expect(x.milestones.find(m=>m.id==='tuning')?.unlocked).toBe(false);
  expect(x.milestones.find(m=>m.id==='tuning')?.remaining).toBe('Пройди лабораторию тюнинга');expect(x.next?.id).toBe('purchase');
  expect(careerOverview({...s,advancedBadges:['tuning']}).milestones.find(m=>m.id==='tuning')?.unlocked).toBe(true);
  expect(x.milestones.find(m=>m.id==='compat')?.remaining).toContain('17 основных заказов');
 });
 it('400 XP recovery preserves reported order progress but does not forge diagnostic history',()=>{
  const s=reduce(initialState(),{type:'recoverIntro'}),x=careerOverview(s);
  expect(x.count).toBe(4);expect(x.percent).toBe(16);expect(x.documented).toBe(0);expect(x.completeSystems).toBe(2);
 });
 it('final chapter is 100 percent based on all 25 orders, even if the last card has a low ID',()=>{
  const s:GameState={...initialState(1),completed:Array.from({length:25},(_,i)=>i),xp:2500,advancedBadges:['tuning'],phase:'done'};
  const x=careerOverview(s);expect(x.percent).toBe(100);expect(x.completeSystems).toBe(12);
  expect(x.milestones.find(m=>m.id==='compat')?.unlocked).toBe(true);expect(x.next).toBeUndefined();
 });
});

import {describe,it,expect} from 'vitest';
import {contactInitial,contactReady,contactReduce,validContactWork,type ContactFault,type ContactAction} from './contactInspection';
describe('condition based contact repair',()=>{
 for(const f of ['ground','starterGround'] as ContactFault[])it(f+' requires both observations, approved method and independent visual checks',()=>{
  let w=contactInitial();const run=(action:ContactAction)=>{w=contactReduce(w,f,action).state;};
  run({type:'method',method:'clean'});expect(w.stage).toBe('inspect');
  run({type:'observe',area:'face'});run({type:'observe',area:'seat'});
  run({type:'method',method:f==='ground'?'replace':'clean'});expect(w.stage).toBe('inspect');
  run({type:'method',method:f==='ground'?'clean':'replace'});
  if(f==='starterGround'){run({type:'part',part:'B'});run({type:'work',area:'face'});expect(w.worked).toHaveLength(0);run({type:'part',part:'A'});}
  run({type:'work',area:'face'});run({type:'work',area:'seat'});expect(contactReady(w)).toBe(false);
  run({type:'check',area:'face'});run({type:'check',area:'seat'});expect(contactReady(w)).toBe(true);expect(validContactWork(w,f)).toBe(true);
 });
});

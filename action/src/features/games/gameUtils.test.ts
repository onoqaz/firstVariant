import { describe, expect, it } from 'vitest';
import { SIMULATOR_MISSIONS } from './data/simulatorMissions';
import { PUZZLE_GAMES } from './data/puzzleGames';
import { calculateStars, isPassingStars, PASS_MAX_MISTAKES, shuffleArray } from './gameUtils';

describe('gameUtils', () => {
  it('calculates stars according to mistake count', () => {
    expect(PASS_MAX_MISTAKES).toBe(2);
    expect(calculateStars(0)).toBe(3);
    expect(calculateStars(1)).toBe(2);
    expect(calculateStars(2)).toBe(2);
    expect(calculateStars(3)).toBe(1);
    expect(calculateStars(10)).toBe(1);
  });

  it('checks passing threshold (>= 2 stars)', () => {
    expect(isPassingStars(3)).toBe(true);
    expect(isPassingStars(2)).toBe(true);
    expect(isPassingStars(1)).toBe(false);
  });

  it('shuffleArray preserves elements and avoids identity order for >= 2 distinct items', () => {
    expect(shuffleArray([])).toEqual([]);
    expect(shuffleArray(['only'])).toEqual(['only']);

    const input = ['a', 'b', 'c', 'd'];
    const shuffled = shuffleArray(input);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort()).toEqual([...input].sort());
    expect(shuffled).not.toEqual(input);
    // Does not mutate original array
    expect(input).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('R09 evidence in truck/heater activities', () => {
  it('preserves IDs and separates data validity from brake safety', () => {
    const game = PUZZLE_GAMES.find(g => g.moduleId === '33');
    expect(game).toBeTruthy();
    const patch = game?.rounds.find(r => r.kind === 'wire-patch');
    expect(patch?.kind).toBe('wire-patch');
    if (!patch || patch.kind !== 'wire-patch') throw new Error('missing port model');
    expect(patch.solution).toEqual({'pin-a':'sig-gnd','pin-b':'sig-pwr','pin-c':'sig-canh','pin-d':'sig-canl'});
    expect(patch.instruction).toContain('паспорте модели');
    const forensic = game?.rounds.find(r => r.kind === 'forensic');
    if (!forensic || forensic.kind !== 'forensic') throw new Error('missing truck record');
    expect(forensic.questions.map(q => q.id)).toEqual(['truck-imbalance','truck-j1939-sentinel']);
    expect(forensic.questions[1].diagramLines.some(x => x.value.includes('= NA'))).toBe(true);
    expect(forensic.questions[1].options.filter(x => x.isCorrect)).toHaveLength(1);
    expect(forensic.questions[1].options.find(x => x.isCorrect)?.label).toContain('тормозная система требует');
    expect(1/(1/120+1/120+1/120)).toBeCloseTo(40);
  });

  it('separates simultaneous input drop, cycle stages, and safe mains refusal', () => {
    const game = PUZZLE_GAMES.find(g => g.moduleId === '34');
    const seq = game?.rounds.find(r => r.kind === 'sequence');
    if (!seq || seq.kind !== 'sequence') throw new Error('missing heater phases');
    expect(seq.correctOrder).toEqual(['test-bat','purge-start','glow-fuel','flame','cooldown']);
    expect(seq.steps.find(x => x.id === 'cooldown')?.sub).toContain('до конца продувки');
    const forensic = game?.rounds.find(r => r.kind === 'forensic');
    if (!forensic || forensic.kind !== 'forensic') throw new Error('missing heater record');
    expect(forensic.questions.map(q => q.id)).toEqual(['heater-vdrop','heater-220v']);
    expect(forensic.questions[0].diagramTitle).toContain('ОДНОВРЕМЕННЫЕ');
    expect(forensic.questions[0].options.find(x => x.isCorrect)?.label).toContain('локализации');
    expect(forensic.questions[1].options.find(x => x.isCorrect)?.label).toContain('электрик');
    expect((12.4-9.8)/10).toBeCloseTo(0.26);
    expect(2000/220).toBeCloseTo(9.09,2);
  });
});

describe('R10 diagnostic method', () => {
  it('keeps M27 evidence-driven sequence and one correct next step', () => {
    const game = PUZZLE_GAMES.find(g=>g.moduleId==='27');
    const seq=game?.rounds.find(r=>r.kind==='sequence');
    if(!seq||seq.kind!=='sequence')throw new Error('M27 sequence missing');
    expect(seq.correctOrder).toEqual(['st1','st2','st3','st4','st5','st6']);
    const forensic=game?.rounds.find(r=>r.kind==='forensic');
    if(!forensic||forensic.kind!=='forensic')throw new Error('M27 archive missing');
    expect(forensic.questions[0].id).toBe('ecu-rule');
    expect(forensic.questions[0].options.filter(x=>x.isCorrect)).toHaveLength(1);
    expect(forensic.questions[0].options.find(x=>x.isCorrect)?.label).toContain('по схеме');
    expect(forensic.questions[0].options.find(x=>x.isCorrect)?.feedback).toContain('не проверены');
  });
  it('retains M25 simulation IDs and distinguishes section localization', () => {
    const game = SIMULATOR_MISSIONS.find(g=>g.moduleId==='25');
    expect(game?.checkQuestions.map(q=>q.id)).toEqual(['m09-q1','m09-q2']);
    expect(game?.checkQuestions[0].options.find(x=>x.isCorrect)?.label).toContain('один устойчивый дефект');
    expect(game?.checkQuestions[1].options.find(x=>x.isCorrect)?.feedback).toContain('не доказывает деталь');
    expect(1.6/8).toBeCloseTo(0.2);
    expect(12.4-0.15-1.8).toBeCloseTo(10.45);
    expect((180-115)/180*100).toBeCloseTo(36.111,2);
  });
});


describe('M43/44 evidence-based cases',()=>{
  for(const id of ['43','44']){
    it('has complete distinct archive rounds with one correct option for M'+id,()=>{
      const game=PUZZLE_GAMES.find(g=>g.moduleId===id);expect(game).toBeTruthy();
      const ids:string[]=[];
      for(const round of game?.rounds||[]){
        if(round.kind!=='forensic')throw new Error('expected independent archive');
        for(const q of round.questions){ids.push(q.id);expect(q.options.filter(x=>x.isCorrect)).toHaveLength(1);expect(q.options).toHaveLength(3);}
      }
      expect(ids).toHaveLength(6);expect(new Set(ids).size).toBe(6);
    });
  }
});

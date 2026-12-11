import { describe, expect, it } from 'vitest';
import { answersAfterScopeChange, evaluate, scoreStatus, type Result } from '../src/engine/evaluate';
import { initialAnswers, initialScope } from '../src/model/initial';
import type { Answer, Answers, Scope } from '../src/model/types';

// One character per question, Q1..Q10: 0 1 2, u unsure, b blank, n confirmed inapplicable.
function fx(code: string): Answers {
  const answers = initialAnswers();
  [...code].forEach((ch, i) => {
    const a: Answer = ch === 'u' ? { kind: 'unsure' } : ch === 'b' ? { kind: 'unanswered' }
      : ch === 'n' ? { kind: 'inapplicable', confirmedNeverOccurs: true } : { kind: 'score', value: Number(ch) as 0|1|2 };
    answers[`Q${i + 1}` as keyof Answers] = a;
  });
  return answers;
}
const scope = (o: Partial<Scope> = {}): Scope => ({ ...initialScope(), ownership: 'controls', ...o });
function run(code: string, o: Partial<Scope> = {}) {
  const r = evaluate(scope(o), fx(code));
  if (r.status === 'invalid') throw new Error(JSON.stringify(r.errors));
  return r;
}
const acts = (r: Exclude<Result, { status: 'invalid' }>) => r.actions.map(a => a.gaps.map(g => g.id).join('+'));
const cards = (r: Exclude<Result, { status: 'invalid' }>) => r.cards.map(c => c.id);

describe('design scenarios', () => {
  it.each([
    ['1', '2222222222', { status: 'complete', points: 20, max: 20, percent: 100, maintenance: true, handoffEligible: false }, [], []],
    ['2', '0220210222', { status: 'complete', points: 13, max: 20, percent: 65 }, ['Q1','Q4','Q7'], ['P1','P5']],
    ['3 unsure', '1n11u12222', { status: 'provisional', low: 12, high: 14, max: 18, lowPercent: 67, highPercent: 78, answered: 8, applicable: 9 }, ['Q1','Q3','Q4'], ['P1','P2']],
    ['3 blank', '1n11b12222', { status: 'provisional', low: 12, high: 14, max: 18, lowPercent: 67, highPercent: 78, answered: 8, applicable: 9 }, ['Q1','Q3','Q4'], ['P1','P2']],
    ['4', '0u22uu2222', { status: 'suppressed', reason: 'too-many-unknowns', answered: 7, applicable: 10, handoffEligible: true }, ['Q1'], ['P1']],
    ['5', '2n22n22222', { status: 'complete', points: 16, max: 16, percent: 100, answered: 8, applicable: 8 }, [], []],
    ['8', '0202201222', { status: 'complete', points: 13, max: 20, percent: 65 }, ['Q3','Q1','Q6'], ['P2','P1','P4']],
    ['9', '0202222022', { status: 'complete', points: 14, max: 20, percent: 70 }, ['Q3','Q8','Q1'], ['P2','P5','P1']],
    ['9 Q8 alone', '0222222022', { status: 'complete', points: 16, max: 20, percent: 80 }, ['Q8','Q1'], ['P5','P1']],
    ['11', 'un22nu2222', { status: 'provisional', low: 12, high: 16, max: 16, lowPercent: 75, highPercent: 100 }, [], []],
  ])('scenario %s', (_n, code, expected, actions, picked) => {
    const r = run(code);
    expect(r).toMatchObject(expected);
    expect(acts(r)).toEqual(actions);
    expect(cards(r)).toEqual(picked);
  });

  it('scenario 6: invalid inapplicable states give errors and no score', () => {
    const q3 = evaluate(scope(), fx('22n2222222'));
    const q2 = fx('2222222222'); q2.Q2 = { kind: 'inapplicable', confirmedNeverOccurs: false };
    for (const r of [q3, evaluate(scope(), q2)]) {
      expect(r.status).toBe('invalid');
      expect(r).not.toHaveProperty('max');
    }
  });

  it.each([['unsure'], ['no'], [null]] as const)('scenario 7: ownership %s suppresses everything but findings', ownership => {
    for (const code of ['2222222222', '0000u00000']) {
      const r = run(code, { ownership });
      expect(r).toMatchObject({ status: 'suppressed', reason: 'ownership', actions: [], cards: [], handoffEligible: false, maintenance: false });
      expect(r.findings).toHaveLength(10);
      expect(r).not.toHaveProperty('points');
    }
  });

  it('scenario 10: mixed network needs confirmation, and scope changes clear answers', () => {
    const unconfirmed = scope({ ownership: 'mixed' });
    const confirmed = scope({ ownership: 'mixed', mixedSubsetConfirmed: true });
    expect(run('2222222222', { ownership: 'mixed' })).toMatchObject({ status: 'suppressed', reason: 'ownership' });
    expect(run('2222222222', confirmed)).toMatchObject({ status: 'complete', points: 20 });
    const old = fx('2222222222');
    expect(answersAfterScopeChange(unconfirmed, confirmed, old)).toEqual(initialAnswers());
    expect(answersAfterScopeChange(confirmed, scope(), old)).toEqual(initialAnswers());
    expect(answersAfterScopeChange(confirmed, { ...confirmed, outletBand: '20-250', openingStage: 'neither' }, old)).toBe(old);
  });
});

describe('merging, limits and cards', () => {
  it.each([
    ['Q1=0 Q2=1', '0122222222', ['Q1+Q2']],
    ['merged takes Q1 zero position', '0120222222', ['Q1+Q2','Q4']],
    ['merged takes Q2 zero position', '1020222222', ['Q1+Q2','Q4']],
    ['both ones rank below a zero', '1122202222', ['Q6','Q1+Q2']],
    ['Q3 still beats a merged zero', '0002222222', ['Q3','Q1+Q2']],
    ['inapplicable Q2 does not merge', '0n22222222', ['Q1']],
    ['unsure Q2 does not merge', '0u22222222', ['Q1']],
    ['Q3 and Q8 ones get no priority', '1212222122', ['Q1','Q3','Q8']],
    ['all zeros capped at three', '0000000000', ['Q3','Q8','Q1+Q2']],
    ['all ones capped at three', '1111111111', ['Q1+Q2','Q3','Q4']],
  ])('%s', (_n, code, expected) => expect(acts(run(code))).toEqual(expected));

  it('keeps both findings and uses the merged next step', () => {
    const [a] = run('0122222222').actions;
    expect(a!.gaps.map(g => g.score)).toEqual([0, 1]);
    expect(a!.gaps.every(g => g.reported.length > 0)).toBe(true);
    expect(a!.next).toContain('spend register');
  });
  it('shows a repeated card once', () => {
    expect(run('2222220022').cards).toEqual([{ id: 'P5', questionIds: ['Q8','Q7'] }]);
  });
  it('gives no card or handoff for gaps without product evidence', () => {
    expect(run('2220222220')).toMatchObject({ cards: [], handoffEligible: false, maintenance: false });
  });
  it('strong answers with an unknown give verification only', () => {
    const r = run('u222222222');
    expect(r).toMatchObject({ status: 'provisional', actions: [], cards: [], maintenance: false });
    expect(r.verification.map(v => v.id)).toEqual(['Q1']);
  });
});

describe('boundaries, invalid input and recalculation', () => {
  it.each([[0,10,'complete'],[1,10,'provisional'],[2,10,'provisional'],[2,8,'provisional'],[3,10,'too-many-unknowns'],[1,7,'too-few-applicable']])(
    '%i unknown of %i applicable is %s', (u, a, s) => expect(scoreStatus(u, a)).toBe(s));

  it.each([
    ['score 3', { Q1: { kind: 'score', value: 3 } }],
    ['string score', { Q1: { kind: 'score', value: '2' } }],
    ['unknown kind', { Q1: { kind: 'skip' } }],
    ['missing answer', { Q1: undefined }],
    ['extra question', { Q11: { kind: 'unsure' } }],
    ['truthy non-boolean confirmation', { Q5: { kind: 'inapplicable', confirmedNeverOccurs: 'yes' } }],
  ])('rejects %s', (_n, patch) => {
    expect(evaluate(scope(), { ...fx('2222222222'), ...patch } as unknown as Answers).status).toBe('invalid');
  });
  it('rejects an invalid scope', () => {
    expect(evaluate({ ...scope(), ownership: 'yes' } as unknown as Scope, fx('2222222222')).status).toBe('invalid');
  });

  it('recalculates after an edit without mutating inputs or earlier results', () => {
    const answers = fx('0222222222');
    const snapshot = structuredClone(answers);
    const before = evaluate(scope(), answers);
    const after = evaluate(scope(), { ...answers, Q1: { kind: 'score', value: 2 } });
    expect(before).toMatchObject({ points: 18 });
    expect(after).toMatchObject({ points: 20, actions: [], cards: [], maintenance: true });
    expect(answers).toEqual(snapshot);
  });
});

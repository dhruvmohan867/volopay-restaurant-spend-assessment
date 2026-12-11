import { describe, expect, it } from 'vitest';
import { CARDS, OTHER_SOURCES } from '../src/data/cards';
import { QUESTIONS } from '../src/data/questions';
import { evaluate } from '../src/engine/evaluate';
import { actionView, coverageLine, findingView, groupViews, scopeSummary, scoreDisplay, type Computed } from '../src/engine/present';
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
function run(code: string, o: Partial<Scope> = {}): Computed {
  const r = evaluate(scope(o), fx(code));
  if (r.status === 'invalid') throw new Error(JSON.stringify(r.errors));
  return r;
}

describe('score display', () => {
  it('complete shows points, maximum and rounded percentage', () => {
    expect(scoreDisplay(run('0220210222'))).toMatchObject({ heading: 'Self-reported control coverage', figure: '13 / 20 points (65%)' });
  });
  it('provisional shows the range for scenario 3', () => {
    const d = scoreDisplay(run('1n11u12222'));
    expect(d.figure).toBe('12–14 / 18 points (67–78%)');
    expect(d.note).toContain('not a statistical confidence interval');
  });
  it('provisional note names the number of unknowns', () => {
    expect(scoreDisplay(run('u222222222')).note).toContain('One answer is unknown');
    expect(scoreDisplay(run('uu22222222')).note).toContain('Two answers are unknown');
  });
  it.each([
    ['too many unknowns', '0u22uu2222', {}, 'More than two answers are unknown'],
    ['ownership unsure', '2222222222', { ownership: 'unsure' as const }, 'Ownership of outlet spending is not confirmed'],
    ['mixed unconfirmed', '2222222222', { ownership: 'mixed' as const }, 'Ownership of outlet spending is not confirmed'],
  ])('suppressed (%s) has no figure at all', (_n, code, o, text) => {
    const d = scoreDisplay(run(code, o));
    expect(d.figure).toBe(null);
    expect(d.note).toContain(text);
    expect(d.note.includes('%')).toBe(false);
  });
});

describe('coverage and scope', () => {
  it.each([
    ['2222222222', '10 of 10 applicable questions answered.'],
    ['1n11u12222', '8 of 9 applicable questions answered. 1 question excluded as not applicable.'],
    ['2n22n22222', '8 of 8 applicable questions answered. 2 questions excluded as not applicable.'],
    ['0u22uu2222', '7 of 10 applicable questions answered.'],
  ])('%s', (code, line) => expect(coverageLine(run(code))).toBe(line));

  it('labels unresolved scope and keeps count and stage as context only', () => {
    expect(scopeSummary(scope({ ownership: 'unsure' })).scope).toContain('Scope not confirmed');
    expect(scopeSummary(scope({ ownership: 'mixed', mixedSubsetConfirmed: true })).scope).toContain('franchise outlets excluded');
    expect(scopeSummary(scope({ outletBand: '20-250', openingStage: 'neither' })).context).toContain('does not change the result');
  });
  it('outlet band and opening stage never change the evaluation', () => {
    const base = evaluate(scope(), fx('0220210222'));
    for (const outletBand of ['under-20', '20-250', '251-600', 'over-600'] as const)
      for (const openingStage of ['recently-opened', 'planned-180-days', 'neither'] as const)
        expect(evaluate(scope({ outletBand, openingStage }), fx('0220210222'))).toEqual(base);
  });
});

describe('findings and groups', () => {
  it('distinguishes unsure, skipped and excluded, and shows the real anchor for scores', () => {
    const a = fx('0n2u2b2222');
    const r = run('0n2u2b2222');
    const view = r.findings.map(f => findingView(f, a));
    expect(view[0]).toMatchObject({ kind: 'score', level: 0, text: QUESTIONS[0]!.anchors[0] });
    expect(view[1]).toMatchObject({ kind: 'excluded', badge: 'Excluded: does not apply' });
    expect(view[3]).toMatchObject({ kind: 'unsure', badge: 'Unknown: marked unsure' });
    expect(view[5]).toMatchObject({ kind: 'skipped', badge: 'Unknown: not answered' });
    expect(view[3]!.text).toContain('not counted as a zero');
  });
  it('returns five groups of two questions in order', () => {
    const g = groupViews(run('2222222222'), fx('2222222222'));
    expect(g.map(x => x.title)).toEqual(['Outlet purchases', 'Approvals', 'Employee claims and receipts', 'Supplier invoices and payments', 'Visibility and opening readiness']);
    expect(g.map(x => x.items.map(i => i.id).join(','))).toEqual(['Q1,Q2', 'Q3,Q4', 'Q5,Q6', 'Q7,Q8', 'Q9,Q10']);
  });
  it('still shows question-level findings when the score is suppressed', () => {
    const r = run('2222222222', { ownership: 'unsure' });
    expect(groupViews(r, fx('2222222222')).flatMap(g => g.items)).toHaveLength(10);
  });
});

describe('action view', () => {
  it('flags a Q3 or Q8 zero as priority, but not a Q3 one', () => {
    expect(run('2202222222').actions.map(actionView)[0]!.priority).toBe(true);
    expect(run('2222222022').actions.map(actionView)[0]!.priority).toBe(true);
    expect(run('2212222222').actions.map(actionView)[0]!.priority).toBe(false);
    expect(run('0222222222').actions.map(actionView)[0]!.priority).toBe(false);
  });
  it('merged Q1+Q2 keeps both reported findings, and Q3 and Q8 stay separate', () => {
    const merged = actionView(run('0122222222').actions[0]!);
    expect(merged).toMatchObject({ title: 'Outlet purchases and Employee spending', ids: ['Q1', 'Q2'] });
    expect(merged.reported.map(r => r.badge)).toEqual(['Level 0: Absent', 'Level 1: Inconsistent or partial']);
    const both = run('2202222022').actions.map(actionView);
    expect(both.map(a => a.ids.join('+'))).toEqual(['Q3', 'Q8']);
  });
});

describe('sources', () => {
  it('every source is a fixed https link carrying no query string or fragment', () => {
    const urls = [...Object.values(CARDS).flatMap(c => c.sources), ...OTHER_SOURCES.map(s => s.url)];
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) { expect(u.startsWith('https://')).toBe(true); expect(/[?#]/.test(u)).toBe(false); }
  });
});

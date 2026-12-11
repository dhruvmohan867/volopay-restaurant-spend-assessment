import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/data/questions';
import { initialAnswers, initialScope } from '../src/model/initial';

describe('question data and initial state', () => {
  it('has Q1 to Q10 in order with two questions per group', () => {
    expect(QUESTIONS.map(q => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `Q${i + 1}`));
    expect(QUESTIONS.map(q => q.group)).toEqual(['purchases','purchases','approvals','approvals','claims','claims','suppliers','suppliers','readiness','readiness']);
  });
  it('allows inapplicable on Q2 and Q5 only', () => {
    expect(QUESTIONS.filter(q => q.inapplicableConfirmation).map(q => q.id)).toEqual(['Q2','Q5']);
  });
  it('starts unanswered, unconfirmed and without an ownership choice', () => {
    expect(Object.values(initialAnswers()).every(a => a.kind === 'unanswered')).toBe(true);
    expect(initialScope()).toMatchObject({ ownership: null, mixedSubsetConfirmed: false });
  });
});

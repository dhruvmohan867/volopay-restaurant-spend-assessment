import { QUESTIONS } from '../data/questions';
import type { Answers, Scope } from './types';

export const initialScope = (): Scope => ({
  outletBand: 'unsure', openingStage: 'unsure', ownership: null, mixedSubsetConfirmed: false,
});

export const initialAnswers = (): Answers =>
  Object.fromEntries(QUESTIONS.map(q => [q.id, { kind: 'unanswered' }])) as Answers;

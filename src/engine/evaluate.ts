import { CATALOGUE } from '../data/catalogue';
import { QUESTIONS } from '../data/questions';
import { initialAnswers } from '../model/initial';
import type { Answers, QuestionId, Scope } from '../model/types';
import { pickCards, rankActions, type Action, type CardPick } from './recommend';
import { validate, type ValidationError } from './validate';

export type Finding = { id: QuestionId } & ({ status: 'score'; value: 0|1|2 } | { status: 'unknown' } | { status: 'inapplicable' });
export type SuppressionReason = 'ownership'|'too-many-unknowns'|'too-few-applicable';

interface Details {
  applicable: number; answered: number;
  findings: Finding[];
  verification: { id: QuestionId; step: string }[];
  actions: Action[]; cards: CardPick[];
  maintenance: boolean; handoffEligible: boolean;
}
export type Result =
  | { status: 'invalid'; errors: ValidationError[] }
  | (Details & { status: 'complete'; points: number; max: number; percent: number })
  | (Details & { status: 'provisional'; low: number; high: number; max: number; lowPercent: number; highPercent: number })
  | (Details & { status: 'suppressed'; reason: SuppressionReason });

export const ownershipResolved = (s: Scope) =>
  s.ownership === 'controls' || (s.ownership === 'mixed' && s.mixedSubsetConfirmed);

export function scoreStatus(unknown: number, applicable: number) {
  if (unknown === 0) return 'complete';
  if (unknown > 2) return 'too-many-unknowns';
  return applicable >= 8 ? 'provisional' : 'too-few-applicable';
}

export function evaluate(scope: Scope, answers: Answers): Result {
  const errors = validate(scope, answers);
  if (errors.length) return { status: 'invalid', errors };

  const findings: Finding[] = QUESTIONS.map(({ id }) => {
    const a = answers[id];
    if (a.kind === 'score') return { id, status: 'score', value: a.value };
    return { id, status: a.kind === 'inapplicable' ? 'inapplicable' : 'unknown' };
  });
  const unknown = findings.filter(f => f.status === 'unknown');
  const applicable = findings.filter(f => f.status !== 'inapplicable').length;
  const resolved = ownershipResolved(scope);
  const actions = resolved ? rankActions(answers) : [];
  const cards = pickCards(actions);
  const details: Details = {
    applicable, answered: applicable - unknown.length, findings,
    verification: unknown.map(({ id }) => ({ id, step: CATALOGUE[id].verify })),
    actions, cards,
    maintenance: resolved && unknown.length === 0 && actions.length === 0,
    handoffEligible: cards.length > 0,
  };

  if (!resolved) return { ...details, status: 'suppressed', reason: 'ownership' };
  const status = scoreStatus(unknown.length, applicable);
  const points = findings.reduce((sum, f) => sum + (f.status === 'score' ? f.value : 0), 0);
  const max = applicable * 2;
  const pct = (n: number) => Math.round((n / max) * 100);
  if (status === 'complete') return { ...details, status, points, max, percent: pct(points) };
  if (status === 'provisional') {
    const high = points + unknown.length * 2;
    return { ...details, status, low: points, high, max, lowPercent: pct(points), highPercent: pct(high) };
  }
  return { ...details, status: 'suppressed', reason: status };
}

// Changing which outlets the answers describe clears them. The UI must confirm first (Phase 3).
export function answersAfterScopeChange(prev: Scope, next: Scope, answers: Answers): Answers {
  const same = prev.ownership === next.ownership && prev.mixedSubsetConfirmed === next.mixedSubsetConfirmed;
  return same ? answers : initialAnswers();
}

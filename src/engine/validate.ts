import { QUESTIONS } from '../data/questions';
import type { Answers, Scope } from '../model/types';

export interface ValidationError { field: string; message: string }

export function validate(scope: Scope, answers: Answers): ValidationError[] {
  const errors: ValidationError[] = [];
  const bad = (field: string, message: string) => errors.push({ field, message });

  if (!['under-20','20-250','251-600','over-600','unsure'].includes(scope.outletBand)) bad('outletBand', 'Unknown outlet band.');
  if (!['recently-opened','planned-180-days','neither','unsure'].includes(scope.openingStage)) bad('openingStage', 'Unknown opening stage.');
  if (![null,'controls','mixed','no','unsure'].includes(scope.ownership)) bad('ownership', 'Unknown ownership choice.');
  if (typeof scope.mixedSubsetConfirmed !== 'boolean') bad('mixedSubsetConfirmed', 'Confirmation must be true or false.');

  const ids = new Set<string>(QUESTIONS.map(q => q.id));
  for (const key of Object.keys(answers)) if (!ids.has(key)) bad(key, 'Unknown question.');

  for (const q of QUESTIONS) {
    const a = answers[q.id];
    if (!a) bad(q.id, 'Answer is missing.');
    else if (a.kind === 'score') { if (![0,1,2].includes(a.value)) bad(q.id, 'Score must be 0, 1 or 2.'); }
    else if (a.kind === 'inapplicable') {
      if (!q.inapplicableConfirmation) bad(q.id, 'This question always applies.');
      else if (a.confirmedNeverOccurs !== true) bad(q.id, 'Confirm that this never occurs, or choose another answer.');
    } else if (a.kind !== 'unsure' && a.kind !== 'unanswered') bad(q.id, 'Unknown answer type.');
  }
  return errors;
}

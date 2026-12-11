import { GROUPS, QUESTIONS, type GroupId, type Question } from '../data/questions';
import type { Action } from './recommend';
import type { Answers, OpeningStage, OutletBand, QuestionId, Scope } from '../model/types';
import { ownershipResolved, type Finding, type Result } from './evaluate';

export type Computed = Exclude<Result, { status: 'invalid' }>;

export const LEVELS = ['Absent', 'Inconsistent or partial', 'Consistent and verifiable'] as const;

export const question = (id: QuestionId): Question => QUESTIONS.find(q => q.id === id)!;

export interface ScoreDisplay { heading: string; figure: string | null; note: string }

const SUPPRESSION_NOTE = {
  ownership: 'Ownership of outlet spending is not confirmed, so no overall score, ranked actions, product suggestions or handoff are shown. The answers below are provisional observations.',
  'too-many-unknowns': 'More than two answers are unknown, so no overall score or range is shown. Process gaps you did report are still listed below.',
  'too-few-applicable': 'Too few questions apply to give a fair range, so no overall score is shown.',
} as const;

// Suppressed results return no figure at all: points, percentage and range are never produced for them.
export function scoreDisplay(r: Computed): ScoreDisplay {
  if (r.status === 'complete') {
    return {
      heading: 'Self-reported control coverage',
      figure: `${r.points} / ${r.max} points (${r.percent}%)`,
      note: 'This is your own coverage under this rubric, with equal weights. It is not a comparison with other restaurants.',
    };
  }
  if (r.status === 'provisional') {
    const unknown = r.applicable - r.answered;
    return {
      heading: 'Provisional control coverage',
      figure: `${r.low}–${r.high} / ${r.max} points (${r.lowPercent}–${r.highPercent}%)`,
      note: `${unknown === 1 ? 'One answer is' : 'Two answers are'} unknown. The lower figure counts ${unknown === 1 ? 'it' : 'them'} as 0 and the upper figure as 2. The range shows missing information. It is not a statistical confidence interval.`,
    };
  }
  return { heading: 'Overall score withheld', figure: null, note: SUPPRESSION_NOTE[r.reason] };
}

export function coverageLine(r: Computed): string {
  const excluded = 10 - r.applicable;
  const base = `${r.answered} of ${r.applicable} applicable questions answered.`;
  return excluded === 0 ? base : `${base} ${excluded} ${excluded === 1 ? 'question' : 'questions'} excluded as not applicable.`;
}

const OUTLET_LABEL: Record<OutletBand, string> = {
  'under-20': 'Under 20 outlets', '20-250': '20–250 outlets', '251-600': '251–600 outlets', 'over-600': 'Over 600 outlets', unsure: 'Outlet count not given',
};
const STAGE_LABEL: Record<OpeningStage, string> = {
  'recently-opened': 'Outlet opened in the past 180 days', 'planned-180-days': 'Outlet specifically planned within 180 days',
  neither: 'No recent or planned opening', unsure: 'Opening stage not given',
};

export function scopeSummary(scope: Scope): { scope: string; context: string } {
  const text = !ownershipResolved(scope) ? 'Scope not confirmed: ownership of outlet spending is unresolved.'
    : scope.ownership === 'mixed' ? 'Company-operated Indian outlets that your Indian entity funds and controls (mixed network, franchise outlets excluded).'
    : 'Company-operated Indian outlets that your Indian entity funds and controls.';
  return { scope: text, context: `${OUTLET_LABEL[scope.outletBand]}. ${STAGE_LABEL[scope.openingStage]}. Context only: it does not change the result.` };
}

export interface FindingView { id: QuestionId; area: string; kind: 'score' | 'unsure' | 'skipped' | 'excluded'; level: 0 | 1 | 2 | null; badge: string; text: string }

export function findingView(f: Finding, answers: Answers): FindingView {
  const q = question(f.id);
  if (f.status === 'score') return { id: f.id, area: q.area, kind: 'score', level: f.value, badge: `Level ${f.value}: ${LEVELS[f.value]}`, text: q.anchors[f.value] };
  if (f.status === 'inapplicable') return { id: f.id, area: q.area, kind: 'excluded', level: null, badge: 'Excluded: does not apply', text: 'You confirmed this never occurs at the outlets in scope.' };
  const skipped = answers[f.id].kind === 'unanswered';
  return { id: f.id, area: q.area, kind: skipped ? 'skipped' : 'unsure', level: null,
    badge: skipped ? 'Unknown: not answered' : 'Unknown: marked unsure', text: 'Evidence gap. It is not counted as a zero. See what to verify.' };
}

export interface GroupView { id: GroupId; title: string; items: FindingView[] }

export function groupViews(r: Computed, answers: Answers): GroupView[] {
  return (Object.keys(GROUPS) as GroupId[]).map(id => ({
    id, title: GROUPS[id],
    items: r.findings.filter(f => question(f.id).group === id).map(f => findingView(f, answers)),
  }));
}

export interface ActionView {
  title: string; priority: boolean;
  reported: { id: QuestionId; area: string; badge: string; text: string }[];
  next: string; owners: string[]; ids: QuestionId[];
}

export function actionView(a: Action): ActionView {
  return {
    title: a.gaps.map(g => question(g.id).area).join(' and '),
    // Q3 or Q8 at zero is a missing check just before money is committed or released.
    priority: a.gaps.some(g => g.score === 0 && (g.id === 'Q3' || g.id === 'Q8')),
    reported: a.gaps.map(g => ({ id: g.id, area: question(g.id).area, badge: `Level ${g.score}: ${LEVELS[g.score]}`, text: g.reported })),
    next: a.next, owners: a.owners, ids: a.gaps.map(g => g.id),
  };
}

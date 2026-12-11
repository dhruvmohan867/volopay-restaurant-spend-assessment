import { CATALOGUE, MERGED_NEXT, type CardId } from '../data/catalogue';
import { QUESTIONS } from '../data/questions';
import type { Answers, QuestionId } from '../model/types';

export const MAX_ACTIONS = 3;
export interface Gap { id: QuestionId; score: 0|1; reported: string }
export interface Action { mergeKey: string; gaps: Gap[]; next: string; owners: string[] }
export interface CardPick { id: CardId; questionIds: QuestionId[] }

// Lower sorts first: Q3=0, Q8=0, other zeros, then ones; question order within each.
function rank(g: Gap): number {
  const n = Number(g.id.slice(1));
  const tier = g.score === 1 ? 2 : g.id === 'Q3' || g.id === 'Q8' ? 0 : 1;
  return tier * 100 + n;
}

export function rankActions(answers: Answers): Action[] {
  const gaps: Gap[] = [];
  for (const q of QUESTIONS) {
    const a = answers[q.id];
    if (a.kind === 'score' && a.value !== 2) gaps.push({ id: q.id, score: a.value, reported: q.anchors[a.value] });
  }
  gaps.sort((a, b) => rank(a) - rank(b));

  // Walking in rank order means a merged action keeps its highest-ranked position.
  const groups = new Map<string, Gap[]>();
  for (const g of gaps) {
    const key = CATALOGUE[g.id].mergeKey;
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  return [...groups].slice(0, MAX_ACTIONS).map(([mergeKey, members]) => {
    const ordered = [...members].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
    const first = ordered[0]!;
    return {
      mergeKey,
      gaps: ordered,
      next: ordered.length > 1 ? MERGED_NEXT[mergeKey]! : CATALOGUE[first.id].next[first.score],
      owners: [...new Set(ordered.map(g => CATALOGUE[g.id].owner))],
    };
  });
}

export function pickCards(actions: Action[]): CardPick[] {
  const picks = new Map<CardId, QuestionId[]>();
  for (const action of actions) for (const { id } of action.gaps) {
    const card = CATALOGUE[id].card;
    if (card) picks.set(card, [...(picks.get(card) ?? []), id]);
  }
  return [...picks].slice(0, MAX_ACTIONS).map(([id, questionIds]) => ({ id, questionIds }));
}

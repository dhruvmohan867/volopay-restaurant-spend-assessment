export type QuestionId = 'Q1'|'Q2'|'Q3'|'Q4'|'Q5'|'Q6'|'Q7'|'Q8'|'Q9'|'Q10';

export type OutletBand = 'under-20'|'20-250'|'251-600'|'over-600'|'unsure';
export type OpeningStage = 'recently-opened'|'planned-180-days'|'neither'|'unsure';
export type Ownership = 'controls'|'mixed'|'no'|'unsure';

export interface Scope {
  outletBand: OutletBand;        // context only, never affects scoring
  openingStage: OpeningStage;    // context only, never affects scoring
  ownership: Ownership | null;   // null until the respondent chooses
  mixedSubsetConfirmed: boolean; // starts false; only meaningful for 'mixed'
}

export type Answer =
  | { kind: 'score'; value: 0|1|2 }
  | { kind: 'unsure' }
  | { kind: 'inapplicable'; confirmedNeverOccurs: boolean } // Q2 and Q5 only
  | { kind: 'unanswered' };

export type Answers = Record<QuestionId, Answer>;

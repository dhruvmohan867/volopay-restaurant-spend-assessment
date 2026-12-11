import type { QuestionId } from '../model/types';

export type CardId = 'P1'|'P2'|'P3'|'P4'|'P5'|'P6';
export interface Entry { next: readonly [string, string]; owner: string; verify: string; mergeKey: string; card?: CardId }

const e = (zero: string, one: string, owner: string, verify: string, mergeKey: string, card?: CardId): Entry =>
  ({ next: [zero, one], owner, verify, mergeKey, card });

export const CATALOGUE: Record<QuestionId, Entry> = {
  Q1: e('Write what outlet managers may buy, how to pay and their limit', 'List uncovered sites and expense types and add them to the rules', 'Finance operations', 'Ask a manager to find the current rule and limit', 'spend-rules', 'P1'),
  Q2: e('Assign each payment method a named spender, outlet and limit', 'Require all three records for every employee purchase', 'Finance operations', 'Trace a recent purchase to spender, outlet and limit', 'spend-rules', 'P1'),
  Q3: e('Set a threshold and approver, and record the decision before purchase', 'Use one threshold table and one place to record approvals', 'Finance head or controller', 'Find the prior approval for a recent above-limit purchase', 'pre-approval', 'P2'),
  Q4: e('Name an urgent-repair approver and backup, with an exception record', 'Confirm the backup and require a record for every exception', 'Outlet operations lead', 'Trace a recent urgent repair to approver and record', 'urgent-exception'),
  Q5: e('Set one claim route showing receipt, decision and payment status', 'Make receipt, review decision and payment status mandatory', 'Finance operations', 'Follow one claim from receipt to payment', 'claims', 'P3'),
  Q6: e('Link each receipt to transaction, outlet and buyer; assign follow-up', 'Add a shared reference and a regular missing-receipt review', 'Controller', 'Match one receipt to transaction, outlet and buyer', 'receipts', 'P4'),
  Q7: e('Create one queue capturing outlet, due date and approver', 'Require those details and route all invoices through the queue', 'AP lead', 'Pick an outlet invoice and check queue, due date, reviewer', 'invoice-intake', 'P5'),
  Q8: e('Record approval and payment reference together; check for prior payment before release', 'Join the records and make the duplicate check routine', 'AP lead', 'Trace one paid invoice and show the duplicate check', 'payment-trace', 'P5'),
  Q9: e('Tag spend by outlet and start a mid-month review', 'Add the missing methods and outlets to one repeatable report', 'Controller', 'Produce this month’s spend by outlet across all methods', 'outlet-report', 'P6'),
  Q10: e('Create an opening checklist with an owner per item', 'Complete it and assign owners before opening', 'Finance operations with outlet operations', 'Review the last opening’s checklist and owners', 'opening-checklist'),
};

export const MERGED_NEXT: Record<string, string> = {
  'spend-rules': 'Keep one outlet spend register covering allowed purchases, method, limit and named spender, and record spender and outlet on each purchase.',
};
export const OWNERSHIP_CHECK = 'Take one recent outlet expense and confirm which legal entity paid and who could have approved or refused it.';
export const MAINTENANCE = 'Check one recent transaction against the opening checklist.';

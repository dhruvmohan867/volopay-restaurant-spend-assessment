import type { QuestionId } from '../model/types';

export type GroupId = 'purchases'|'approvals'|'claims'|'suppliers'|'readiness';

export const GROUPS: Record<GroupId, string> = {
  purchases: 'Outlet purchases', approvals: 'Approvals', claims: 'Employee claims and receipts',
  suppliers: 'Supplier invoices and payments', readiness: 'Visibility and opening readiness',
};

export interface Question {
  id: QuestionId;
  group: GroupId;
  area: string;
  prompt: string;
  anchors: readonly [string, string, string]; // index = score
  inapplicableConfirmation?: string;
}

export const UNSURE_LABEL = 'I’m unsure';
export const INAPPLICABLE_LABEL = 'Doesn’t apply';

export const QUESTIONS: readonly Question[] = [
  { id: 'Q1', group: 'purchases', area: 'Outlet purchases',
    prompt: 'Can each outlet manager tell what they may buy, which method to use, and how much they can spend?',
    anchors: ['No standard rules', 'Rules exist but some sites or expenses are uncovered', 'Managers can find current rules and limits for the selected outlets'] },
  { id: 'Q2', group: 'purchases', area: 'Employee spending',
    prompt: 'For employee-initiated card, cash or UPI purchases, can finance identify who paid, the outlet and the allowed limit?',
    anchors: ['Shared or informal methods obscure ownership or limits', 'A named spender, outlet or limit is recorded for some purchases', 'The method and records identify the spender and outlet and provide a check against the applicable limit'],
    inapplicableConfirmation: 'I confirm that employees do not initiate any card, cash or UPI purchases for work at the outlets in scope.' },
  { id: 'Q3', group: 'approvals', area: 'Approvals',
    prompt: 'Before an above-limit or unusual purchase, can staff obtain and document approval from the right person?',
    anchors: ['Approval is absent or normally reconstructed after purchase', 'Pre-approval happens but the threshold, owner or record is inconsistent', 'Thresholds and approvers are defined and a prior decision is recorded'] },
  { id: 'Q4', group: 'approvals', area: 'Urgent exceptions',
    prompt: 'For a repair that cannot wait, is there a named approver or backup and a record of the exception?',
    anchors: ['Staff improvise and finance learns later', 'An owner exists but the backup or record is inconsistent', 'An owner and backup are clear, and the exception is documented for review'] },
  { id: 'Q5', group: 'claims', area: 'Employee reimbursements',
    prompt: 'Can staff submit personal spend with a receipt and see whether the claim was approved or paid?',
    anchors: ['Claims depend on scattered messages or verbal requests', 'A submission route exists but evidence or status is inconsistent', 'A standard route records the receipt, review decision, and payment status'],
    inapplicableConfirmation: 'I confirm that employees do not make work-related purchases with personal money that are later submitted for reimbursement at the outlets in scope.' },
  { id: 'Q6', group: 'claims', area: 'Receipts',
    prompt: 'Can finance match a purchase receipt to the transaction, outlet and buyer and follow up on missing evidence?',
    anchors: ['Receipts are unlinked or routinely missing', 'Some receipts can be matched, with manual tracing or irregular follow-up', 'A recent example can be matched and missing evidence goes to an owner'] },
  { id: 'Q7', group: 'suppliers', area: 'Supplier invoice intake',
    prompt: "Does each outlet's supplier invoice reach a shared queue with its outlet, due date and approver?",
    anchors: ['Invoices sit in personal inboxes, chats, or paper files', 'A shared intake route exists, with incomplete details or inconsistent use', 'There is one reliable intake route with those details and an assigned reviewer'] },
  { id: 'Q8', group: 'suppliers', area: 'Supplier payments',
    prompt: 'Can finance see the approval and payment status and check whether an invoice has already been paid?',
    anchors: ['No reliable view connecting approval and payment', 'Status exists across separate records or duplicate checks are irregular', 'Approval and payment can be traced and an existing payment can be checked before release'] },
  { id: 'Q9', group: 'readiness', area: 'Central visibility',
    prompt: 'Can finance see spending by outlet across the in-scope payment methods before month-end?',
    anchors: ['Visibility comes only after close or amounts cannot be traced to an outlet', 'Some methods or outlets are visible during the month', 'Finance reviews all in-scope methods by outlet during the month using a repeatable report'] },
  { id: 'Q10', group: 'readiness', area: 'Opening readiness',
    prompt: 'Is there a checklist that assigns ownership for outlet spending, approvals, receipt collection, invoice routing and reporting before the site opens?',
    anchors: ['Each outlet starts from scratch', 'A checklist exists but is incomplete or assigned after opening', 'An owner checks each item before opening and reviews exceptions afterward'] },
];

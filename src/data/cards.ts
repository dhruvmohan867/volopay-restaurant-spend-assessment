import type { CardId } from './catalogue';

export interface Card { title: string; claim: string; caveat: string; sources: string[]; checked: string }
const ADMIN = 'https://help.volopay.co/en/articles/9546161-volopay-admin-guide';
const c = (title: string, claim: string, caveat: string, ...sources: string[]): Card => ({ title, claim, caveat, sources, checked: '2026-12-11' });

export const CARDS: Record<CardId, Card> = {
  P1: c('India corporate card controls', 'Volopay describes spending limits and merchant restrictions on cards.', 'Does not control cash. Check eligibility and the UPI setup.', 'https://www.volopay.com/in/corporate-cards/'),
  P2: c('Approval policies', 'Approvers can differ by amount range.', 'Confirm it applies before money goes out for your transaction type.', ADMIN),
  P3: c('Reimbursement claims', 'Employees submit claims for approval and can track status.', 'Confirm settlement route and timing.', 'https://help.volopay.co/en/articles/9215656-guide-to-creating-reimbursement-claims-for-employees', ADMIN),
  P4: c('Submission policies', 'Receipts, memos and custom fields can be required.', 'Test outlet capture and receipt matching.', 'https://help.volopay.co/en/articles/9223765-setting-up-submission-policy'),
  P5: c('Bill Pay', 'Invoices arrive by upload, email or manual entry; duplicates are flagged at approval.', 'Confirm the outlet field and India payment routes. Keep your own duplicate check.', 'https://help.volopay.co/en/articles/9223801-guide-on-creating-bill-payments'),
  P6: c('Company locations', 'Company locations can be set up.', 'An outlet report across all payment types is unverified.', ADMIN),
};

// Named in the specification's product-evidence list but not used for any card in this build.
export const OTHER_SOURCES: { label: string; url: string }[] = [
  { label: 'UPI payments via virtual cards', url: 'https://help.volopay.co/en/articles/11513034-upi-payments-via-volopay-virtual-cards' },
  { label: 'India terms', url: 'https://www.volopay.com/in/terms/' },
  { label: 'Paying bills', url: 'https://help.volopay.co/en/articles/9223832-guide-to-pay-bills' },
  { label: 'Top-up guide', url: 'https://help.volopay.co/en/articles/9223175-top-up-your-volopay-account' },
  { label: 'Tally setup', url: 'https://help.volopay.co/en/articles/6466742-how-to-integrate-with-tally' },
  { label: 'Integrations Help Center', url: 'https://help.volopay.co/en/collections/9878831-integrations' },
];

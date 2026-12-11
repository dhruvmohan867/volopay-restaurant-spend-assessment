const linkLabels: Readonly<Record<string, string>> = {
  'https://www.volopay.com/in/corporate-cards/': 'Volopay India corporate cards',
  'https://help.volopay.co/en/articles/9546161-volopay-admin-guide': 'Volopay Admin Guide',
  'https://help.volopay.co/en/articles/9215656-guide-to-creating-reimbursement-claims-for-employees': 'Guide to submitting employee reimbursement claims',
  'https://help.volopay.co/en/articles/9223765-setting-up-submission-policy': 'Guide to setting up submission policies',
  'https://help.volopay.co/en/articles/9223801-guide-on-creating-bill-payments': 'Guide to creating bill payments',
};

export function EvidenceLink({ url, label = linkLabels[url] }: { url: string; label?: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{label ?? 'Volopay documentation'}</a>;
}

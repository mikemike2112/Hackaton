export const ATECO_RULES = [
  { prefix: '05', action: 'block', reason: 'Estrazione di carbone' },
  { prefix: '06', action: 'block', reason: 'Estrazione di petrolio e gas' },
  { prefix: '09.1', action: 'block', reason: "Supporto all'estrazione di petrolio e gas" },
  { prefix: '19.20', action: 'block', reason: 'Raffinazione del petrolio' },
  { prefix: '35.11', action: 'review', reason: 'Produzione di energia: verificare se da fonti rinnovabili' },
];

// Ritorna { status, reason? }. Screening ATECO: prima regola che combacia col prefisso; block vince su review.
// Dal 17/12 ogni azienda non bloccata va in revisione: usa i servizi solo dopo l'approvazione di un admin.
export function screenAteco(code) {
  const c = code.trim();
  const hits = ATECO_RULES.filter((r) => c.startsWith(r.prefix));
  const block = hits.find((r) => r.action === 'block');
  if (block) return { status: 'rejected', reason: block.reason };
  const review = hits.find((r) => r.action === 'review');
  if (review) return { status: 'pending_review', reason: review.reason };
  return { status: 'pending_review' };
}

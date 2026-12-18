export const ADMIN = 'admin.clauders@example.com';
export const COMPANIES = [
  // email, azienda, P.IVA, ATECO, piano. Lo stato lo decide screenAteco come nell'iscrizione vera;
  // approved = già approvata dall'admin (dal 17/12 ogni iscrizione non bloccata parte in revisione).
  { email: 'datore.greenfit@example.com', name: 'Demo Fit Palestre Srl', approved: true, vat: '04120350421', ateco: '93.13', plan: 'platform_pack' },
  { email: 'datore.solare@example.com', name: 'Demo Solare Srl', vat: '02871640423', ateco: '35.11', plan: 'platform' },
  { email: 'datore.vento@example.com', name: 'Demo Vento Srl', vat: '03345870428', ateco: '35.11', plan: 'standard' },
  { email: 'datore.fossile@example.com', name: 'Demo Carbone Estrazioni Spa', vat: '05519230421', ateco: '05.10', plan: 'platform' },
  { email: 'datore.gym@example.com', name: 'Demo Gym Ancona Srl', approved: true, vat: '04120350432', ateco: '93.13', plan: 'platform_pack' },
  { email: 'datore.hotel@example.com', name: 'Demo Hotel Senigallia Srl', approved: true, vat: '04120350443', ateco: '55.10', plan: 'platform_pack' },
];

export function demoPassword() {
  const pw = process.env.DEMO_PASSWORD?.trim();
  if (!pw || pw.length < 6) throw Error('Configurare DEMO_PASSWORD nel file .env della demo');
  return pw;
}

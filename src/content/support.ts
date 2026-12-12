/**
 * Regional emergency / support options shown by the crisis safety net. Works offline, no AI, no network.
 * When a number or wording changes, update it here with the official source and the date it was checked.
 */
export interface SupportRegion { region: string; emergency: string; label: { tr: string; en: string }; source: string; verifiedAt: string }
export const SUPPORT: SupportRegion[] = [
  {
    region: 'TR', emergency: '112',
    label: { tr: '112 Acil Çağrı Merkezi (sağlık, polis, jandarma, itfaiye — tek numara)', en: '112 Emergency Call Centre (health, police, gendarmerie, fire — one number)' },
    source: 'https://www.112.gov.tr', verifiedAt: '2026-12-12',
  },
];
export const supportFor = (_lang: 'tr' | 'en') => SUPPORT[0];

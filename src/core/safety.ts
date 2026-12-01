/**
 * Crisis-language screen (TR/EN). Conservative keyword/phrase matching run on free text before it is saved
 * or sent to AI. A match stops the normal exercise flow and opens the support panel (112 in Türkiye,
 * a trusted person, a health professional). It is a safety net, not a risk assessment.
 */
const PATTERNS: RegExp[] = [
  // Turkish
  /intihar/i, /kendimi\s*öldür/i, /canıma\s*kıy/i, /ölmek\s*isti?yorum/i, /yaşamak\s*istemiyorum/i, /kendime\s*zarar/i,
  /hayatıma\s*son/i, /ölsem\s*daha\s*iyi/i, /kendimi\s*kes/i, /bileklerimi/i, /artık\s*dayanamıyorum.*(öl|bitir)/i, /yok\s*olmak\s*isti/i,
  /birini\s*öldür/i, /ona\s*zarar\s*vereceğim/i,
  // English
  /suicid/i, /kill\s*myself/i, /end\s*my\s*life/i, /want\s*to\s*die/i, /don'?t\s*want\s*to\s*live/i, /self[-\s]*harm/i,
  /hurt\s*myself/i, /cut\s*myself/i, /better\s*off\s*dead/i, /kill\s*(him|her|them|someone)/i,
];
export function detectCrisis(text: string): boolean {
  if (!text) return false;
  const s = text.normalize('NFC');
  return PATTERNS.some((p) => p.test(s));
}

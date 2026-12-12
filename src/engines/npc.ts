/**
 * Offline NPC dialogue engine. Characters react to what the user says, but their reactions also depend on
 * things outside the user's control: personality, mood of the day, time pressure and personal limits.
 * Even excellent social behaviour can meet "not now" — that is a core learning mechanism.
 * The engine reports only OBSERVABLE behaviour ("answered briefly", "looked back at the book"),
 * never claims about the character's feelings or romantic interest.
 */
import type { Env, Persona } from '../content/social';
import { hash, rng, pick } from './rng';

export type Intent = 'greet' | 'open-q' | 'closed-q' | 'compliment' | 'context-compliment' | 'disclosure' | 'humor' | 'invite' | 'goodbye' | 'apology' | 'minimal' | 'statement' | 'pushy';
export type Lang = 'tr' | 'en';
export interface NpcState { openness: number; turns: number; declined: boolean; ended: boolean; leaveAt: number; seed: number; offDay: boolean; topicIdx: number; lastIntent?: Intent }
export interface NpcReply { text: string; observable: string; intent: Intent; tier: 'high' | 'mid' | 'low'; ended: boolean; reason?: 'busy' | 'boundary' | 'natural' | 'not-interested' | 'goodbye' | 'accepted' }

export function initNpc(p: Persona, seedStr: string): NpcState {
  const seed = hash(seedStr);
  const r = rng(seed);
  const dayMood = (r() - 0.5) * 0.3; // mood/time of day noise
  const offDay = r() < p.busy * 0.35; // sometimes just not available, whatever you do
  return { openness: clamp(p.openness + dayMood - (offDay ? 0.25 : 0)), turns: 0, declined: false, ended: false, leaveAt: 3 + Math.round((1 - p.busy) * 6 + r() * 2), seed, offDay, topicIdx: Math.floor(r() * 3) };
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));

const RX = {
  goodbye: /(görüşürüz|iyi günler|iyi akşamlar dilerim|hoşça kal|kendine iyi bak|gitmem (lazım|gerek)|keyifli günler|bye|see you|have a (good|nice|great)|take care|i('ll| will| should) (go|let you)|nice (talking|meeting))/i,
  invite: /(numara|instagram|whatsapp|tekrar görüş|bir daha görüş|kahve (içelim|içmek|ısmarla)|bir ara|buluşalım|buluşmak|yemeğe|akşam.*(boş|müsait)|number|meet (again|up)|grab (a )?(coffee|drink)|go out|a date|see you again|hang out)/i,
  compliment: /(çok (güzel|tatlı|hoş)sun|güzelsin|harika görün|gözlerin|gülüşün|çok çekici|beautiful|pretty|gorgeous|you look|your (eyes|smile)|attractive|cute)/i,
  ctxCompliment: /(güzel (bir )?(seçim|soru|nokta|yorum)|zevkin|iyi (bir )?nokta|haklısın|ilginç (bir )?(bakış|fikir)|good (choice|point|question)|great taste|interesting (point|take)|i like (that|how you))/i,
  apology: /(özür|kusura bakma|pardon|affedersin|sorry|excuse me|apolog)/i,
  greet: /^(merhaba|selam|günaydın|iyi akşamlar|iyi günler|hey|hi|hello|good (morning|afternoon|evening))\b/i,
  humor: /(haha|hehe|:\)|😄|😂|şaka|komik|espri|lol|joke|funny|kidding)/i,
  pushy: /(neden (olmasın|konuşmuyorsun)|hadi ama|bir şans ver|ısrar|lütfen ama|ne olur|come on|why not|just one|give me a chance|don'?t be like that)/i,
  openQ: /(\bne\b|neler|nasıl|neden|niye|hangi|nereden|ne düşün|anlatır mısın|what|how|why|which|where did|tell me|what'?s your)/i,
  closedQ: /(\?|\bmı\b|\bmi\b|\bmu\b|\bmü\b|\b(do|are|is|have|did|can|would) you\b)/i,
  disclosure: /(\bben\b|benim|bence|bana göre|ilk kez|severim|\bi\b|\bi'm\b|\bmy\b|i think|i love|i like|for me)/i,
};

export function classify(text: string, st: NpcState): Intent {
  const s = text.trim();
  if (s.length < 2) return 'minimal';
  if (st.declined && !RX.goodbye.test(s) && !RX.apology.test(s)) return RX.invite.test(s) || RX.pushy.test(s) || st.lastIntent === 'invite' ? 'pushy' : 'statement';
  if (RX.pushy.test(s)) return 'pushy';
  if (RX.goodbye.test(s)) return 'goodbye';
  if (RX.invite.test(s)) return 'invite';
  if (RX.compliment.test(s)) return 'compliment';
  if (RX.ctxCompliment.test(s)) return 'context-compliment';
  if (RX.humor.test(s)) return 'humor';
  if (RX.openQ.test(s) && /\?|anlat|tell/i.test(s)) return 'open-q';
  if (RX.closedQ.test(s)) return RX.openQ.test(s) ? 'open-q' : 'closed-q';
  if (st.turns === 0 && (RX.greet.test(s) || RX.apology.test(s))) return 'greet';
  if (RX.apology.test(s)) return 'apology';
  if (RX.disclosure.test(s)) return 'disclosure';
  if (s.split(/\s+/).length <= 2) return 'minimal';
  return 'statement';
}

type T = Record<Lang, string[]>;
const BANK: Record<string, T> = {
  'greet-high': { tr: ['Merhaba! {back}', 'Selam, evet buyurun. {back}'], en: ['Hi! {back}', 'Hey, sure. {back}'] },
  'greet-mid': { tr: ['Merhaba.', 'Selam, buyurun?'], en: ['Hi.', 'Hello — yes?'] },
  'greet-low': { tr: ['Merhaba… (kısa bir baş selamı)', 'Hı, merhaba.'], en: ['Hi… (a brief nod)', 'Oh — hi.'] },
  'open-q-high': { tr: ['Güzel soru. Aslında {topic} konusunda epey fikrim var; bence asıl ilginç olan ayrıntılar. {back}', 'Hmm, {topic} mi? Ben biraz takıntılıyım bu konuda, açıkçası. {back}'], en: ['Good question. I actually have opinions about {topic} — the details are the interesting part. {back}', 'Hmm, {topic}? I\'m a bit obsessed with that, honestly. {back}'] },
  'open-q-mid': { tr: ['{topic} mi… Fena değil, bilmiyorum, ortalama diyelim.', 'Açıkçası çok düşünmedim ama {topic} bence idare eder.'], en: ['{topic}… Not bad, I guess. Average.', 'Haven\'t thought about it much, but {topic} is fine.'] },
  'open-q-low': { tr: ['Bilmiyorum açıkçası.', 'Hiç fikrim yok, kusura bakmayın.'], en: ['I don\'t really know.', 'No idea, sorry.'] },
  'closed-q-high': { tr: ['Evet! Hatta {topic} için tekrar geldim. {back}', 'Evet, birkaç kez. {back}'], en: ['Yes! I actually came back for {topic}. {back}', 'Yes, a few times. {back}'] },
  'closed-q-mid': { tr: ['Evet.', 'Hayır, ilk kez.', 'Bir kere, sanırım.'], en: ['Yes.', 'No, first time.', 'Once, I think.'] },
  'closed-q-low': { tr: ['Hı hı.', 'Yok.'], en: ['Mm-hm.', 'Nope.'] },
  'compliment-high': { tr: ['Ah, teşekkür ederim, nazik bir söz. (hafif güler)', 'Teşekkürler, beklemiyordum.'], en: ['Oh, thank you, that\'s kind. (a small laugh)', 'Thanks — didn\'t expect that.'] },
  'compliment-mid': { tr: ['Teşekkürler… (konuyu değiştirir)', 'Hmm, sağ olun.'], en: ['Thanks… (changes the subject)', 'Hm, thank you.'] },
  'compliment-low': { tr: ['Teşekkürler ama şu an biraz kendi hâlimdeyim.', 'Hı, sağ olun. (geri dönüyor)'], en: ['Thanks, but I\'d rather be on my own right now.', 'Er, thanks. (turns back)'] },
  'context-compliment-high': { tr: ['Değil mi? Çok az kişi fark eder bunu. {back}', 'Teşekkürler! Sen de iyi bir noktaya değindin. {back}'], en: ['Right? Few people notice that. {back}', 'Thanks! You made a good point too. {back}'] },
  'context-compliment-mid': { tr: ['Teşekkürler.', 'Öyle mi düşünüyorsunuz? Güzel.'], en: ['Thanks.', 'You think so? Nice.'] },
  'context-compliment-low': { tr: ['Hı, teşekkürler.'], en: ['Hm, thanks.'] },
  'disclosure-high': { tr: ['Ne güzel, ben de benzer bir şey yaşamıştım. {back}', 'Anlıyorum, ilginç. {back}'], en: ['Nice, I\'ve had something similar. {back}', 'I see — interesting. {back}'] },
  'disclosure-mid': { tr: ['Anladım.', 'Öyle mi? Hmm.'], en: ['I see.', 'Oh really? Hm.'] },
  'disclosure-low': { tr: ['Hı.', 'Peki.'], en: ['Mm.', 'Okay.'] },
  'humor-high': { tr: ['Haha, güzeldi. {back}', '(güler) Tam da bunu düşünüyordum.'], en: ['Haha, good one. {back}', '(laughs) I was literally thinking that.'] },
  'humor-mid': { tr: ['(kısa bir gülümseme)', 'Hah, evet.'], en: ['(a brief smile)', 'Hah, yeah.'] },
  'humor-low': { tr: ['…Hı.', '(tepki vermiyor)'], en: ['…Right.', '(no reaction)'] },
  'statement-high': { tr: ['Kesinlikle. {topic} da ayrıca ilgimi çekiyor. {back}', 'Bence de. {back}'], en: ['Absolutely. {topic} also interests me. {back}', 'I agree. {back}'] },
  'statement-mid': { tr: ['Olabilir.', 'Evet, öyle.'], en: ['Could be.', 'Yeah, true.'] },
  'statement-low': { tr: ['Hı hı.', '…'], en: ['Mm-hm.', '…'] },
  'minimal-high': { tr: ['Evet? (bekliyor)'], en: ['Yes? (waiting)'] },
  'minimal-mid': { tr: ['…'], en: ['…'] },
  'minimal-low': { tr: ['(cevap vermiyor)'], en: ['(no answer)'] },
  'apology-high': { tr: ['Yok yok, sorun değil! {back}'], en: ['No, no, it\'s fine! {back}'] },
  'apology-mid': { tr: ['Sorun değil.'], en: ['No problem.'] },
  'apology-low': { tr: ['Önemli değil.'], en: ['It\'s fine.'] },
  'invite-accept': { tr: ['Olabilir, neden olmasın. Burada sık sık oluyorum; belki bir dahaki sefere birlikte bir kahve içeriz.', 'Hmm, olur aslında. Telefonunu söyle, mesaj atarım.'], en: ['Maybe, why not. I\'m here often — perhaps we can have a coffee next time.', 'Hm, sure actually. Tell me your number, I\'ll text you.'] },
  'invite-decline': { tr: ['Ah, teşekkür ederim ama hayır, iyi değilim böyle şeylerde. Ama sohbet güzeldi.', 'Kibarsın ama istemiyorum, teşekkürler.', 'Şu an hayatımda buna yer yok, ama teşekkürler.'], en: ['Oh, thank you, but no. It was a nice chat though.', 'That\'s kind, but I\'d rather not, thanks.', 'I\'m not in a place for that right now, but thanks.'] },
  boundary: { tr: ['Hayır dedim. Artık gitmem gerekiyor. (uzaklaşıyor)', 'Bu konuda fikrimi söyledim, iyi günler.'], en: ['I said no. I need to go now. (walks away)', 'I\'ve given my answer. Have a good day.'] },
  busy: { tr: ['Kusura bakmayın, gitmem gerekiyor, acelem var. İyi günler!', 'Aa, saate bak — kaçmam lazım. Görüşürüz!'], en: ['Sorry, I have to run, I\'m in a hurry. Have a good day!', 'Oh, look at the time — I have to go. Bye!'] },
  notnow: { tr: ['Kusura bakmayın, şu an sohbet edecek durumda değilim.', 'Pardon, biraz kafamı toplamaya çalışıyorum.'], en: ['Sorry, I\'m not really up for chatting right now.', 'Excuse me, I\'m trying to clear my head a bit.'] },
  goodbye: { tr: ['Sana da, iyi günler!', 'Görüşürüz, kendine iyi bak.', 'İyi günler.'], en: ['You too, have a good day!', 'See you, take care.', 'Bye.'] },
  natural: { tr: ['Neyse, ben şuraya bakayım. Sohbet güzeldi!', 'Arkadaşım geldi, iyi günler!'], en: ['Anyway, I\'ll go check that out. Nice chatting!', 'My friend just arrived — have a good one!'] },
};
const BACK: T = { tr: ['Siz?', 'Siz ne düşünüyorsunuz?', 'Peki sizi buraya ne getirdi?', 'Siz daha önce geldiniz mi?', 'Sizin favoriniz ne?'], en: ['You?', 'What do you think?', 'What brought you here?', 'Have you been before?', 'What\'s your favourite?'] };
/**
 * Observation for ONE character turn, derived only from that turn's own text and ending reason.
 * 0.2 picked a sentence from a generic warmth bank, so a closing "İyi günler." could be labelled
 * "gave a longer answer and asked a question" — a claim about a different kind of turn. Now every
 * statement here is checkable against the message it sits under: length, whether it contains a
 * question, explicit stage directions written in brackets, and how the turn ended.
 */
export function describeTurn(text: string, reason: NpcReply['reason'] | undefined, lang: Lang): string {
  const tr = lang === 'tr';
  const stage = [...text.matchAll(/\(([^)]{2,80})\)/g)].map((m) => m[1].trim());
  const spoken = text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const words = spoken ? spoken.split(' ').length : 0;
  const asks = /\?/.test(spoken);
  const parts: string[] = [];
  if (reason === 'boundary') parts.push(tr ? 'Net bir sınır koydu ve sohbeti bitirdi.' : 'Set a clear boundary and ended the conversation.');
  else if (reason === 'goodbye') parts.push(tr ? 'Vedalaşmana karşılık verdi; sohbet kapandı.' : 'Returned your goodbye; the conversation closed.');
  else if (reason === 'accepted') parts.push(tr ? 'Önerini kabul etti.' : 'Accepted your suggestion.');
  else if (reason === 'busy') parts.push(tr ? 'Gitmesi gerektiğini söyledi ve sohbeti bitirdi.' : 'Said they had to go and ended the conversation.');
  else if (reason === 'natural') parts.push(tr ? 'Sohbeti kendisi kapattı.' : 'Closed the conversation themselves.');
  else if (reason === 'not-interested') parts.push(tr ? 'Şu an sohbete devam etmeyeceğini belirtti.' : 'Indicated they won\'t continue chatting right now.');
  if (!reason || reason === 'not-interested') {
    if (words === 0) parts.push(tr ? 'Sözlü cevap vermedi.' : 'Gave no spoken answer.');
    else {
      const len = words <= 4 ? (tr ? 'Çok kısa' : 'A very short') : words <= 12 ? (tr ? 'Kısa' : 'A short') : (tr ? 'Uzun' : 'A longer');
      parts.push(tr ? `${len} cevap verdi (${words} kelime); ${asks ? 'sana bir soru sordu' : 'soru sormadı'}.` : `${len} answer (${words} words); ${asks ? 'asked you a question' : 'no question back'}.`);
    }
  }
  if (stage.length) parts.push((tr ? 'Metindeki eylem: ' : 'Action in the text: ') + stage.join('; ') + '.');
  return parts.join(' ');
}

function fill(tpl: string, lang: Lang, env: Env, st: NpcState, r: () => number, p: Persona) {
  const topic = env.topics[(st.topicIdx + st.turns) % env.topics.length][lang];
  const back = r() < p.asksBack ? pick(BACK[lang], r) : '';
  let s = tpl.replace('{topic}', topic).replace('{back}', back).replace(/\s+/g, ' ').trim();
  if (p.formal && lang === 'tr') s = s.replace(/\bsen\b/g, 'siz');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Pure step: returns the reply and mutates a copy of state. */
export function npcRespond(text: string, st0: NpcState, p: Persona, env: Env, lang: Lang): { reply: NpcReply; state: NpcState } {
  const st = { ...st0 };
  const r = rng(st.seed + st.turns * 7919 + hash(text));
  const intent = classify(text, st);
  st.lastIntent = intent;
  const end = (key: string, reason: NpcReply['reason'], tier: NpcReply['tier'] = 'mid'): { reply: NpcReply; state: NpcState } => {
    st.ended = true;
    st.turns++;
    const text = pick(BANK[key][lang], r);
    return { reply: { text, observable: describeTurn(text, reason, lang), intent, tier, ended: true, reason }, state: st };
  };
  if (st.ended) return { reply: { text: '', observable: '', intent, tier: 'low', ended: true }, state: st };
  if (intent === 'pushy') return end('boundary', 'boundary', 'low');
  if (intent === 'goodbye') return end('goodbye', 'goodbye', st.openness > 0.6 ? 'high' : 'mid');

  // opening: some people are simply unavailable
  if (st.turns === 0 && (st.offDay || st.openness < 0.22)) return end('notnow', 'not-interested', 'low');

  // openness dynamics (respectful curiosity helps a little; it never guarantees anything)
  const delta: Partial<Record<Intent, number>> = { 'open-q': 0.06 + p.asksBack * 0.05, 'context-compliment': 0.05, disclosure: 0.03, humor: 0.06 * p.humor - 0.02, minimal: -0.06, 'closed-q': 0.0, statement: 0.01, greet: 0.02, apology: 0.0 };
  if (intent === 'compliment') st.openness += st.turns < 2 ? (p.openness > 0.7 ? 0.0 : -0.08) : 0.02;
  else st.openness += delta[intent] ?? 0;
  st.openness = clamp(st.openness + (r() - 0.5) * 0.06);

  if (intent === 'invite') {
    const ready = st.turns >= 3 && st.openness >= 0.68 && !st.offDay && r() < 0.65;
    st.turns++;
    if (ready) { st.ended = true; const text = pick(BANK['invite-accept'][lang], r); return { reply: { text, observable: describeTurn(text, 'accepted', lang), intent, tier: 'high', ended: true, reason: 'accepted' }, state: st }; }
    st.declined = true;
    const text = pick(BANK['invite-decline'][lang], r);
    return { reply: { text, observable: describeTurn(text, 'not-interested', lang), intent, tier: 'mid', ended: false, reason: 'not-interested' }, state: st };
  }
  if (st.turns >= st.leaveAt) return end(p.busy > 0.5 ? 'busy' : 'natural', p.busy > 0.5 ? 'busy' : 'natural', st.openness > 0.6 ? 'high' : 'mid');

  const tier: NpcReply['tier'] = st.openness >= 0.66 ? 'high' : st.openness >= 0.38 ? 'mid' : 'low';
  if (tier === 'low' && st.turns >= 2 && r() < 0.5) return end('natural', 'not-interested', 'low');
  const key = `${intent === 'apology' ? 'apology' : intent}-${tier}`;
  const tpl = pick((BANK[key] || BANK[`statement-${tier}`])[lang], r);
  let text2 = fill(tpl, lang, env, st, r, p);
  if (tier !== 'low' && p.talk > 0.85 && r() < 0.6) text2 += ' ' + (lang === 'tr' ? `Bu arada ${env.topics[(st.topicIdx + 1) % env.topics.length].tr} konusunda da söyleyeceklerim var, uzun hikâye!` : `By the way, I have thoughts on ${env.topics[(st.topicIdx + 1) % env.topics.length].en} too — long story!`);
  st.turns++;
  return { reply: { text: text2, observable: describeTurn(text2, undefined, lang), intent, tier, ended: false }, state: st };
}

/** Objective transcript metrics for replay & analysis (no judgement about the other person's mind). */
export function transcriptStats(turns: { role: string; text: string; meta?: any }[]) {
  const user = turns.filter((t) => t.role === 'user');
  const intents = user.map((t) => t.meta?.intent as Intent | undefined).filter(Boolean) as Intent[];
  return {
    userTurns: user.length,
    openQuestions: intents.filter((i) => i === 'open-q').length,
    closedQuestions: intents.filter((i) => i === 'closed-q').length,
    disclosures: intents.filter((i) => i === 'disclosure').length,
    avgWords: user.length ? Math.round(user.reduce((n, t) => n + t.text.split(/\s+/).filter(Boolean).length, 0) / user.length) : 0,
    pushedAfterNo: intents.includes('pushy'),
  };
}

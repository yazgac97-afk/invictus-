import type { ComponentType } from 'react';
import {
  Sun, LifeBuoy, Bot, Scale, Users, HeartHandshake, TrendingUp, FlaskConical, Gamepad2, GraduationCap, Smile, NotebookPen, Network, BarChart3, Settings as SettingsIcon,
  Target, MessagesSquare, Eye, RefreshCw, Shield, CalendarRange, Search, Mic, BookOpen, CalendarCheck, HeartCrack, ClipboardCheck, Dumbbell, Library,
} from 'lucide-react';

/** Navigation + module metadata (no screen components here, so hubs can import it without cycles). */
export type Section = 'daily' | 'train' | 'learn' | 'progress' | 'coach' | 'system' | 'hidden';
export type Goal = 'thoughts' | 'social' | 'real' | 'emotion' | 'play';
export interface ModuleDef {
  path: string; label: [string, string]; icon: ComponentType<any>; section: Section;
  explain: [string, string]; related: string[];
  /** Typical length of one session, minutes (rough guide). */
  minutes?: number; goal?: Goal; method?: [string, string];
  /** Which state arrays count as "sessions" for this module (for usage counts on hub cards). */
  logs?: string[];
}

export const SECTIONS: [Section, string, string][] = [
  ['daily', 'Günlük', 'Daily'],
  ['train', 'Antrenman', 'Training'],
  ['learn', 'Öğren', 'Learn'],
  ['progress', 'İlerleme', 'Progress'],
  ['coach', 'Koç', 'Coach'],
  ['system', 'Sistem', 'System'],
];

export const GOALS: [Goal, string, string, string, string][] = [
  ['thoughts', 'Düşüncelerle çalış', 'Work with thoughts', 'İç eleştirmen, ruminasyon, onay ihtiyacı', 'Inner critic, rumination, need for approval'],
  ['social', 'Sosyal prova', 'Social rehearsal', 'Güvenli simülasyon ve konuşma pratiği', 'Safe simulation and conversation practice'],
  ['real', 'Gerçek hayat', 'Real life', 'Maruz kalma, deneyler, görevler', 'Exposure, experiments, missions'],
  ['emotion', 'Duygu ve dikkat', 'Emotion & attention', 'Destek, dikkat esnekliği, keyif', 'Support, attentional flexibility, enjoyment'],
  ['play', 'Oyunla öğren', 'Learn by playing', 'Kısa bilişsel oyunlar', 'Short cognitive games'],
];

export const MODULES: ModuleDef[] = [
  // daily
  { path: '', label: ['Bugün', 'Today'], icon: Sun, section: 'daily', explain: ['Günlük komuta merkezi: o güne özel, moduna göre ayarlanan bir program.', 'Daily command centre: a plan tailored to the day and your chosen mode.'], related: ['behavioural-activation', 'values'] },
  { path: 'checkin', label: ['Check-in', 'Check-in'], icon: ClipboardCheck, section: 'daily', minutes: 1, explain: ['0–100 öznel derecelendirme; teşhis değil.', '0–100 subjective ratings; not a diagnosis.'], related: [], logs: ['checkins'] },
  { path: 'calm', label: ['Hızlı destek', 'Quick Support'], icon: LifeBuoy, section: 'daily', goal: 'emotion', minutes: 3, method: ['Grounding, kabul', 'Grounding, acceptance'], explain: ['Grounding ve kabul temelli kısa destek. Korkuyla yüzleşmeden önce zorunlu bir ritüel değildir.', 'Short grounding- and acceptance-based support. Not a ritual required before facing fear.'], related: ['mindfulness', 'acceptance'], logs: ['calm'] },
  { path: 'missions', label: ['Gerçek hayat görevleri', 'Real-world missions'], icon: Target, section: 'daily', goal: 'real', minutes: 10, method: ['Davranışsal aktivasyon, maruz kalma', 'Behavioural activation, exposure'], explain: ['Asıl öğrenme gerçek hayatta: gönüllü, kişiselleştirilebilir görevler.', 'Real learning happens in real life: voluntary, customisable missions.'], related: ['exposure', 'values'], logs: ['missions'] },
  { path: 'journal', label: ['Günlük', 'Journal'], icon: NotebookPen, section: 'daily', minutes: 5, explain: ['Notlar, vurgular, kartlar; her şey yerel olarak saklanır.', 'Notes, highlights, flashcards — all stored locally.'], related: [], logs: ['notes'] },
  // training
  { path: 'train', label: ['Antrenman merkezi', 'Training hub'], icon: Dumbbell, section: 'train', explain: ['Tüm egzersizler tek yerde: hedefe göre filtrele, sabitle, kaldığın yerden devam et.', 'All exercises in one place: filter by goal, pin favourites, pick up where you left off.'], related: [] },
  { path: 'critic', label: ['İç eleştirmen', 'Inner Critic'], icon: Scale, section: 'train', goal: 'thoughts', minutes: 10, method: ['BDT, ACT ayrışma, öz şefkat', 'CBT, ACT defusion, self-compassion'], explain: ['Bilişsel yeniden yapılandırma (BDT), ayrışma (ACT) ve öz şefkati birleştiren düşünce laboratuvarı.', 'A thought lab combining cognitive restructuring (CBT), defusion (ACT) and self-compassion.'], related: ['inner-critic', 'defusion', 'self-compassion', 'mind-reading'], logs: ['thoughts'] },
  { path: 'dialogue', label: ['İç diyalog', 'Inner Dialogue'], icon: MessagesSquare, section: 'train', goal: 'thoughts', minutes: 8, method: ['Perspektif alma (eğitim metaforu)', 'Perspective-taking (training metaphor)'], explain: ['Üç perspektifli eğitim metaforu.', 'A three-perspective training metaphor.'], related: ['inner-critic', 'self-compassion', 'defusion'], logs: ['dialogues'] },
  { path: 'rumination', label: ['Ruminasyon', 'Rumination'], icon: RefreshCw, section: 'train', goal: 'thoughts', minutes: 6, method: ['Ruminasyon odaklı BDT ilkeleri', 'Rumination-focused CBT principles'], explain: ['Tekrar eden düşünceyi ayırt et ve döngüden çık.', 'Tell repetitive thinking apart and step out of the loop.'], related: ['rumination', 'post-event', 'worry'], logs: ['ruminations'] },
  { path: 'confidence', label: ['Onaysız özgüven', 'Confidence without approval'], icon: Shield, section: 'train', goal: 'thoughts', minutes: 8, method: ['Değerler (ACT), atılganlık', 'Values (ACT), assertiveness'], explain: ['Değerler ve atılganlık (assertiveness).', 'Values and assertiveness.'], related: ['approval', 'assertiveness', 'values'], logs: ['assert'] },
  { path: 'sim', label: ['Sosyal simülatör', 'Social Simulator'], icon: Users, section: 'train', goal: 'social', minutes: 10, method: ['Prova, dikkat odağı', 'Rehearsal, attentional focus'], explain: ['Güvenli prova. Karakterlerin tepkisi yalnızca senin performansına bağlı değildir.', 'Safe rehearsal. Characters\' reactions don\'t depend only on your performance.'], related: ['self-focus', 'safety-behaviours'], logs: ['sims'] },
  { path: 'approach', label: ['Yaklaşma laboratuvarı', 'Approach Lab'], icon: HeartHandshake, section: 'train', goal: 'social', minutes: 10, method: ['Kademeli pratik, değerler', 'Graded practice, values'], explain: ['Saygılı, doğal ve cesur yaklaşma pratiği; manipülasyon yok, sonuç odaklı puanlama yok.', 'Respectful, natural, brave approach practice; no manipulation, no outcome scoring.'], related: ['rejection-fear', 'self-worth', 'values'] },
  { path: 'lab/rejection', label: ['Reddedilme laboratuvarı', 'Rejection Lab'], icon: HeartCrack, section: 'train', goal: 'social', minutes: 8, method: ['Tahmin testi, öz şefkat', 'Prediction testing, self-compassion'], explain: ['Reddedilme türlerini güvenli ortamda, öncesi/sonrası tahminlerle çalış.', 'Practise rejection types safely with before/after predictions.'], related: ['rejection-fear', 'self-worth'] },
  { path: 'voice', label: ['Ses pratiği', 'Voice practice'], icon: Mic, section: 'train', goal: 'social', minutes: 5, method: ['Sesli prova, nesnel ölçüm', 'Spoken rehearsal, objective measures'], explain: ['Sesli prova ve nesnel konuşma ölçümleri.', 'Voice rehearsal and objective speech measures.'], related: [], logs: ['voice'] },
  { path: 'exposure', label: ['Maruz kalma', 'Exposure'], icon: TrendingUp, section: 'train', goal: 'real', minutes: 15, method: ['Maruz bırakma, ketleyici öğrenme', 'Exposure, inhibitory learning'], explain: ['Kişisel korku merdiveni ve uyarlanabilir öneri motoru (ketleyici öğrenme ilkeleri).', 'Personal fear ladder and adaptive suggestions (inhibitory learning principles).'], related: ['exposure', 'inhibitory', 'avoidance'], logs: ['exposures'] },
  { path: 'experiments', label: ['Davranışsal deneyler', 'Behavioral Experiments'], icon: FlaskConical, section: 'train', goal: 'real', minutes: 12, method: ['Davranışsal deney (BDT)', 'Behavioural experiment (CBT)'], explain: ['Korku temelli tahminleri gözlemle test et ve kalibrasyonunu izle.', 'Test fear-based predictions by observation and track your calibration.'], related: ['experiments', 'calibration', 'fortune-telling'], logs: ['experiments'] },
  { path: 'attention', label: ['Dikkat eğitimi', 'Attention Training'], icon: Eye, section: 'train', goal: 'emotion', minutes: 6, method: ['Dikkat eğitimi, odak esnekliği', 'Attention training, focus flexibility'], explain: ['İç ve dış odak arasında esnek geçiş.', 'Flexible switching between inner and outer focus.'], related: ['self-focus', 'attention-training'], logs: ['attention'] },
  { path: 'happiness', label: ['Mutluluk', 'Happiness'], icon: Smile, section: 'train', goal: 'emotion', minutes: 5, method: ['Davranışsal aktivasyon', 'Behavioural activation'], explain: ['Davranışsal aktivasyon: keyif ve anlam için planlı küçük adımlar.', 'Behavioural activation: planned small steps for pleasure and meaning.'], related: ['behavioural-activation', 'values'], logs: ['activities'] },
  { path: 'games', label: ['Oyunlar', 'Games'], icon: Gamepad2, section: 'train', goal: 'play', minutes: 4, method: ['Bilişsel ve davranışsal mini oyunlar', 'Cognitive & behavioural mini-games'], explain: ['15 bilişsel ve davranışsal mini oyun; ceza yok.', '15 cognitive and behavioural mini-games; no penalties.'], related: ['mind-reading', 'uncertainty'], logs: ['games'] },
  // learn
  { path: 'academy', label: ['Akademi', 'Academy'], icon: GraduationCap, section: 'learn', minutes: 15, explain: ['Mekanizmaları anlamak için etkileşimli dersler.', 'Interactive lessons to understand the mechanisms.'], related: ['judgment-fear', 'avoidance'] },
  { path: 'map', label: ['Bilgi haritası', 'Knowledge Map'], icon: Network, section: 'learn', explain: ['Kavram grafiği, kişisel korku haritası ve çalışma alanları profili.', 'Concept graph, personal fear map and focus-area profile.'], related: ['rejection-fear'] },
  { path: 'research', label: ['Araştırma', 'Research'], icon: Search, section: 'learn', explain: ['PubMed ve isteğe bağlı AI web araştırması; kaynak uydurulmaz.', 'PubMed and optional AI web research; sources are never invented.'], related: [] },
  { path: 'library', label: ['Kitaplar', 'Books'], icon: Library, section: 'learn', minutes: 15, explain: ['Korkuyu yenmek için yüklediğin kitaplar, bölüm bölüm kendi sözcüklerimizle: özet, alıştırmalar, kartlar ve test.', 'The books you uploaded for overcoming fear, chapter by chapter in our own words: summary, exercises, cards and quiz.'], related: ['exposure', 'self-compassion', 'values', 'safety-behaviours'] },
  // progress
  { path: 'analytics', label: ['Analiz', 'Analytics'], icon: BarChart3, section: 'progress', explain: ['Baskısız, dürüst grafikler; korelasyon nedensellik değildir.', 'Pressure-free, honest charts; correlation is not causation.'], related: ['calibration'] },
  { path: 'weekly', label: ['Haftalık rapor', 'Weekly review'], icon: CalendarCheck, section: 'progress', explain: ['İlerleme ve zorlanmaları dürüstçe gösteren haftalık rapor.', 'A weekly report showing progress and struggles honestly.'], related: [] },
  { path: 'program', label: ['90 günlük program', '90-day program'], icon: CalendarRange, section: 'progress', explain: ['Değiştirilebilir aşamalı program.', 'An adjustable phased program.'], related: [] },
  { path: 'manual', label: ['Kullanım kılavuzum', 'My operating manual'], icon: BookOpen, section: 'progress', explain: ['Kayıtlarından oluşan, onayınla güncellenen kişisel kılavuz.', 'A personal manual from your records, updated only with your approval.'], related: [] },
  // coach & system
  { path: 'coach', label: ['AI Koç', 'AI Coach'], icon: Bot, section: 'coach', explain: ['İzin verdiğin bağlamla çalışan koç. Teşhis koymaz, güvence döngüsü kurmaz.', 'A coach using only the context you allow. No diagnosis, no reassurance loops.'], related: ['reassurance'], logs: ['aiChats'] },
  { path: 'settings', label: ['Ayarlar', 'Settings'], icon: SettingsIcon, section: 'system', explain: ['Dil, tema, AI, gizlilik, bildirimler.', 'Language, theme, AI, privacy, notifications.'], related: [] },
  { path: 'day-zero', label: ['Gün Sıfır', 'Day Zero'], icon: Sun, section: 'hidden', minutes: 20, explain: ['İlk 20 dakika: farkındalık, simülasyon ve küçük bir gerçek adım.', 'The first 20 minutes: awareness, simulation and one small real step.'], related: ['avoidance'] },
];

export const moduleByPath = (p: string) => MODULES.find((m) => m.path === p);

/** Resolve a hash route ("/sim?env=x", "/games/abc") to its module. */
export function findModule(route: string): ModuleDef {
  const clean = route.replace(/^#?\/?/, '').split('?')[0];
  const seg = clean.split('/').filter(Boolean);
  return moduleByPath(seg.slice(0, 2).join('/')) || moduleByPath(seg[0] || '') || MODULES[0];
}

/** Number of logged sessions + last-used timestamp for a module, from the local state. */
export function moduleUsage(m: ModuleDef, s: Record<string, any>): { n: number; last: number | null } {
  let n = 0; let last: number | null = null;
  for (const k of m.logs || []) {
    const arr = s[k];
    if (!Array.isArray(arr)) continue;
    n += arr.length;
    for (const x of arr) { const ts = x?.updated ?? x?.ts; if (typeof ts === 'number' && (last == null || ts > last)) last = ts; }
  }
  return { n, last };
}

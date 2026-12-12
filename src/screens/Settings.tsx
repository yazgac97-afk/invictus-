import { useEffect, useState } from 'react';
import { KeyRound, PlugZap, Download, Upload, Lock, Trash2, ShieldCheck, Search } from 'lucide-react';
import { S, update, useStore, setPin, lockNow, wipeAll, exportJSON, importJSON, encryptedBackup, restoreEncrypted, applyRetention, type ThemeId, type ProviderId } from '../core/store';
import { fold, t, fmtDate } from '../core/i18n';
import { parts, useRoute } from '../core/router';
import { LangToggle } from '../ui/nav';
import { PROVIDERS, providerInfo, listModels, testConnection, usageTotals } from '../core/ai';
import { secretPresent, secretSet, secretStorageLabel, platformName, download, pickFile, notifyPermission, scheduleDaily, ttsVoicesFor } from '../core/platform';
import { contentCount, GAMES } from '../content/games';
import { MISSIONS } from '../content/missions';
import { LESSONS } from '../content/lessons';
import { CONCEPTS } from '../content/concepts';
import { ENVS, PERSONAS } from '../content/social';
import { APPROACH_SCENARIOS, LISTENING_STORIES, CALM_STEPS } from '../content/misc';
import { REFS } from '../content/references';
import { Btn, Card, Chip, Note, Tabs, Field, toast } from '../ui/kit';

const THEMES: [ThemeId, string, string][] = [['midnight', 'Gece Laciverti', 'Midnight Navy'], ['obsidian', 'Obsidyen Siyah', 'Obsidian Black'], ['graphite', 'Grafit', 'Graphite'], ['warm', 'Sıcak Koyu', 'Warm Dark'], ['light', 'Açık', 'Light'], ['contrast', 'Yüksek Kontrast', 'High Contrast']];

const SETTINGS_INDEX: [string, string, string][] = [
  ['general', 'Dil', 'Language'], ['general', 'Tema', 'Theme'], ['general', 'Yazı tipi', 'Font'], ['general', 'Yazı boyutu', 'Font size'], ['general', 'Kurulum sihirbazı', 'Setup wizard'],
  ['general', 'Sabitlemeler', 'Pinned items'], ['general', 'Panel düzeni', 'Panel layout'], ['general', 'Simülasyon süreli cevap', 'Timed simulation replies'], ['general', 'Ses / konuşma hızı', 'Voice / speech rate'],
  ['ai', 'AI sağlayıcı', 'AI provider'], ['ai', 'API anahtarı', 'API key'], ['ai', 'Model', 'Model'], ['ai', 'Bağlantıyı test et', 'Test connection'], ['ai', 'Web araştırması', 'Web research'],
  ['ai', 'Konuşma tanıma (sesli giriş)', 'Speech recognition (voice input)'], ['ai', 'Bağlam izinleri', 'Context permissions'], ['ai', 'Token kullanımı ve maliyet', 'Token usage & cost'], ['ai', 'AI gönderim günlüğü', 'AI send log'],
  ['privacy', 'PIN kilidi ve şifreleme', 'PIN lock & encryption'], ['privacy', 'Saklama süresi', 'Retention'], ['privacy', 'Ses kayıtları', 'Voice recordings'], ['privacy', 'Dışa aktar / yedekle', 'Export / backup'],
  ['privacy', 'Şifreli yedek', 'Encrypted backup'], ['privacy', 'İçe aktar / geri yükle', 'Import / restore'], ['privacy', 'AI\'ın senin hakkındaki notları', 'AI notes about you'], ['privacy', 'Verileri sil', 'Delete data'],
  ['notif', 'Hatırlatmalar', 'Reminders'], ['notif', 'Kilit ekranında içeriği gizle', 'Hide content on lock screen'], ['about', 'Sürüm', 'Version'], ['about', 'İçerik sayımı', 'Content count'],
];
function SettingsSearch({ onPick }: { onPick: (tab: string) => void }) {
  const [q, setQ] = useState('');
  const fq = fold(q.trim());
  const hits = fq ? SETTINGS_INDEX.filter(([, a, b]) => fold(a + ' ' + b).includes(fq)).slice(0, 8) : [];
  return (
    <div style={{ marginBottom: 12, maxWidth: 520 }}>
      <div className="searchbox"><Search size={16} aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Ayar ara… (ör. PIN, tema, anahtar)', 'Search settings… (e.g. PIN, theme, key)')} aria-label={t('Ayar ara', 'Search settings')} /></div>
      {fq && <div className="menu" style={{ position: 'static', marginTop: 4 }} role="listbox">{hits.length ? hits.map(([tab, a, b]) => <button key={a} role="option" onClick={() => { onPick(tab); setQ(''); }}>{t(a, b)}</button>) : <span className="mi dim">{t('Sonuç yok', 'No results')}</span>}</div>}
    </div>
  );
}

export default function Settings() {
  useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<string>(params.get('tab') || 'general');
  return (
    <div className="wrap" style={{ maxWidth: 980 }}>
      <h1>{t('Ayarlar', 'Settings')}</h1>
      <SettingsSearch onPick={setTab} />
      <Tabs tabs={[['general', t('Genel ve görünüm', 'General & appearance')], ['ai', t('AI yapılandırması', 'AI configuration')], ['privacy', t('Gizlilik ve veri', 'Privacy & data')], ['notif', t('Bildirimler', 'Notifications')], ['about', t('Hakkında ve içerik', 'About & content')]]} value={tab as any} onChange={setTab} />
      {tab === 'general' && <General />}
      {tab === 'ai' && <AIConfig />}
      {tab === 'privacy' && <Privacy />}
      {tab === 'notif' && <Notif />}
      {tab === 'about' && <About />}
    </div>
  );
}

function General() {
  const s = S().settings;
  const set = (fn: (x: typeof s) => void) => update((st) => fn(st.settings));
  return (
    <div className="grid two">
      <Card>
        <Field label={t('Dil / Language', 'Language / Dil')}><LangToggle big /><p className="dim small" style={{ marginBottom: 0 }}>{t('Arayüz, içerik ve AI yanıt dili. Kısayol: Ctrl+Shift+L', 'Interface, content and AI reply language. Shortcut: Ctrl+Shift+L')}</p></Field>
        <Field label={t('Tema', 'Theme')}><div className="row">{THEMES.map(([id, a, b]) => <Chip key={id} on={s.theme === id} onClick={() => set((x) => { x.theme = id; })}>{t(a, b)}</Chip>)}</div></Field>
        <Field label={t('Yazı tipi', 'Font')}><div className="row">{([['inter', 'Inter'], ['geist', 'Geist'], ['plex', 'IBM Plex Sans'], ['manrope', 'Manrope']] as const).map(([id, n]) => <Chip key={id} on={s.font === id} onClick={() => set((x) => { x.font = id; })}>{n}</Chip>)}</div></Field>
        <Field label={t(`Yazı boyutu: ${s.fontSize}px`, `Font size: ${s.fontSize}px`)}><input type="range" min={12} max={22} value={s.fontSize} onChange={(e) => set((x) => { x.fontSize = Number(e.target.value); })} style={{ width: '100%' }} /></Field>
        <p className="dim small">{t('Türkçe karakter testi: ğüşıöç ĞÜŞİÖÇ', 'Turkish character test: ğüşıöç ĞÜŞİÖÇ')}</p>
        <div className="row"><button className="btn sm" onClick={() => set((x) => { x.onboarded = false; })}>{t('Kurulum sihirbazını yeniden aç', 'Re-run the setup wizard')}</button>{s.pinned.length > 0 && <button className="btn sm ghost" onClick={() => set((x) => { x.pinned = []; })}>{t('Sabitlemeleri temizle', 'Clear pinned items')}</button>}</div>
      </Card>
      <Card>
        <Field label={t('Panel düzeni', 'Panel layout')}>
          <label className="row"><input type="checkbox" checked={s.rightOpen} onChange={(e) => set((x) => { x.rightOpen = e.target.checked; })} /> {t('Sağ paneli göster', 'Show right panel')}</label>
          <label className="row"><input type="checkbox" checked={s.sidebarCollapsed} onChange={(e) => set((x) => { x.sidebarCollapsed = e.target.checked; })} /> {t('Kenar çubuğunu daralt', 'Collapse sidebar')}</label>
          <div className="row" style={{ marginTop: 8 }}>{['A', 'B', 'C'].map((slot) => <span key={slot} className="row" style={{ gap: 4 }}><Btn size="sm" onClick={() => { update((st) => { st.layouts[slot] = { rightOpen: st.settings.rightOpen, rightWidth: st.settings.rightWidth, rightTab: st.settings.rightTab, sidebarCollapsed: st.settings.sidebarCollapsed, dashOrder: st.settings.dashOrder, dashHidden: st.settings.dashHidden }; }); toast(t(`Düzen ${slot} kaydedildi`, `Layout ${slot} saved`)); }}>{t('Kaydet', 'Save')} {slot}</Btn>{S().layouts[slot] && <Btn size="sm" kind="ghost" onClick={() => update((st) => { Object.assign(st.settings, st.layouts[slot]); })}>{t('Yükle', 'Load')} {slot}</Btn>}</span>)}</div>
        </Field>
        <Field label={t('Simülasyon', 'Simulation')}><label className="row"><input type="checkbox" checked={s.timedResponses} onChange={(e) => set((x) => { x.timedResponses = e.target.checked; })} /> {t('Süreli cevap modunu varsayılan yap (ceza yok)', 'Make timed responses the default (no penalty)')}</label></Field>
        <Field label={t('Ses', 'Voice')}>
          <label className="row"><input type="checkbox" checked={s.voice.handsFree} onChange={(e) => set((x) => { x.voice.handsFree = e.target.checked; })} /> {t('Eller serbest: tanınan konuşmayı simülasyonda otomatik gönder', 'Hands-free: auto-send recognised speech in simulations')}</label>
          <div className="row small" style={{ marginTop: 6 }}>{t('Konuşma hızı', 'Speech rate')} <input type="range" min={0.6} max={1.6} step={0.1} value={s.voice.rate} onChange={(e) => set((x) => { x.voice.rate = Number(e.target.value); })} /> {s.voice.rate.toFixed(1)}×</div>
          <p className="dim small">{t('Bu cihazdaki TR sesleri: ', 'TR voices on this device: ')}{ttsVoicesFor('tr').join(', ') || '—'} · EN: {ttsVoicesFor('en').slice(0, 3).join(', ') || '—'}</p>
        </Field>
      </Card>
    </div>
  );
}

function AIConfig() {
  const s = S().settings;
  const a = s.ai;
  const p = providerInfo(a.provider);
  const [key, setKey] = useState('');
  const [has, setHas] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const set = (fn: (x: typeof a) => void) => update((st) => fn(st.settings.ai));
  useEffect(() => { void secretPresent(p.secret).then(setHas); setModels([]); setStatus(''); }, [a.provider]);
  const u = usageTotals();
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <Field label={t('Sağlayıcı', 'Provider')}><div className="row">{PROVIDERS.map((x) => <Chip key={x.id} on={a.provider === x.id} onClick={() => set((y) => { y.provider = x.id as ProviderId; y.model = ''; })}>{x.name}</Chip>)}</div></Field>
        <Field label={<span><KeyRound size={14} /> {t('API anahtarı', 'API key')} {p.keyOptional ? t('(isteğe bağlı)', '(optional)') : ''}</span>}>
          <div className="row nowrap"><input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={has ? t('•••• kayıtlı — değiştirmek için yeni anahtar gir', '•••• stored — enter a new key to replace') : t('Anahtarı yapıştır', 'Paste key')} autoComplete="off" /><Btn onClick={async () => { if (!key) return; const ok = await secretSet(p.secret, key); setKey(''); setHas(ok); toast(ok ? t('Anahtar güvenli depoya kaydedildi', 'Key saved to secure storage') : t('Güvenli depolama kullanılamıyor', 'Secure storage unavailable')); }}>{t('Kaydet', 'Save')}</Btn>{has && <Btn kind="danger" onClick={async () => { await secretSet(p.secret, null); setHas(false); }}><Trash2 /></Btn>}</div>
          <p className="dim small">{t('Depolama: ', 'Storage: ')}{secretStorageLabel()}. {t('Anahtar kaynak koda gömülmez ve dışa aktarılan yedeklere dahil edilmez.', 'The key is never embedded in code and is not included in exported backups.')}</p>
        </Field>
        {p.needsEndpoint && <Field label={t('Uç nokta (endpoint)', 'Endpoint')}><input type="url" value={a.endpoint} onChange={(e) => set((x) => { x.endpoint = e.target.value; })} placeholder={p.defaultEndpoint || 'https://…/v1'} /></Field>}
        <Field label={t('Model', 'Model')}>
          <div className="row nowrap"><input type="text" value={a.model} onChange={(e) => set((x) => { x.model = e.target.value; })} placeholder={t('Model kimliği', 'Model id')} /><Btn onClick={async () => { setStatus('…'); try { const m = await listModels(); setModels(m); setStatus(t(`${m.length} model bulundu`, `${m.length} models found`)); } catch (e: any) { setStatus('⚠ ' + e.message); } }}>{t('Modelleri getir', 'Fetch models')}</Btn></div>
          {models.length > 0 && <select value={a.model} onChange={(e) => set((x) => { x.model = e.target.value; })} style={{ marginTop: 6 }}><option value="">—</option>{models.map((m) => <option key={m} value={m}>{m}</option>)}</select>}
        </Field>
        <div className="row"><Btn kind="pri" onClick={async () => { setStatus('…'); try { const r = await testConnection(); setStatus('✓ ' + t('Bağlantı çalışıyor: ', 'Connection works: ') + r.slice(0, 40)); } catch (e: any) { setStatus('⚠ ' + e.message); } }}><PlugZap />{t('Bağlantıyı test et', 'Test connection')}</Btn><span className="small">{status}</span></div>
        <hr />
        <Field label={t('Sıcaklık (destekleniyorsa)', 'Temperature (where supported)')}><div className="row"><label className="row"><input type="checkbox" checked={a.temperature != null} onChange={(e) => set((x) => { x.temperature = e.target.checked ? 0.7 : null; })} /> {t('Özel değer', 'Custom')}</label>{a.temperature != null && <><input type="range" min={0} max={1} step={0.05} value={a.temperature} onChange={(e) => set((x) => { x.temperature = Number(e.target.value); })} /> {a.temperature.toFixed(2)}</>}</div></Field>
        <Field label={t('Maksimum yanıt uzunluğu (token)', 'Maximum response length (tokens)')}><input type="number" min={100} max={8000} value={a.maxTokens} onChange={(e) => set((x) => { x.maxTokens = Math.max(100, Math.min(8000, Number(e.target.value))); })} /></Field>
        <label className="row"><input type="checkbox" checked={a.stream} onChange={(e) => set((x) => { x.stream = e.target.checked; })} /> {t('Akış (streaming) — Anthropic ve OpenAI-uyumlu sağlayıcılarda', 'Streaming — for Anthropic and OpenAI-compatible providers')}</label>
        <label className="row"><input type="checkbox" checked={a.webResearch} onChange={(e) => set((x) => { x.webResearch = e.target.checked; })} /> {t('Web araştırmasına izin ver (Anthropic/Gemini arama aracı)', 'Allow web research (Anthropic/Gemini search tool)')}</label>
        <Field label={t('Konuşma tanıma (sesli giriş)', 'Speech recognition (voice input)')}>
          <div className="row">{([['auto', 'Otomatik', 'Auto'], ['web', 'Tarayıcı / Android', 'Browser / Android'], ['openai', 'OpenAI Whisper', 'OpenAI Whisper'], ['gemini', 'Gemini', 'Gemini'], ['none', 'Kapalı', 'Off']] as const).map(([id, x, y]) => <Chip key={id} on={a.sttProvider === id} onClick={() => set((z) => { z.sttProvider = id; })}>{t(x, y)}</Chip>)}</div>
          <p className="dim small">{t('Windows uygulamasında yerleşik tarayıcı tanıması çalışmaz; sesli giriş için OpenAI veya Gemini anahtarı kaydet (anahtar o sağlayıcının kendi alanına kaydedilir). Sesli okuma (TTS) Windows sesleriyle çevrimdışı çalışır.', 'In the Windows app, built-in browser recognition doesn\'t work; for voice input save an OpenAI or Gemini key (stored under that provider). Read-aloud (TTS) works offline with Windows voices.')}</p>
        </Field>
      </Card>
      <div className="col">
        <Card>
          <h3><ShieldCheck size={16} /> {t('Bağlam izinleri', 'Context permissions')}</h3>
          <p className="dim small">{t('AI\'a hangi kayıt türlerinin özet olarak gönderilebileceğini seç. Hiçbir sağlayıcıya izinsiz bütün psikolojik geçmiş gönderilmez.', 'Choose which record types may be sent to the AI as summaries. Your full psychological history is never sent without permission.')}</p>
          {(Object.keys(s.context) as (keyof typeof s.context)[]).map((k) => <label key={k} className="row"><input type="checkbox" checked={s.context[k]} onChange={(e) => update((st) => { st.settings.context[k] = e.target.checked; })} /> {({ checkins: t('Check-in değerleri', 'Check-in values'), thoughts: t('İç eleştirmen düşünceleri', 'Inner critic thoughts'), journal: t('Günlük not başlıkları', 'Journal note titles'), experiments: t('Davranışsal deneyler', 'Behavioural experiments'), profile: t('Çalışma alanı profili', 'Focus-area profile'), values: t('Değerler', 'Values'), exposures: t('Maruz kalma kayıtları', 'Exposure records') } as Record<string, string>)[k]}</label>)}
        </Card>
        <Card>
          <h3>{t('Token kullanımı ve tahmini maliyet', 'Token usage & estimated cost')}</h3>
          <div className="kv"><dt>{t('Çağrı', 'Calls')}</dt><dd>{u.calls}</dd><dt>{t('Girdi token', 'Input tokens')}</dt><dd>{u.inTok.toLocaleString()}</dd><dt>{t('Çıktı token', 'Output tokens')}</dt><dd>{u.outTok.toLocaleString()}</dd></div>
          <div className="row" style={{ marginTop: 8 }}><span className="small">{t('Fiyat ($/1M girdi)', 'Price ($/1M in)')}</span><input type="number" step="0.01" value={a.priceIn} onChange={(e) => set((x) => { x.priceIn = Number(e.target.value); })} style={{ width: 90 }} /><span className="small">{t('($/1M çıktı)', '($/1M out)')}</span><input type="number" step="0.01" value={a.priceOut} onChange={(e) => set((x) => { x.priceOut = Number(e.target.value); })} style={{ width: 90 }} /></div>
          <p>{t('Tahmini maliyet:', 'Estimated cost:')} <strong>${u.cost.toFixed(4)}</strong></p>
          <p className="dim small">{t('Fiyatları sağlayıcının güncel fiyat sayfasından kendin gir; uygulama fiyat uydurmaz. Token sayıları sağlayıcının yanıtından okunur (verilmezse sayılmaz).', 'Enter prices from your provider\'s current pricing page; the app doesn\'t invent prices. Token counts come from the provider\'s response (not counted if not returned).')}</p>
        </Card>
        <Card>
          <h3>{t('AI\'a ne gönderildi? (son 15)', 'What was sent to AI? (last 15)')}</h3>
          {S().aiLog.slice(-15).reverse().map((l) => <div key={l.id} className="small" style={{ marginBottom: 4 }}><span className="dim">{fmtDate(l.ts, true)}</span> · {l.purpose} · {l.provider}/{l.model} · {l.chars} {t('karakter', 'chars')} · {t('bağlam', 'context')}: {l.contextKeys.join(', ') || '—'} {l.ok ? '' : '⚠'}</div>)}
          {S().aiLog.length === 0 && <p className="muted small">—</p>}
        </Card>
      </div>
    </div>
  );
}

function Privacy() {
  const s = useStore();
  const [pin, setPinV] = useState(''), [pin2, setPin2] = useState('');
  const [bpin, setBpin] = useState('');
  const [fact, setFact] = useState('');
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <h3><Lock size={16} /> {t('PIN kilidi ve şifreleme', 'PIN lock & encryption')}</h3>
        <p className="dim small">{t('PIN açıkken tüm yerel veritabanı AES-256-GCM ile, PIN\'den PBKDF2 (210.000 tur) ile türetilen anahtarla şifrelenir. PIN\'i unutursan veriler kurtarılamaz.', 'With a PIN, the whole local database is encrypted with AES-256-GCM using a key derived from your PIN with PBKDF2 (210,000 rounds). If you forget the PIN, data can\'t be recovered.')}</p>
        {s.settings.privacy.pinEnabled ? <div className="row"><Btn onClick={() => lockNow()}><Lock />{t('Şimdi kilitle', 'Lock now')}</Btn><Btn kind="danger" onClick={async () => { if (window.confirm(t('PIN kaldırılsın ve veriler şifresiz saklansın mı?', 'Remove PIN and store data unencrypted?'))) { await setPin(null); toast(t('PIN kaldırıldı', 'PIN removed')); } }}>{t('PIN\'i kaldır', 'Remove PIN')}</Btn></div> : <>
          <div className="row nowrap"><input type="password" inputMode="numeric" value={pin} onChange={(e) => setPinV(e.target.value)} placeholder={t('PIN (en az 4)', 'PIN (min 4)')} /><input type="password" inputMode="numeric" value={pin2} onChange={(e) => setPin2(e.target.value)} placeholder={t('Tekrar', 'Repeat')} /></div>
          <Btn kind="pri" style={{ marginTop: 8 }} onClick={async () => { if (pin.length < 4 || pin !== pin2) { toast(t('PIN\'ler eşleşmiyor veya çok kısa', 'PINs don\'t match or too short')); return; } await setPin(pin); setPinV(''); setPin2(''); toast(t('PIN etkin, veriler şifrelendi', 'PIN enabled, data encrypted')); }}>{t('PIN\'i etkinleştir', 'Enable PIN')}</Btn>
        </>}
        <p className="dim small" style={{ marginTop: 8 }}>{t('Biyometrik kilit bu sürümde yok; yalnızca PIN.', 'Biometric lock is not in this version; PIN only.')}</p>
        <hr />
        <h3>{t('Saklama süresi', 'Data retention')}</h3>
        <div className="row">{[0, 30, 90, 180, 365].map((d) => <Chip key={d} on={s.settings.privacy.retentionDays === d} onClick={() => update((st) => { st.settings.privacy.retentionDays = d; if (d) { const n = applyRetention(st, d); toast(t(`${n} eski kayıt silindi`, `${n} old records deleted`)); } })}>{d === 0 ? t('Süresiz', 'Forever') : `${d} ${t('gün', 'days')}`}</Chip>)}</div>
        <p className="dim small">{t('Notlar, değerler ve korku merdiveni saklama süresinden etkilenmez.', 'Notes, values and the fear ladder are not affected by retention.')}</p>
        <hr />
        <h3>{t('Ses kayıtları', 'Voice recordings')}</h3>
        <label className="row"><input type="checkbox" checked={s.settings.voice.keepRecordings} onChange={(e) => update((st) => { st.settings.voice.keepRecordings = e.target.checked; })} /> {t('Ses kayıtlarını sakla (varsayılan: kapalı)', 'Keep voice recordings (default: off)')}</label>
        <label className="row"><input type="checkbox" checked={s.settings.voice.analysis} onChange={(e) => update((st) => { st.settings.voice.analysis = e.target.checked; })} /> {t('Ses pratiği analizine açık izin veriyorum (süre, hız, sessizlik, tekrarlanan kelimeler)', 'I explicitly allow voice-practice analysis (duration, rate, pauses, repeated words)')}</label>
        <p className="dim small">{t('Kamera ve video özellikleri yoktur.', 'There are no camera or video features.')}</p>
      </Card>
      <div className="col">
        <Card>
          <h3>{t('Dışa aktar / yedekle', 'Export / back up')}</h3>
          <div className="row"><Btn onClick={() => download(`invictus-export-${new Date().toISOString().slice(0, 10)}.json`, exportJSON())}><Download />{t('Tüm verileri JSON dışa aktar', 'Export all data (JSON)')}</Btn>
            <Btn onClick={async () => { const txt = await pickFile('.json'); if (!txt) return; if (/INVICTUS-ENC/.test(txt)) { const p = window.prompt(t('Yedek PIN\'i', 'Backup PIN')); if (p && (await restoreEncrypted(txt, p))) toast(t('Geri yüklendi', 'Restored')); else toast(t('Geri yüklenemedi', 'Restore failed')); } else if (window.confirm(t('Mevcut veriler içe aktarılan dosyayla değiştirilsin mi?', 'Replace current data with the imported file?'))) toast(importJSON(txt) ? t('İçe aktarıldı', 'Imported') : t('Geçersiz dosya', 'Invalid file')); }}><Upload />{t('İçe aktar / geri yükle', 'Import / restore')}</Btn></div>
          <div className="row nowrap" style={{ marginTop: 8 }}><input type="password" value={bpin} onChange={(e) => setBpin(e.target.value)} placeholder={t('Şifreli yedek için parola', 'Password for encrypted backup')} /><Btn onClick={async () => { if (bpin.length < 4) return; download(`invictus-backup-${new Date().toISOString().slice(0, 10)}.enc.json`, await encryptedBackup(bpin)); setBpin(''); }}>{t('Şifreli yedek', 'Encrypted backup')}</Btn></div>
        </Card>
        <Card>
          <h3>{t('AI\'ın senin hakkındaki notları', 'AI notes about you')}</h3>
          <p className="dim small">{t('AI yalnızca burada senin yazdığın veya onayladığın notları "kullanıcı notu" olarak görür; bunları düzeltebilir veya silebilirsin.', 'The AI only sees notes you wrote or approved here as "user notes"; edit or delete them anytime.')}</p>
          {s.aiFacts.map((f) => <div key={f.id} className="row nowrap"><input type="text" value={f.text} onChange={(e) => update((st) => { const x = st.aiFacts.find((y) => y.id === f.id); if (x) x.text = e.target.value; })} /><button className="iconbtn" onClick={() => update((st) => { st.aiFacts = st.aiFacts.filter((y) => y.id !== f.id); })}><Trash2 size={16} /></button></div>)}
          <div className="row nowrap" style={{ marginTop: 6 }}><input type="text" value={fact} onChange={(e) => setFact(e.target.value)} placeholder={t('Örn. "Sosyal ortamlarda kısa egzersizleri tercih ediyorum"', 'e.g. "I prefer short exercises in social settings"')} /><Btn onClick={() => { if (fact.trim()) { update((st) => { st.aiFacts.push({ id: Math.random().toString(36).slice(2), text: fact.trim(), ts: Date.now() }); }); setFact(''); } }}>{t('Ekle', 'Add')}</Btn></div>
        </Card>
        <Card>
          <h3>{t('Silme', 'Deletion')}</h3>
          <div className="row">
            <Btn kind="danger" onClick={() => window.confirm(t('AI konuşma geçmişi ve AI gönderim günlüğü silinsin mi?', 'Delete AI conversation history and AI send log?')) && update((st) => { st.aiChats = []; st.aiLog = []; })}>{t('AI geçmişini sil', 'Delete AI history')}</Btn>
            <Btn kind="danger" onClick={() => window.confirm(t('Tüm simülasyon kayıtları silinsin mi?', 'Delete all simulation records?')) && update((st) => { st.sims = []; st.dialogues = []; })}>{t('Simülasyonları sil', 'Delete simulations')}</Btn>
            <Btn kind="danger" onClick={async () => { if (window.confirm(t('TÜM kişisel veriler bu cihazdan kalıcı olarak silinsin mi? Bu geri alınamaz.', 'Permanently delete ALL personal data from this device? This cannot be undone.'))) { await wipeAll(); toast(t('Tüm veriler silindi', 'All data deleted')); } }}><Trash2 />{t('Tüm kişisel verileri sil', 'Delete all personal data')}</Btn>
          </div>
          <p className="dim small">{t('Tek tek kayıtlar ilgili modülde silinebilir. Reklam, üçüncü taraf takip veya gizli veri toplama yoktur.', 'Individual records can be deleted in each module. No ads, third-party tracking or hidden data collection.')}</p>
        </Card>
      </div>
    </div>
  );
}

function Notif() {
  const s = useStore();
  const n = s.settings.notif;
  const items: [keyof typeof n, string, string, string, string][] = [['morning', 'Sabah check-in', 'Morning check-in', 'Bugün kısa bir check-in için bir dakikan var mı?', 'Got a minute for a quick check-in?'], ['training', 'Günlük antrenman', 'Daily training', 'Bugün cesaretini çalıştırmak için beş dakikan var mı?', 'Got five minutes to practise courage today?'], ['mission', 'Gerçek hayat görevi', 'Real-world mission', 'Bugünkü küçük adım seni bekliyor — istersen.', 'Today\'s small step is waiting — if you like.'], ['evening', 'Akşam değerlendirmesi', 'Evening reflection', 'Günü kısa bir notla kapatmak ister misin?', 'Close the day with a short note?'], ['weekly', 'Haftalık değerlendirme', 'Weekly review', 'Haftaya nazik bir bakış için hazır mısın?', 'Ready for a gentle look back at the week?']];
  const apply = async () => {
    const ok = await notifyPermission();
    if (!ok) { toast(t('Bildirim izni verilmedi', 'Notification permission denied')); return; }
    const list = items.filter(([k]) => n[k]).map(([k, a, b, c, d], i) => ({ id: 100 + i, time: n[k] as string, title: 'INVICTUS', body: n.hideContent ? t('Sana bir hatırlatma var.', 'You have a reminder.') : t(c, d) }));
    await scheduleDaily(list);
    toast(t(`${list.length} hatırlatma ayarlandı`, `${list.length} reminders set`));
  };
  return (
    <Card>
      <p className="muted small">{t('Bildirimler isteğe bağlı, sakin ve kısadır. "Serini kaybetmek üzeresin" gibi baskı cümleleri kullanılmaz.', 'Notifications are optional, calm and short. No pressure lines like "you\'re about to lose your streak".')}</p>
      {items.map(([k, a, b, c, d]) => <div key={k} className="row between" style={{ margin: '6px 0' }}><span>{t(a, b)} <span className="dim small">“{t(c, d)}”</span></span><input type="time" style={{ width: 130 }} value={(n[k] as string) || ''} onChange={(e) => update((st) => { (st.settings.notif as any)[k] = e.target.value || null; })} /></div>)}
      <label className="row"><input type="checkbox" checked={n.hideContent} onChange={(e) => update((st) => { st.settings.notif.hideContent = e.target.checked; })} /> {t('Kilit ekranında hassas içeriği gizle', 'Hide sensitive content on the lock screen')}</label>
      <Btn kind="pri" style={{ marginTop: 10 }} onClick={apply}>{t('Hatırlatmaları uygula', 'Apply reminders')}</Btn>
      <p className="dim small" style={{ marginTop: 8 }}>{platformName() === 'android' ? t('Android yerel bildirimleri kullanılır.', 'Android local notifications are used.') : t('Windows\'ta hatırlatmalar uygulama açıkken (simge durumunda dahil) gösterilir.', 'On Windows, reminders show while the app is running (including minimised).')}</p>
    </Card>
  );
}

function About() {
  const counts: [string, string, number, number][] = [
    ['Mini oyun', 'Mini-games', GAMES.length, 15], ['Özgün alıştırma (oyun içi)', 'Original exercises (in games)', contentCount(), 300], ['Gerçek hayat görevi', 'Real-world missions', MISSIONS.length, 100],
    ['Psikoloji dersi', 'Psychology lessons', LESSONS.length, 60], ['Kavram', 'Concepts', CONCEPTS.length, 200], ['Sosyal ortam', 'Social settings', ENVS.length, 20],
    ['NPC kişiliği', 'NPC personalities', PERSONAS.length, 13], ['Dallanan yaklaşma senaryosu', 'Branching approach scenarios', APPROACH_SCENARIOS.length, 50], ['Dinleme hikâyesi', 'Listening stories', LISTENING_STORIES.length, 10],
    ['Sesli sakinleşme metni', 'Audio calm scripts', CALM_STEPS.length, 30], ['Doğrulanmış kaynak', 'Verified references', REFS.filter((r) => r.checkedAt).length, 20],
  ];
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <h3>INVICTUS {__APP_VERSION__}</h3>
        <p className="muted">{t('Psikolojik antrenman ve insani bağlantı laboratuvarı. Platform: ', 'Psychological training & human connection lab. Platform: ')}{platformName()}</p>
        <Note kind="violet">{t('INVICTUS bir destek ve beceri geliştirme aracıdır. Teşhis koymaz, ilaç önermez, iyileşme garantisi vermez ve profesyonel psikolojik desteğin yerini almaz. Acil durumda Türkiye\'de 112.', 'INVICTUS is a support and skills tool. It doesn\'t diagnose, recommend medication, guarantee recovery or replace professional support. In an emergency in Türkiye, 112.')}</Note>
        <p className="small" style={{ marginTop: 10 }}><strong>{t('Felsefe:', 'Philosophy:')}</strong> {t('Amaç korkuyu yok etmek değil; onun varlığında özgürce hareket edebilmek.', 'The goal is not to eliminate fear. The goal is to become free to act in its presence.')}</p>
      </Card>
      <Card>
        <h3>{t('İçerik kütüphanesi (dürüst sayım)', 'Content library (honest count)')}</h3>
        <table className="t"><thead><tr><th /><th>{t('Mevcut', 'Now')}</th><th>{t('Hedef', 'Target')}</th></tr></thead><tbody>{counts.map(([a, b, n, target]) => <tr key={a}><td>{t(a, b)}</td><td>{n}</td><td className="dim">{target}</td></tr>)}</tbody></table>
        <p className="dim small">{t('Hedeflere ulaşılmamış kütüphaneler tamamlanmış gibi sunulmaz; içerik sonraki sürümlerde kalite korunarak genişletilir.', 'Libraries below target are not presented as complete; content will grow in later versions without sacrificing quality.')}</p>
      </Card>
    </div>
  );
}

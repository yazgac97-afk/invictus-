import { useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { S, update, useStore, DEFAULT_LADDER, type DayMode } from '../core/store';
import { t } from '../core/i18n';
import { go } from '../core/router';
import { GOALS, type Goal } from '../core/modules';
import { Btn, Chip, Note, cx } from './kit';
import { LangToggle } from './nav';

const finish = (to: string) => { update((s) => { s.settings.onboarded = true; }); go(to); };

/** First run: language → what this is → focus & daily time → look → start. Every step can be skipped. */
export function Onboarding() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const set = (f: (st: typeof s) => void) => update(f);
  const steps = 5;
  const focus = new Set(s.settings.focus);
  const next = () => setStep(step + 1);

  return (
    <div className="onb" role="dialog" aria-modal="true" aria-label="INVICTUS">
      <div className="onb-card">
        <div className="row between" style={{ marginBottom: 14 }}>
          <div className="row" style={{ gap: 8 }}><img src="./icon.svg" alt="" width={28} /><strong style={{ letterSpacing: '.14em' }}>INVICTUS</strong></div>
          <div className="row" style={{ gap: 4 }}>{Array.from({ length: steps }, (_, i) => <span key={i} className={cx('dot', i === step && 'on', i < step && 'done')} />)}</div>
        </div>

        {step === 0 && <div className="col">
          <h1 style={{ marginBottom: 0 }}>Dil seçin · Choose your language</h1>
          <p className="muted">{t('Dili istediğin an üst çubuktaki TR | EN düğmesiyle değiştirebilirsin.', 'You can switch any time with the TR | EN button in the top bar.')}</p>
          <div className="langpick">
            {(['tr', 'en'] as const).map((l) => (
              <button key={l} className={cx('card click', s.settings.lang === l && 'sel')} onClick={() => { update((st) => { st.settings.lang = l; if (!S().exposures.length) st.exposureTasks = st.exposureTasks.map((x) => { const i = Number(x.id.replace('ladder-', '')) - 1; const d = DEFAULT_LADDER[i]; return x.id.startsWith('ladder-') && d ? { ...x, title: l === 'tr' ? d[0] : d[1] } : x; }); }); next(); }}>
                <span className="big">{l === 'tr' ? 'Türkçe' : 'English'}</span>
                <span className="dim">{l === 'tr' ? 'Arayüz, içerik ve AI yanıtları Türkçe' : 'Interface, content and AI replies in English'}</span>
              </button>
            ))}
          </div>
        </div>}

        {step === 1 && <div className="col">
          <h1 style={{ marginBottom: 0 }}>{t('Korkunun varlığında özgürce hareket etmek', 'Free to act in the presence of fear')}</h1>
          <p className="muted">{t('INVICTUS sosyal güven ve öz şefkat için günlük bir antrenman alanı: kısa egzersizler, güvenli simülasyonlar, gerçek hayat görevleri ve dürüst analizler.', 'INVICTUS is a daily training space for social confidence and self-compassion: short exercises, safe simulations, real-life missions and honest analytics.')}</p>
          <ul className="checks">
            <li><Check size={16} />{t('Veriler yalnızca bu cihazda; istersen PIN ile şifrelenir.', 'Data stays on this device; optionally PIN-encrypted.')}</li>
            <li><Check size={16} />{t('AI isteğe bağlı; neyin gönderileceğine sen karar verirsin.', 'AI is optional; you decide what is shared.')}</li>
            <li><Check size={16} />{t('Seri (streak) baskısı, ceza ya da utandırma yok.', 'No streak pressure, penalties or shaming.')}</li>
          </ul>
          <Note kind="violet"><ShieldCheck size={15} style={{ verticalAlign: -3 }} /> {t('INVICTUS teşhis koymaz ve tedavinin yerini tutmaz. Kendine zarar verme düşüncen varsa hemen 112\'yi ara.', 'INVICTUS doesn\'t diagnose and isn\'t a substitute for treatment. If you have thoughts of harming yourself, call 112 (or your local emergency number) now.')}</Note>
          <div className="row"><Btn kind="pri" onClick={next}>{t('Devam', 'Continue')}<ArrowRight /></Btn></div>
        </div>}

        {step === 2 && <div className="col">
          <h2 style={{ marginBottom: 0 }}>{t('Neye odaklanmak istersin?', 'What would you like to focus on?')}</h2>
          <p className="muted small">{t('Birden fazla seçebilirsin. Bugün ekranı ve antrenman merkezi buna göre öneri sunar; sonra değiştirebilirsin.', 'Pick any number. Today and the training hub will suggest accordingly; you can change it later.')}</p>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))' }}>
            {GOALS.map(([g, tr, en, dtr, den]) => (
              <button key={g} className={cx('card click tight goalpick', focus.has(g) && 'sel')} aria-pressed={focus.has(g)} onClick={() => set((st) => { const f = new Set(st.settings.focus); f.has(g) ? f.delete(g) : f.add(g); st.settings.focus = [...f] as Goal[]; })}>
                <strong>{t(tr, en)}</strong><span className="dim small">{t(dtr, den)}</span>
              </button>
            ))}
          </div>
          <h3 style={{ marginTop: 10, marginBottom: 0 }}>{t('Günde ne kadar zaman ayırmak istersin?', 'How much time per day?')}</h3>
          <div className="row">
            {([['quick', '5 dk', '5 min'], ['standard', '20 dk', '20 min'], ['deep', '45 dk', '45 min']] as [DayMode, string, string][]).map(([m, tr, en]) => <Chip key={m} on={s.settings.dayMode === m} onClick={() => set((st) => { st.settings.dayMode = m; })}>{t(tr, en)}</Chip>)}
          </div>
          <div className="row"><Btn kind="pri" onClick={next}>{t('Devam', 'Continue')}<ArrowRight /></Btn></div>
        </div>}

        {step === 3 && <div className="col">
          <h2 style={{ marginBottom: 0 }}>{t('Görünüm', 'Look & feel')}</h2>
          <div className="row">
            {([['midnight', 'Gece', 'Midnight'], ['graphite', 'Grafit', 'Graphite'], ['warm', 'Sıcak', 'Warm'], ['light', 'Açık', 'Light'], ['contrast', 'Yüksek kontrast', 'High contrast']] as const).map(([id, tr, en]) => (
              <button key={id} className={cx('swatch', s.settings.theme === id && 'on')} data-sw={id} onClick={() => set((st) => { st.settings.theme = id; })}><span />{t(tr, en)}</button>
            ))}
          </div>
          <h3 style={{ marginTop: 8, marginBottom: 0 }}>{t('Yazı boyutu', 'Text size')}</h3>
          <div className="row">{[[14, 'A−'], [15, 'A'], [17, 'A+'], [19, 'A++']].map(([v, l]) => <Chip key={v} on={s.settings.fontSize === v} onClick={() => set((st) => { st.settings.fontSize = v as number; })}>{l}</Chip>)}</div>
          <div className="row"><Btn kind="pri" onClick={next}>{t('Devam', 'Continue')}<ArrowRight /></Btn></div>
        </div>}

        {step === 4 && <div className="col">
          <h2 style={{ marginBottom: 0 }}>{t('Nasıl başlamak istersin?', 'How would you like to start?')}</h2>
          <button className="card click startopt" onClick={() => finish('/day-zero')}><strong>{t('Gün Sıfır · 20 dakika (önerilen)', 'Day Zero · 20 minutes (recommended)')}</strong><span className="dim small">{t('Kendi korku döngünü gör, bir simülasyon yap, küçük bir gerçek adım seç.', 'See your fear loop, do one simulation, choose one small real step.')}</span></button>
          <button className="card click startopt" onClick={() => finish('/checkin')}><strong>{t('1 dakikalık check-in', '1-minute check-in')}</strong><span className="dim small">{t('Sadece şu anki halini kaydet; plan buna göre ayarlanır.', 'Just log how you are now; the plan adapts.')}</span></button>
          <button className="card click startopt" onClick={() => finish('/')}><strong>{t('Doğrudan Bugün ekranına git', 'Go straight to Today')}</strong><span className="dim small">{t('Gün Sıfır her zaman Bugün ekranından açılabilir.', 'Day Zero stays available from Today.')}</span></button>
        </div>}

        <div className="row between" style={{ marginTop: 18 }}>
          {step > 0 ? <Btn kind="ghost" size="sm" onClick={() => setStep(step - 1)}>{t('Geri', 'Back')}</Btn> : <LangToggle />}
          <Btn kind="ghost" size="sm" onClick={() => finish(location.hash.replace('#', '') || '/')}>{t('Atla', 'Skip')}</Btn>
        </div>
      </div>
    </div>
  );
}

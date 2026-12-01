import { useState } from 'react';
import { Clock, Search, Star } from 'lucide-react';
import { useStore } from '../core/store';
import { t, ago } from '../core/i18n';
import { go } from '../core/router';
import { GOALS, MODULES, moduleByPath, moduleUsage, type Goal, type ModuleDef } from '../core/modules';
import { Chip, Empty } from '../ui/kit';
import { PinButton } from '../ui/nav';

const trainable = MODULES.filter((m) => m.goal);

export default function Train() {
  const s = useStore();
  const [q, setQ] = useState('');
  const [goal, setGoal] = useState<Goal | 'all' | 'pinned'>('all');
  const ql = q.trim().toLocaleLowerCase();
  const match = (m: ModuleDef) => !ql || [...m.label, ...m.explain, ...(m.method || [])].join(' ').toLocaleLowerCase().includes(ql);
  const list = trainable.filter((m) => match(m) && (goal === 'all' || (goal === 'pinned' ? s.settings.pinned.includes(m.path) : m.goal === goal)));
  const recent = s.settings.recent.map(moduleByPath).filter((m): m is ModuleDef => !!m && !!m.goal).slice(0, 4);
  const groups = GOALS.filter(([g]) => list.some((m) => m.goal === g));

  return (
    <div className="wrap">
      <h1>{t('Antrenman merkezi', 'Training hub')}</h1>
      <p className="muted">{t('Her egzersiz gönüllüdür ve kısa tutulabilir. Hedefine göre seç, sık kullandıklarını yıldızla sabitle.', 'Every exercise is voluntary and can be kept short. Choose by goal; star the ones you use often to pin them.')}</p>

      {recent.length > 0 && !ql && goal === 'all' && (
        <div className="row" style={{ marginBottom: 14 }}>
          <span className="dim small"><Clock size={14} style={{ verticalAlign: -2 }} /> {t('Son kullanılanlar', 'Recently used')}:</span>
          {recent.map((m) => <Chip key={m.path} onClick={() => go('/' + m.path)}>{t(...m.label)}</Chip>)}
        </div>
      )}

      <div className="row" style={{ marginBottom: 10 }}>
        <div className="searchbox grow" style={{ maxWidth: 420 }}><Search size={16} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Egzersiz ara…', 'Search exercises…')} aria-label={t('Egzersiz ara', 'Search exercises')} /></div>
      </div>
      <div className="row" style={{ marginBottom: 18 }}>
        <Chip on={goal === 'all'} onClick={() => setGoal('all')}>{t('Tümü', 'All')} · {trainable.length}</Chip>
        <Chip on={goal === 'pinned'} onClick={() => setGoal('pinned')}><Star size={13} />{t('Sabitlenenler', 'Pinned')}</Chip>
        {GOALS.map(([g, tr, en]) => <Chip key={g} on={goal === g} onClick={() => setGoal(g)}>{t(tr, en)}</Chip>)}
      </div>

      {!list.length && <Empty>{goal === 'pinned' ? t('Henüz sabitlenmiş egzersiz yok. Bir kartın yıldızına dokun.', 'No pinned exercises yet. Tap the star on a card.') : t('Eşleşen egzersiz yok.', 'No matching exercises.')}</Empty>}

      {groups.map(([g, tr, en, dtr, den]) => (
        <section key={g} className="hubsec" data-goal={g}>
          <div className="hubhead"><h2>{t(tr, en)}</h2><span className="dim small">{t(dtr, den)}</span></div>
          <div className="grid">
            {list.filter((m) => m.goal === g).map((m) => {
              const I = m.icon; const u = moduleUsage(m, s as any);
              return (
                <div key={m.path} className="card click modcard" role="button" tabIndex={0} onClick={() => go('/' + m.path)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && go('/' + m.path)}>
                  <div className="row nowrap top" style={{ gap: 12 }}>
                    <span className="modicon"><I size={20} /></span>
                    <div className="grow"><h3 style={{ margin: 0 }}>{t(...m.label)}</h3><p className="small muted" style={{ margin: '4px 0 0' }}>{t(...m.explain)}</p></div>
                    <PinButton path={m.path} />
                  </div>
                  <div className="row small dim" style={{ marginTop: 10, gap: 8 }}>
                    {m.minutes && <span>≈ {m.minutes} {t('dk', 'min')}</span>}
                    {m.method && <span className="badge">{t(...m.method)}</span>}
                    <span className="grow" />
                    {m.logs && <span>{u.n ? `${u.n} ${t('kayıt', 'logs')}${u.last ? ' · ' + ago(u.last) : ''}` : t('Henüz denenmedi', 'Not tried yet')}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <p className="dim small" style={{ marginTop: 18 }}>{t('Süreler yaklaşık bir rehberdir. Yöntem etiketleri egzersizin dayandığı yaklaşımı gösterir; bireysel sonuç vaadi değildir.', 'Durations are a rough guide. Method labels name the approach an exercise draws on; they are not a promise of individual results.')}</p>
    </div>
  );
}

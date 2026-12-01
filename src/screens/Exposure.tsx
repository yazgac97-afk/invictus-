import { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus, Play } from 'lucide-react';
import { S, update, uid, useStore, setLast, type ExposureSession, type ExposureTask } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { suggestExposure, taskStats, type Reason } from '../engines/adaptive';
import { latestCheckin } from '../engines/planner';
import { Btn, Card, Chip, Note, Slider, DraftArea, crisisCheck, toast } from '../ui/kit';

const REASON: Record<Reason, [string, string]> = {
  start: ['Merdivenin en alt basamağından başlıyoruz.', 'Starting at the bottom of your ladder.'],
  'low-energy': ['Bugün enerjin/ruh halin düşük; daha önce yaptığın veya daha küçük bir adım öneriliyor.', 'Energy/mood is low today; suggesting something you\'ve done before or a smaller step.'],
  'avoided-twice': ['Son iki planlanan görev atlandı; bir basamak geri ve daha küçük bir versiyon öneriliyor. Bu bir başarısızlık değil.', 'The last two planned tasks were skipped; suggesting one step back, in a smaller version. Not a failure.'],
  overloaded: ['Son görevde kaygı çok yüksekti. Görevi küçültmek veya ara vermek iyi seçenekler.', 'Anxiety was very high last time. Shrinking the task or taking a break are good options.'],
  'expectation-violated': ['Son denemede beklediğin kaygı gerçekleşenden belirgin biçimde yüksekti — bu, öğrenmeyi güçlendiren bir beklenti ihlali.', 'Last time your expected anxiety was clearly higher than what happened — an expectancy violation that strengthens learning.'],
  consolidate: ['Bu görevi bir kez yaptın; pekiştirmek için farklı bir ortamda tekrar öneriliyor (çoklu bağlam).', 'You\'ve done this once; repeating it in a different context is suggested to consolidate (multiple contexts).'],
  'vary-context': ['Merdivenin sonundasın; çeşitlilik için farklı kişiler ve ortamlarla tekrar.', 'You\'re at the top; repeat with different people and places for variability.'],
  'next-step': ['Önceki adımları yaptın; sıradaki basamak bu.', 'You\'ve done the earlier steps; this is next.'],
  repeat: ['Bu basamakla devam.', 'Continue with this step.'],
};

export default function Exposure() {
  const s = useStore();
  const [newTitle, setNewTitle] = useState('');
  const [newExp, setNewExp] = useState<number | null>(50);
  const [active, setActive] = useState<ExposureSession | null>(null);
  const [willing, setWilling] = useState<number | null>(60);
  const ci = latestCheckin(s);
  const sug = suggestExposure(s.exposureTasks, s.exposures, { energy: ci?.values.energy, mood: ci?.values.mood, willingness: willing ?? undefined });
  const ladder = [...s.exposureTasks].filter((x) => !x.archived).sort((a, b) => a.order - b.order);
  const reorder = (id: string, dir: -1 | 1) => update((st) => {
    const l = [...st.exposureTasks].filter((x) => !x.archived).sort((a, b) => a.order - b.order);
    const i = l.findIndex((x) => x.id === id), j = i + dir;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    l.forEach((x, k) => (x.order = k));
  });
  const plan = (task: ExposureTask) => {
    setActive({ id: uid(), ts: Date.now(), taskId: task.id, title: task.title, expected: task.expected, willingness: willing ?? undefined, status: 'planned', energy: ci?.values.energy, mood: ci?.values.mood });
    setLast('/exposure', t('Maruz kalma: ', 'Exposure: ') + task.title);
  };
  return (
    <div className="wrap">
      <h1>{t('Uyarlanabilir maruz kalma motoru', 'Adaptive exposure engine')}</h1>
      <p className="muted">{t('Amaç kaygıyı sıfırlamak değil, davranışsal özgürlüğü artırmak. Kaygılı olmana rağmen görevi tamamladıysan bu bir başarıdır. Tüm egzersizler gönüllüdür.', 'The aim isn\'t zero anxiety but more behavioural freedom. Completing a task while anxious is success. Every exercise is voluntary.')}</p>
      <div className="grid two" style={{ alignItems: 'start' }}>
        <div className="col">
          {sug && !active && (
            <Card style={{ borderColor: 'var(--acc)' }}>
              <span className="dim small">{t('Bugünün önerisi', 'Today\'s suggestion')}</span>
              <h3>{sug.task.title} {sug.variant === 'smaller' && <span className="badge">{t('küçük versiyon', 'smaller version')}</span>}{sug.variant === 'new-context' && <span className="badge">{t('yeni ortamda', 'new context')}</span>}</h3>
              {sug.reasons.map((r) => <p key={r} className="small muted">• {t(...REASON[r])}</p>)}
              <Slider label={t('Şu an bu adıma ne kadar isteklisin?', 'How willing are you to try this now?')} value={willing} onChange={setWilling} />
              <div className="row"><Btn kind="pri" onClick={() => plan(sug.task)}><Play />{t('Planla', 'Plan it')}</Btn>
                <Btn onClick={() => toast(t('Küçültme fikri: süreyi kısalt, daha tanıdık bir kişi seç ya da sadece göz teması/selam ile sınırla.', 'Shrink ideas: shorten it, pick a more familiar person, or limit to eye contact/hello.'))}>{t('Görevi küçült', 'Shrink task')}</Btn>
                <Btn kind="ghost" onClick={() => go('/happiness')}>{t('Ara ver', 'Take a break')}</Btn>
              </div>
              {sug.offerSupport && <Note kind="violet">{t('Son denemeler çok zorladıysa bu, bir sağlık profesyoneliyle birlikte çalışmak için iyi bir işaret olabilir. Sosyal kaygıya özel BDT, NICE tarafından önerilen bir yaklaşımdır.', 'If recent attempts were very hard, that may be a good signal to work with a health professional. Social-anxiety-specific CBT is an approach recommended by NICE.')}</Note>}
            </Card>
          )}
          {active && <SessionForm sess={active} onDone={() => setActive(null)} />}
          <Card>
            <h3>{t('Korku merdivenim', 'My fear hierarchy')}</h3>
            <p className="dim small">{t('Sıralama sabit bir zorluk derecesi değil; kendi deneyimine göre değiştir. Her göreve 0–100 beklenen kaygı ver.', 'The order is not a fixed difficulty scale; change it to fit your experience. Give each task an expected anxiety 0–100.')}</p>
            <table className="t"><thead><tr><th>#</th><th>{t('Görev', 'Task')}</th><th>{t('Beklenen', 'Expected')}</th><th>{t('Yapıldı', 'Done')}</th><th /></tr></thead><tbody>
              {ladder.map((x, i) => { const st = taskStats(x.id, s.exposures); return (
                <tr key={x.id}>
                  <td>{i + 1}</td>
                  <td><input type="text" value={x.title} onChange={(e) => update((st2) => { const r = st2.exposureTasks.find((y) => y.id === x.id); if (r) r.title = e.target.value; })} /></td>
                  <td style={{ width: 80 }}><input type="number" min={0} max={100} value={x.expected} onChange={(e) => update((st2) => { const r = st2.exposureTasks.find((y) => y.id === x.id); if (r) r.expected = Math.max(0, Math.min(100, Number(e.target.value))); })} /></td>
                  <td>{st.done}</td>
                  <td className="row nowrap" style={{ gap: 0 }}><button className="iconbtn" onClick={() => reorder(x.id, -1)}><ArrowUp size={14} /></button><button className="iconbtn" onClick={() => reorder(x.id, 1)}><ArrowDown size={14} /></button><button className="iconbtn" onClick={() => plan(x)} title={t('Planla', 'Plan')}><Play size={14} /></button><button className="iconbtn" onClick={() => update((st2) => { const r = st2.exposureTasks.find((y) => y.id === x.id); if (r) r.archived = true; })}><Trash2 size={14} /></button></td>
                </tr>); })}
            </tbody></table>
            <div className="row nowrap" style={{ marginTop: 8 }}><input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder={t('Yeni görev…', 'New task…')} /><input type="number" style={{ width: 80 }} value={newExp ?? 50} onChange={(e) => setNewExp(Number(e.target.value))} /><Btn onClick={() => { if (!newTitle.trim()) return; update((st) => { st.exposureTasks.push({ id: uid(), title: newTitle.trim(), expected: newExp ?? 50, order: ladder.length, custom: true }); }); setNewTitle(''); }}><Plus /></Btn></div>
          </Card>
        </div>
        <div className="col">
          <Card>
            <h3>{t('Geçmiş oturumlar', 'Past sessions')}</h3>
            {s.exposures.length === 0 ? <p className="muted">{t('Henüz oturum yok.', 'No sessions yet.')}</p> : (
              <table className="t"><thead><tr><th>{t('Tarih', 'Date')}</th><th>{t('Görev', 'Task')}</th><th>{t('Beklenen→Gerçek', 'Expected→Actual')}</th><th>{t('Durum', 'Status')}</th></tr></thead><tbody>
                {[...s.exposures].reverse().slice(0, 20).map((e) => <tr key={e.id}><td>{fmtDate(e.ts)}</td><td>{e.title}</td><td>{e.expected}→{e.actual ?? '—'}</td><td>{e.status === 'done' ? (e.actedDespite || (e.actual ?? 0) >= 50 ? t('✓ kaygıya rağmen', '✓ despite anxiety') : '✓') : e.status === 'partial' ? t('kısmen ✓', 'partly ✓') : e.status === 'skipped' ? t('atlandı', 'skipped') : e.status}</td></tr>)}
              </tbody></table>
            )}
          </Card>
          <Card><h3>{t('Nasıl çalışıyor?', 'How it works')}</h3><p className="small muted">{t('Öneriler; tamamlama geçmişin, istekliliğin, beklenen ve yaşanan kaygı farkı, kaçınmalar, tekrar sayısı, bugünkü enerji ve ruh halin kullanılarak üretilir. Ketleyici öğrenme yaklaşımından (Craske ve ark., 2014) beklenti ihlali ve çeşitlilik ilkeleri alınmıştır. Gerçek travmatik deneyimlerin kontrolsüz biçimde yeniden yaşanması veya tehlikeli durumlar asla önerilmez.', 'Suggestions use your completion history, willingness, expected vs actual anxiety, avoidance, repetitions, and today\'s energy and mood. Expectancy violation and variability are taken from the inhibitory learning approach (Craske et al., 2014). Dangerous situations or uncontrolled re-living of real trauma are never suggested.')}</p></Card>
        </div>
      </div>
    </div>
  );
}

function SessionForm({ sess, onDone }: { sess: ExposureSession; onDone: () => void }) {
  const [x, setX] = useState<ExposureSession>(sess);
  const [stage, setStage] = useState<'before' | 'after'>('before');
  const save = (status: ExposureSession['status']) => {
    if (crisisCheck((x.prediction || '') + (x.happened || '') + (x.learned || ''))) return;
    update((s) => { s.exposures.push({ ...x, status, ts: Date.now(), actedDespite: status !== 'skipped' && (x.actual ?? 0) >= 30 }); });
    toast(status === 'skipped' ? t('Kaydedildi. Kaçınmayı fark etmek de bir bilgi.', 'Saved. Noticing avoidance is information too.') : t('Kaydedildi. Hareket ettin — kaygı seviyesi ne olursa olsun bu sayılır.', 'Saved. You acted — that counts whatever the anxiety level.'));
    onDone();
  };
  return (
    <Card style={{ borderColor: 'var(--teal)' }}>
      <h3>{x.title}</h3>
      {stage === 'before' ? <>
        <Slider label={t('Beklenen kaygı', 'Expected anxiety')} value={x.expected} onChange={(v) => setX({ ...x, expected: v ?? 50 })} skippable={false} />
        <label className="lbl">{t('Ne olacağını tahmin ediyorsun?', 'What do you predict will happen?')}</label>
        <DraftArea value={x.prediction || ''} onChange={(v) => setX({ ...x, prediction: v })} rows={2} />
        <Slider label={t('Bu tahminin olasılığı (%)', 'Probability of that prediction (%)')} value={x.probability ?? null} onChange={(v) => setX({ ...x, probability: v ?? undefined })} />
        <Slider label={t('Olursa başa çıkabilme güvenin', 'Confidence you could cope')} value={x.copeConfidence ?? null} onChange={(v) => setX({ ...x, copeConfidence: v ?? undefined })} />
        <label className="lbl">{t('Bırakmayı deneyeceğin bir güvenlik davranışı (isteğe bağlı)', 'A safety behaviour you\'ll try dropping (optional)')}</label>
        <input type="text" value={x.safetyBehaviors || ''} onChange={(e) => setX({ ...x, safetyBehaviors: e.target.value })} placeholder={t('Örn. telefona bakmak', 'e.g. looking at my phone')} />
        <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => setStage('after')}>{t('Yaptım → değerlendir', 'Did it → reflect')}</Btn><Btn onClick={() => save('skipped')}>{t('Bugün yapmadım', 'Didn\'t do it today')}</Btn><Btn kind="ghost" onClick={onDone}>{t('Vazgeç', 'Cancel')}</Btn></div>
      </> : <>
        <Slider label={t('Yaşadığın en yüksek kaygı', 'Peak anxiety you felt')} value={x.actual ?? null} onChange={(v) => setX({ ...x, actual: v ?? undefined })} />
        <label className="lbl">{t('Gerçekte ne oldu?', 'What actually happened?')}</label>
        <DraftArea value={x.happened || ''} onChange={(v) => setX({ ...x, happened: v })} rows={2} />
        <label className="lbl">{t('Ne öğrendin?', 'What did you learn?')}</label>
        <DraftArea value={x.learned || ''} onChange={(v) => setX({ ...x, learned: v })} rows={2} />
        {x.actual != null && x.actual >= 85 && <Note kind="violet">{t('Bu çok zorlayıcıydı. Bir sonraki sefer görevi küçültmeyi, ara vermeyi veya daha önceki bir göreve dönmeyi düşünebilirsin.', 'That was very intense. Next time consider shrinking the task, taking a break, or going back a step.')}</Note>}
        <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => save('done')}>{t('Tamamlandı', 'Completed')}</Btn><Btn onClick={() => save('partial')}>{t('Kısmen', 'Partly')}</Btn></div>
      </>}
    </Card>
  );
}

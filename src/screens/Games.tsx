import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { S, update, uid, useStore, setLast } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go, parts, useRoute } from '../core/router';
import { GAMES, SWITCH_BANK, gameById, contentCount, type Game, type MCItem, type OpenItem } from '../content/games';
import { brier } from '../engines/calibration';
import { dayKey, hash, rng, shuffle } from '../engines/rng';
import { Btn, Card, Chip, Note, Slider, SpeakBtn, Progress } from '../ui/kit';

export default function Games() {
  const s = useStore();
  const { seg } = parts(useRoute());
  const g = seg[1] ? gameById(seg[1]) : null;
  if (g) return <Player game={g} />;
  return (
    <div className="wrap">
      <h1>{t('Psikolojik Antrenman Salonu', 'Psychological Training Gym')}</h1>
      <p className="muted">{t('15 mini oyun. Yanlış cevaplar için ceza, puan kaybı veya utandırma yok; her cevaptan sonra açıklama otomatik açılır.', '15 mini-games. No penalties, point loss or shaming for wrong answers; an explanation opens after every answer.')} <span className="dim">({contentCount()} {t('özgün alıştırma; hedef 300+', 'original items; target 300+')})</span></p>
      <div className="grid">
        {GAMES.map((x) => { const plays = s.games.filter((r) => r.game === x.id); return (
          <Card key={x.id} onClick={() => go('/games/' + x.id)}>
            <div className="row between"><span className="badge">#{x.n}</span><span className="dim small">{plays.length ? t(`${plays.length} oturum`, `${plays.length} sessions`) : t('yeni', 'new')}</span></div>
            <h3 style={{ marginTop: 6 }}>{tx(x.title)}</h3><p className="muted small">{tx(x.goal)}</p>
          </Card>); })}
      </div>
    </div>
  );
}

function Player({ game }: { game: Game }) {
  const s = useStore();
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [run, setRun] = useState(0);
  const history = s.games.filter((r) => r.game === game.id);
  useEffect(() => { setLast('/games/' + game.id, tx(game.title)); }, [game.id]);
  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <button className="btn ghost sm" onClick={() => go('/games')}>← {t('Oyunlar', 'Games')}</button>
      <div className="row between top" style={{ marginTop: 6 }}><div><h1>{tx(game.title)}</h1><p className="muted">{tx(game.goal)}</p></div><SpeakBtn text={tx(game.instructions)} label={t('Yönergeyi sesli oku', 'Read instructions aloud')} /></div>
      <Note>{tx(game.instructions)}</Note>
      <div className="row" style={{ margin: '12px 0' }}>{([1, 2, 3] as const).map((l) => <Chip key={l} on={level === l} onClick={() => { setLevel(l); setRun(run + 1); }}>{t('Seviye', 'Level')} {l}</Chip>)}<Btn size="sm" kind="ghost" onClick={() => setRun(run + 1)}><RotateCcw />{t('Yeniden', 'Replay')}</Btn></div>
      {game.kind === 'mc' && <MCRound key={run + '-' + level} game={game} level={level} />}
      {game.kind === 'open' && <OpenRound key={run + '-' + level} game={game} level={level} />}
      {game.kind === 'silence' && <SilenceRound key={run + '-' + level} game={game} level={level} />}
      {game.kind === 'switch' && <SwitchRound key={run + '-' + level} game={game} level={level} />}
      {game.kind === 'calibration' && <CalibrationRound key={run + '-' + level} game={game} level={level} />}
      <details style={{ marginTop: 14 }}><summary>{t('Bilimsel mekanizma', 'Scientific mechanism')}</summary><p>{tx(game.mechanism)}</p></details>
      {history.length > 0 && <Card className="flat" style={{ marginTop: 14 }}><h4>{t('İlerleme geçmişi', 'Progress history')}</h4>{history.slice(-8).reverse().map((h) => <div key={h.id} className="row between small"><span>{fmtDate(h.ts, true)} · {t('Seviye', 'Level')} {h.level}</span><span>{h.correct}/{h.total}</span></div>)}</Card>}
    </div>
  );
}

/** Daily personalised order: items missed before come first, then a day-seeded shuffle. */
function useItems<T extends { id: string; level: number }>(game: Game, level: number, n = 8): T[] {
  return useMemo(() => {
    const all = game.items as unknown as T[];
    let pool = all.filter((i) => i.level === level);
    if (pool.length < 4) pool = all.filter((i) => i.level <= level);
    if (pool.length < 4) pool = all;
    const missed = new Set(S().games.filter((g) => g.game === game.id).flatMap((g) => g.items.filter((i) => !i.ok).map((i) => i.id)));
    const r = rng(hash(dayKey() + game.id + level + Math.random()));
    const sh = shuffle(pool, r);
    return [...sh.filter((i) => missed.has(i.id)), ...sh.filter((i) => !missed.has(i.id))].slice(0, n);
  }, [game.id, level]);
}
const saveResult = (game: string, level: number, items: { id: string; ok: boolean }[]) => update((s) => { s.games.push({ id: uid(), ts: Date.now(), game, level, correct: items.filter((i) => i.ok).length, total: items.length, items }); });

function MCRound({ game, level }: { game: Game; level: number }) {
  const items = useItems<MCItem>(game, level);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [res, setRes] = useState<{ id: string; ok: boolean }[]>([]);
  const it = items[i];
  if (!it) return <Summary res={res} />;
  const answer = (k: number) => { if (pick != null) return; setPick(k); setRes([...res, { id: it.id, ok: k === it.correct }]); };
  const next = () => { if (i + 1 >= items.length) saveResult(game.id, level, res); setI(i + 1); setPick(null); };
  return (
    <Card>
      <div className="row between"><span className="dim small">{i + 1}/{items.length}</span><SpeakBtn text={tx(it.prompt)} /></div>
      <Progress v={(i / items.length) * 100} />
      <h3 style={{ marginTop: 12 }} className="selectable">{tx(it.prompt)}</h3>
      <div className="col" style={{ gap: 6 }}>{it.options.map((o, k) => <Btn key={k} onClick={() => answer(k)} kind={pick == null ? undefined : k === it.correct ? 'on' : k === pick ? 'danger' : undefined} style={{ justifyContent: 'flex-start', textAlign: 'left' }}>{tx(o)}</Btn>)}</div>
      {pick != null && <div style={{ marginTop: 12 }}><Note kind={pick === it.correct ? 'teal' : 'violet'}><strong>{pick === it.correct ? t('Evet.', 'Yes.') : t('Başka bir açıdan bakalım.', 'Let\'s look at it another way.')}</strong> <span className="selectable">{tx(it.explain)}</span></Note><Btn kind="pri" style={{ marginTop: 10 }} onClick={next}>{t('Sonraki', 'Next')}<ChevronRight /></Btn></div>}
    </Card>
  );
}

function OpenRound({ game, level }: { game: Game; level: number }) {
  const items = useItems<OpenItem>(game, level, 4);
  const [i, setI] = useState(0);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [res, setRes] = useState<{ id: string; ok: boolean }[]>([]);
  const it = items[i];
  if (!it) return <Summary res={res} open />;
  const lines = text.split('\n').filter((x) => x.trim().length > 3).length;
  const need = game.id === 'alt-explanations' ? 3 : 2;
  const openQ = game.id === 'social-curiosity' ? text.split('\n').filter((x) => /(\bne\b|nasıl|neden|niye|hangi|what|how|why|which)/i.test(x)).length : null;
  return (
    <Card>
      <span className="dim small">{i + 1}/{items.length}</span>
      <h3 className="selectable">{tx(it.prompt)}</h3>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Her satıra bir tane…', 'One per line…')} />
      <div className="dim small">{lines}/{need} {openQ != null && `· ${t('açık uçlu', 'open')}: ${openQ}`}</div>
      {!shown ? <Btn kind="pri" style={{ marginTop: 8 }} disabled={lines < 1} onClick={() => { setShown(true); setRes([...res, { id: it.id, ok: lines >= need }]); }}>{t('Örneklerle karşılaştır', 'Compare with examples')}</Btn> : <>
        <Note kind="teal"><ul style={{ margin: 0 }}>{it.examples.map((e, k) => <li key={k}>{tx(e)}</li>)}</ul><p style={{ marginBottom: 0 }}>{tx(it.explain)}</p></Note>
        <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { if (i + 1 >= items.length) saveResult(game.id, level, res); setI(i + 1); setText(''); setShown(false); }}>{t('Sonraki', 'Next')}<ChevronRight /></Btn>
      </>}
    </Card>
  );
}

function SilenceRound({ game, level }: { game: Game; level: number }) {
  const items = useItems<OpenItem>(game, level, 4);
  const target = [3, 5, 8][level - 1];
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'silent' | 'after'>('ready');
  const [el, setEl] = useState(0);
  const [urge, setUrge] = useState<number | null>(null);
  const [res, setRes] = useState<{ id: string; ok: boolean }[]>([]);
  const start = useRef(0);
  useEffect(() => { if (phase !== 'silent') return; const id = setInterval(() => setEl((performance.now() - start.current) / 1000), 100); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (phase === 'silent' && el >= target + 2) end(); }, [el]);
  const it = items[i];
  if (!it) return <Summary res={res} />;
  const end = () => { setPhase('after'); setRes((r) => [...r, { id: it.id, ok: el >= target }]); };
  return (
    <Card style={{ textAlign: 'center' }}>
      <span className="dim small">{i + 1}/{items.length} · {t('Hedef', 'Target')} {target} {t('sn', 's')}</span>
      <div className="msg npc" style={{ margin: '12px auto', maxWidth: 480 }}>{tx(it.prompt)}</div>
      {phase === 'ready' && <Btn kind="pri" onClick={() => { start.current = performance.now(); setEl(0); setPhase('silent'); }}>{t('Karakter sustu — başla', 'They fall silent — start')}</Btn>}
      {phase === 'silent' && <><div className="breath" style={{ width: 110, height: 110 }}>{el.toFixed(1)}s</div><p className="muted">{t('Dürtüyü fark et. Ortama, nefesine ve karşındakinin yüzüne bak.', 'Notice the urge. Look at the room, your breath, the other person.')}</p><Btn onClick={end}>{t('Sessizliği doldur', 'Fill the silence')}</Btn></>}
      {phase === 'after' && <>
        <Note kind={el >= target ? 'teal' : 'violet'}>{el >= target ? t(`${el.toFixed(1)} saniye sessizliğe alan tanıdın.`, `You made room for ${el.toFixed(1)} seconds of silence.`) : t(`${el.toFixed(1)} saniyede doldurdun. Sorun değil; dürtüyü fark etmek de pratik.`, `You filled it at ${el.toFixed(1)}s. That\'s okay; noticing the urge is practice too.`)} {t('Gerçek sohbetlerde kısa sessizlikler çok yaygındır.', 'Short silences are very common in real conversations.')}</Note>
        <Slider label={t('Doldurma dürtüsü ne kadar güçlüydü?', 'How strong was the urge to fill it?')} value={urge} onChange={setUrge} />
        <Btn kind="pri" onClick={() => { if (i + 1 >= items.length) saveResult(game.id, level, res); setI(i + 1); setPhase('ready'); setUrge(null); }}>{t('Sonraki', 'Next')}</Btn>
      </>}
    </Card>
  );
}

function SwitchRound({ game, level }: { game: Game; level: number }) {
  const speed = [2600, 1900, 1300][level - 1];
  const seq = useMemo(() => { const r = rng(Date.now()); return shuffle([...SWITCH_BANK.ext.map((x) => ({ x, ext: true })), ...SWITCH_BANK.int.map((x) => ({ x, ext: false }))], r).slice(0, 16); }, []);
  const [i, setI] = useState(-1);
  const [tapped, setTapped] = useState<Record<number, boolean>>({});
  useEffect(() => { if (i < 0 || i >= seq.length) return; const id = setTimeout(() => setI(i + 1), speed); return () => clearTimeout(id); }, [i]);
  useEffect(() => { if (i === seq.length) saveResult(game.id, level, seq.map((s2, k) => ({ id: 'sw' + k, ok: !!tapped[k] === s2.ext }))); }, [i]);
  if (i < 0) return <Card style={{ textAlign: 'center' }}><Btn kind="pri" onClick={() => setI(0)}>{t('Başla', 'Start')}</Btn></Card>;
  if (i >= seq.length) {
    const hits = seq.filter((s2, k) => s2.ext && tapped[k]).length, fa = seq.filter((s2, k) => !s2.ext && tapped[k]).length, ext = seq.filter((s2) => s2.ext).length;
    return <Card><h3>{t('Tur bitti', 'Round complete')}</h3><p>{t(`Dış odakları yakaladın: ${hits}/${ext}. İç odağa dokunma: ${fa}.`, `External foci caught: ${hits}/${ext}. Inner foci tapped: ${fa}.`)}</p><Note kind="teal">{t('İç düşünceleri bastırmak gerekmiyor; onları fark edip bırakmak ve dikkati dışarı geri getirmek yeterli.', 'No need to suppress inner thoughts; notice them, let them pass, and bring attention back out.')}</Note></Card>;
  }
  const cur = seq[i];
  return (
    <Card style={{ textAlign: 'center' }}>
      <span className="dim small">{i + 1}/{seq.length}</span>
      <button className="card" style={{ margin: '14px auto', maxWidth: 460, width: '100%', fontSize: '1.15em', cursor: 'pointer', borderColor: tapped[i] ? 'var(--acc)' : undefined }} onClick={() => setTapped({ ...tapped, [i]: true })}>{tx(cur.x)}</button>
      <p className="dim small">{t('Dış dünyaya aitse dokun; iç düşünceyse geçmesine izin ver.', 'Tap if it belongs to the outside world; if it\'s an inner thought, let it pass.')}</p>
    </Card>
  );
}

function CalibrationRound({ game, level }: { game: Game; level: number }) {
  const items = useItems<MCItem>(game, level, 6);
  const [i, setI] = useState(0);
  const [p, setP] = useState<number | null>(70);
  const [shown, setShown] = useState(false);
  const [pairs, setPairs] = useState<{ p: number; o: 0 | 1 }[]>([]);
  const it = items[i];
  if (!it) {
    const b = brier(pairs);
    return <Card><h3>{t('Kalibrasyon sonucu', 'Calibration result')}</h3><p>Brier: <strong>{b?.toFixed(3)}</strong> ({t('0 en iyi', '0 is best')}; n={pairs.length})</p><p className="muted small">{t('Bu genel bilgi üzerinde bir ısınma. Asıl önemli olan, kendi sosyal tahminlerini Deneyler modülünde gerçek sonuçlarla karşılaştırmak.', 'This is a warm-up on general facts. What really matters is comparing your own social predictions with real outcomes in Experiments.')}</p><Btn onClick={() => go('/experiments')}>{t('Tahmin paneline git', 'Open prediction dashboard')}</Btn></Card>;
  }
  return (
    <Card>
      <span className="dim small">{i + 1}/{items.length}</span>
      <h3>{tx(it.prompt)}</h3>
      <Slider label={t('Doğru olma olasılığı (%)', 'Probability it\'s true (%)')} value={p} onChange={setP} skippable={false} />
      {!shown ? <Btn kind="pri" onClick={() => { setShown(true); setPairs([...pairs, { p: (p ?? 50) / 100, o: it.correct === 0 ? 1 : 0 }]); }}>{t('Göster', 'Reveal')}</Btn> : <>
        <Note kind="teal">{tx(it.explain)}</Note>
        <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { const np = pairs; if (i + 1 >= items.length) saveResult(game.id, level, np.map((x, k) => ({ id: items[k].id, ok: Math.abs(x.p - x.o) < 0.5 }))); setI(i + 1); setShown(false); setP(70); }}>{t('Sonraki', 'Next')}</Btn>
      </>}
    </Card>
  );
}

function Summary({ res, open }: { res: { id: string; ok: boolean }[]; open?: boolean }) {
  const ok = res.filter((r) => r.ok).length;
  return <Card><h3>{t('Tur tamamlandı', 'Round complete')}</h3><p>{open ? t(`${res.length} alıştırma tamamlandı.`, `${res.length} exercises completed.`) : t(`${res.length} sorudan ${ok} tanesinde açıklamayla aynı yöndeydin.`, `You matched the explanation on ${ok} of ${res.length}.`)}</p><p className="muted small">{t('Kaçırdıkların yarın önce gelecek. Amaç puan değil; zihnin bu kalıpları gerçek hayatta daha hızlı fark etmesi.', 'Missed items come first tomorrow. The goal isn\'t points — it\'s noticing these patterns faster in real life.')}</p></Card>;
}

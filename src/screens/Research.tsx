import { useEffect, useState } from 'react';
import { Search, Sparkles, ExternalLink } from 'lucide-react';
import { S, update, uid, useStore } from '../core/store';
import { t, tx } from '../core/i18n';
import { parts, useRoute } from '../core/router';
import { http } from '../core/platform';
import { ask, aiReady, AIError, providerInfo } from '../core/ai';
import { REFS } from '../content/references';
import { Btn, Card, Chip, Note, Tabs, MD, openCrisis, toast } from '../ui/kit';

interface Paper { pmid: string; title: string; authors: string; year: string; journal: string; types: string[] }
const EU = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

export async function pubmedSearch(q: string): Promise<Paper[]> {
  const r = await http({ url: `${EU}/esearch.fcgi?db=pubmed&retmode=json&retmax=12&sort=relevance&term=${encodeURIComponent(q)}` });
  if (r.status !== 200) throw new Error('PubMed ' + r.status + ': ' + r.text.slice(0, 120));
  const ids: string[] = JSON.parse(r.text).esearchresult?.idlist || [];
  if (!ids.length) return [];
  const s = await http({ url: `${EU}/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}` });
  if (s.status !== 200) throw new Error('PubMed ' + s.status);
  const j = JSON.parse(s.text).result;
  return ids.map((id) => { const x = j[id]; return { pmid: id, title: x.title, authors: (x.authors || []).slice(0, 6).map((a: any) => a.name).join(', ') + ((x.authors || []).length > 6 ? ' et al.' : ''), year: String(x.pubdate || '').slice(0, 4), journal: x.fulljournalname || x.source, types: x.pubtype || [] }; });
}
async function pubmedAbstract(pmid: string) {
  const r = await http({ url: `${EU}/efetch.fcgi?db=pubmed&id=${pmid}&rettype=abstract&retmode=text` });
  return r.status === 200 ? r.text : '';
}

export default function Research() {
  useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<'pubmed' | 'web' | 'library'>(params.get('events') ? 'web' : 'pubmed');
  return (
    <div className="wrap">
      <h1>{t('Bilimsel kaynak ve araştırma motoru', 'Scientific source & research engine')}</h1>
      <Note kind="violet">{t('İnternete yalnızca senin yazdığın arama sorgusu gönderilir. Günlük kayıtların, hassas bilgilerin veya ses transkriptlerin arama sorgularına eklenmez. Kaynağa erişilemezse açıkça belirtilir; kaynak uydurulmaz.', 'Only the search query you type is sent online. Your journal, sensitive data or voice transcripts are never added to searches. If a source can\'t be reached it\'s stated plainly; sources are never invented.')}</Note>
      <div className="sp" />
      <Tabs tabs={[['pubmed', 'PubMed'], ['web', t('AI web araştırması / etkinlikler', 'AI web research / events')], ['library', t('Doğrulanmış kaynak kütüphanesi', 'Verified reference library')]]} value={tab} onChange={setTab} />
      {tab === 'pubmed' && <PubMed />}
      {tab === 'web' && <WebResearch events={!!params.get('events')} />}
      {tab === 'library' && <div className="col">{REFS.map((r) => <Card key={r.id} className="tight"><a href={r.url} target="_blank" rel="noreferrer"><strong>{r.title}</strong></a><div className="small">{r.authors} · {r.year} · {r.venue} · <span className="badge">{r.type}</span>{r.checkedAt && <span className="dim"> · {t('doğrulandı:', 'verified:')} {r.checkedAt}</span>}</div>{r.note && <p className="small muted" style={{ margin: '4px 0 0' }}>{tx(r.note)}</p>}</Card>)}</div>}
    </div>
  );
}

function PubMed() {
  const [q, setQ] = useState('social anxiety cognitive behavioral therapy meta-analysis');
  const [res, setRes] = useState<Paper[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [abs, setAbs] = useState<Record<string, string>>({});
  const [ai, setAi] = useState<Record<string, string>>({});
  const [aiOk, setAiOk] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const run = async () => { setBusy(true); setErr(''); try { setRes(await pubmedSearch(q)); } catch (e: any) { setErr(e.message); setRes(null); } setBusy(false); };
  const expand = async (p: Paper) => { setOpen(open === p.pmid ? null : p.pmid); if (!abs[p.pmid]) { const a = await pubmedAbstract(p.pmid); setAbs((x) => ({ ...x, [p.pmid]: a || t('Özet alınamadı.', 'Abstract unavailable.') })); } };
  const appraise = async (p: Paper, format = 'appraisal') => {
    try {
      const prompt = format === 'appraisal'
        ? `Appraise this paper for a lay user. Sections: Study type; Key findings; Limitations; Practical meaning for me; Measured evidence-strength judgement. Use ONLY the abstract below; if something isn't in it, say it's not stated.\n\nTitle: ${p.title}\nJournal: ${p.journal} (${p.year})\nTypes: ${p.types.join(', ')}\nAbstract:\n${abs[p.pmid]}`
        : `Convert this research into the format "${format}" (simple explanation | detailed mechanism | interactive exercise | daily practice | concept map as nested list | flashcard as "Q: ... A: ..." | real-life example). Base it only on the abstract:\n${abs[p.pmid]}`;
      setAi((x) => ({ ...x, [p.pmid]: '…' }));
      const r = await ask({ mode: 'professor', purpose: 'research-' + format, useContext: false, messages: [{ role: 'user', content: prompt }], onDelta: (d) => setAi((x) => ({ ...x, [p.pmid]: d })) });
      setAi((x) => ({ ...x, [p.pmid]: r.text }));
      if (format === 'flashcard') { const m = r.text.match(/Q:\s*([\s\S]*?)\s*A:\s*([\s\S]*)/i); if (m) { update((s) => { s.flashcards.push({ id: uid(), ts: Date.now(), front: m[1].trim(), back: m[2].trim() + `\n(PMID ${p.pmid})`, box: 1, due: Date.now(), source: 'pubmed:' + p.pmid }); }); toast(t('Kart eklendi', 'Card added')); } }
    } catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else setAi((x) => ({ ...x, [p.pmid]: '⚠ ' + e.message })); }
  };
  return (
    <div className="col">
      <div className="row nowrap"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} /><Btn kind="pri" onClick={run} disabled={busy}><Search />{t('Ara', 'Search')}</Btn></div>
      {err && <Note kind="bad">{t('PubMed\'e erişilemedi: ', 'Could not reach PubMed: ')}{err}</Note>}
      {res && res.length === 0 && <p className="muted">{t('Sonuç yok.', 'No results.')}</p>}
      {res?.map((p) => (
        <Card key={p.pmid}>
          <a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`} target="_blank" rel="noreferrer"><strong>{p.title}</strong> <ExternalLink size={12} /></a>
          <div className="small">{p.authors} · {p.year} · <em>{p.journal}</em> · PMID {p.pmid}</div>
          <div className="row" style={{ marginTop: 4 }}>{p.types.map((x) => <span key={x} className="badge">{x}</span>)}</div>
          <div className="row" style={{ marginTop: 8 }}><Btn size="sm" onClick={() => expand(p)}>{open === p.pmid ? t('Gizle', 'Hide') : t('Özeti göster', 'Show abstract')}</Btn></div>
          {open === p.pmid && <>
            <pre className="note small" style={{ whiteSpace: 'pre-wrap', maxHeight: 280, overflowY: 'auto' }}>{abs[p.pmid] || '…'}</pre>
            {aiOk ? <div className="row">{['appraisal', 'simple explanation', 'detailed mechanism', 'interactive exercise', 'daily practice', 'concept map', 'flashcard', 'real-life example'].map((f) => <Chip key={f} onClick={() => appraise(p, f)}>{f === 'appraisal' ? t('Değerlendir (bulgular, sınırlılıklar, kanıt gücü)', 'Appraise (findings, limits, evidence)') : f}</Chip>)}</div> : <p className="dim small">{t('Bulgular/sınırlılıklar özeti ve araştırmadan pratiğe dönüşüm için bir AI sağlayıcısı yapılandır.', 'Configure an AI provider for findings/limitations summaries and research-to-practice conversion.')}</p>}
            {ai[p.pmid] && <Card className="p2" style={{ marginTop: 8 }}><MD text={ai[p.pmid]} /></Card>}
          </>}
        </Card>
      ))}
    </div>
  );
}

function WebResearch({ events }: { events: boolean }) {
  const [q, setQ] = useState(events ? t('Önümüzdeki iki hafta İstanbul\'da dil değişimi, kitap kulübü veya Toastmasters etkinlikleri', 'Language exchange, book club or Toastmasters events in Istanbul in the next two weeks') : '');
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);
  const a = S().settings.ai;
  const capable = a.provider === 'anthropic' || a.provider === 'gemini';
  const run = async () => {
    setBusy(true); setOut('');
    try {
      const r = await ask({ mode: 'professor', purpose: events ? 'event-discovery' : 'web-research', useContext: false, webSearch: true, maxTokens: 1500, messages: [{ role: 'user', content: events ? `Find REAL, verifiable upcoming events for this request: "${q}". Today is ${new Date().toISOString().slice(0, 10)}. List only events where you found an exact date and a source link; for each: name, date/time, place, link. If none could be verified, say so. Do not book anything.` : `Research: "${q}". Prioritise NICE, WHO, PubMed, Cochrane, NHS, CCI, APA, peer-reviewed journals and university research centres. For each source: title, authors, year, link, study type, key findings, limitations, practical meaning, measured evidence-strength judgement. Never invent sources; if you can't access one, say so.` }] });
      setOut(r.text + (r.sources?.length ? '\n\n**' + t('Bulunan bağlantılar', 'Links found') + ':**\n' + r.sources.map((x) => `- [${x.title}](${x.url})`).join('\n') : '\n\n_' + t('Araç herhangi bir doğrulanabilir bağlantı döndürmedi.', 'The tool returned no verifiable links.') + '_'));
    } catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else setOut('⚠ ' + e.message); }
    setBusy(false);
  };
  return (
    <div className="col">
      {!a.webResearch && <Note kind="warn">{t('Web araştırması Ayarlar → AI bölümünde kapalı. Açtığında yalnızca bu ekrandaki sorgular web aramasıyla gönderilir.', 'Web research is off in Settings → AI. When on, only queries from this screen are sent with web search.')}</Note>}
      {!capable && <Note kind="warn">{t(`Seçili sağlayıcı (${providerInfo(a.provider).name}) bu uygulamada web araması aracını desteklemiyor. Anthropic veya Gemini seç; ya da PubMed sekmesini kullan.`, `The selected provider (${providerInfo(a.provider).name}) has no web-search tool in this app. Choose Anthropic or Gemini, or use the PubMed tab.`)}</Note>}
      <textarea rows={2} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row"><Btn kind="pri" disabled={busy || !a.webResearch || !capable || !q.trim()} onClick={run}><Sparkles />{t('Araştır', 'Research')}</Btn>{events && <span className="dim small">{t('Etkinliklere katılmak tamamen isteğe bağlıdır; tarih ve bağlantıları kendin de doğrula.', 'Attending is entirely optional; double-check dates and links yourself.')}</span>}</div>
      {out && <Card><MD text={out} /></Card>}
    </div>
  );
}

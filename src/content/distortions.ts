import type { L } from '../core/i18n';

export interface Distortion { id: string; name: L; def: L; example: L; question: L; cues: RegExp[] }

/** Cognitive distortions (Beck/Burns tradition). Cues are only hints — the app always shows them as "possible", never as a verdict. */
export const DISTORTIONS: Distortion[] = [
  {
    id: 'mind-reading', name: { tr: 'Zihin okuma', en: 'Mind reading' },
    def: { tr: 'Başkalarının ne düşündüğünü yeterli kanıt olmadan bildiğini varsaymak.', en: 'Assuming you know what others think without enough evidence.' },
    example: { tr: '"Kısa cevap verdi, kesin beni sıkıcı buldu."', en: '"She answered briefly — she must find me boring."' },
    question: { tr: 'Bunu gerçekten gözlemledin mi, yoksa onun zihnini mi tahmin ediyorsun?', en: 'Did you observe this, or are you guessing what is in their mind?' },
    cues: [/düşün(ecek|üyor|ür)/i, /anlayacak/i, /beni .*(bul|gör)/i, /think(s)? (i'?m|i am|of me)/i, /will notice/i, /they('ll| will) see/i, /garip bul/i, /sıkıcı bul/i, /yargıla/i, /judg/i],
  },
  {
    id: 'fortune-telling', name: { tr: 'Falcılık (geleceği okuma)', en: 'Fortune telling' },
    def: { tr: 'Geleceği olumsuz biçimde kesinmiş gibi tahmin etmek.', en: 'Predicting the future negatively as if it were certain.' },
    example: { tr: '"Gidersem kesin reddedileceğim."', en: '"If I go over, I will definitely be rejected."' },
    question: { tr: 'Bu bir tahmin mi, yoksa olmuş bir şey mi? Başka hangi sonuçlar mümkün?', en: 'Is this a prediction or a fact? What other outcomes are possible?' },
    cues: [/kesin(likle)?/i, /-?(acak|ecek)(sın|im|ım|ız|lar)?\b/i, /reddedecek/i, /will (definitely|surely)?/i, /going to/i, /won'?t like/i, /never going/i],
  },
  {
    id: 'catastrophizing', name: { tr: 'Felaketleştirme', en: 'Catastrophizing' },
    def: { tr: 'Olası kötü sonucu dayanılmaz bir felaket gibi büyütmek.', en: 'Blowing a possible bad outcome up into an unbearable disaster.' },
    example: { tr: '"Takılırsam her şey mahvolur, bir daha oraya gidemem."', en: '"If I stumble over words, everything is ruined and I can never go back."' },
    question: { tr: 'Kötü sonuç gerçekleşse bile bir hafta sonra ne kadar önemli olur? Nasıl başa çıkarsın?', en: 'Even if the bad outcome happened, how much would it matter in a week? How would you cope?' },
    cues: [/mahvol/i, /felaket/i, /rezil/i, /dayanamam/i, /bitti/i, /ruin/i, /disaster/i, /terrible/i, /humiliat/i, /can'?t (stand|bear)/i, /küçük düş/i],
  },
  {
    id: 'emotional-reasoning', name: { tr: 'Duygusal akıl yürütme', en: 'Emotional reasoning' },
    def: { tr: 'Bir şeyi hissediyor olmayı, onun doğru olduğunun kanıtı saymak.', en: 'Treating a feeling as proof that something is true.' },
    example: { tr: '"Çok gerginim, demek ki gerçekten tehlikeli bir şey yapıyorum."', en: '"I feel so anxious, so this must really be dangerous."' },
    question: { tr: 'Bu duygu bir bilgi mi, yoksa bir alarm mı? Duygunun dışındaki kanıtlar ne söylüyor?', en: 'Is this feeling information or an alarm? What does evidence outside the feeling say?' },
    cues: [/hissediyorum.*(demek|o halde|yani)/i, /öyle hissed/i, /i feel (like|that).*(so|therefore|must)/i, /feel stupid/i, /aptal gibi hissed/i],
  },
  {
    id: 'all-or-nothing', name: { tr: 'Ya hep ya hiç düşünme', en: 'All-or-nothing thinking' },
    def: { tr: 'Durumları yalnızca iki uçta görmek: mükemmel ya da başarısız.', en: 'Seeing situations only in extremes: perfect or failure.' },
    example: { tr: '"Akıcı konuşamadıysam tamamen başarısız oldum."', en: '"If I wasn\'t fluent, I completely failed."' },
    question: { tr: 'İki uç arasında hangi ara noktalar var? Yüzde kaçı iyi gitti?', en: 'What lies between the two extremes? What percentage went okay?' },
    cues: [/tamamen/i, /hiç(bir)?/i, /mükemmel/i, /başarısız/i, /completely/i, /total(ly)? fail/i, /perfect/i, /nothing/i],
  },
  {
    id: 'overgeneralization', name: { tr: 'Aşırı genelleme', en: 'Overgeneralization' },
    def: { tr: 'Tek bir olaydan her zaman geçerli bir kural çıkarmak.', en: 'Drawing a permanent rule from a single event.' },
    example: { tr: '"Bir kere reddedildim; hep böyle olacak."', en: '"I got rejected once; it\'s always going to be like this."' },
    question: { tr: 'Bu tek bir örnek mi? Kaç farklı durumda gerçekten böyle oldu?', en: 'Is this one example? In how many situations did it really happen?' },
    cues: [/her zaman/i, /hep/i, /asla/i, /herkes/i, /hiç kimse/i, /always/i, /never/i, /everyone/i, /nobody/i, /every time/i],
  },
  {
    id: 'personalization', name: { tr: 'Kişiselleştirme', en: 'Personalization' },
    def: { tr: 'Başkalarının davranışlarını veya olayları aşırı biçimde kendine bağlamak.', en: 'Taking excessive personal responsibility for others\' behaviour or events.' },
    example: { tr: '"Sohbet bitti, benim yüzümden."', en: '"The conversation ended — it was because of me."' },
    question: { tr: 'Bu sonucu etkileyebilecek başka hangi faktörler var (zaman, ruh hali, meşguliyet)?', en: 'What other factors could explain it (time, mood, being busy)?' },
    cues: [/benim yüzümden/i, /benim hatam/i, /because of me/i, /my fault/i, /bana kızdı/i, /it'?s me/i],
  },
  {
    id: 'mental-filter', name: { tr: 'Zihinsel filtre', en: 'Mental filtering' },
    def: { tr: 'Bir durumun yalnızca olumsuz ayrıntısına odaklanıp gerisini görmemek.', en: 'Focusing on one negative detail and filtering out the rest.' },
    example: { tr: '"Konuşma iyi geçti ama bir an sustum; tek düşünebildiğim o."', en: '"The talk went fine but I paused once; that\'s all I can think about."' },
    question: { tr: 'Etkileşimin tamamına bakarsan, hangi nötr veya olumlu anlar vardı?', en: 'Looking at the whole interaction, what neutral or positive moments were there?' },
    cues: [/sadece .*(hata|sus|kötü)/i, /tek düşünebildiğim/i, /all i can think/i, /only (thing|remember)/i, /o an/i],
  },
  {
    id: 'discounting', name: { tr: 'Olumluyu yok sayma', en: 'Discounting the positive' },
    def: { tr: 'Olumlu deneyimleri "sayılmaz" diyerek geçersiz kılmak.', en: 'Rejecting positive experiences as if they "don\'t count".' },
    example: { tr: '"Güldü ama sadece kibarlıktan."', en: '"She laughed, but only to be polite."' },
    question: { tr: 'Aynı olumlu olay bir arkadaşına olsa onu da yok sayar mıydın?', en: 'If the same positive thing happened to a friend, would you dismiss it too?' },
    cues: [/sadece kibar/i, /sayılmaz/i, /şans eseri/i, /just being (nice|polite)/i, /doesn'?t count/i, /luck/i, /ama sadece/i],
  },
  {
    id: 'should', name: { tr: '-meli/-malı ifadeleri', en: 'Should statements' },
    def: { tr: 'Kendine katı kurallar koymak; uyulmadığında suçluluk veya utanç üretmek.', en: 'Rigid rules for yourself that create guilt or shame when broken.' },
    example: { tr: '"Bu yaşta böyle olmamalıyım."', en: '"At my age I shouldn\'t be like this."' },
    question: { tr: 'Bu kural kimin kuralı? Daha esnek bir tercih cümlesiyle nasıl söylenebilir?', en: 'Whose rule is this? How could it be phrased as a flexible preference?' },
    cues: [/(m|n)?al(ı|i)y(ım|im|ız)/i, /meli/i, /malı/i, /zorunda/i, /should/i, /must/i, /have to/i, /ought/i],
  },
  {
    id: 'labeling', name: { tr: 'Etiketleme', en: 'Labeling' },
    def: { tr: 'Tek bir davranıştan kendine kalıcı, küçültücü bir etiket yapıştırmak.', en: 'Attaching a global, belittling label to yourself from one behaviour.' },
    example: { tr: '"Ben ezik biriyim."', en: '"I\'m a loser."' },
    question: { tr: 'Bu etiket bir davranışı mı tanımlıyor, yoksa bütün insanı mı? Daha doğru bir tarif nasıl olur?', en: 'Does the label describe one behaviour or the whole person? What is a more accurate description?' },
    cues: [/ben (bir )?(aptal|ezik|beceriksiz|sıkıcı|değersiz|başarısız)/i, /i'?m (a |an )?(loser|idiot|stupid|boring|failure|worthless)/i, /aptalım/i, /özgüvensiz/i],
  },
];

export interface DistortionHint { id: string; hits: number }
/** Heuristic hints only — shown as "possible patterns" with explanations; the user decides. */
export function hintDistortions(text: string): DistortionHint[] {
  return DISTORTIONS.map((d) => ({ id: d.id, hits: d.cues.filter((c) => c.test(text)).length })).filter((h) => h.hits > 0).sort((a, b) => b.hits - a.hits).slice(0, 4);
}
export const distortion = (id: string) => DISTORTIONS.find((d) => d.id === id);

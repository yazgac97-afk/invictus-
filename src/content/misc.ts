import type { L } from '../core/i18n';
type P = [string, string];
const L2 = (p: P): L => ({ tr: p[0], en: p[1] });

export const CHECKIN_Q: Record<string, L> = {
  anxiety: L2(['Şu an ne kadar kaygılısın?', 'How anxious are you right now?']),
  judgment: L2(['İnsanların seni yargılamasından ne kadar korkuyorsun?', 'How much do you fear being judged?']),
  selfCritic: L2(['Kendine karşı ne kadar eleştirelsin?', 'How self-critical are you being?']),
  lonely: L2(['Ne kadar yalnız hissediyorsun?', 'How lonely do you feel?']),
  energy: L2(['Enerji seviyen nasıl?', 'How is your energy?']),
  socialWish: L2(['Sosyal etkileşim isteğin ne kadar?', 'How much do you want social contact?']),
  mood: L2(['Şu anki ruh halin nasıl?', 'How is your mood right now?']),
};

/** Short labels for check-in variables (charts, panels). */
export const CHECKIN_LABEL: Record<string, L> = {
  anxiety: L2(['Kaygı', 'Anxiety']), judgment: L2(['Yargılanma korkusu', 'Fear of judgment']), selfCritic: L2(['Öz eleştiri', 'Self-criticism']), lonely: L2(['Yalnızlık', 'Loneliness']),
  energy: L2(['Enerji', 'Energy']), socialWish: L2(['Sosyal istek', 'Social wish']), mood: L2(['Ruh hali', 'Mood']),
};

export const CALM_SITUATIONS: { id: string; label: L; line: L }[] = [
  { id: 'anxious', label: L2(['Şu anda çok kaygılıyım.', 'I\'m very anxious right now.']), line: L2(['Kaygı bir dalga gibi yükselir ve iner. Onu durdurmak zorunda değilsin; birlikte izleyelim.', 'Anxiety rises and falls like a wave. You don\'t have to stop it; let\'s watch it together.']) },
  { id: 'approach', label: L2(['Birine yaklaşmak istiyorum ama korkuyorum.', 'I want to approach someone but I\'m scared.']), line: L2(['Korku, bunun senin için önemli olduğunu gösteriyor. Hazır hissetmen gerekmiyor; sadece bir sonraki küçük adımı seç.', 'Fear shows this matters to you. You don\'t need to feel ready; just pick the next small step.']) },
  { id: 'harsh', label: L2(['Kendime çok kötü davranıyorum.', 'I\'m being really hard on myself.']), line: L2(['Şu an zihnin sert konuşuyor. Bir arkadaşına söyleyeceğin bir cümleyi kendine söylemeyi dene.', 'Your mind is speaking harshly. Try saying to yourself what you\'d say to a friend.']) },
  { id: 'rejected', label: L2(['Reddedildim.', 'I got rejected.']), line: L2(['Reddedilmek acıtır ve bu acı gerçek. Bir kişinin tercihi senin değerini belirlemez.', 'Rejection hurts, and the hurt is real. One person\'s choice doesn\'t set your worth.']) },
  { id: 'lonely', label: L2(['Kendimi yalnız hissediyorum.', 'I feel lonely.']), line: L2(['Yalnızlık, bağ kurma ihtiyacının sesi. Bugün küçük bir bağlantı (bir mesaj, bir selam) mümkün mü?', 'Loneliness is the voice of a need for connection. Is one small contact possible today — a message, a hello?']) },
  { id: 'looping', label: L2(['Sürekli aynı şeyi düşünüyorum.', 'I keep thinking the same thing.']), line: L2(['Zihin bir döngüde olabilir. Düşünceyi adlandır ve dikkatini şimdiye, bedenine ve çevrene getir.', 'The mind may be looping. Name the thought and bring attention to the present, your body and surroundings.']) },
  { id: 'social-tense', label: L2(['Sosyal bir ortamdayım ve gerildim.', 'I\'m in a social setting and tense.']), line: L2(['Kaçmak zorunda değilsin. Ayaklarını hisset, bir nesneye bak, birinin ne anlattığını dinle.', 'You don\'t have to leave. Feel your feet, look at one object, listen to what someone is saying.']) },
  { id: 'ashamed', label: L2(['Bir konuşmadan çıktım ve utanıyorum.', 'I just left a conversation and feel ashamed.']), line: L2(['Utanç şu an çok yoğun olabilir; çoğu zaman olay başkalarının zihninde senin sandığından çok daha küçük yer kaplar.', 'Shame may be intense now; the event usually takes far less space in others\' minds than you think.']) },
  { id: 'bad-day', label: L2(['Kötü bir gün geçiriyorum.', 'I\'m having a bad day.']), line: L2(['Kötü bir gün, gelişimin geriye gittiği anlamına gelmez. Bugün sadece kendine nazik olmak yeterli olabilir.', 'A bad day doesn\'t mean you\'re going backwards. Being kind to yourself may be enough today.']) },
];
export const CALM_STEPS: { dur: number; steps: L[] }[] = [
  { dur: 30, steps: [L2(['Ayaklarının yere temasını fark et.', 'Notice your feet on the ground.']), L2(['Etrafta gördüğün üç nesneyi sessizce say.', 'Silently name three objects you see.']), L2(['Nefesini zorlamadan alıp ver.', 'Breathe without forcing.'])] },
  { dur: 90, steps: [L2(['Ayaklarının yere temasını fark et; ağırlığını hisset.', 'Notice your feet; feel your weight.']), L2(['Etrafta üç nesne tanımla: renk, şekil, doku.', 'Describe three objects: colour, shape, texture.']), L2(['Omuzlarını hafifçe gevşet.', 'Gently drop your shoulders.']), L2(['Nefesini olduğu gibi izle; değiştirmeye çalışma.', 'Watch your breath as it is; no need to change it.']), L2(['Zihninden geçen düşünceyi adlandır: "Şu an … düşüncesi var."', 'Name the thought: "Right now there\'s the thought …"']), L2(['Bir sonraki küçük ve güvenli adımı seç.', 'Choose the next small, safe step.'])] },
  { dur: 180, steps: [L2(['Rahatça otur veya ayakta dur; ayaklarını hisset.', 'Sit or stand comfortably; feel your feet.']), L2(['Duyduğun üç sesi fark et.', 'Notice three sounds.']), L2(['Gördüğün üç nesneyi tarif et.', 'Describe three things you see.']), L2(['Bedeninde gerginlik olan yeri bul ve ona alan aç; savaşma.', 'Find tension in your body and make room for it; don\'t fight.']), L2(['Nefes zorlamasız; istediğin an gözlerini açabilir ya da durabilirsin.', 'Breath unforced; you can open your eyes or stop at any time.']), L2(['Düşünceyi adlandır ve gerçek tehlike ile kaygı beklentisini ayır.', 'Name the thought; separate real danger from anxious forecast.']), L2(['Bu durumda senin için önemli olan değer ne?', 'Which value matters to you here?']), L2(['Bir sonraki küçük adımı seç.', 'Pick the next small step.'])] },
  { dur: 300, steps: [L2(['Ayaklarının yere temasını fark et.', 'Notice your feet on the ground.']), L2(['Beş şey gör, dört ses duy, üç dokunuş hisset.', 'See five things, hear four sounds, feel three touches.']), L2(['Omuzlarını, çeneni ve ellerini gevşet.', 'Soften shoulders, jaw and hands.']), L2(['Nefesini izle; tutman veya saymak zorunda değilsin.', 'Watch your breath; no holding or counting required.']), L2(['Duyguya bir isim ver: kaygı, utanç, üzüntü…', 'Name the emotion: anxiety, shame, sadness…']), L2(['Kendine nazik bir cümle söyle.', 'Say one kind sentence to yourself.']), L2(['Gerçek tehlike var mı? Yoksa bu kaygının tahmini mi?', 'Is there real danger, or is this anxiety\'s forecast?']), L2(['Kontrol edebildiğin tek şey ne?', 'What is one thing you control?']), L2(['Bir sonraki küçük, güvenli ve değerine uygun adımı seç.', 'Choose the next small, safe, values-aligned step.'])] },
];

export const VALUES: { id: string; label: L }[] = [
  ['courage', 'Cesaret', 'Courage'], ['curiosity', 'Merak', 'Curiosity'], ['freedom', 'Özgürlük', 'Freedom'], ['humor', 'Mizah', 'Humour'], ['honesty', 'Dürüstlük', 'Honesty'], ['friendship', 'Dostluk', 'Friendship'],
  ['sincerity', 'Samimiyet', 'Sincerity'], ['growth', 'Entelektüel gelişim', 'Intellectual growth'], ['compassion', 'Şefkat', 'Compassion'], ['independence', 'Bağımsızlık', 'Independence'], ['adventure', 'Macera', 'Adventure'], ['calm', 'Sakinlik', 'Calm'], ['connection', 'İnsani bağ', 'Human connection'],
].map(([id, tr, en]) => ({ id, label: { tr, en } }));

export const JOY_CATS: { id: string; label: L }[] = [
  ['social', 'Sosyal bağ', 'Social connection'], ['intellect', 'Zihinsel uyarım', 'Intellectual stimulation'], ['creativity', 'Yaratıcılık', 'Creativity'], ['physical', 'Fiziksel aktivite', 'Physical activity'], ['nature', 'Doğa', 'Nature'],
  ['novelty', 'Yenilik', 'Novelty'], ['friendship', 'Arkadaşlık', 'Friendship'], ['achievement', 'Kişisel başarı', 'Personal achievement'], ['rest', 'Dinlenme', 'Rest'], ['adventure', 'Macera', 'Adventure'],
].map(([id, tr, en]) => ({ id, label: { tr, en } }));

export const ACTIVITIES: { id: string; cat: string; label: L }[] = ([
  ['bookstore', 'intellect', 'Yeni bir kitapçıya gitmek', 'Visit a new bookstore'], ['exhibition', 'creativity', 'Bir sanat sergisine katılmak', 'Attend an art exhibition'], ['walk', 'nature', 'Açık havada yürümek', 'Walk outdoors'],
  ['meet-friend', 'friendship', 'Bir arkadaşla buluşmak', 'Meet a friend'], ['new-sport', 'physical', 'Yeni bir spor denemek', 'Try a new sport'], ['language-event', 'social', 'Bir dil etkinliğine katılmak', 'Join a language event'],
  ['explore', 'novelty', 'Yeni bir yer keşfetmek', 'Explore a new place'], ['concert', 'social', 'Bir konser veya kültürel etkinliğe gitmek', 'Go to a concert or cultural event'], ['learn', 'intellect', 'Öğrenmek istediğin bir konuda zaman geçirmek', 'Spend time on something you want to learn'],
  ['adventure', 'adventure', 'Küçük bir macera planlamak', 'Plan a small adventure'], ['hobby', 'creativity', 'Bir hobiyi yeniden başlatmak', 'Restart a hobby'], ['cook', 'creativity', 'Yeni bir yemek tarifi denemek', 'Try a new recipe'],
  ['ferry', 'nature', 'Vapurla kısa bir tur yapmak', 'Take a short ferry ride'], ['museum', 'intellect', 'Bir müzeyi gezmek', 'Visit a museum'], ['swim', 'physical', 'Yüzmeye gitmek', 'Go swimming'],
  ['nap', 'rest', 'Suçluluk duymadan dinlenmek', 'Rest without guilt'], ['music', 'creativity', 'Bir enstrüman veya şarkı çalışmak', 'Practise an instrument or song'], ['volunteer', 'social', 'Gönüllü bir etkinliğe katılmak', 'Join a volunteer activity'],
  ['finish-task', 'achievement', 'Ertelediğin küçük bir işi bitirmek', 'Finish a small postponed task'], ['sunrise', 'nature', 'Gün doğumunu izlemek', 'Watch the sunrise'], ['film', 'rest', 'Sevdiğin bir filmi izlemek', 'Watch a film you love'],
  ['photo-walk', 'creativity', 'Fotoğraf yürüyüşü yapmak', 'Go on a photo walk'], ['class', 'novelty', 'Tek seferlik bir atölyeye katılmak', 'Join a one-off workshop'], ['call-family', 'friendship', 'Ailenden birini aramak', 'Call a family member'],
] as [string, string, string, string][]).map(([id, cat, tr, en]) => ({ id, cat, label: { tr, en } }));

export const ASSERT_SITUATIONS: { id: string; title: L; scene: L; passive: L; aggressive: L; assertive: L }[] = [
  ['no', 'Hayır demek', 'Saying no', 'Bir iş arkadaşın cuma akşamı ek iş istiyor; planın var.', 'A colleague asks for extra work on Friday evening; you have plans.', 'Peki… bir şekilde hallederim.', 'Okay… I\'ll manage somehow.', 'Her zaman bana yıkıyorsun, yapmayacağım!', 'You always dump this on me — I won\'t!', 'Bu akşam yapamam; pazartesi sabah ilk iş bakabilirim.', 'I can\'t tonight; I can look first thing Monday.'],
  ['disagree', 'Katılmadığını ifade etmek', 'Disagreeing', 'Arkadaş grubun bir film hakkında senden farklı düşünüyor.', 'Your friends feel differently about a film.', '(Susup başını sallamak.)', '(Nodding silently.)', 'Bu filmi beğenen zevksizdir.', 'Anyone who likes this has no taste.', 'Ben farklı düşünüyorum; bana hikâye zayıf geldi. Siz neyini sevdiniz?', 'I see it differently — the story felt weak to me. What did you like?'],
  ['help', 'Yardım istemek', 'Asking for help', 'Bir raporda takıldın; bilen biri var.', 'You\'re stuck on a report; someone knows how.', '(Saatlerce tek başına uğraşmak.)', '(Struggling alone for hours.)', 'Bunu bilmen gerekiyordu, hemen göster.', 'You should know this — show me now.', 'Şu kısımda takıldım, 10 dakikan olursa bakabilir misin?', 'I\'m stuck on this part — could you spare 10 minutes?'],
  ['needs', 'İhtiyaç belirtmek', 'Stating a need', 'Partnerin/arkadaşın sürekli son dakika plan değiştiriyor.', 'A friend keeps changing plans last-minute.', 'Sorun değil, bana uyar.', 'No problem, works for me.', 'Sana hiç güvenemiyorum!', 'I can never trust you!', 'Planlar son dakika değişince zorlanıyorum; bir gün önceden haber verebilir misin?', 'Last-minute changes are hard for me; could you tell me a day ahead?'],
  ['boundary', 'Sınır koymak', 'Setting a boundary', 'Biri kişisel bir konuyu ısrarla soruyor.', 'Someone keeps pressing about a personal topic.', '(Rahatsız olsan da cevap vermek.)', '(Answering though uncomfortable.)', 'Sana ne bundan!', 'None of your business!', 'Bu konuyu konuşmak istemiyorum; başka bir şeyden bahsedelim.', 'I\'d rather not talk about that — let\'s talk about something else.'],
  ['mistake', 'Hata yaptığını kabul etmek', 'Admitting a mistake', 'Toplantı saatini yanlış iletmişsin.', 'You sent the wrong meeting time.', '(Fark edilmemesini ummak.)', '(Hoping no one notices.)', 'Takvim sistemi saçma, benim suçum değil.', 'The calendar system is stupid — not my fault.', 'Saati yanlış yazmışım, düzeltiyorum; kusura bakmayın.', 'I wrote the wrong time — correcting it now, sorry.'],
  ['criticism', 'Eleştiriyi dinlemek', 'Hearing criticism', 'Yöneticin sunumunun uzun olduğunu söylüyor.', 'Your manager says your talk was too long.', 'Haklısın, ben zaten hiçbir şeyi beceremiyorum.', 'You\'re right, I can\'t do anything right.', 'Sen de hiç kısa konuşmuyorsun ki.', 'Well, you never keep it short either.', 'Anladım; hangi kısımlar kısalabilir sence?', 'Got it — which parts could be shorter, you think?'],
  ['sorry', 'Gereksiz yere özür dilememek', 'Not over-apologising', 'Bir e-postaya bir saat sonra cevap veriyorsun.', 'You\'re replying to an email an hour later.', 'Çok çok özür dilerim, berbat bir insanım…', 'So so sorry, I\'m terrible…', '(Hiç açıklama yapmadan sert cevap.)', '(Curt reply without context.)', 'Beklediğin için teşekkürler; işte bilgiler.', 'Thanks for waiting — here are the details.'],
  ['calm', 'Görüş ayrılığında sakin kalmak', 'Staying calm in disagreement', 'Tartışma kızışıyor, ses tonları yükseliyor.', 'An argument is heating up, voices rising.', '(Konuyu kapatıp içten içe kırılmak.)', '(Dropping it and silently resenting.)', 'Sesini yükseltip karşıdakini susturmak.', 'Raising your voice to shut them down.', 'Bir dakika ara verelim; sonra sakin şekilde devam edelim mi?', 'Shall we pause a minute, then continue calmly?'],
].map(([id, ttr, ten, str, sen, ptr, pen, atr, aen, ytr, yen]) => ({ id, title: { tr: ttr, en: ten }, scene: { tr: str, en: sen }, passive: { tr: ptr, en: pen }, aggressive: { tr: atr, en: aen }, assertive: { tr: ytr, en: yen } }));

export const APPROACH_MODULES: { id: string; title: L; idea: L; practice: L }[] = ([
  ['Çekici birini otomatik idealize etmeden görmek', 'Seeing someone attractive without automatically idealising', 'Onun da yorgun günleri, sıkıcı işleri ve kaygıları olan bir insan olduğunu hatırla.', 'Remember she\'s a person with tired days, dull chores and worries too.', 'Hoşlandığın birini gördüğünde onunla ilgili üç sıradan gerçeği hayal et.', 'When you see someone you like, imagine three ordinary facts about her day.'],
  ['Beklenti kaygısını yönetmek', 'Managing anticipation anxiety', 'Beklerken kaygı genelde artar; adım atınca çoğu zaman azalır.', 'Anxiety often climbs while waiting and drops once you act.', 'Karar verdikten sonra 10 saniye içinde ilk adımı at.', 'Once decided, take the first step within 10 seconds.'],
  ['Bağlama uygun bir sohbet başlatmak', 'Starting a context-appropriate conversation', 'En iyi açılış, ortamla ilgili sade bir gözlem veya sorudur.', 'The best opener is a plain observation or question about the setting.', 'Bulunduğun ortamla ilgili üç açılış cümlesi yaz.', 'Write three openers about your current setting.'],
  ['Açık uçlu sorular sormak', 'Asking open-ended questions', '"Ne, nasıl, neden" soruları kişiye anlatma alanı verir.', '"What, how, why" questions give room to talk.', 'Sosyal Merak oyununu oyna.', 'Play Social Curiosity.'],
  ['Gerçek merak göstermek', 'Showing genuine curiosity', 'Merak bir teknik değil; karşındakini gerçekten tanımak isteme halidir.', 'Curiosity isn\'t a technique; it\'s really wanting to know someone.', 'Bir sohbette karşındakinin anlattığı bir ayrıntıyı takip et.', 'Follow up on one detail someone shares.'],
  ['Her cümleyi planlamak yerine dinlemek', 'Listening instead of planning every sentence', 'Planlamak dikkati içe çeker; dinlemek sohbete malzeme getirir.', 'Planning pulls attention inward; listening brings material.', 'Dinleme meydan okumasını yap.', 'Do the listening challenge.'],
  ['Sohbetteki sessizliği yönetmek', 'Managing conversational silence', 'Kısa sessizlikler normaldir; doldurma acelesi gereksizdir.', 'Short silences are normal; no need to rush.', 'Sessizlik Simülatörü\'nü dene.', 'Try the Silence Simulator.'],
  ['Kişisel görüş ifade etmek', 'Expressing personal opinions', 'Görüş paylaşmak seni görünür kılar; onay zorunlu değil.', 'Sharing a view makes you visible; approval is optional.', 'Bir konuda kısa gerekçeli görüş yaz.', 'Write a short, reasoned opinion.'],
  ['Mizahı doğal paylaşmak', 'Sharing humour naturally', 'Mizah durumdan doğar; tutmazsa da sorun değil.', 'Humour comes from the situation; flops are fine.', 'Bir durum hakkında hafif bir gözlem yap.', 'Make a light observation about a situation.'],
  ['Uygun ve saygılı iltifat', 'An appropriate, respectful compliment', 'Seçimleri, fikirleri veya emeği takdir etmek baskı yaratmaz.', 'Appreciating choices, ideas or effort creates no pressure.', 'Görünüş dışı üç iltifat yaz.', 'Write three non-appearance compliments.'],
  ['Romantik ilgiyi saygıyla ifade etmek', 'Expressing romantic interest respectfully', 'Net, kısa ve geri çekilmeye alan bırakan bir cümle.', 'A clear, short line that leaves room to say no.', 'Kendi cümleni yaz ve "hayır" ihtimalini içine koy.', 'Write your own line that includes room for "no".'],
  ['Tekrar görüşmeyi sormak', 'Asking to meet again', 'Bir kez, somut ve baskısız sor.', 'Ask once, concretely, without pressure.', 'Bir buluşma önerisini bir cümleyle yaz.', 'Write a one-sentence meet-up suggestion.'],
  ['İlgi olmadığını fark etmek', 'Recognising lack of interest', 'Kısa cevaplar, uzaklaşma, kulaklık ve konu değiştirme "şu an değil" olabilir; kesin değildir ama saygıyla çekilmek doğru seçimdir.', 'Short replies, moving away, headphones and topic changes may mean "not now"; not certain, but stepping back respectfully is right.', 'Simülatörde "ilgisiz" karakterle konuş ve nazikçe bitir.', 'Talk to the "disinterested" character and close kindly.'],
  ['Reddedilmeyi kabul etmek', 'Accepting rejection', '"Anladım, iyi günler" — ısrar yok, sitem yok.', '"Got it, have a good day" — no pushing, no guilt-tripping.', 'Reddedilme Toparlanma oyununu oyna.', 'Play Rejection Recovery.'],
  ['Sohbeti zarifçe bitirmek', 'Ending a conversation gracefully', 'Sıcak bir cümleyle kapat; kapıyı aralık bırak.', 'Close warmly; leave the door ajar.', 'Üç farklı kapanış cümlesi yaz.', 'Write three different closing lines.'],
  ['Garip bir etkileşimden duygusal toparlanma', 'Recovering after an awkward interaction', 'Kısa, yapılandırılmış değerlendirme yap ve kendine nazik ol; tekrar tekrar analiz etme.', 'Do a short structured review and be kind; don\'t re-analyse endlessly.', 'Olay Sonrası Değerlendirme\'yi kullan.', 'Use the Post-Event Review.'],
] as string[][]).map(([ttr, ten, itr, ien, ptr, pen], i) => ({ id: 'm' + (i + 1), title: { tr: ttr, en: ten }, idea: { tr: itr, en: ien }, practice: { tr: ptr, en: pen } }));

/** Branching approach scenarios. Each branch is a realistic reply the other person might give. */
export interface Branch { id: string; label: L; reply: L; observable: L; good: L[]; avoid: L[] }
export interface ApproachScenario { id: string; setting: L; thought: L; choices: L[]; branches: Branch[] }
const br = (id: string, label: P, reply: P, observable: P, good: P[], avoid: P[]): Branch => ({ id, label: L2(label), reply: L2(reply), observable: L2(observable), good: good.map(L2), avoid: avoid.map(L2) });
export const APPROACH_SCENARIOS: ApproachScenario[] = [
  {
    id: 'bookstore', setting: L2(['Bir kitapçıdasın. Yakınındaki bir kadın ilgini çekiyor ve kitapları inceliyor.', 'You\'re in a bookstore. A woman nearby catches your interest; she is browsing.']),
    thought: L2(['"Bir şey söylemek istiyorum ama rahatsız edici görünmekten korkuyorum."', '"I want to say something but I\'m afraid of seeming intrusive."']),
    choices: [L2(['Kendi işime devam etmek', 'Carry on with my own browsing']), L2(['Ortam uygunsa kitap hakkında doğal bir soru sormak', 'If the moment fits, ask a natural question about the book']), L2(['Önce kısa bir grounding egzersizi yapmak', 'Do a short grounding exercise first']), L2(['Kendi cümlemi oluşturmak', 'Write my own line']), L2(['Bu durumu şimdilik atlamak', 'Skip this for now'])],
    branches: [
      br('interested', ['İlgi gösteriyor', 'Shows interest'], ['"Evet, okudum! Sonu çok tartışmalıydı. Sen bu türü sever misin?"', '"Yes, I have! The ending was so divisive. Do you like this genre?"'], ['Sana döndü, uzun cevap verdi ve soru sordu.', 'Turned to you, answered at length and asked a question.'], [['Sorusuna dürüstçe cevap ver ve onun görüşünü sor.', 'Answer honestly and ask her view.'], ['Sohbet akarsa doğal bir noktada adını söyle.', 'If it flows, introduce yourself at a natural point.']], [['Hemen numara istemek.', 'Asking for her number right away.'], ['Konuşmayı tek başına sürüklemek.', 'Monologuing.']]),
      br('polite', ['Kısa ve nazik cevap veriyor', 'Short, polite reply'], ['"Hıı, okumadım, kapağı ilginç geldi sadece." (gülümseyip rafa döner)', '"Mm, haven\'t read it, just liked the cover." (smiles, turns back to the shelf)'], ['Kısa ve kibar cevap; dikkatini rafa geri verdi.', 'Short, polite reply; attention back to the shelf.'], [['"Haklısın, kapak güzel. İyi okumalar!" deyip kendi rafına dön.', '"It is a nice cover. Enjoy!" — and return to your shelf.'], ['Bu bir başarısızlık değil; cesur ve saygılı davrandın.', 'This isn\'t failure; you acted bravely and respectfully.']], [['Aynı soruyu farklı biçimde tekrar sormak.', 'Re-asking the same question in a new way.'], ['"Neden kısa kestin?" diye düşünüp saatlerce analiz etmek.', 'Analysing "why so short?" for hours.']]),
      br('busy', ['Meşgul olduğunu söylüyor', 'Says she\'s busy'], ['"Kusura bakma, biraz acelem var."', '"Sorry, I\'m in a bit of a hurry."'], ['Saatine baktı ve cevap kısa oldu.', 'Checked the time; short answer.'], [['"Tabii, kolay gelsin!" deyip geri çekil.', '"Of course — have a good day!" and step back.']], [['"Bir dakika sürer" diye ısrar etmek.', 'Insisting "it\'ll take one minute".']]),
      br('not-interested', ['Konuşmak istemediğini belirtiyor', 'Says she doesn\'t want to talk'], ['"Şu an sohbet etmek istemiyorum, teşekkürler."', '"I\'d rather not chat right now, thanks."'], ['Net bir sözlü sınır.', 'A clear verbal boundary.'], [['"Anladım, iyi günler." — ve hemen saygıyla uzaklaş.', '"Understood, have a good day." — and respectfully move away.'], ['Sonra kendine şefkatli bir cümle söyle.', 'Then tell yourself a kind sentence.']], [['Açıklama istemek.', 'Asking for an explanation.'], ['Kırgınlığını göstermek.', 'Showing hurt or resentment.']]),
      br('natural-end', ['Sohbet doğal biçimde sona eriyor', 'The chat ends naturally'], ['"Neyse, ben kasaya gideyim. Güzel öneriydi, teşekkürler!"', '"Anyway, I\'ll head to the till. Nice tip, thanks!"'], ['Gülümsedi ve sıcak bir kapanış yaptı.', 'Smiled and closed warmly.'], [['"Ben teşekkür ederim, iyi okumalar!"', '"Thank you — happy reading!"'], ['Akış uygunsa ve karşılıklı rahatlık varsa tekrar görüşmeyi bir kez önermek bir seçenek; "hayır" cevabı da saygıyla kabul edilir.', 'If it felt mutually easy, suggesting to meet again once is an option; a "no" is respected.']], [['Onu takip etmek.', 'Following her.']]),
    ],
  },
  {
    id: 'gallery', setting: L2(['Karaköy\'de (kurgusal) bir galeride, biriyle aynı fotoğrafın önündesin.', 'In a (fictional) Karaköy gallery you stand before the same photo as someone else.']),
    thought: L2(['"Ya saçma bir yorum yaparsam?"', '"What if my comment sounds stupid?"']),
    choices: [L2(['Eser hakkında bir gözlem paylaşmak', 'Share an observation about the piece']), L2(['Önce dikkatini esere vermek (iç odaktan çıkmak)', 'First focus on the artwork (out of self-focus)']), L2(['Kendi cümlemi yazmak', 'Write my own line']), L2(['Atlamak', 'Skip'])],
    branches: [
      br('interested', ['İlgi gösteriyor', 'Shows interest'], ['"Ben de tam ışığa bakıyordum! Sanatçının diğer serisini gördün mü?"', '"I was looking at the light too! Have you seen the artist\'s other series?"'], ['Sohbeti sürdüren bir soru sordu.', 'Asked a question that continues the chat.'], [['Merakla devam et; onun gözünden eseri sor.', 'Continue with curiosity; ask how she sees it.']], [['Bilgiçlik taslamak.', 'Lecturing.']]),
      br('polite', ['Kısa cevap', 'Brief reply'], ['"Evet, güzel." (bir sonraki esere geçer)', '"Yes, nice." (moves to the next piece)'], ['Kısa onay ve yer değiştirme.', 'Brief agreement and moving on.'], [['Kendi gezine devam et; cesaretini not et.', 'Continue your visit; note your courage.']], [['Peşinden gidip tekrar konuşmak.', 'Following to talk again.']]),
      br('with-friend', ['Arkadaşı yanına geliyor', 'Her friend joins'], ['"Aa, arkadaşım geldi, iyi geziler!"', '"Oh, my friend\'s here — enjoy the show!"'], ['Sohbet dış bir sebeple bitti.', 'The chat ended for an external reason.'], [['"Size de!" — bu senin değerinle ilgili bir sonuç değil.', '"You too!" — this says nothing about your worth.']], [['Bunu reddedilme olarak kişiselleştirmek.', 'Personalising it as rejection.']]),
    ],
  },
  {
    id: 'cafe-queue', setting: L2(['Kahve sırasında önündeki kişi menüde kararsız kalmış.', 'In a coffee queue, the person ahead can\'t decide.']),
    thought: L2(['"Konuşursam garip bulur."', '"If I speak she\'ll find it odd."']),
    choices: [L2(['Bir öneri paylaşmak', 'Share a recommendation']), L2(['Sessiz kalmak', 'Stay quiet']), L2(['Kendi cümlemi yazmak', 'Write my own line'])],
    branches: [
      br('interested', ['Sohbete açık', 'Open to chat'], ['"Gerçekten mi? O zaman onu deneyeyim. Sen hep onu mu içersin?"', '"Really? I\'ll try that then. Is that your usual?"'], ['Öneriyi aldı ve soru sordu.', 'Took the tip and asked back.'], [['Kısa bir sohbet; sıranız gelince sıcak bir kapanış.', 'A brief chat; a warm close when it\'s your turn.']], [['Sırada uzun bir monolog.', 'A long monologue in the queue.']]),
      br('neutral', ['Nötr', 'Neutral'], ['"Teşekkürler." (siparişini verir)', '"Thanks." (orders)'], ['Kısa teşekkür.', 'A brief thank-you.'], [['Gülümse ve kendi siparişine geç.', 'Smile and order yours.']], [['"Beni beğenmedi" sonucuna atlamak.', 'Jumping to "she didn\'t like me".']]),
    ],
  },
];

export const DIALOGUE_SCENARIOS: { id: string; title: L; critic: L[]; observer: L[]; compassion: L[] }[] = [
  { id: 'approach', title: L2(['Hoşlandığın birine yaklaşmak', 'Approaching someone you like']),
    critic: [L2(['Onunla konuşma. Seni reddederse herkesin önünde küçük düşersin.', 'Don\'t talk to her. If she rejects you, you\'ll be humiliated in front of everyone.']), L2(['Zaten ne diyeceğini bilmiyorsun.', 'You don\'t even know what to say.']), L2(['Gördün mü, gerginsin; bu kesin anlaşılır.', 'See, you\'re tense — it\'ll definitely show.'])],
    observer: [L2(['Reddedilme ihtimali var, fakat bunun herkesin seni yargılayacağı anlamına geldiğini bilmiyoruz.', 'Rejection is possible, but we don\'t know that it means everyone will judge you.']), L2(['Mükemmel bir cümle gerekmiyor; ortamla ilgili bir soru yeterli olabilir.', 'No perfect line is needed; a question about the setting may be enough.']), L2(['Gerginlik genelde dışarıdan sandığından az görünür.', 'Tension usually shows less than you think.'])],
    compassion: [L2(['Kaygılanman anlaşılabilir. Kendine hakaret etmeden de bu durumla yüzleşebilirsin.', 'Your anxiety makes sense. You can face this without insulting yourself.']), L2(['Denemek cesaret ister; sonuç ne olursa olsun bu cesaret senin.', 'Trying takes courage; whatever happens, that courage is yours.']), L2(['Gergin olabilirsin ve yine de nazik, doğal biri olabilirsin.', 'You can be nervous and still be kind and natural.'])] },
  { id: 'meeting', title: L2(['Toplantıda fikir söylemek', 'Speaking up in a meeting']),
    critic: [L2(['Söyleyeceğin şey saçma, herkes fark edecek.', 'What you\'d say is dumb; everyone will notice.']), L2(['Başkası daha iyi söyler, sus.', 'Someone else will say it better — keep quiet.'])],
    observer: [L2(['Fikrin yararlı mı değil mi, söylemeden bilemeyiz.', 'We can\'t know if the idea helps without voicing it.']), L2(['Toplantılarda fikirler sıklıkla tartışılır; bu normal bir süreç.', 'Ideas get debated in meetings; that\'s normal.'])],
    compassion: [L2(['Katkı yapmak istemen değerli. Mükemmel olmak zorunda değil.', 'Wanting to contribute is valuable. It needn\'t be perfect.']), L2(['Sesin titrese bile söylemek istediğini söyleyebilirsin.', 'Even if your voice shakes, you can still say it.'])] },
  { id: 'after-party', title: L2(['Partiden sonra', 'After the party']),
    critic: [L2(['Bütün gece garip davrandın, kimse seni sevmedi.', 'You were weird all night; nobody liked you.']), L2(['O espriyi yapmamalıydın.', 'You shouldn\'t have made that joke.'])],
    observer: [L2(['Üç kişiyle konuştun ve biri sana soru sordu; bunlar gözlem.', 'You talked to three people and one asked you a question — those are observations.']), L2(['Bir esprinin tutmaması tüm akşamı tanımlamaz.', 'One flat joke doesn\'t define the evening.'])],
    compassion: [L2(['Yorgunsun ve zihnin olayları tekrar oynatıyor; bu çok insani.', 'You\'re tired and your mind is replaying — very human.']), L2(['Gitmek bile cesaretti. Bu akşamı kendine nazikçe bırakabilirsin.', 'Even going was brave. You can let tonight rest kindly.'])] },
  { id: 'age', title: L2(['"Bu yaşta hâlâ…" düşüncesi', 'The "at my age still…" thought']),
    critic: [L2(['Bu yaşta böyle olmamalıydın, herkes senden ileride.', 'At your age you shouldn\'t be like this; everyone is ahead.'])],
    observer: [L2(['İnsanlar sosyal becerileri farklı yaşlarda ve hızlarda geliştirir.', 'People develop social skills at different ages and paces.'])],
    compassion: [L2(['Şu an bunun üzerinde çalışıyorsun; bu, kendine verdiğin bir hediye.', 'You\'re working on this now — that\'s a gift to yourself.'])] },
];

export const LISTENING_STORIES: { id: string; story: L; qs: { q: L; options: L[]; correct: number }[]; followUp: L }[] = [
  { id: 'trip', story: L2(['Geçen ay ilk kez tek başıma Lizbon\'a gittim. İlk gün kayboldum ve bir kafede yaşlı bir adam bana haritayı çizdi. O günden sonra her sabah aynı kafeye gittim. Aslında en çok tramvay sesleriyle uyanmayı özlüyorum.', 'Last month I went to Lisbon alone for the first time. On day one I got lost and an old man in a café drew me a map. After that I went to the same café every morning. Honestly, I miss waking to the sound of trams most.']),
    qs: [{ q: L2(['Karakter neyi en çok özlüyor?', 'What does she miss most?']), options: [L2(['Tramvay seslerini', 'The sound of trams']), L2(['Yemekleri', 'The food']), L2(['Müzeleri', 'Museums'])], correct: 0 }, { q: L2(['İlk gün ne oldu?', 'What happened on day one?']), options: [L2(['Kayboldu ve biri harita çizdi', 'Got lost and someone drew a map']), L2(['Uçağı kaçırdı', 'Missed the flight'])], correct: 0 }],
    followUp: L2(['Örnek takip sorusu: "O kafeye seni tekrar tekrar götüren neydi?"', 'Example follow-up: "What kept drawing you back to that café?"']) },
  { id: 'job', story: L2(['Üç yıl muhasebecilik yaptıktan sonra işi bırakıp pastacılık kursuna başladım. Ailem önce çok şaşırdı. Şimdi küçük siparişler alıyorum; en zoru, insanlara fiyat söylemek.', 'After three years in accounting I quit and started a pastry course. My family was shocked at first. Now I take small orders; the hardest part is telling people my prices.']),
    qs: [{ q: L2(['Ona en zor gelen şey ne?', 'What does he find hardest?']), options: [L2(['Fiyat söylemek', 'Telling prices']), L2(['Pasta yapmak', 'Baking']), L2(['Erken kalkmak', 'Waking early'])], correct: 0 }, { q: L2(['Önceki mesleği?', 'Previous job?']), options: [L2(['Muhasebeci', 'Accountant']), L2(['Öğretmen', 'Teacher'])], correct: 0 }],
    followUp: L2(['Örnek takip sorusu: "Fiyat söylemeyi zorlaştıran şey ne sence?"', 'Example follow-up: "What makes stating prices hard for you?"']) },
  { id: 'dog', story: L2(['Köpeğimi barınaktan aldığımda çok korkaktı, kimseye yaklaşmıyordu. Her akşam parkta aynı banka oturduk. Bir gün kendi kendine bir çocuğun yanına gitti. O gün çok duygulandım.', 'When I adopted my dog from the shelter she was very fearful and avoided everyone. Every evening we sat on the same park bench. One day she walked up to a child on her own. I was so moved that day.']),
    qs: [{ q: L2(['Köpek başlangıçta nasıldı?', 'What was the dog like at first?']), options: [L2(['Çok korkak', 'Very fearful']), L2(['Çok enerjik', 'Very energetic'])], correct: 0 }, { q: L2(['Karakteri en çok ne duygulandırdı?', 'What moved her most?']), options: [L2(['Köpeğin kendiliğinden bir çocuğa yaklaşması', 'The dog approaching a child by herself']), L2(['Barınağa gitmek', 'Going to the shelter'])], correct: 0 }],
    followUp: L2(['Örnek takip sorusu: "O banka her akşam gitmek nasıl bir rutindi?"', 'Example follow-up: "What was that evening bench routine like?"']) },
];

export const RUM_KINDS: { id: string; label: L; desc: L }[] = [
  { id: 'problem', label: L2(['Problem çözme', 'Problem solving']), desc: L2(['Somut bir soruna seçenek ve adım üretiyor.', 'Producing options and steps for a concrete problem.']) },
  { id: 'reflection', label: L2(['Yansıtma', 'Reflection']), desc: L2(['Merakla anlamaya çalışıyor; yeni bir bakış çıkıyor.', 'Curious understanding; a new perspective emerges.']) },
  { id: 'rumination', label: L2(['Ruminasyon', 'Rumination']), desc: L2(['Aynı olumsuz olayı tekrar tekrar, çözüm olmadan düşünmek.', 'Repeating the same negative event without resolution.']) },
  { id: 'worry', label: L2(['Verimsiz endişe', 'Unproductive worry']), desc: L2(['"Ya olursa?" zincirleri; eyleme dönüşmüyor.', '"What if?" chains that don\'t become action.']) },
  { id: 'actionable', label: L2(['Eyleme dönük kaygı', 'Actionable concern']), desc: L2(['Gerçek bir risk var ve şu an yapılabilecek bir adım var.', 'A real risk with a step you can take now.']) },
  { id: 'uncontrollable', label: L2(['Kontrol dışı belirsizlik', 'Uncontrollable uncertainty']), desc: L2(['Sonuç senin elinde değil; bilmeden yaşamayı gerektiriyor.', 'The outcome isn\'t in your hands; it requires living without knowing.']) },
];

export const PROFILE_AREAS: { id: string; label: L }[] = ([
  ['rejection', 'Reddedilme korkusu', 'Fear of rejection'], ['judgment', 'Yargılanma korkusu', 'Fear of judgment'], ['embarrassment', 'Utanma korkusu', 'Fear of embarrassment'], ['silence', 'Sessizlik korkusu', 'Fear of silence'],
  ['incompetent', 'Yetersiz görünme korkusu', 'Fear of looking incompetent'], ['unattractive', 'Çekici bulunmama korkusu', 'Fear of being unattractive'], ['conflict', 'Çatışma korkusu', 'Fear of conflict'], ['uncertainty', 'Belirsizlik korkusu', 'Fear of uncertainty'],
  ['criticism', 'Eleştiri korkusu', 'Fear of criticism'], ['pleasing', 'İnsanları memnun etme', 'People pleasing'], ['perfectionism', 'Mükemmeliyetçilik', 'Perfectionism'], ['approval', 'Onay arayışı', 'Approval seeking'],
  ['avoidance', 'Kaçınma', 'Avoidance'], ['rumination', 'Ruminasyon', 'Rumination'], ['selfFocus', 'Kendine odaklı dikkat', 'Self-focused attention'], ['critic', 'İç eleştirmen yoğunluğu', 'Inner critic intensity'],
  ['selfConscious', 'Sosyal öz bilinç', 'Social self-consciousness'], ['emotionalAvoid', 'Duygusal kaçınma', 'Emotional avoidance'], ['needs', 'İhtiyaçları ifade etme güçlüğü', 'Difficulty expressing needs'], ['boundaries', 'Sınır koruma güçlüğü', 'Difficulty maintaining boundaries'],
] as string[][]).map(([id, tr, en]) => ({ id, label: { tr, en } }));
/** Default concept links for the Personal Fear Map (system-suggested; user can accept/reject). */
export const FEAR_MAP_CENTER = 'rejection-fear';

export const PHASES: { n: number; from: number; to: number; title: L; topics: L[]; route: string }[] = [
  { n: 1, from: 1, to: 7, title: L2(['Farkındalık ve Dengelenme', 'Awareness & Stabilization']), topics: [L2(['Korku mekanizmalarını tanıma', 'Understanding fear mechanisms']), L2(['İç eleştirmeni fark etme', 'Noticing the inner critic']), L2(['Düşünce ve gerçek ayrımı', 'Thought vs fact']), L2(['Grounding', 'Grounding']), L2(['Küçük sosyal davranışlar', 'Small social actions']), L2(['Değerleri belirleme', 'Clarifying values'])], route: '/academy/fear-alarm' },
  { n: 2, from: 8, to: 21, title: L2(['Bilişsel Özgürlük', 'Cognitive Freedom']), topics: [L2(['Bilişsel çarpıtmalar', 'Cognitive distortions']), L2(['Zihin okuma', 'Mind reading']), L2(['Felaketleştirme', 'Catastrophizing']), L2(['Kendine yönelik eleştiriler', 'Self-criticism']), L2(['Bilişsel ayrışma', 'Cognitive defusion']), L2(['Davranışsal deneyler', 'Behavioural experiments']), L2(['Belirsizliğe alan açma', 'Making room for uncertainty'])], route: '/critic' },
  { n: 3, from: 22, to: 45, title: L2(['Sosyal Genişleme', 'Social Expansion']), topics: [L2(['Sohbet başlatma', 'Starting conversations']), L2(['Sosyal ortamlara katılma', 'Joining social settings']), L2(['Dikkat eğitimi', 'Attention training']), L2(['Doğal iletişim', 'Natural communication']), L2(['Fikir ifade etme', 'Expressing opinions']), L2(['Sosyal simülasyonlar', 'Social simulations'])], route: '/sim' },
  { n: 4, from: 46, to: 70, title: L2(['Romantik ve Kişilerarası Özgüven', 'Romantic & Interpersonal Confidence']), topics: [L2(['Yaklaşma korkusu', 'Approach anxiety']), L2(['Reddedilme korkusu', 'Fear of rejection']), L2(['Karşılıklı ilgi', 'Mutual interest']), L2(['Romantik ilgiyi ifade etme', 'Expressing romantic interest']), L2(['Sağlıklı sınırlar', 'Healthy boundaries']), L2(['Duygusal toparlanma', 'Emotional recovery'])], route: '/approach' },
  { n: 5, from: 71, to: 90, title: L2(['Bütünleşme ve Özgürlük', 'Integration & Freedom']), topics: [L2(['Bağımsız pratik', 'Independent practice']), L2(['Anlamlı sosyal ilişkiler', 'Meaningful relationships']), L2(['Değerlerle uyumlu yaşam', 'Values-aligned living']), L2(['Hayattan keyif alma', 'Enjoying life']), L2(['Kendi araçlarını oluşturma', 'Building your own tools']), L2(['Zor günler için kişisel plan', 'Personal plan for hard days'])], route: '/manual' },
];

export const THOUGHT_EXAMPLES: L[] = [
  ['Gidip konuşursam aptal gibi görüneceğim.', 'If I go and talk, I\'ll look stupid.'], ['Beni kesin reddedecek.', 'She\'ll definitely reject me.'], ['İnsanlar ne kadar özgüvensiz olduğumu anlayacak.', 'People will see how insecure I am.'],
  ['Herkes benden daha iyi.', 'Everyone is better than me.'], ['Bu yaşta hâlâ böyle olmamalıyım.', 'At my age I shouldn\'t still be like this.'], ['Yeterince başarılı değilim.', 'I\'m not successful enough.'],
  ['Söyleyecek ilginç bir şeyim yok.', 'I have nothing interesting to say.'], ['Bir hata yaparsam her şey mahvolur.', 'If I make a mistake, everything is ruined.'], ['İnsanların beni beğenmesini sağlamalıyım.', 'I must make people like me.'],
].map((p) => L2(p as P));

export const SOCRATIC: L[] = [
  ['Bu düşüncenin kesin doğru olduğunu nereden biliyorsun?', 'How do you know this thought is definitely true?'], ['Gerçekte neyi gözlemledin?', 'What did you actually observe?'], ['Hangi kısmı tahmin ediyorsun?', 'Which part are you predicting?'],
  ['Aynı durum bir arkadaşının başına gelse ne düşünürdün?', 'If this happened to a friend, what would you think?'], ['En olası sonuç ne olabilir?', 'What is the most likely outcome?'], ['Kötü sonuç gerçekleşse bununla başa çıkabilir misin?', 'If the bad outcome happened, could you cope?'],
].map((p) => L2(p as P));

export const FEAR_CHAIN: { id: string; label: L; hint: L }[] = [
  { id: 'situation', label: L2(['Durum', 'Situation']), hint: L2(['Bir kafede hoşlandığım bir kadını görüyorum ancak konuşmaya gidemiyorum.', 'I see a woman I like in a café but can\'t go and talk.']) },
  { id: 'thought', label: L2(['Otomatik düşünce', 'Automatic thought']), hint: L2(['"Gidersem rahatsız ederim, reddeder."', '"If I go I\'ll bother her; she\'ll reject me."']) },
  { id: 'body', label: L2(['Bedensel tepki', 'Body reaction']), hint: L2(['Kalp çarpıntısı, sıcaklık, mide düğümü.', 'Racing heart, heat, knotted stomach.']) },
  { id: 'emotion', label: L2(['Duygu', 'Emotion']), hint: L2(['Kaygı, utanç.', 'Anxiety, shame.']) },
  { id: 'avoidance', label: L2(['Kaçınma', 'Avoidance']), hint: L2(['Telefona bakıp oturmaya devam etmek.', 'Looking at my phone and staying seated.']) },
  { id: 'relief', label: L2(['Kısa süreli rahatlama', 'Short-term relief']), hint: L2(['Gerginlik azalıyor.', 'The tension eases.']) },
  { id: 'maintain', label: L2(['Korkunun devam etmesi', 'Fear maintained']), hint: L2(['"Gitmemek beni kurtardı" öğrenmesi; bir dahaki sefere daha zor.', 'Learning "not going saved me"; harder next time.']) },
];

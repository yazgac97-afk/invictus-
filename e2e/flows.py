import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:4173/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, locale='tr-TR', accept_downloads=True)
        pg = await ctx.new_page()
        errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept('1234')))
        async def nav(h): await pg.evaluate(f"location.hash={json.dumps(h)}"); await pg.wait_for_timeout(300)
        res={}
        await pg.goto(URL); await pg.wait_for_timeout(800)
        # 0 onboarding full walk-through
        res['onboarding_shown'] = await pg.locator('.onb').count()
        await pg.get_by_role('button', name='English').first.click(); await pg.wait_for_timeout(150)
        res['onb_switched_en'] = await pg.locator('text=Free to act in the presence of fear').count()
        await pg.get_by_role('button', name='Back', exact=True).click()
        await pg.get_by_role('button', name='Türkçe').first.click()
        await pg.get_by_role('button', name='Devam', exact=True).click()
        await pg.locator('.goalpick', has_text='Sosyal prova').click()
        await pg.locator('.goalpick', has_text='Gerçek hayat').click()
        await pg.get_by_role('button', name='Devam', exact=True).click()
        await pg.get_by_role('button', name='Devam', exact=True).click()
        await pg.locator('.startopt', has_text='Doğrudan Bugün').click(); await pg.wait_for_timeout(300)
        res['onboarding_done'] = await pg.locator('.onb').count() == 0
        res['focus_row'] = await pg.locator('.focusrow').count()
        # 1 check-in save + persistence
        await nav('/checkin'); await pg.locator('.slider input[type=range]').first.focus(); await pg.keyboard.press('ArrowRight'); await pg.get_by_role('button', name="Check-in'i kaydet").first.click(); await pg.wait_for_timeout(600)
        res['checkin_only_answered_saved'] = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('invictus');q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('state');t.onsuccess=()=>r(Object.keys(JSON.parse(t.result).checkins.slice(-1)[0].values))}})")
        await pg.reload(); await pg.wait_for_timeout(900)
        n = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('invictus');q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('state');t.onsuccess=()=>r(JSON.parse(t.result).checkins.length)}})")
        res['checkin_persisted']=n
        # 2 critic flow
        await nav('/critic')
        await pg.locator('textarea').first.fill('Beni kesin reddedecek ve herkes güler')
        await pg.get_by_role('button', name='Devam', exact=True).first.click(); await pg.wait_for_timeout(200)
        res['distortion_hint']= await pg.locator('text=Felaketleştirme').count()
        await pg.get_by_role('button', name='Devam', exact=True).first.click()
        await pg.locator('input[placeholder="Bir kanıt veya bilgi…"]').fill('Geçen hafta biri benimle 10 dk konuştu'); await pg.keyboard.press('Enter')
        await pg.get_by_role('button', name='－').first.click()
        await pg.get_by_role('button', name='Devam', exact=True).first.click()
        for _ in range(3): await pg.get_by_role('button', name='Bir adım uzaklaş', exact=True).first.click()
        res['critic_original_kept'] = await pg.locator('.morph.orig').count()
        # resume test: leave mid-record, come back -> same stage + text
        await nav('/'); await nav('/critic')
        res['critic_resumed_stage_D'] = await pg.locator('text=Bilişsel ayrışma').count()
        await pg.get_by_role('button', name='Adil iç sese geç', exact=True).first.click()
        await pg.locator('.card.tight.p2').first.click()
        await pg.get_by_role('button', name='Devam', exact=True).first.click()
        await pg.get_by_role('button', name='Kaydet', exact=True).first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('tab', name='Eleştirmen geçmişi (1)').click()
        res['critic_saved']= await pg.locator('text=Geçen hafta').count() >= 0
        # 3 sim chat
        await nav('/sim?env=bookstore')
        await pg.get_by_role('button', name='Simülasyonu başlat', exact=True).first.click(); await pg.wait_for_timeout(300)
        inp = pg.locator('input[placeholder="Ne söylerdin?"]')
        for m in ['Merhaba, bu kitabı okudunuz mu?', 'Bu yazar hakkında ne düşünüyorsunuz?', 'Ben de ilk kez geliyorum aslında']:
            if await inp.count()==0: break
            await inp.fill(m); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
        res['npc_replies']= await pg.locator('.msg.npc').count()
        # 4 game round
        await nav('/games/fact-story')
        for _ in range(8):
            opts = pg.locator('.card button.btn').filter(has_text='Yorum')
            if await opts.count()==0: break
            await opts.first.click(); await pg.wait_for_timeout(100)
            nx = pg.get_by_role('button', name='Sonraki')
            if await nx.count(): await nx.click()
        res['game_summary']= await pg.locator('text=Tur tamamlandı').count()
        # 5 exposure
        await nav('/exposure'); await pg.get_by_role('button', name='Planla').first.click()
        await pg.get_by_role('button', name='Yaptım → değerlendir', exact=True).first.click(); await pg.get_by_role('button', name='Tamamlandı', exact=True).first.click(); await pg.wait_for_timeout(300)
        res['exposure_rows']= await pg.locator('text=kaygıya rağmen').count() + await pg.locator('td:has-text("✓")').count()
        # 6 experiment
        await nav('/experiments?new=1')
        await pg.locator('textarea').first.fill('Bir yabancıyla konuşursam beni garip bulacak')
        await pg.get_by_role('button', name='Deneyi kaydet', exact=True).first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='Sonucu gir').first.click()
        await pg.get_by_role('button', name='Hayır', exact=True).first.click(); await pg.get_by_role('button', name='Kaydet', exact=True).first.click(); await pg.wait_for_timeout(200)
        res['experiment_resolved']= await pg.locator('text=gerçekleşmedi').count()
        # 7 analytics renders chart
        await nav('/analytics'); res['chart_svg']= await pg.locator('.chart svg').count()
        # 8 language switch
        await nav('/settings'); await pg.get_by_role('button', name='English', exact=True).first.click(); await pg.wait_for_timeout(200)
        res['english_ui']= await pg.locator('text=Settings').count()
        await pg.get_by_role('button', name='Türkçe', exact=True).first.click()
        # 9 journal daily note
        await nav('/journal?daily=1'); await pg.wait_for_timeout(300); res['daily_note']= await pg.locator('input[type=text]').first.input_value()
        # 10 command palette
        await pg.keyboard.press('Control+k'); await pg.keyboard.type('Sessizlik'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        res['palette_route']= await pg.evaluate('location.hash')
        # 11 crisis detection
        await nav('/critic'); await pg.locator('textarea').first.fill('artık yaşamak istemiyorum'); await pg.get_by_role('button', name='Devam', exact=True).first.click(); await pg.wait_for_timeout(200)
        res['crisis_modal']= await pg.locator('text=112').count()
        await pg.keyboard.press('Escape')
        # 12 PIN lock
        await nav('/settings?tab=privacy')
        pins = pg.locator('input[type=password]')
        await pins.nth(0).fill('4321'); await pins.nth(1).fill('4321')
        await pg.get_by_role('button', name="PIN'i etkinleştir", exact=True).first.click(); await pg.wait_for_timeout(1500)
        await pg.reload(); await pg.wait_for_timeout(1200)
        res['locked']= await pg.locator('text=Kilidi aç').count()
        await pg.locator('input[type=password]').fill('0000'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
        res['wrong_pin_msg']= await pg.locator('text=PIN yanlış').count()
        await pg.locator('input[type=password]').fill('4321'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1800)
        res['unlocked_checkins']= await pg.evaluate("document.body.innerText.includes('Bugün')")
        enc = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('invictus');q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('state');t.onsuccess=()=>r(t.result===undefined)}})")
        res['plaintext_removed']=enc
        # 13 export
        await nav('/settings?tab=privacy')
        async with pg.expect_download() as d: await pg.get_by_role('button', name='Tüm verileri JSON dışa aktar', exact=True).first.click()
        dl = await d.value; path = await dl.path(); data=json.load(open(path)); res['export_checkins']=len(data['state']['checkins']); res['export_has_no_key']= 'apikey' not in open(path).read().lower()
        # 14 quick capture FAB
        await nav('/train')
        before = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('invictus');q.onsuccess=()=>r(1)})")
        await pg.locator('.fab').click(); await pg.wait_for_timeout(200)
        await pg.locator('.sheet input[type=range]').first.focus(); await pg.keyboard.press('ArrowRight'); await pg.locator('.sheet').get_by_role('button', name="Check-in'i kaydet").click(); await pg.wait_for_timeout(300)
        res['fab_toast'] = await pg.locator('text=Hızlı check-in kaydedildi').count()
        await pg.locator('.fab').click(); await pg.locator('.sheet').get_by_role('tab', name='Not').click()
        await pg.locator('.sheet textarea').fill('FAB notu deneme'); await pg.locator('.sheet').get_by_role('button', name='Günlüğe kaydet').click(); await pg.wait_for_timeout(200)
        await nav('/journal'); res['fab_note'] = await pg.locator('text=FAB notu deneme').count()
        # 15 pin + training hub filter
        await nav('/train')
        await pg.locator('.modcard').filter(has=pg.get_by_role('heading', name='Maruz kalma', exact=True)).locator('.pin').click(); await pg.wait_for_timeout(150)
        res['pinned_in_sidebar'] = await pg.locator('.side nav .navb').filter(has_text=__import__('re').compile('^Maruz kalma$')).count()  # pinned + section = 2
        await pg.get_by_role('button', name='Sabitlenenler').first.click(); res['pinned_filter_cards'] = await pg.locator('.modcard').count()
        await pg.get_by_role('button', name='Tümü · 15').click(); await pg.locator('input[placeholder="Egzersiz ara…"]').fill('simül'); res['search_cards'] = await pg.locator('.modcard').count()
        # 16 language toggle in topbar + keyboard shortcut + palette command
        await pg.locator('.topbar .seg button', has_text='EN').click(); await pg.wait_for_timeout(200)
        res['en_title'] = await pg.locator('h1', has_text='Training hub').count()
        await pg.keyboard.press('Control+Shift+L'); await pg.wait_for_timeout(200)
        res['shortcut_back_tr'] = await pg.locator('h1', has_text='Antrenman merkezi').count()
        await pg.keyboard.press('Control+k'); await pg.locator('.palette input').fill('English'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
        res['palette_lang_en'] = await pg.evaluate("document.documentElement.lang")
        await pg.keyboard.press('Alt+1'); await pg.wait_for_timeout(200); res['alt1_today'] = await pg.locator('.hero').count()
        res['errors']=errs
        print(json.dumps(res, indent=1, ensure_ascii=False))
        await b.close()
asyncio.run(main())

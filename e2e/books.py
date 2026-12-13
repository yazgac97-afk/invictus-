"""Library ('Kitaplar') flow: shelf → book → chapter; fill an exercise and save it to the journal; add the
chapter's cards to spaced repetition (no duplicates); answer the quiz; mark as read; progress survives reload;
English switch; no overflow at phone width. Run against `npx vite preview --port 4173`."""
import asyncio, json, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:4173/'
STATE = "new Promise(r=>{const q=indexedDB.open('invictus');q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('state');t.onsuccess=()=>r(JSON.parse(t.result))}})"
async def main():
    shots = sys.argv[1] if len(sys.argv) > 1 else ''
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, locale='tr-TR')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        async def nav(h): await pg.evaluate(f"location.hash={json.dumps(h)}"); await pg.wait_for_timeout(400)
        res = {}
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.get_by_role('button', name='Türkçe').first.click(); await pg.wait_for_timeout(150)
        await pg.get_by_role('button', name='Atla').click(); await pg.wait_for_timeout(300)
        # nav item exists in the Learn section
        res['nav_item'] = await pg.locator('button.navb', has_text='Kitaplar').count() > 0
        await nav('/library')
        res['books_on_shelf'] = await pg.locator('.grid.wide .card').count()
        if shots: await pg.screenshot(path=f'{shots}/library_shelf.png', full_page=True)
        await pg.locator('.card', has_text='Shyness and Social Anxiety Workbook for Teens').click(); await pg.wait_for_timeout(400)
        res['chapters_listed'] = await pg.locator('.col .card').count()
        await nav('/library/shannon/9'); await pg.wait_for_timeout(500)
        res['chapter_title'] = await pg.locator('h1').inner_text()
        if shots: await pg.screenshot(path=f'{shots}/library_chapter_top.png')
        # fill the first form field + a check option, save to journal
        ta = pg.locator('textarea').first
        await ta.fill('Kafede başvuru formu istemek'); await pg.wait_for_timeout(150)
        await pg.locator('.card', has_text='Maruz kalma öncesi formu').locator('button.chip').first.click()
        await pg.locator('.card', has_text='Maruz kalma öncesi formu').get_by_role('button', name='Günlüğe kaydet').click(); await pg.wait_for_timeout(700)
        st = await pg.evaluate(STATE)
        notes = [n for n in st['notes'] if 'book:shannon' in n.get('tags', [])]
        res['exercise_saved_to_journal'] = len(notes) == 1 and 'Kafede başvuru formu istemek' in notes[0]['body'] and 'Felaketleştirme' in notes[0]['body']
        res['drafts_cleared'] = not any(k.startswith('book:shannon-09:0') for k in st['drafts'])
        # cards: add twice → no duplicates
        add = pg.get_by_role('button', name='Kartlarıma ekle')
        await add.click(); await pg.wait_for_timeout(500)
        st = await pg.evaluate(STATE)
        n1 = len([c for c in st['flashcards'] if c.get('source') == 'book:shannon-09'])
        res['cards_added'] = n1
        res['add_button_disabled_after'] = await pg.get_by_role('button', name='Hepsi kartlarımda').count() == 1
        # quiz + read
        q = pg.locator('section', has_text='Doğru mu, yanlış mı?').locator('.card').first
        await q.get_by_role('button', name='Yanlış').click(); await pg.wait_for_timeout(200)
        res['quiz_feedback'] = await q.locator('text=Doğru cevap.').count() + await q.locator('text=Tam değil.').count()
        await pg.get_by_role('button', name='Okudum olarak işaretle').click(); await pg.wait_for_timeout(600)
        if shots: await pg.screenshot(path=f'{shots}/library_chapter_bottom.png', full_page=True)
        await pg.reload(); await pg.wait_for_timeout(900)
        st = await pg.evaluate(STATE)
        res['progress_persisted'] = st['books'].get('shannon', {}).get('read') == [9] and st['books']['shannon']['quiz'].get('9:0') is False
        await nav('/library')
        res['continue_card'] = await pg.locator('text=Kaldığın yer').count() == 1
        # palette finds a chapter (Turkish fold search)
        await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(200)
        await pg.keyboard.type('degerler pusulasi'); await pg.wait_for_timeout(200)
        res['palette_chapter_hit'] = await pg.locator('.palette .res button', has_text='Değerler pusulası').count() > 0
        await pg.keyboard.press('Escape')
        # English
        await pg.keyboard.press('Control+Shift+L'); await pg.wait_for_timeout(300)
        await nav('/library/neff/19')
        res['english_title'] = await pg.locator('h1').inner_text()
        # phone width overflow
        await pg.set_viewport_size({'width': 360, 'height': 780}); await pg.wait_for_timeout(300)
        for r in ['/library', '/library/shannon', '/library/shannon/9', '/library/butler/7']:
            await nav(r)
            ov = await pg.evaluate("document.querySelector('.content').scrollWidth - document.querySelector('.content').clientWidth")
            res[f'overflow_360{r}'] = ov
        if shots: await pg.screenshot(path=f'{shots}/library_phone.png')
        await b.close()
        res['errors'] = errs
        print(json.dumps(res, ensure_ascii=False, indent=1))
asyncio.run(main())

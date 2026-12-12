"""0.3 regression checks for the four required fixes + key flows, through the real UI. Uses a separate demo profile (fresh browser context)."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:4173/'
SEED = json.load(open('e2e/fixtures/demo-state.json'))
OUT = '/tmp/v03'; import os; os.makedirs(OUT, exist_ok=True)
res = {}

async def seed(pg, patch=None):
    st = json.loads(json.dumps(SEED))
    if patch: patch(st)
    await pg.goto(URL); await pg.wait_for_timeout(400)
    await pg.evaluate("""(s) => new Promise((res) => { const r = indexedDB.open('invictus', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(s, 'state'); tx.oncomplete = () => res(1); }; })""", json.dumps(st))
    await pg.reload(); await pg.wait_for_timeout(700)

async def nav(pg, r, w=500): await pg.evaluate(f"location.hash = '#{r}'"); await pg.wait_for_timeout(w)

LABEL_OVERLAP = """() => { const b = [...document.querySelectorAll('.glabel')].map(e => e.getBoundingClientRect()); let o = 0;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const a = b[i], c = b[j]; if (a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1) o++; }
  const fs = [...document.querySelectorAll('.glabel')].map(e => parseFloat(getComputedStyle(e).fontSize)); return { n: b.length, overlaps: o, minFont: Math.min(...fs) }; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        # ---- A + B: Today at 1440, seed with records on 8 consecutive calendar days
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, locale='tr-TR'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        def eight(st):
            import time
            now = time.time() * 1000
            st['checkins'] = [c for c in st['checkins']]
            for d in range(8):
                st['games'].append({'id': f'g8-{d}', 'ts': now - d * 86400000 - 3600000 * (0 if d < 7 else -2), 'game': 'fact-story', 'level': 1, 'correct': 1, 'total': 1, 'items': []})
        await seed(pg, eight)
        await nav(pg, '/')
        hero_pri = await pg.locator('.hero .btn.pri').count()
        top_pri = await pg.evaluate("() => [...document.querySelectorAll('.content .btn.pri')].filter(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.width > 0; }).length")
        res['A_primary_buttons_in_view'] = top_pri; res['A_hero_primary'] = hero_pri
        res['A_step_label'] = await pg.locator('.hero .tag').first.inner_text()
        days = await pg.locator('.weekpanel .wk').first.locator('strong').inner_text()
        res['B_practice_days'] = days
        res['B_dots'] = await pg.locator('.weekpanel .dots7 span').count()
        await pg.screenshot(path=f'{OUT}/today-1440.png')
        # not-now options + mode confirm
        await pg.get_by_role('button', name='Şu an uygun değilim').click(); res['A_notnow_opts'] = await pg.locator('.notnow .btn').count()
        await pg.locator('.seg.modes button').nth(2).click(); res['A_mode_confirm_shown'] = await pg.get_by_role('button', name='Modu değiştir').count()
        await pg.get_by_role('button', name='Vazgeç').click()
        # ---- C: knowledge map with right panel open at 1440
        await pg.evaluate("() => {}")
        await nav(pg, '/map?c=mind-reading', 700)
        res['C_list_default'] = await pg.locator('.rows .rowbtn').count()
        await pg.get_by_role('button', name=re.compile('Grafik')).click(); await pg.wait_for_timeout(600)
        res['C_focus_1440_panel'] = await pg.evaluate(LABEL_OVERLAP)
        await pg.screenshot(path=f'{OUT}/map-focus-1440-panel.png')
        await pg.get_by_role('button', name='Tam ağ').click(); await pg.wait_for_timeout(500)
        res['C_full_1440_panel'] = await pg.evaluate(LABEL_OVERLAP)
        await pg.get_by_role('button', name='Yakınlaştır').click(); await pg.get_by_role('button', name='Yakınlaştır').click(); await pg.wait_for_timeout(300)
        res['C_full_zoomed'] = await pg.evaluate(LABEL_OVERLAP)
        await pg.screenshot(path=f'{OUT}/map-full-1440-panel.png')
        sel_before = await pg.locator('.gnode[aria-pressed=true]').count()
        await pg.get_by_role('button', name='Seçimi ortala').click(); await pg.wait_for_timeout(200)
        res['C_selection_kept_after_pan'] = sel_before == await pg.locator('.gnode[aria-pressed=true]').count() == 1
        # keyboard selection
        await pg.locator('.gnode').nth(3).focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        res['C_keyboard_select'] = await pg.locator('.gnode[aria-pressed=true]').count()
        # ---- D: simulator goodbye observation
        await nav(pg, '/sim', 600)
        await pg.get_by_role('button', name='Simülasyonu başlat').click(); await pg.wait_for_timeout(700)
        box = pg.get_by_placeholder('Ne söylerdin?')
        for m in ['Merhaba, bu kahveyi daha önce denediniz mi?', 'Ben ilk kez geldim, ne önerirsiniz?', 'Güzel seçim, teşekkürler! Keyifli günler.']:
            if await box.count() == 0: break
            await box.fill(m); await box.press('Enter'); await pg.wait_for_timeout(900)
        obs = await pg.locator('.obs').all_inner_texts()
        npc = await pg.locator('.msg.npc').all_inner_texts()
        res['D_pairs'] = list(zip([n.split('\n')[-2] if '\n' in n else n for n in npc], obs))[-3:]
        bad = 0
        for n, o in zip(npc, obs):
            spoken = re.sub(r'\([^)]*\)', '', n.split('Gözlemlenebilir')[0])
            if 'soru sordu' in o and '?' not in spoken: bad += 1
            if 'Vedalaş' in o and 'uzun' in o: bad += 1
        res['D_inconsistent'] = bad
        await pg.screenshot(path=f'{OUT}/sim-1440.png', full_page=True)
        # ---- palette Turkish search
        await nav(pg, '/'); await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(200)
        res['P_empty_shows'] = await pg.locator('.palette .res button').count()
        await pg.locator('.palette input').fill('İÇ ELEŞTİRMEN'); await pg.wait_for_timeout(200)
        res['P_tr_upper'] = await pg.locator('.palette .res button').count()
        await pg.locator('.palette input').fill('ic elestirmen'); await pg.wait_for_timeout(200)
        res['P_tr_ascii'] = await pg.locator('.palette .res button').count()
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); res['P_esc_closed'] = await pg.locator('.palette').count() == 0
        # ---- check-in: empty fields stay empty
        await nav(pg, '/checkin'); n0 = await pg.evaluate("() => 0")
        await pg.get_by_role('radio', name=re.compile('Hızlı')).click()
        await pg.locator('.slider input[type=range]').first.focus(); await pg.keyboard.press('ArrowRight')
        res['CI_answered_label'] = await pg.locator('.content .dim.small', has_text='soru yanıtlandı').inner_text()
        await ctx.close()

        # ---- Fold unfolded 884 with panel open
        ctx = await b.new_context(viewport={'width': 884, 'height': 1000}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='tr-TR'); pg = await ctx.new_page()
        await seed(pg, lambda s: s['settings'].update({'rightOpen': True}))
        await nav(pg, '/map?c=mind-reading', 600)
        res['C_884_panel_closed_on_nav'] = await pg.locator('.right').count() == 0
        await pg.get_by_role('button', name=re.compile('Grafik')).click(); await pg.wait_for_timeout(600)
        res['C_focus_884'] = await pg.evaluate(LABEL_OVERLAP)
        await pg.locator('.topbar').get_by_role('button', name='Yardımcı panel').click(); await pg.wait_for_timeout(400)
        res['C_884_panel_is_drawer'] = await pg.evaluate("() => getComputedStyle(document.querySelector('.right')).position")
        await pg.screenshot(path=f'{OUT}/map-884.png')
        await pg.locator('.scrim').first.click(position={'x': 20, 'y': 500}); await pg.wait_for_timeout(300)
        res['C_884_drawer_closed_by_scrim'] = await pg.locator('.right').count() == 0
        await pg.get_by_role('button', name='Tam ağ').click(); await pg.wait_for_timeout(500)
        res['C_full_884'] = await pg.evaluate(LABEL_OVERLAP)
        await pg.screenshot(path=f'{OUT}/map-884-full.png')
        await nav(pg, '/'); await pg.screenshot(path=f'{OUT}/today-884.png')
        await ctx.close()

        # ---- phones 360/412: no horizontal overflow, bottom nav + fab don't overlap
        for w in (360, 412):
            ctx = await b.new_context(viewport={'width': w, 'height': 800}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='tr-TR'); pg = await ctx.new_page()
            await seed(pg, lambda s: s['settings'].update({'rightOpen': False}))
            ov = {}
            for r in ['/', '/train', '/critic', '/sim', '/experiments', '/map', '/analytics', '/settings', '/checkin', '/coach']:
                await nav(pg, r, 400)
                ov[r] = await pg.evaluate("() => { const c = document.querySelector('.content'); return c.scrollWidth - c.clientWidth; }")
            res[f'M{w}_overflow'] = {k: v for k, v in ov.items() if v > 1}
            await nav(pg, '/')
            res[f'M{w}_fab_vs_nav'] = await pg.evaluate("() => { const f = document.querySelector('.fab').getBoundingClientRect(), n = document.querySelector('.bottomnav').getBoundingClientRect(); return f.bottom <= n.top; }")
            await pg.screenshot(path=f'{OUT}/today-{w}.png')
            await pg.locator('.overflow .iconbtn').click(); await pg.wait_for_timeout(200); res[f'M{w}_overflow_menu'] = await pg.locator('.overflow .menu button').count()
            await pg.screenshot(path=f'{OUT}/overflow-{w}.png')
            await ctx.close()
        await b.close()
        res['pageerrors'] = errs
        print(json.dumps(res, ensure_ascii=False, indent=1))
asyncio.run(main())

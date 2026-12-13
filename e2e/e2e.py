import asyncio, sys, json
from playwright.async_api import async_playwright
ROUTES = ['/', '/train', '/checkin', '/day-zero', '/calm', '/coach', '/critic', '/dialogue', '/sim', '/approach', '/lab/rejection', '/exposure', '/missions', '/experiments', '/attention', '/rumination', '/confidence', '/happiness', '/games', '/games/fact-story', '/games/alt-explanations', '/games/silence', '/games/attention-switch', '/games/calibration', '/academy', '/academy/social-anxiety-model', '/journal', '/map', '/map?tab=fear', '/map?tab=profile', '/analytics', '/program', '/weekly', '/manual', '/research', '/voice', '/settings', '/settings?tab=ai', '/settings?tab=privacy', '/settings?tab=notif', '/settings?tab=about', '/library', '/library/hope', '/library/hope/1', '/library/neff/19', '/library/shannon/9', '/library/butler/7', '/library/hendriksen/12', '/library/harris/22']
SIZES = {'cover': (412, 915), 'unfolded': (884, 1000), 'desktop': (1920, 1080)}
async def main():
    shots = sys.argv[1] if len(sys.argv) > 1 else ''
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs = {}
        for name, (w, h) in SIZES.items():
            ctx = await b.new_context(viewport={'width': w, 'height': h}, locale='tr-TR')
            pg = await ctx.new_page()
            cur = {'r': ''}
            pg.on('pageerror', lambda e: errs.setdefault(f"{name}{cur['r']}", []).append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and errs.setdefault(f"{name}{cur['r']}", []).append('console: ' + m.text))
            await pg.goto('http://localhost:4173/')
            await pg.wait_for_timeout(800)
            # first-run onboarding: pick language, then walk through and skip
            if shots: await pg.screenshot(path=f"{shots}/{name}_onboarding.png")
            await pg.get_by_role('button', name='Türkçe').first.click()
            await pg.wait_for_timeout(200)
            if shots: await pg.screenshot(path=f"{shots}/{name}_onboarding2.png")
            await pg.get_by_role('button', name='Atla').click()
            await pg.wait_for_timeout(300)
            for r in ROUTES:
                cur['r'] = r
                await pg.evaluate(f"location.hash = {json.dumps(r)}")
                await pg.wait_for_timeout(250)
                txt = await pg.inner_text('body')
                if 'Something went wrong' in txt: errs.setdefault(f'{name}{r}', []).append('ERROR BOUNDARY')
                # horizontal overflow check
                ov = await pg.evaluate("document.querySelector('.content') ? document.querySelector('.content').scrollWidth - document.querySelector('.content').clientWidth : 0")
                if ov > 4: errs.setdefault(f'{name}{r}', []).append(f'h-overflow {ov}px')
                if shots and r in ['/', '/train', '/critic', '/sim', '/games/fact-story', '/analytics', '/academy/social-anxiety-model', '/map', '/settings?tab=ai', '/calm', '/exposure', '/experiments', '/journal', '/library', '/library/shannon/9']:
                    await pg.screenshot(path=f"{shots}/{name}{r.replace('/', '_').replace('?', '_')}.png")
            await ctx.close()
        await b.close()
        print(json.dumps(errs, indent=1, ensure_ascii=False) if errs else 'NO ERRORS')
asyncio.run(main())

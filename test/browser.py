import asyncio, sys, json
from playwright.async_api import async_playwright
URL = 'file:///home/claude/lumiroll/dist/test.html?autotest=1&speed=' + (sys.argv[2] if len(sys.argv) > 2 else '1')
mode = sys.argv[1] if len(sys.argv) > 1 else 'menu'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
        pg = await ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(5000)
        await pg.screenshot(path='test/shot_menu.png')
        if mode == 'menu':
            for s in ['levels', 'balls', 'shop', 'achievements', 'stats', 'settings']:
                await pg.evaluate(f"window.__app.ui.show('{s}')"); await pg.wait_for_timeout(700)
                await pg.screenshot(path=f'test/shot_{s}.png')
            await pg.evaluate("window.__app.ui.openDetail(0)"); await pg.wait_for_timeout(600); await pg.screenshot(path='test/shot_detail.png')
        elif mode.startswith('shots'):
            # captures en cours de partie pour plusieurs niveaux
            for i in [int(x) for x in sys.argv[3].split(',')]:
                await pg.evaluate(f"""(() => {{ const a = window.__app; for (const m of a.levels) {{}} a.startLevel({i}); }})()""".replace('a.startLevel', "for (const m of [...Array(20).keys()]) a.save.level('L'+String(m+1).padStart(2,'0')).unlocked = true; a.startLevel"))
                await pg.wait_for_timeout(1200)
                await pg.screenshot(path=f'test/shot_ready_{i}.png')
                await pg.evaluate(f"""(() => {{ const a = window.__app, g = a.game; const paths = window.__TEST_PATHS[{i}]; const tx = new Map(paths.map(p => [p[0], p[1]])); let last=-1;
                  g.bot = {{ control(b) {{ const r = Math.floor(b.z+1e-9); if (r !== last) {{ last = r; if (tx.has(r+1)) b.tx = tx.get(r+1); }} }} }};
                  g._go(); a.testClock.t = g.ball.t; }})()""")
                for k, frac in enumerate([0.3, 0.62]):
                    await pg.evaluate(f"""(() => {{ const a = window.__app, g = a.game; const target = g.L.finishRow*{frac}/g.L.speed;
                       const R = a.renderer.render; a.renderer.render = () => {{}};
                       while (g.ball.t < target && g.ball.alive) {{ a.testClock.t = g.ball.t + 1/60; g.frame(1/60); }}
                       a.renderer.render = R; a.testClock.t = g.ball.t; g.frame(1/60); }})()""")
                    await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f'test/shot_play_{i}_{k}.png')
                st = await pg.evaluate("(() => { const g = window.__app.game; return [g.state, g.ball.alive, g.progress(), g.runStats.diamonds]; })()")
                print('level', i, st)
                await pg.evaluate("window.__app.game.quit()")
        elif mode == 'run':
            res = []
            for i in [int(x) for x in sys.argv[3].split(',')]:
                r = await pg.evaluate(f"""(async () => {{ const a = window.__app; for (let m=0;m<20;m++) a.save.level('L'+String(m+1).padStart(2,'0')).unlocked = true; a.startLevel({i});
                  await new Promise(r => setTimeout(r, 400)); const g = a.game; const paths = window.__TEST_PATHS[{i}]; const tx = new Map(paths.map(p => [p[0], p[1]])); let last=-1;
                  g.bot = {{ control(b) {{ const r = Math.floor(b.z+1e-9); if (r !== last) {{ last = r; if (tx.has(r+1)) b.tx = tx.get(r+1); }} }} }};
                  g._go(); a.testClock.t = g.ball.t; let n = 0;
                  // boucle de jeu réelle (frame) avec pas variable, sans attendre le rendu
                  const R = a.renderer.render; a.renderer.render = () => {{}};
                  while (g.state === 'play' && n < 200000) {{ const dt = 1/60 * (0.7 + 0.6*Math.random()); a.testClock.t += dt; g.frame(dt); n++; if (n % 600 === 0) await new Promise(r => setTimeout(r, 0)); }}
                  a.renderer.render = R;
                  return {{ i: {i}, state: g.state, death: g.ball.death, p: g.progress(), dia: g.runStats.diamonds, stars: g.runStats.stars, secret: g.runStats.secret, frames: n }}; }})()""")
                print(json.dumps(r)); res.append(r)
                await pg.wait_for_timeout(2600)
                await pg.screenshot(path=f'test/shot_end_{i}.png')
        print('\n'.join(errs[:30]) or 'aucune erreur console')
        await b.close()
asyncio.run(main())

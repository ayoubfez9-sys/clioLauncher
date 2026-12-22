import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width':390,'height':844})).new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1')
        await pg.wait_for_timeout(4000)
        for i in [0, 5, 10, 13, 19]:
            r = await pg.evaluate("""async (i) => {
              const app = window.__app, lvl = app.levels[i], DUR = 16;
              const E = new app.audio.constructor();
              const AC = window.AudioContext; window.AudioContext = function(){ return new OfflineAudioContext(2, 44100*DUR, 44100); };
              E.ensure(); window.AudioContext = AC;
              const S = lvl.sections; const k = S.findIndex((s, j) => j > 0 && s.energy >= 3);
              const spb = 60 / lvl.bpm * 4; const from = Math.max(0, (S[k].bar - 2) * spb);
              E.startSong(lvl.music, S, from); clearInterval(E.timer);
              let step = E.nextStep;
              while (true) { const when = E.songStart + step * E.stepDur; if (when > DUR - 1) break; const bar = Math.floor(step/16), s = step % 16; for (const e of E.song.barEvents(bar)) if (e.s === s) E._note(e, when); step++; }
              const buf = await E.ctx.startRendering();
              const d = buf.getChannelData(0); let peak = 0, sum = 0; const win = 44100; const rms = [];
              for (let j = 0; j < d.length; j++) { const v = Math.abs(d[j]); if (v > peak) peak = v; sum += d[j]*d[j]; if ((j+1) % win === 0) { rms.push(+(10*Math.log10(sum/win + 1e-12)).toFixed(1)); sum = 0; } }
              return { i, style: lvl.music.style, peak: +peak.toFixed(3), rmsPerSec: rms };
            }""", i)
            print(json.dumps(r))
        print(errs or 'ok')
        await b.close()
asyncio.run(main())

import sys, os, math
from PIL import Image, ImageDraw, ImageFilter
S = 1024
def icon(full=True):
    im = Image.new('RGBA', (S, S))
    d = ImageDraw.Draw(im)
    for y in range(S):  # fond dégradé nuit → rose
        t = y / S
        c = (int(28 + 200 * t**1.6), int(14 + 40 * t), int(80 + 60 * t))
        d.line([(0, y), (S, y)], fill=c + (255,))
    # piste en perspective
    tiles = Image.new('RGBA', (S, S), (0, 0, 0, 0)); td = ImageDraw.Draw(tiles)
    hz = 380
    for row in range(14):
        z0, z1 = row / 14, (row + 1) / 14
        y0 = hz + (S - hz) * (z0 ** 2.2); y1 = hz + (S - hz) * (z1 ** 2.2)
        w0 = 60 + 640 * z0 ** 1.4; w1 = 60 + 640 * z1 ** 1.4
        for col in range(5):
            a0 = -w0 / 2 + w0 * col / 5; b0 = -w0 / 2 + w0 * (col + 1) / 5
            a1 = -w1 / 2 + w1 * col / 5; b1 = -w1 / 2 + w1 * (col + 1) / 5
            g = 6
            shade = 235 if (row + col) % 2 else 215
            td.polygon([(S/2 + a0 + 1, y0 + 1), (S/2 + b0 - 1, y0 + 1), (S/2 + b1 - g * z1, y1 - 2), (S/2 + a1 + g * z1, y1 - 2)], fill=(shade, shade, 255, 255))
    im.alpha_composite(tiles)
    # halo + balle
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    cx, cy, r = 512, 640, 150
    gd.ellipse([cx - r * 1.8, cy - r * 1.8, cx + r * 1.8, cy + r * 1.8], fill=(255, 120, 190, 140))
    glow = glow.filter(ImageFilter.GaussianBlur(60)); im.alpha_composite(glow)
    ball = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    for k in range(r, 0, -2):
        t = k / r
        col = (255, int(255 - 175 * t ** 1.5), int(255 - 100 * t ** 1.5), 255)
        ImageDraw.Draw(ball).ellipse([cx - k - 30 * (1 - t), cy - k - 40 * (1 - t), cx + k - 30 * (1 - t), cy + k - 40 * (1 - t)], fill=col)
    im.alpha_composite(ball)
    # traînée
    tr = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(tr).polygon([(cx - 110, cy + 120), (cx + 110, cy + 120), (cx + 60, S), (cx - 60, S)], fill=(255, 255, 255, 110))
    im.alpha_composite(tr.filter(ImageFilter.GaussianBlur(12)))
    return im
base = icon()
base.convert('RGB').save('tools/out/icon-1024.png')
# iOS
ios = 'ios/App/App/Assets.xcassets/AppIcon.appiconset'
if os.path.isdir(ios):
    for f in os.listdir(ios):
        if f.endswith('.png'): base.convert('RGB').save(os.path.join(ios, f))
# Android
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).ellipse([0, 0, S, S], fill=255)
rnd = base.copy(); rnd.putalpha(mask)
for k, f in dens.items():
    dd = f'android/app/src/main/res/mipmap-{k}'
    if not os.path.isdir(dd): continue
    n = int(48 * f); base.resize((n, n), Image.LANCZOS).save(f'{dd}/ic_launcher.png'); rnd.resize((n, n), Image.LANCZOS).save(f'{dd}/ic_launcher_round.png')
    m = int(108 * f); fg = Image.new('RGBA', (m, m), (0, 0, 0, 0)); inner = int(m * 0.72); fg.paste(base.resize((inner, inner), Image.LANCZOS), ((m - inner) // 2,) * 2)
    full = base.resize((m, m), Image.LANCZOS); full.save(f'{dd}/ic_launcher_foreground.png')
print('ok')

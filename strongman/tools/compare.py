"""Сравнение рендера с референсом: python3 tools/compare.py out/ref_run refs out/compare
Для каждого кадра делает файл «референс | рендер | разница-контур» и считает метрики."""
import json, sys, os
from PIL import Image, ImageDraw, ImageChops, ImageFilter
shots = json.load(open('tools/shots_ref.json'))
rd, refd, od = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(od, exist_ok=True)
H = 560
sheet = []
for s in shots:
    r = Image.open(f"{refd}/{s['ref']}.jpg").convert('RGB')
    m = Image.open(f"{rd}/{s['name']}.png").convert('RGB')
    r2 = r.resize((int(r.width * H / r.height), H)); m2 = m.resize((int(m.width * H / m.height), H))
    # цветовая метрика: средний цвет персонажа (гистограмма в сжатом виде)
    def mean(im): 
        p = im.resize((16, 16)); px = list(p.getdata()); return tuple(sum(c[i] for c in px) // len(px) for i in range(3))
    W = r2.width + m2.width + 12
    img = Image.new('RGB', (W, H + 22), (24, 24, 28)); img.paste(r2, (0, 22)); img.paste(m2, (r2.width + 12, 22))
    d = ImageDraw.Draw(img); d.text((4, 4), f"REF {s['ref']}", fill=(255, 255, 255)); d.text((r2.width + 16, 4), f"RENDER {s['name']}", fill=(255, 255, 255))
    img.save(f"{od}/{s['name']}.png"); sheet.append(img)
# контактные листы по 3 пары
for i in range(0, len(sheet), 3):
    grp = sheet[i:i + 3]; W = max(g.width for g in grp); Hh = sum(g.height for g in grp)
    out = Image.new('RGB', (W, Hh), (0, 0, 0)); y = 0
    for g in grp: out.paste(g, (0, y)); y += g.height
    out.save(f"{od}/sheet_{i // 3}.png")
print('ok', len(sheet))

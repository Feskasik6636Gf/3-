import sys, glob, math
from PIL import Image, ImageDraw
def sheet(prefix, out, cols):
    fs = sorted(glob.glob(f'out/sheets/{prefix}_*.png'), key=lambda f: ['neutral'] and f)
    ims = [Image.open(f) for f in fs]
    w, h = ims[0].size; rows = math.ceil(len(ims) / cols)
    S = Image.new('RGB', (cols * w, rows * (h + 18)), (20, 20, 24)); d = ImageDraw.Draw(S)
    for i, (f, im) in enumerate(zip(fs, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 18); S.paste(im, (x, y + 18)); d.text((x + 6, y + 3), f.split('/')[-1][:-4], fill=(255, 255, 255))
    S.save(out); print(out, S.size)
sheet('pose', 'out/sheet_poses.png', 5); sheet('emo', 'out/sheet_emotions.png', 5); sheet('walk', 'out/sheet_walk.png', 4); sheet('run', 'out/sheet_run.png', 4); sheet('vis', 'out/sheet_visemes.png', 5)

#!/usr/bin/env python3
"""Process source stills into web-ready WebP sizes for juliaavery.com.

Usage:  python3 tools/process-images.py
Inputs: IMG_SRC (default ../../img, the c*.png / bw*.png working copies)
        CLIP_SRC (default /tmp/yt_*.jpg, YouTube thumbnails)
Outputs: assets/img/stills/<id>-<width>.webp, assets/img/clips/<videoid>.webp,
         assets/img/textures/splatter.svg, assets/img/og.jpg
"""
import glob, math, os, random, shutil
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
IMG_SRC = os.environ.get('IMG_SRC', os.path.join(SITE, '..', 'img'))
CLIP_SRC = os.environ.get('CLIP_SRC', '/tmp')
OUT = os.path.join(SITE, 'assets', 'img')
os.makedirs(os.path.join(OUT, 'stills'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'clips'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'textures'), exist_ok=True)

# ---------- stills ----------
for f in sorted(glob.glob(os.path.join(IMG_SRC, '[cb]*.png'))):
    sid = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert('RGB')
    widths = [1280, 640] if im.width >= 1000 else [640]
    for w in widths:
        if w > im.width * 1.0 and w != widths[0]:
            continue
        h = round(im.height * w / im.width)
        # small upscale (<=1.2x) allowed for the retina card size; never more
        if w > im.width and w / im.width > 1.25:
            continue
        r = im.resize((w, h), Image.LANCZOS) if w != im.width else im
        r.save(os.path.join(OUT, 'stills', f'{sid}-{w}.webp'), 'WEBP', quality=80, method=6)

# hero: a wider, softly blurred version of bw05 for large screens (generated from 1320px source)
hero = Image.open(os.path.join(IMG_SRC, 'bw07.png')).convert('RGB')
hero = hero.resize((1920, round(hero.height * 1920 / hero.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
hero.save(os.path.join(OUT, 'hero-1920.webp'), 'WEBP', quality=62, method=6)
hero.resize((960, round(hero.height / 2)), Image.LANCZOS).save(os.path.join(OUT, 'hero-960.webp'), 'WEBP', quality=60, method=6)

# ---------- YouTube thumbnails ----------
for f in sorted(glob.glob(os.path.join(CLIP_SRC, 'yt_*.jpg'))):
    vid = os.path.basename(f)[3:-4]
    im = Image.open(f).convert('RGB')
    h = round(im.height * 640 / im.width)
    im.resize((640, h), Image.LANCZOS).save(os.path.join(OUT, 'clips', f'{vid}.webp'), 'WEBP', quality=74, method=6)

# ---------- splatter texture (generated, very low-opacity crimson) ----------
random.seed(7)
S = 1200
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">',
       '<defs><radialGradient id="g" cx="50%" cy="50%" r="50%">'
       '<stop offset="0" stop-color="#8B0000"/><stop offset="1" stop-color="#C41E3A"/></radialGradient></defs>',
       '<g fill="url(#g)">']
def blob(cx, cy, rx, ry, rot):
    pts = []
    n = 24
    for i in range(n):
        a = 2 * math.pi * i / n
        k = 1 + random.uniform(-0.35, 0.35)
        x = math.cos(a) * rx * k; y = math.sin(a) * ry * k
        c, s = math.cos(rot), math.sin(rot)
        pts.append(f'{cx + x*c - y*s:.1f},{cy + x*s + y*c:.1f}')
    svg.append(f'<polygon points="{" ".join(pts)}"/>')
for _ in range(9):
    blob(random.uniform(150, S-150), random.uniform(150, S-150), random.uniform(40, 150), random.uniform(30, 120), random.uniform(0, 3.14))
for _ in range(260):
    cx, cy = random.gauss(S*0.5, S*0.22), random.gauss(S*0.5, S*0.22)
    r = random.choice([random.uniform(1, 3), random.uniform(1, 3), random.uniform(4, 11)])
    svg.append(f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.1f}"/>')
# a few stretched drips
for _ in range(10):
    cx, cy = random.uniform(0, S), random.uniform(0, S)
    blob(cx, cy, random.uniform(2, 5), random.uniform(14, 46), random.uniform(-0.3, 0.3))
svg.append('</g></svg>')
open(os.path.join(OUT, 'textures', 'splatter.svg'), 'w').write('\n'.join(svg))

# ---------- OG image ----------
og = Image.open(os.path.join(IMG_SRC, 'bw07.png')).convert('RGB')
og = og.resize((1200, round(og.height * 1200 / og.width)), Image.LANCZOS)
top = (og.height - 630) // 2
og = og.crop((0, top, 1200, top + 630)).convert('RGBA')
tint = Image.new('RGBA', og.size, (10, 10, 14, 150))
og = Image.alpha_composite(og, tint)
d = ImageDraw.Draw(og)
try:
    big = ImageFont.truetype(os.path.join(HERE, 'inter-var.ttf'), 96)
    big.set_variation_by_name('ExtraBold')
    small = ImageFont.truetype(os.path.join(HERE, 'inter-var.ttf'), 30)
    small.set_variation_by_name('SemiBold')
except OSError:
    big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 96)
    small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
d.text((80, 330), 'JULIA AVERY', font=small, fill=(74, 144, 226))
d.text((80, 380), 'Short films with a dark twist.', font=big, fill=(232, 230, 227))
og.convert('RGB').save(os.path.join(OUT, 'og.jpg'), 'JPEG', quality=82, optimize=True)

print('images done')

#!/usr/bin/env python3
"""Builds src/xmas-art.css: the Christmas style's paintings and textures as CSS variables holding WebP data URLs.

Sources are in art/xmas. Replace any of them with a new painting of the same subject and run this again:
  tree.jpg      opening titles, a lit tree over presents (portrait)
  village.jpg   welcome screen, a lamplit village street (portrait)
  snowman.jpg   final score, the snowman
  bokeh.jpg     every other screen, out-of-focus tree lights
  santa.webp    Santa cut out on transparency (his visits)
  snowball.webp a snowball splat on transparency
  gift.png      a present on transparency (falling presents, icons)
  face-*.jpg    round portraits: santa, elf, reindeer, snowman
  reindeer.jpg  the reindeer team (parade); elves.jpg two elves (parade)
  presents.jpg  a row of presents (the snowy ground along the bottom)
  wood.jpg, parchment.jpg   textures; lights.svg fairy lights; flakes.svg wrapping-paper snowflakes
The pictures in art/xmas are cut from the user's own reference paintings, with every brand logo, bottle and slogan left out.

Usage: python3 tools/art/make.py   (needs python3 with Pillow and numpy)
"""
import base64, io, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'art', 'xmas')


def webp(im, q, lossless=False):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, lossless=lossless); return b.getvalue()


def fit(im, w=None, h=None):
    if w and h: return im.resize((w, h), Image.LANCZOS)
    if w: return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def feather(im, inset=0.16, blur=0.06):
    """Fade a picture's edges to transparent (for pieces that move over the screen)."""
    im = im.convert('RGBA'); w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum.reduce([xx / w, (w - 1 - xx) / w, yy / h, (h - 1 - yy) / h])
    a = np.clip(d / inset, 0, 1) ** 1.5
    a = np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(max(w, h) * blur))).astype(np.float32) / 255
    arr = np.asarray(im).astype(np.float32); arr[..., 3] *= a
    return Image.fromarray(arr.clip(0, 255).astype('uint8'), 'RGBA')


def fade_top(im, frac=0.45):
    im = im.convert('RGBA'); w, h = im.size
    a = np.clip(np.arange(h, dtype=np.float32) / (h * frac), 0, 1)[:, None] ** 1.3
    arr = np.asarray(im).astype(np.float32); arr[..., 3] *= a
    return Image.fromarray(arr.clip(0, 255).astype('uint8'), 'RGBA')


def src(name): return Image.open(os.path.join(SRC, name))


def main():
    art = {}
    art['tree'] = webp(fit(src('tree.jpg').convert('RGB'), w=480), 70)
    art['village'] = webp(fit(src('village.jpg').convert('RGB'), w=412), 70)
    art['snowman'] = webp(fit(src('snowman.jpg').convert('RGB'), w=520), 66)
    art['bokeh'] = webp(fit(src('bokeh.jpg').convert('RGB'), w=240), 60)
    art['santa'] = webp(fit(src('santa.webp').convert('RGBA'), w=560), 80)
    art['splat'] = webp(fit(src('snowball.webp').convert('RGBA'), w=300), 85)
    art['gift'] = webp(fit(src('gift.png').convert('RGBA'), w=200), 85)
    for f in ('santa', 'elf', 'reindeer', 'snowman'):
        art['f-' + f] = webp(fit(src(f'face-{f}.jpg').convert('RGB'), w=128, h=128), 78)
    deer = src('reindeer.jpg').convert('RGB'); deer = deer.crop((0, 330, deer.width, 930))       # the whole team, nose to tail
    art['deer'] = webp(feather(fit(deer, w=520)), 72)
    art['elves'] = webp(feather(fit(src('elves.jpg').convert('RGB'), w=400)), 72)
    pres = src('presents.jpg').convert('RGB'); pres = pres.crop((180, 0, pres.width, pres.height))
    art['presents'] = webp(fade_top(fit(pres, w=720)), 66)
    art['wood'] = webp(fit(src('wood.jpg').convert('RGB'), w=600), 65)
    art['parch'] = webp(fit(src('parchment.jpg').convert('RGB'), w=360), 65)
    css = ['/* Christmas paintings and textures as WebP data URLs. Made by tools/art/make.py from art/xmas: do not edit by hand. */', ':root{']
    total = 0
    for k, v in art.items():
        b = base64.b64encode(v).decode('ascii'); total += len(b)
        css.append(f'--x-{k}:url(data:image/webp;base64,{b});')
    for k in ('lights', 'flakes'):
        b = base64.b64encode(open(os.path.join(SRC, k + '.svg'), 'rb').read()).decode('ascii'); total += len(b)
        css.append(f'--x-{k}:url(data:image/svg+xml;base64,{b});')
    css.append('}')
    out = os.path.join(ROOT, 'src', 'xmas-art.css')
    open(out, 'w').write('\n'.join(css) + '\n')
    print('wrote src/xmas-art.css', round(total / 1024), 'KB;', ', '.join(f'{k} {round(len(v) / 1024)}' for k, v in art.items()))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Builds src/xmas-art.css: the Christmas style's paintings and textures as CSS variables holding WebP data URLs.

Sources are in art/xmas. Replace any of them with a new painting of the same subject and run this again:
  The backgrounds behind the screens (a screen shows one at random; see BACKGROUNDS below). Each is packed twice:
  sharp, and soft (out of focus, as through a lens) for the screens where the board needs the attention.
  tree.jpg      a lit tree over presents (portrait; also the opening titles)
  village.jpg   a lamplit village street (portrait; its presents at the bottom are cut off)
  snowman.jpg   the snowman
  bg-*.jpg      mountains (the reindeer team under the mountains), forest (snowy pines at night), lamp (a street lamp
                in the snow), houses (lit cottages), pine (a lit pine by a cabin): cut by tools/art/backgrounds.py
  santa.webp    Santa cut out on transparency (his visits)
  snowball.webp a snowball splat on transparency
  gift.png      a present on transparency (falling presents, icons)
  face-*.jpg    round portraits: santa, elf, reindeer, snowman (chips, badges, the welcome steps)
  c-*.webp      the visitors cut out on transparency (tools/art/cutouts.py): c-elf the waving elf, c-elfhead the
                ginger elf's head, c-deer Rudolph, c-team the reindeer team, c-snowman the snowman
  ball.webp, drift.webp   a painted snowball and a bank of snow (tools/art/snow.py)
  c-gifts.webp  the presents under the tree, cut out (the scene along the bottom of every screen); a dimmer, softer,
                mirrored copy of it is made here for the row behind
  presents.jpg, reindeer.jpg, elves.jpg   wider crops of three paintings, kept as sources
  wood.jpg, parchment.jpg   textures; lights.svg fairy lights; flakes.svg wrapping-paper snowflakes
The pictures in art/xmas are cut from the user's own reference paintings, with every brand logo, bottle and slogan left out.

Usage: python3 tools/art/make.py   (needs python3 with Pillow and numpy)
"""
import base64, io, os
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'art', 'xmas')


def webp(im, q, lossless=False):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, lossless=lossless); return b.getvalue()


def fit(im, w=None, h=None):
    if w and h: return im.resize((w, h), Image.LANCZOS)
    if w: return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def src(name): return Image.open(os.path.join(SRC, name))


def defocus(im, r):
    """Out of focus the way a lens does it: in linear light every point spreads into a disc, so lights turn into bokeh."""
    a = (np.asarray(im.convert('RGB'), np.float32) / 255) ** 2.2
    p = int(np.ceil(r)) + 1
    a = np.pad(a, ((p, p), (p, p), (0, 0)), mode='reflect')
    h, w = a.shape[:2]
    yy, xx = np.mgrid[-p:p + 1, -p:p + 1]
    k = np.clip(r + 0.5 - np.hypot(xx, yy), 0, 1); k /= k.sum()            # a disc with soft edges
    K = np.zeros((h, w), np.float32); K[:2 * p + 1, :2 * p + 1] = k
    F = np.fft.rfft2(np.roll(K, (-p, -p), axis=(0, 1)))
    out = np.stack([np.fft.irfft2(np.fft.rfft2(a[..., c]) * F, s=(h, w)) for c in range(3)], -1)[p:-p, p:-p]
    return Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255 + .5).astype('uint8'))


# the backgrounds: name, source, crop (fractions of the source: left, top, right, bottom), packed width
BACKGROUNDS = [
    ('tree', 'tree.jpg', (0, 0, 1, 1), 480),
    ('village', 'village.jpg', (0, 0, 1, 0.72), 412),        # the street, without its own presents
    ('snowman', 'snowman.jpg', (0, 0, 1, 1), 520),
    ('mountains', 'bg-mountains.jpg', (0, 0, 1, 1), 440),
    ('forest', 'bg-forest.jpg', (0, 0.1, 1, 0.9), 340),      # a narrow slice: a phone only ever shows its middle
    ('lamp', 'bg-lamp.jpg', (0, 0, 1, 1), 380),
    ('houses', 'bg-houses.jpg', (0, 0, 1, 1), 380),
    ('pine', 'bg-pine.jpg', (0, 0, 1, 1), 360),
]


def far_row(im, blur, dim):
    """A row of the same presents further back: mirrored, out of focus and in the night's cooler, dimmer light."""
    im = ImageOps.mirror(im.convert('RGBA'))
    arr = np.asarray(im).astype(np.float32); a = arr[..., 3:] / 255
    pre = Image.fromarray((arr[..., :3] * a).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur))
    al = Image.fromarray((a[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur))
    a2 = np.asarray(al).astype(np.float32)[..., None] / 255
    rgb = np.asarray(pre).astype(np.float32) / np.maximum(a2, 1e-3)
    rgb = rgb * dim + np.array([10, 16, 34], np.float32) * (1 - dim)           # into the blue of the night
    return Image.fromarray(np.dstack([rgb, a2[..., 0] * 255 * .95]).clip(0, 255).astype('uint8'), 'RGBA')


def main():
    art = {}
    for name, f, box, w in BACKGROUNDS:
        im = src(f).convert('RGB')
        im = im.crop(tuple(round(v * (im.width if i % 2 == 0 else im.height)) for i, v in enumerate(box)))
        im = fit(im, w=w)                                     # the narrow ones are enlarged here, more smoothly than a browser does
        art[name] = webp(im, 70 if name == 'tree' else 60)
        art[name + '-soft'] = webp(fit(defocus(im, w * 0.036), w=200), 72)
    art['santa'] = webp(fit(src('santa.webp').convert('RGBA'), w=560), 80)
    art['splat'] = webp(fit(src('snowball.webp').convert('RGBA'), w=300), 85)
    art['gift'] = webp(fit(src('gift.png').convert('RGBA'), w=200), 85)
    for f in ('santa', 'elf', 'reindeer', 'snowman'):
        art['f-' + f] = webp(fit(src(f'face-{f}.jpg').convert('RGB'), w=128, h=128), 78)
    for name, w in (('elf', 340), ('elfhead', 220), ('deer', 250), ('team', 460), ('snowman', 360)):
        art['c-' + name] = webp(fit(src(f'c-{name}.webp').convert('RGBA'), w=w), 80)
    art['ball'] = webp(fit(src('ball.webp').convert('RGBA'), w=96), 85)
    art['drift'] = webp(fit(src('drift.webp').convert('RGBA'), w=720), 70)
    gifts = src('c-gifts.webp').convert('RGBA')
    art['gifts'] = webp(fit(gifts, w=860), 80)
    art['gifts-far'] = webp(far_row(fit(gifts, w=620), 1.6, .52), 72)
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

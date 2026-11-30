#!/usr/bin/env python3
"""Builds src/xmas-art.css: the Christmas style's paintings and textures as CSS variables holding WebP data URLs.

Sources are in art/xmas. Replace any of them with a new painting of the same subject and run this again:
  tree.jpg      opening titles, a lit tree over presents (portrait)
  village.jpg   welcome screen, a lamplit village street (portrait; its presents at the bottom are cut off)
  snowman.jpg   final score, the snowman
  bokeh.jpg     every other screen, out-of-focus tree lights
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
    art['tree'] = webp(fit(src('tree.jpg').convert('RGB'), w=480), 70)
    vil = src('village.jpg').convert('RGB'); vil = vil.crop((0, 0, vil.width, round(vil.height * 0.72)))   # the street, without its own presents
    art['village'] = webp(fit(vil, w=412), 70)
    art['snowman'] = webp(fit(src('snowman.jpg').convert('RGB'), w=520), 66)
    art['bokeh'] = webp(fit(src('bokeh.jpg').convert('RGB'), w=240), 60)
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

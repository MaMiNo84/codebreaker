#!/usr/bin/env python3
"""Paints the snowball (art/xmas/ball.webp) and the snow drift (art/xmas/drift.webp) in the lighting of the
reference paintings: warm white light from the top left, cool blue shadows, a few sparkling glints.

Usage: python3 tools/art/snow.py   (needs python3 with Pillow and numpy)
"""
import math, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
LIT, SHADOW = np.array([255, 252, 245], np.float32), np.array([150, 172, 210], np.float32)


def blur(arr, sg):
    r = int(3 * sg); x = np.arange(-r, r + 1); k = np.exp(-x ** 2 / (2 * sg * sg)); k /= k.sum()
    arr = np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), 0, arr)
    return np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), 1, arr).astype(np.float32)


def noise(rng, shape, sg, amp):
    n = Image.fromarray((rng.random(shape) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(sg))
    n = np.asarray(n).astype(np.float32); return (n - n.mean()) / (n.std() + 1e-6) * amp


def light(rng, h, inside, light_dir=(-.5, -.68, .75), bump=1.15, ao_div=60.0):
    """Shades a height map the way the snow splat is shaded. Returns RGB floats."""
    hh = h + (noise(rng, h.shape, 1.0, .55) + noise(rng, h.shape, 4, 1.7)) * inside
    gy, gx = np.gradient(hh)
    nx, ny, nz = -gx * bump, -gy * bump, np.ones_like(hh)
    nl = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2); nx, ny, nz = nx / nl, ny / nl, nz / nl
    L = np.array(light_dir); L = L / np.linalg.norm(L)
    diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    ao = np.clip(.62 + h / ao_div, .62, 1)
    shade = np.clip((.44 + .7 * diff) * ao, 0, 1.08)
    t = np.clip(shade, 0, 1)[..., None]
    rgb = SHADOW * (1 - t) + LIT * t
    rgb = rgb * np.where(shade > 1, shade, 1)[..., None]
    spark = (rng.random(h.shape) > .996) & (diff > .72) & inside
    glint = np.asarray(Image.fromarray((spark * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32) / 255
    return rgb + glint[..., None] * 200


def save(rgb, a, path):
    res = np.dstack([rgb.clip(0, 255), (a * 255).clip(0, 255)]).astype('uint8')
    Image.fromarray(res, 'RGBA').save(path, 'WEBP', quality=90, alpha_quality=100, method=6)
    print('wrote', os.path.relpath(path, ROOT), res.shape[1], 'x', res.shape[0])


def ball():
    """A packed, slightly lumpy snowball, seen in flight."""
    rng = np.random.default_rng(5)
    S, R = 200, 84
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); c = S / 2
    h = np.sqrt(np.clip(R * R - (xx - c) ** 2 - (yy - c) ** 2, 0, None))
    for _ in range(26):                                   # lumps of packed snow on the surface
        a, d = rng.uniform(0, 2 * math.pi), rng.uniform(.2, .78) * R
        x, y, r = c + d * math.cos(a), c + d * math.sin(a), rng.uniform(10, 20)
        lump = np.sqrt(np.clip(r * r - (xx - x) ** 2 - (yy - y) ** 2, 0, None)) * .55
        base = np.sqrt(np.clip(R * R - (x - c) ** 2 - (y - c) ** 2, 0, None))
        h = np.maximum(h, np.where(lump > 0, base * .92 + lump, 0))
    h = blur(h, 1.4)
    inside = h > .5
    rgb = light(rng, h, inside, light_dir=(-.55, -.7, .48), bump=1.0, ao_div=90.0)
    save(rgb, np.clip(h / 2.5, 0, 1), os.path.join(ROOT, 'art', 'xmas', 'ball.webp'))


def drift():
    """A soft bank of fresh snow, to pile up along the bottom of the screen."""
    rng = np.random.default_rng(9)
    W, H = 900, 220
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    h = np.zeros((H, W), np.float32)
    x = -60.0
    while x < W + 60:                                     # overlapping mounds of snow, big and small
        r = rng.uniform(70, 150); top = H - rng.uniform(.45, .8) * r - 26
        d2 = ((xx - x) / 1.6) ** 2 + (yy - (top + r)) ** 2
        h = np.maximum(h, np.sqrt(np.clip(r * r - d2, 0, None)) * .8)
        x += rng.uniform(55, 120)
    h = np.maximum(h, np.clip((yy - (H - 40)) * 2.2, 0, None) + np.where(yy > H - 40, 30, 0))   # the solid foot of the bank
    h = blur(h, 2.0)
    inside = h > .5
    rgb = light(rng, h, inside, light_dir=(-.4, -.85, .42), bump=1.6, ao_div=140.0)
    save(rgb, np.clip(h / 3.0, 0, 1), os.path.join(ROOT, 'art', 'xmas', 'drift.webp'))


if __name__ == '__main__':
    ball(); drift()

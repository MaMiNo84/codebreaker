#!/usr/bin/env python3
"""Cuts the Christmas visitors out of the user's reference paintings: writes art/xmas/c-*.webp (transparent).

The paintings themselves are not in the repo (they carry a drinks brand). Every crop below leaves the brand out:
no logo, bottle, sign or slogan is inside any box.

Cutting is done by BiRefNet (ZhengPeng7/BiRefNet, MIT licence), from its ONNX export
(onnx-community/BiRefNet-ONNX, file onnx/model.onnx, about 1 GB). Then a little hand clean-up: the pieces of
neighbouring characters that the boxes could not avoid are erased (the ERASE polygons, in crop pixels).

Usage:
  python3 tools/art/cutouts.py --model /path/to/model.onnx --elves elves.png --reindeer reindeer.png --snowman snowman.png
Needs python3 with onnxruntime, numpy and Pillow. One character at a time: --only elf (about 6 GB of memory each).
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)

# name: (painting, crop box in the 1792 x 1008 painting, polygons to erase in crop pixels)
CUTS = {
    # the waving elf, head to belt (the sign below him is left out); the curly elf beside him is erased
    'elf': ('elves', (1120, 140, 1792, 830), [[(0, 0), (24, 0), (26, 230), (30, 288), (36, 330), (38, 352), (60, 372), (80, 380),
                                                  (88, 410), (96, 450), (100, 470), (100, 690), (0, 690)]]),
    # the ginger elf's head and collar, for peeking in from the side; the elves either side are erased
    'elfhead': ('elves', (600, 230, 915, 640), [[(0, 0), (40, 0), (42, 230), (46, 300), (62, 340), (68, 410), (0, 410)]]),
    # Rudolph at the front of the team; the rein to the others is erased
    'deer': ('reindeer', (1060, 140, 1490, 935), [[(0, 380), (38, 380), (40, 500), (0, 500)], [(0, 530), (46, 530), (46, 570), (0, 570)]]),
    # the whole team, Rudolph leading
    'team': ('reindeer', (560, 140, 1490, 935), []),
    # the snowman down to where the painting ends
    'snowman': ('snowman', (150, 60, 990, 1008), []),
}


def cut(sess, painting, box, erase):
    im = Image.open(painting).convert('RGB')
    if im.size != (1792, 1008): im = im.resize((1792, 1008), Image.LANCZOS)
    im = im.crop(box)
    x = (np.asarray(im.resize((1024, 1024), Image.BILINEAR), np.float32) / 255 - MEAN) / STD
    name = sess.get_inputs()[0].name
    p = 1 / (1 + np.exp(-sess.run(None, {name: x.transpose(2, 0, 1)[None]})[-1][0, 0]))
    mask = Image.fromarray((p * 255).clip(0, 255).astype('uint8')).resize(im.size, Image.BICUBIC)
    if erase:
        keep = Image.new('L', im.size, 255); d = ImageDraw.Draw(keep)
        for poly in erase: d.polygon(poly, fill=0)
        keep = keep.filter(ImageFilter.GaussianBlur(1.5))
        mask = Image.fromarray((np.asarray(mask, np.float32) * np.asarray(keep, np.float32) / 255).astype('uint8'))
    a = np.asarray(mask)
    a = np.where(a < 10, 0, a).astype('uint8')                      # drop the faint haze BiRefNet leaves around things
    out = im.copy(); out.putalpha(Image.fromarray(a))
    ys, xs = np.nonzero(a > 0)
    return out.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True)
    for k in ('elves', 'reindeer', 'snowman'): ap.add_argument('--' + k, required=True)
    ap.add_argument('--only')
    a = ap.parse_args()
    import onnxruntime as ort
    opts = ort.SessionOptions(); opts.enable_cpu_mem_arena = False
    sess = ort.InferenceSession(a.model, opts, providers=['CPUExecutionProvider'])
    for name, (painting, box, erase) in CUTS.items():
        if a.only and name != a.only: continue
        im = cut(sess, getattr(a, painting), box, erase)
        path = os.path.join(ROOT, 'art', 'xmas', f'c-{name}.webp')
        im.save(path, 'WEBP', quality=92, alpha_quality=100, method=6)
        print('wrote', os.path.relpath(path, ROOT), im.size, flush=True)


if __name__ == '__main__':
    main()

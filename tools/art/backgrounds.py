#!/usr/bin/env python3
"""Cuts the Christmas backgrounds out of the user's reference paintings: writes art/xmas/bg-*.jpg.

The paintings themselves are not in the repo (they carry a drinks brand). Every box below leaves the brand out:
no logo, bottle, sign or slogan is inside any of them (each was checked by eye and against the brand's red and cream).

Usage:
  python3 tools/art/backgrounds.py --reindeer reindeer.png --santa santa.png --elves elves.png
Then run tools/art/make.py, which turns every background into a sharp and a soft (out of focus) version.
"""
import argparse, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')

# name: (painting, crop box in the 1792 x 1008 painting)
BOXES = {
    'mountains': ('reindeer', (530, 0, 1090, 1008)),    # the team walking under the mountains (the signposts are further left)
    'forest': ('reindeer', (1510, 0, 1792, 1008)),      # snowy pines at night, right of Rudolph
    'lamp': ('santa', (905, 0, 1170, 560)),             # the street lamp in the snow, between Santa's shoulder and the logo
    'houses': ('santa', (1130, 440, 1385, 855)),        # the lit cottages, right of the lamp post, left of the round sign
    'pine': ('elves', (1560, 0, 1792, 450)),            # the lit pine by the cabin, right of the banner, above the waving hand
}


def main():
    ap = argparse.ArgumentParser()
    for k in ('reindeer', 'santa', 'elves'): ap.add_argument('--' + k, required=True)
    a = ap.parse_args()
    for name, (painting, box) in BOXES.items():
        im = Image.open(getattr(a, painting)).convert('RGB')
        if im.size != (1792, 1008): im = im.resize((1792, 1008), Image.LANCZOS)
        path = os.path.join(ROOT, 'art', 'xmas', f'bg-{name}.jpg')
        im.crop(box).save(path, 'JPEG', quality=92, optimize=True)
        print('wrote', os.path.relpath(path, ROOT), im.crop(box).size)


if __name__ == '__main__':
    main()

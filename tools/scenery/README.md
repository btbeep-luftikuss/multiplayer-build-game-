# Scenery pictures

The city skyline, trees, bush and clouds behind the field, and everything in the places the levels are
built in, are cartoon pictures made with AssetForge (an asset workbench: toon-shaded 3D models with ink outlines, rendered
to images). AssetForge isn't part of this repository: point the scripts at a copy of it.

```sh
python3 tools/scenery/city.py PATH/TO/assetforge src/assets      # city-day.webp + city-lights.webp
python3 tools/scenery/sprites.py PATH/TO/assetforge src/assets   # scenery.webp (trees, bush, clouds)
python3 tools/scenery/places.py PATH/TO/assetforge src/assets/places   # NAME.webp + NAME-lights.webp (the places)
npm run build                                                    # copies them to docs/assets/
```

They need Python 3.9+ with `numpy` and `Pillow` (what AssetForge needs). The first two take about half a minute,
the places up to ten minutes on four cores (`JOBS=4`).
They are deterministic: the same scripts make the same pictures.

- `city.py` builds the skyline from simple shapes: pastel towers with window grids, domes, spires,
  water tanks, roof gardens, a tower going up with a little crane on top, and the CLAW INC. sign. It
  renders it twice at the same framing: by day (with a transparent sky), and the night pass, where only
  the lit windows, the neon letters and the red warning lights show, on black. The TV adds that one on
  top of the city in Lights Out. It prints the numbers for `CITY` in `src/host/scenery.js` (where the
  picture sits, in metres).
- `sprites.py` renders the trees (two oaks and a birch from AssetForge's tree maker, plus a pine, two
  round trees and a poplar made of cones and balls), a bush and four clouds, and packs them in one
  1024 × 1024 sheet. It prints each sprite's pixel box for `SPRITES` in `src/host/scenery.js`.

- `places.py` renders the places: one sheet each (castle, harbour, fair, moon…), with a skyline 300 m wide that is
  mirrored on either side, and 10 to 27 landmarks and props. The models are in `land1.py` to `land4.py` (`SHEETS`), made with
  the drawing kit in `artkit.py`; `lit=True` marks what shines after dark, which goes in the `-lights` sheet. It also
  writes `src/host/place-art.js` (where each picture is in its sheet, how big it is in metres, and where its model's
  origin is); `src/host/places.js` puts the pictures in the scene and moves what moves. To redo some only:
  `places.py … castle,moon`, or with `ART_CACHE=DIR` set, `places.py … castle:keep+well` (the rest comes from the cache).

  Lava is painted rather than modelled: `pic(..., paint=fn)` hands `fn` the `Lava` brush (`dot`, `stream`), which lets
  the streams run into each other, hot in the middle and dark at the edge, only over the parts added with `area=True`.

If you change `city.py` or `sprites.py`, paste the printed numbers into `src/host/scenery.js`.

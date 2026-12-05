# Scenery pictures

The city skyline, trees, bush and clouds behind the field are cartoon pictures made with
AssetForge (an asset workbench: toon-shaded 3D models with ink outlines, rendered
to images). AssetForge isn't part of this repository: point the scripts at a copy of it.

```sh
python3 tools/scenery/city.py PATH/TO/assetforge src/assets      # city-day.webp + city-lights.webp
python3 tools/scenery/sprites.py PATH/TO/assetforge src/assets   # scenery.webp (trees, bush, clouds)
npm run build                                                    # copies them to docs/assets/
```

Both need Python 3.9+ with `numpy` and `Pillow` (what AssetForge needs), and take about half a minute.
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

If you change a script, paste the printed numbers into `src/host/scenery.js`.

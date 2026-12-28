# The pictures of the places the levels are built in (see src/host/places.js, which puts them in the scene and adds
# what moves), rendered with AssetForge like the town (city.py). See README.md.
#
#   python3 tools/scenery/places.py PATH/TO/assetforge src/assets/places [names]
#
# Writes NAME.webp (and NAME-lights.webp: what's lit after dark, on black, at half the size) and
# src/host/place-art.js (where each picture is in its sheet, and how big it is in metres).
import sys, os, json, re, time
TOOL, OUT = sys.argv[1], sys.argv[2]
sys.path[:0] = [TOOL, os.path.dirname(os.path.abspath(__file__))]
from concurrent.futures import ProcessPoolExecutor

PARTS = ["land1", "land2", "land3", "land4"]


def sheets():
    import importlib
    all_ = {}
    for p in PARTS:
        if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), p + ".py")): all_.update(importlib.import_module(p).SHEETS)
    return all_


def foot(sheet, pic):
    """the colour along the bottom of a skyline (the game's ground goes on in it)"""
    import numpy as np
    from PIL import Image
    x, y, w, h = pic[:4]
    d = np.asarray(Image.open(sheet).convert("RGBA").crop((x, y + h - 16, x + w, y + h - 6))).reshape(-1, 4)
    return "#%02x%02x%02x" % tuple(int(v) for v in np.median(d[d[:, 3] > 250][:, :3], axis=0))


def draw(job):
    from artkit import Sheet
    place, pic = job
    s = Sheet(place); sheets()[place](s)
    return s.one(pic)


if __name__ == "__main__":
    import pickle
    from artkit import Sheet
    os.makedirs(OUT, exist_ok=True)
    js = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/host/place-art.js")
    # names: "castle,harbour" (all of a sheet) or "castle:keep+far" (only these again; the others come from ART_CACHE)
    want = [n.partition(":")[::2] for n in (sys.argv[3].split(",") if len(sys.argv) > 3 else sheets())]
    cache = os.environ.get("ART_CACHE"); art, jobs, t = {}, [], time.time()
    if os.path.exists(js):
        for m in re.finditer(r"^  (\w+): (\{.*\}),$", open(js).read(), re.M): art[m[1]] = json.loads(m[2])
    plan = {}
    for name, only in want:
        s = Sheet(name); sheets()[name](s); plan[name] = (s, {})
        for j in s.jobs:
            f = cache and f"{cache}/{name}.{j[0]}.pkl"
            if only and j[0] not in only.split("+") and f and os.path.exists(f): plan[name][1][j[0]] = pickle.load(open(f, "rb"))
            else: jobs.append((name, j[0]))
    jobs.sort(key=lambda j: j[1] not in ("far", "keep")) # (the big ones first)
    with ProcessPoolExecutor(int(os.environ.get("JOBS", 4))) as ex:
        for (name, pic), d in zip(jobs, ex.map(draw, jobs)):
            plan[name][1][pic] = d
            if cache: os.makedirs(cache, exist_ok=True); pickle.dump(d, open(f"{cache}/{name}.{pic}.pkl", "wb"))
    for name, (s, done) in plan.items():
        info = art[name] = s.make(OUT, [done[j[0]] for j in s.jobs])
        if "far" in info["pics"]: info["base"] = foot(f"{OUT}/{name}.webp", info["pics"]["far"])
        kb = [os.path.getsize(f"{OUT}/{name}{e}.webp") // 1024 for e in (["", "-lights"] if info["lights"] else [""])]
        print(f"{name}: {info['size']} {len(info['pics'])} pictures, {kb} KB", flush=True)
    print(f"{time.time() - t:.0f} s")
    with open(js, "w") as f:
        f.write("// Made by tools/scenery/places.py: each place's sheet of pictures (src/assets/places/). pics: [x, y, w, h in the\n// sheet, its left and bottom edge from the model's origin (metres), pixels per metre]; lights: there's a night sheet too.\nexport const PLACE_ART = {\n")
        for k in sorted(art): f.write(f"  {k}: {json.dumps(art[k], separators=(',', ':'))},\n")
        f.write("};\n")

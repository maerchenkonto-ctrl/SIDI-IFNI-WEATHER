import json, os, sys, urllib.request
from datetime import datetime

# إحداثيات = أقرب محطة ، ولا سمية المحطة نيشان
PLACES = {
    "tides.json": (29.3797, -10.1731),        # سيدي إفني
    "south_tides.json": "fes2022-sidi-ifni",  # الجنوب
    "mirleft_tides.json": (29.5797, -10.0317),
    "tides-agadir.json": (30.4202, -9.5982),
    "tides_casa.json": "fes2022-casablanca",
    "tides_rabat.json": (34.0340, -6.8450),
    "tides_tanger.json": (35.7900, -5.8100),
    "tides_tan-tan.json": (28.4940, -11.3400),  # الوطية
}

def get(path, key):
    req = urllib.request.Request("https://tidecheck.com/api/" + path,
                                 headers={"X-API-Key": key, "User-Agent": "sidi-ifni-app"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def nearest(lat, lng, key):
    d = get(f"stations/nearest?lat={lat}&lng={lng}", key)
    if isinstance(d, dict):
        d = d.get("stations") or d.get("results") or [d.get("station", d)]
    s = d[0].get("station", d[0])
    return s["id"]

def convert(data):
    pts = sorted((int(datetime.fromisoformat(p["time"].replace("Z", "+00:00")).timestamp()), p["height"])
                 for p in data["timeSeries"])
    if len(pts) < 96 or any(b[0] - a[0] != 900 for a, b in zip(pts, pts[1:])):
        raise ValueError("timeSeries ناقصة ولا ماشي كل 15 دقيقة")
    return {"t0": pts[0][0], "dt": 900, "h": [h for _, h in pts]}

def main():
    key = os.environ["TIDECHECK_API_KEY"]
    failed = []
    for name, p in PLACES.items():
        try:
            station = p if isinstance(p, str) else nearest(p[0], p[1], key)
            out = convert(get(f"station/{station}/tides?days=7&datum=MSL", key))
            with open(os.path.join("assets", name), "w") as f:
                json.dump(out, f, separators=(",", ":"))
            print("OK", name, "<-", station)
        except Exception as e:
            print("ERROR", name, e)
            failed.append(name)
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()

import json, os, sys, urllib.request
from datetime import datetime

# سمية الملف : الإحداثيات (السكريبت كيقلب على أقرب محطة)
PLACES = {
    "tides.json": "fes2022-sidi-ifni",
    "south_tides.json": "fes2022-sidi-ifni",
    "mirleft_tides.json": "fes2022-mirleft",
    "tides-agadir.json": "fes2022-agadir",
    "tides_casa.json": "fes2022-casablanca",
    "tides_rabat.json": "fes2022-rabat",
    "tides_tanger.json": "fes2022-tangier",
    "tides_tan-tan.json": "fes2022-el-ouatia",
    "tides_larache.json": (35.2, -6.158),  # العرائش
    "tides_boussalham.json": (34.878, -6.292),  # مولاي بوسلهام
    "tides_kenitra.json": (34.261, -6.678),  # القنيطرة
    "tides_jadida.json": (33.256, -8.506),  # الجديدة
    "tides_safi.json": (32.3, -9.244),  # آسفي
    "tides_essaouira.json": (31.51, -9.775),  # الصويرة
    "tides_tarfaya.json": (27.939, -12.926),  # طرفاية
    "tides_laayoune.json": (27.09, -13.435),  # العيون
    "tides_boujdour.json": (26.126, -14.496),  # بوجدور
    "tides_dakhla.json": (23.69, -15.945),  # الداخلة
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

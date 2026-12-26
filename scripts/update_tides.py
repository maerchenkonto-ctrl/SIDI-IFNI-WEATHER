import json, os, sys, urllib.request
from datetime import datetime

# سمية الملف : سمية المحطة ف TideCheck
PLACES = {
    "tides.json": "fes2022-sidi-ifni",
    "south_tides.json": "fes2022-sidi-ifni",
    "mirleft_tides.json": "fes2022-mirleft",
    "tides-agadir.json": "fes2022-agadir",
    "tides_casa.json": "fes2022-casablanca",
    "tides_rabat.json": "fes2022-rabat",
    "tides_tanger.json": "fes2022-tangier",
    "tides_tan-tan.json": "fes2022-el-ouatia",
    "tides_larache.json": "fes2022-larache",
    "tides_boussalham.json": "fes2022-moulay-bousselham",
    "tides_kenitra.json": "fes2022-kenitra-mehdia",
    "tides_jadida.json": "fes2022-el-jadida",
    "tides_safi.json": "fes2022-safi",
    "tides_essaouira.json": "fes2022-essaouira",
    "tides_tarfaya.json": "fes2022-tarfaya",
    "tides_laayoune.json": "fes2022-el-marsa",
    "tides_boujdour.json": "fes2022-boujdour",
    "tides_dakhla.json": "fes2022-dakhla",
}

def get(path, key):
    req = urllib.request.Request("https://tidecheck.com/api/" + path,
                                 headers={"X-API-Key": key, "User-Agent": "sidi-ifni-app"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def convert(data):
    pts = sorted((int(datetime.fromisoformat(p["time"].replace("Z", "+00:00")).timestamp()), p["height"])
                 for p in data["timeSeries"])
    if len(pts) < 96 or any(b[0] - a[0] != 900 for a, b in zip(pts, pts[1:])):
        raise ValueError("timeSeries ناقصة ولا ماشي كل 15 دقيقة")
    return {"t0": pts[0][0], "dt": 900, "h": [h for _, h in pts]}

def main():
    key = os.environ["TIDECHECK_API_KEY"]
    failed = []
    for name, station in PLACES.items():
        try:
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

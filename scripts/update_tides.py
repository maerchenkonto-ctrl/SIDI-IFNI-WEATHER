import json, os, sys, urllib.request
from datetime import datetime

# سمية الملف فالتطبيق : سمية المحطة ف TideCheck (اللي خاوية ما كتقاسش)
STATIONS = {
    "tides_tan-tan.json": "fes2022-tan-tan",
    "tides.json": "",          # سيدي إفني
    "south_tides.json": "",    # الجنوب
    "mirleft_tides.json": "",  # ميرلفت
    "tides-agadir.json": "",   # أكادير
    "tides_casa.json": "",     # الدار البيضاء
    "tides_rabat.json": "",    # الرباط
    "tides_tanger.json": "",   # طنجة
}

def convert(data):
    pts = sorted((int(datetime.fromisoformat(p["time"].replace("Z", "+00:00")).timestamp()), p["height"])
                 for p in data["timeSeries"])
    if len(pts) < 96 or any(b[0] - a[0] != 900 for a, b in zip(pts, pts[1:])):
        raise ValueError("timeSeries ناقصة ولا ماشي كل 15 دقيقة")
    return {"t0": pts[0][0], "dt": 900, "h": [h for _, h in pts]}

def main():
    key = os.environ["TIDECHECK_API_KEY"]
    failed = []
    for name, station in STATIONS.items():
        if not station:
            continue
        url = f"https://tidecheck.com/api/station/{station}/tides?days=7&datum=MSL"
        try:
            req = urllib.request.Request(url, headers={"X-API-Key": key, "User-Agent": "sidi-ifni-app"})
            with urllib.request.urlopen(req, timeout=60) as r:
                out = convert(json.load(r))
            with open(os.path.join("assets", name), "w") as f:
                json.dump(out, f, separators=(",", ":"))
            print("OK", name)
        except Exception as e:
            print("ERROR", name, e)
            failed.append(name)
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()

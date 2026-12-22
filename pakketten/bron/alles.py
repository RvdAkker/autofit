"""Bouwt pakketten/alles.json uit een back-up van de app: alle eigen oefeningen en routines, terug te zetten via Importeren.

Gebruik (vanuit de map van de repository):  python3 pakketten/bron/alles.py <back-up.json>
- Oefeningen en routines komen precies uit de back-up; het pakket is leidend ("bijwerken": true).
- Logboek en instellingen (gewicht) gaan er niet in: persoonlijk, en de repository is openbaar.
- Foto's alleen uit fotos/ (map van de app: eigen uitsnedes en tekeningen). De Sworkit-foto's uit de back-up
  gaan er bewust niet in; die blijven alleen op de iPhone (een pakket overschrijft geen bestaande foto).
- VERVANG_FOTOS: oefeningen waarvan de foto later is verbeterd. Die komen in "vervangFotos", zodat de app een oudere
  versie vervangt (alleen als de foto afwijkt; andere foto's, zoals de Sworkit-foto's, blijven staan).
"""
import json, base64, os, sys
HIER = os.path.dirname(os.path.abspath(__file__))
UIT = os.path.join(HIER, "..", "alles.json")
VERVANG_FOTOS = ["stuurduwen", "stuurknijpen", "stuurtrekken"]  # december 2026: duidelijkere pijlen

backup = json.load(open(sys.argv[1]))
assert backup.get("autofit") == 1 and not backup.get("pakket"), "geen back-up van Autofit"
oef, routines = backup["oefeningen"], backup["routines"]
ids = {o["id"] for o in oef}
assert all(i["oef"] in ids for r in routines for i in r["items"]), "routine met onbekende oefening"
fotos = {}
for id in sorted(ids):
    pad = os.path.join(HIER, "..", "..", "fotos", id + ".jpg")
    if os.path.exists(pad):
        with open(pad, "rb") as f: fotos[id] = "data:image/jpeg;base64," + base64.b64encode(f.read()).decode()
pakket = {"autofit": 1, "pakket": "Mijn oefeningen en routines", "stand": backup.get("gemaakt", "")[:10], "bijwerken": True,
          "vervangFotos": [i for i in VERVANG_FOTOS if i in fotos], "oefeningen": oef, "routines": routines, "fotos": fotos, "met": {o["id"]: o["met"] for o in oef}}
with open(UIT, "w") as f: json.dump(pakket, f, ensure_ascii=False, indent=1)
print(len(oef), "oefeningen,", len(routines), "routines,", len(fotos), "foto's; zonder foto:", ", ".join(sorted(ids - set(fotos))))
print(os.path.getsize(UIT) // 1024, "kB")

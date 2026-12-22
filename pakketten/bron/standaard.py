"""Bouwt standaard.json: de oefeningen, routines en foto's die standaard in de app zitten.

Gebruik (vanuit de map van de repository):  python3 pakketten/bron/standaard.py
- Oefeningen en routines komen uit pakketten/alles.json (Remco's eigen set); foto's uit fotos/<id>.jpg.
- "fotos" = {id: sha256} van de huidige foto. De app toont fotos/<id>.jpg als je zelf geen foto hebt gekozen.
- "vorigeFotos" = {id: [sha256, …]} van eerdere versies. Een kopie daarvan op de iPhone (bijv. uit een pakket) ruimt
  de app op, zodat de nieuwe standaardfoto verschijnt. Het script houdt deze lijst zelf bij: verandert een foto,
  dan schuift de oude sha256 door naar vorigeFotos.
Daarna VERSIE in sw.js verhogen.
"""
import json, hashlib, os
HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HIER, "..", "..")
UIT = os.path.join(ROOT, "standaard.json")

alles = json.load(open(os.path.join(ROOT, "pakketten", "alles.json")))
oud = json.load(open(UIT)) if os.path.exists(UIT) else {"fotos": {}, "vorigeFotos": {}}
oef, routines = alles["oefeningen"], alles["routines"]
ids = {o["id"] for o in oef}
assert all(i["oef"] in ids for r in routines for i in r["items"]), "routine met onbekende oefening"

fotos, vorige = {}, {k: list(v) for k, v in oud.get("vorigeFotos", {}).items()}
for id in sorted(ids):
    pad = os.path.join(ROOT, "fotos", id + ".jpg")
    if not os.path.exists(pad): continue
    fotos[id] = hashlib.sha256(open(pad, "rb").read()).hexdigest()
    was = oud["fotos"].get(id)
    if was and was != fotos[id] and was not in vorige.setdefault(id, []): vorige[id].append(was)
vorige = {k: v for k, v in sorted(vorige.items()) if v}

regels = lambda lijst: "[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in lijst) + "\n ]"
with open(UIT, "w") as f:
    f.write('{\n "oefeningen": ' + regels(oef) + ',\n "routines": ' + regels(routines)
            + ',\n "fotos": ' + json.dumps(fotos, indent=1).replace("\n", "\n ")
            + ',\n "vorigeFotos": ' + json.dumps(vorige, indent=1).replace("\n", "\n ") + "\n}\n")
json.load(open(UIT))
print(len(oef), "oefeningen,", len(routines), "routines,", len(fotos), "foto's,", sum(map(len, vorige.values())), "vorige versies")

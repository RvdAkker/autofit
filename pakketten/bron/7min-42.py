"""Bouwt pakketten/7min-42.json: 7-minutenworkout en 42-krachtroutine (importeren via Instellingen › Importeren).

Gebruik (vanuit de map van de repository):  python3 pakketten/bron/7min-42.py
Foto's staan in fotos/<id>.jpg (map van de app) (512 × 512):
- uitsnedes uit Remco's eigen afbeelding "De 42-krachtroutine";
- eigen tekeningen (teken.py; als png renderen en naar jpg omzetten) voor de 7-minutenoefeningen die daar niet in staan.
Pas je een MET-waarde aan, zet hem dan in de oefening hieronder; het pakket zet hem ook bij oefeningen die er al zijn.
"""
import json, base64, os
HIER = os.path.dirname(os.path.abspath(__file__))
UIT = os.path.join(HIER, "..", "7min-42.json")

def o(id, titel, emoji, met, sec, oms): return {"id": id, "titel": titel, "emoji": emoji, "met": met, "sec": sec, "omschrijving": oms}
OEF = [
  # 7-minutenworkout (klassiek: 12 oefeningen van 30 s; zijplank links en rechts apart)
  o("7m-jumpingjacks", "Jumping jacks", "⭐", 8, 30, "Spring met je voeten uit elkaar en zwaai je armen boven je hoofd. Spring terug met voeten bij elkaar en armen langs je lichaam. Hoog tempo."),
  o("7m-wallsit", "Wall sit", "🧱", 4, 30, "Rug plat tegen de muur, zak tot je bovenbenen horizontaal zijn en je knieën 90 graden buigen. Knieën boven je enkels. Vasthouden."),
  o("7m-pushup", "Push-ups", "💪", 7, 30, "Handen iets breder dan je schouders, lichaam in een rechte lijn van hoofd tot hielen. Zak tot je borst bijna de grond raakt en duw je op. Te zwaar? Doe ze op je knieën."),
  o("7m-crunch", "Crunches", "🔥", 5, 30, "Lig op je rug met gebogen knieën, voeten plat. Rol je schouders van de grond door je buik aan te spannen en zak gecontroleerd terug. Nek ontspannen."),
  o("7m-stepup", "Step-up op stoel", "🪜", 8.5, 30, "Stap met één voet op een stevige stoel of bank, kom helemaal omhoog en stap terug. Wissel steeds van been. Duw af vanuit je hak."),
  o("squat", "Squats", "🏋️", 6, 30, "Voeten op heupbreedte, armen naar voren. Zak met je billen naar achteren tot je bovenbenen ongeveer horizontaal zijn, borst omhoog, knieën in de richting van je tenen. Kom krachtig omhoog."),
  o("7m-dip", "Triceps dip", "🪑", 5, 30, "Handen op de rand van een stoel achter je, vingers naar voren. Buig je ellebogen recht naar achteren tot ze ongeveer 90 graden buigen en duw je weer omhoog. Schouders laag."),
  o("plank", "Plank", "📏", 3.5, 30, "Op je onderarmen en tenen, ellebogen onder je schouders. Lichaam in een rechte lijn, buik en billen aangespannen. Niet doorzakken en je heupen niet te hoog."),
  o("7m-hogeknieen", "Hoge knieën", "🏃", 9, 30, "Ren op de plaats en trek je knieën om en om tot heuphoogte. Armen bewegen mee. Hoog tempo, landen op je voorvoet."),
  o("7m-lunge", "Lunges", "🦵", 7.5, 30, "Stap ver naar voren en zak tot beide knieën ongeveer 90 graden buigen; je achterste knie zweeft net boven de grond. Duw je terug en wissel van been."),
  o("7m-pushuprotatie", "Push-up met rotatie", "🔄", 7, 30, "Doe een push-up. Draai bovenin je lichaam naar één kant en strek je arm naar het plafond. Terug, volgende push-up, en draai naar de andere kant."),
  o("zijplank-l", "Side plank links", "◀️", 3.5, 30, "Lig op je linkerzij, steun op je linkeronderarm met je elleboog onder je schouder. Til je heupen op tot je lichaam een rechte lijn vormt. Vasthouden."),
  o("zijplank-r", "Side plank rechts", "▶️", 3.5, 30, "Lig op je rechterzij, steun op je rechteronderarm met je elleboog onder je schouder. Til je heupen op tot je lichaam een rechte lijn vormt. Vasthouden."),
  # 42-krachtroutine (21 herhalingen; tijden op een rustig krachttempo, samen ± 15 minuten)
  o("42-sls-l", "Single leg squat links", "🦩", 6, 110, "21 herhalingen op je linkerbeen, rustig tempo (± 5 s per herhaling). Rechterbeen en armen naar voren, zak zo diep als je gecontroleerd kunt. Te zwaar? Zak minder diep of houd je ergens aan vast."),
  o("42-sls-r", "Single leg squat rechts", "🦩", 6, 110, "21 herhalingen op je rechterbeen, rustig tempo (± 5 s per herhaling). Linkerbeen en armen naar voren, zak zo diep als je gecontroleerd kunt. Te zwaar? Zak minder diep of houd je ergens aan vast."),
  o("42-stepup-l", "Step-up links", "🪜", 5.5, 90, "21 herhalingen: linkervoet op een stevige verhoging, duw je omhoog vanuit je linkerhak tot je rechtop staat en zak gecontroleerd terug (± 4 s per herhaling)."),
  o("42-stepup-r", "Step-up rechts", "🪜", 5.5, 90, "21 herhalingen: rechtervoet op een stevige verhoging, duw je omhoog vanuit je rechterhak tot je rechtop staat en zak gecontroleerd terug (± 4 s per herhaling)."),
  o("kb-swing", "Kettlebell swing", "🏋️", 9.8, 30, "Voeten iets breder dan je heupen, kettlebell in twee handen. Buig vanuit je heupen met een rechte rug en zwaai de kettlebell met kracht uit je heupen naar borsthoogte. Armen ontspannen."),
  o("42-legraise-l", "Side leg raise links", "🦵", 3, 75, "21 herhalingen. Lig op je rechterzij, til je linkerbeen gestrekt schuin omhoog en laat het gecontroleerd zakken (± 3,5 s per herhaling). Tenen naar voren, niet naar boven."),
  o("42-legraise-r", "Side leg raise rechts", "🦵", 3, 75, "21 herhalingen. Lig op je linkerzij, til je rechterbeen gestrekt schuin omhoog en laat het gecontroleerd zakken (± 3,5 s per herhaling). Tenen naar voren, niet naar boven."),
  o("42-glutebridge", "Glute bridge", "🌉", 3.5, 90, "21 herhalingen. Lig op je rug, knieën gebogen, voeten plat. Duw je heupen omhoog tot een rechte lijn van knieën tot schouders, knijp je billen 1 seconde aan en zak rustig (± 4 s per herhaling)."),
]
def r(id, naam, items): return {"id": id, "naam": naam, "rondes": 1, "pauze": 5, "soort": "Traditionele krachttraining", "items": [{"oef": i, "sec": s} for i, s in items]}
ROUTINES = [
  r("zevenminuten", "7-minutenworkout", [(i, 30) for i in ["7m-jumpingjacks", "7m-wallsit", "7m-pushup", "7m-crunch", "7m-stepup", "squat", "7m-dip", "plank", "7m-hogeknieen", "7m-lunge", "7m-pushuprotatie", "zijplank-l", "zijplank-r"]]),
  r("kracht42", "42-krachtroutine", [("42-sls-l", 110), ("42-sls-r", 110), ("42-stepup-l", 90), ("42-stepup-r", 90), ("kb-swing", 50), ("squat", 90), ("plank", 21),
                                      ("42-legraise-l", 75), ("42-legraise-r", 75), ("42-glutebridge", 90), ("zijplank-l", 21), ("zijplank-r", 21)]),
]
ids = {x["id"] for x in OEF}
assert all(i["oef"] in ids for rt in ROUTINES for i in rt["items"]), "onbekende oefening"
fotos = {}
for id in sorted(ids):
    with open(os.path.join(HIER, "..", "..", "fotos", id + ".jpg"), "rb") as f:
        fotos[id] = "data:image/jpeg;base64," + base64.b64encode(f.read()).decode()

# Bijgestelde zwaartes (december 2026) voor oefeningen die er al kunnen zijn, plus alles uit dit pakket.
MET = {"kb-swing": 9.8, "kb-handtohand": 9.8, "kb-frontsquat-l": 6, "kb-frontsquat-r": 6, "kb-figure8": 6,
       "kb-russiantwist": 5, "kb-legreach": 4.5, "db-swing-l": 8, "db-swing-r": 8}
MET.update({x["id"]: x["met"] for x in OEF})
pakket = {"autofit": 1, "pakket": "7-minutenworkout en 42-krachtroutine", "oefeningen": OEF, "routines": ROUTINES, "fotos": fotos, "met": MET}
with open(UIT, "w") as f: json.dump(pakket, f, ensure_ascii=False)
for rt in ROUTINES:
    sec = sum(i["sec"] for i in rt["items"]) + rt["pauze"] * (len(rt["items"]) - 1)
    print(rt["naam"], len(rt["items"]), "oefeningen,", f"{sec // 60}:{sec % 60:02d}")
print(os.path.getsize(UIT) // 1024, "kB")

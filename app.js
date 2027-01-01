// Autofit: routines met oefeningen voor in de auto.
// Opslag lokaal: localStorage (sleutels autofit.*) en IndexedDB voor foto's. Naar Apple Gezondheid via een opdracht in Opdrachten.

const $ = (s, el = document) => el.querySelector(s);
const e = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const p2 = (n) => String(n).padStart(2, "0");
const getal = (v) => parseFloat(String(v).replace(",", "."));
const fmt = (n, dec = 1) => Number(n).toLocaleString("nl-NL", { maximumFractionDigits: dec });
const mmss = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${p2(sec % 60)}`; };
const lokaal = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
const datumTekst = (ms) => new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(ms);

// ── Standaardgegevens: standaard.json = Remco's eigen set (gebouwd met pakketten/bron/standaard.py uit pakketten/alles.json) ──
// Bij eerste gebruik is dat de inhoud van de app; daarna staat alles in localStorage. Wat je zelf niet hebt aangepast,
// volgt na een update de nieuwe standaard (zie hieronder). Foto's: fotos/<id>.jpg, tenzij je zelf een foto kiest.
// MET = hoe zwaar een oefening is (1 = stilzitten). Herhalingen (herh): de app telt per herhaling af en de stem zegt
// aanTekst en losTekst; duur = aantal × (aan + los).
const STANDAARD = await fetch("standaard.json").then((r) => r.json()).catch(() => ({ oefeningen: [], routines: [], fotos: {}, vorigeFotos: {} }));
const STANDAARD_OEFENINGEN = STANDAARD.oefeningen;
const STANDAARD_ROUTINES = STANDAARD.routines;
const STANDAARD_INST = { gewicht: 80, gewichtGezet: false, pauze: 5, aftellen: 5, stem: true, piep: true, ookStil: true, opdracht: "Autofit naar Gezondheid" };

// Vergelijken zonder op de volgorde van de velden te letten (een veld dat in de app is gezet, komt achteraan).
const vast = (x) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
function laad(sleutel, standaard) {
  try { const w = localStorage.getItem(sleutel); return w ? JSON.parse(w) : structuredClone(standaard); }
  catch { return structuredClone(standaard); }
}
const S = {
  oefeningen: laad("autofit.oefeningen", STANDAARD_OEFENINGEN),
  routines: laad("autofit.routines", STANDAARD_ROUTINES),
  inst: { ...STANDAARD_INST, ...laad("autofit.instellingen", {}) },
  logboek: laad("autofit.logboek", []),
};
function bewaar() {
  localStorage.setItem("autofit.oefeningen", JSON.stringify(S.oefeningen));
  localStorage.setItem("autofit.routines", JSON.stringify(S.routines));
  localStorage.setItem("autofit.instellingen", JSON.stringify(S.inst));
}
// Logboek apart bewaren: eerst opnieuw lezen, dan pas wijzigen. Anders wist een ouder venster van de app (dat nog open
// staat) met zijn oude lijst de nieuwste training. Tweede kopie in IndexedDB: zie "Kopie van het logboek".
function wijzigLogboek(werk) {
  S.logboek = laad("autofit.logboek", S.logboek);
  werk();
  localStorage.setItem("autofit.logboek", JSON.stringify(S.logboek));
}
const oef = (id) => S.oefeningen.find((o) => o.id === id);
const routine = (id) => S.routines.find((r) => r.id === id);

// Nieuwe standaardoefeningen en -routines na een update toevoegen, elk maar één keer: wat je zelf weghaalt, komt niet terug.
// autofit.aangeboden = ids die al eens zijn aangeboden. Installaties van vóór deze lijst kregen de eerste set (V1).
const V1 = ["snellevoeten", "boksen", "knieheffen", "kniecrunch", "stuurduwen", "stuurtrekken", "ellebogen", "rompdraaien", "kuitheffen",
  "beenstrekken", "billen", "stuurknijpen", "schouderrollen", "nek", "ademen", "ochtend", "kortfel", "rekken"];
{
  const aangeboden = new Set(laad("autofit.aangeboden", localStorage.getItem("autofit.oefeningen") === null ? [] : V1));
  let nieuw = false;
  for (const o of STANDAARD_OEFENINGEN) if (!aangeboden.has(o.id)) { if (!oef(o.id)) { S.oefeningen.push(structuredClone(o)); nieuw = true; } aangeboden.add(o.id); }
  for (const r of STANDAARD_ROUTINES) if (!aangeboden.has(r.id)) { if (!routine(r.id)) { S.routines.push(structuredClone(r)); nieuw = true; } aangeboden.add(r.id); }
  localStorage.setItem("autofit.aangeboden", JSON.stringify([...aangeboden]));
  if (nieuw) bewaar();
}
// Wat je zelf niet hebt aangepast, volgt de standaard: na een update krijgt zo'n oefening of routine de nieuwe versie.
// autofit.standaard = per id de standaardversie (als vaste tekst) die de app het laatst heeft gezien. Is je eigen versie
// daar nog gelijk aan, dan heb je hem niet aangepast. De eerste keer (nog geen stand) wordt alleen vastgelegd.
{
  const stand = laad("autofit.standaard", null);
  const nieuweStand = { oefeningen: {}, routines: {} };
  let nieuw = false;
  for (const [soort, standaard] of [["oefeningen", STANDAARD_OEFENINGEN], ["routines", STANDAARD_ROUTINES]]) {
    for (const x of standaard) {
      const tekst = vast(x), oud = stand?.[soort]?.[x.id], i = S[soort].findIndex((y) => y.id === x.id);
      if (oud && oud !== tekst && i >= 0 && vast(S[soort][i]) === oud) { S[soort][i] = structuredClone(x); nieuw = true; }
      nieuweStand[soort][x.id] = tekst;
    }
  }
  localStorage.setItem("autofit.standaard", JSON.stringify(nieuweStand));
  if (nieuw) bewaar();
}
// Eenmalig (januari 2027): de tijden die Remco voor deze twee routines vroeg, ook als de routine op de iPhone al was
// aangepast. Alleen deze oefeningen; volgorde, pauze en de rest van een eigen versie blijven staan.
if (!localStorage.getItem("autofit.tijden2027")) {
  const tijden = {
    kracht42: { "42-sls-l": 80, "42-sls-r": 80, "42-stepup-l": 50, "42-stepup-r": 50, "kb-swing": 50, squat: 50, "42-legraise-l": 60, "42-legraise-r": 60, "42-glutebridge": 60 },
    krachtenkels: { "42-stepup-l": 40, "42-stepup-r": 40, squat: 50, "42-legraise-l": 60, "42-legraise-r": 60, "42-glutebridge": 60, "kuit-l": 30, "kuit-r": 30 },
  };
  for (const [id, sec] of Object.entries(tijden)) for (const it of routine(id)?.items || []) it.sec = sec[it.oef] ?? it.sec;
  bewaar();
  localStorage.setItem("autofit.tijden2027", "1");
}

// Duur van een oefening: met herhalingen vast (aantal × (aan + los)), anders de duur in de routine.
const herhDuur = (h) => h.aantal * (h.aan + h.los);
const duurVan = (o, sec) => (o?.herh ? herhDuur(o.herh) : sec);
const duurTekst = (o, sec = o.sec) => (o.herh ? `${o.herh.aantal}× ${o.herh.aan}/${o.herh.los} s` : `${sec} s`);
// Waar zit je binnen een oefening met herhalingen (v = seconden in de oefening)?
function deelstap(f, v) {
  const h = oef(f.oef)?.herh;
  if (!h) return null;
  const rondje = h.aan + h.los;
  const nr = Math.min(h.aantal - 1, Math.floor(v / rondje));
  const binnen = v - nr * rondje;
  const aan = binnen < h.aan;
  return { nr: nr + 1, aantal: h.aantal, aan, tekst: aan ? h.aanTekst : h.losTekst, rest: aan ? h.aan - binnen : rondje - binnen, sleutel: `${nr}:${aan}` };
}

// Calorieën: actieve kcal = (MET − 1) × gewicht (kg) × uren. De −1 haalt het verbruik in rust eraf (Gezondheid telt dat apart).
const kcalVoor = (met, sec) => Math.max(0, met - 1) * S.inst.gewicht * sec / 3600;

// Soort workout voor Gezondheid. Instelbaar per routine; zonder keuze bepaalt de naam het (bijv. "Kettlebell" → krachttraining).
const SOORTEN = ["High Intensity Interval Training", "Core-training", "Traditionele krachttraining"];
const SOORT_PER_NAAM = { "auto-oefeningen": "Core-training", "kettlebell": "Traditionele krachttraining", "dumbbells": "Traditionele krachttraining" };
const soortVoorNaam = (naam) => SOORT_PER_NAAM[String(naam || "").trim().toLowerCase()] || SOORTEN[0];
const soortVan = (r) => (SOORTEN.includes(r.soort) ? r.soort : soortVoorNaam(r.naam));

// Een routine als reeks fasen: oefening, pauze, oefening, … (ook pauze tussen de rondes, niet na de laatste).
function fasenVan(r) {
  const items = r.items.filter((it) => oef(it.oef));
  const f = [];
  for (let ronde = 1; ronde <= r.rondes; ronde++) {
    items.forEach((it, j) => {
      if (f.length && r.pauze > 0) f.push({ soort: "pauze", sec: r.pauze, ronde });
      f.push({ soort: "oefening", sec: duurVan(oef(it.oef), it.sec), oef: it.oef, ronde, nr: j + 1, van: items.length });
    });
  }
  return f;
}
function totalen(r) {
  const f = fasenVan(r);
  return {
    sec: f.reduce((s, x) => s + x.sec, 0),
    kcal: f.reduce((s, x) => s + (x.soort === "oefening" ? kcalVoor(oef(x.oef).met, x.sec) : 0), 0),
    aantal: r.items.filter((it) => oef(it.oef)).length,
  };
}

// ── Foto's (IndexedDB, als Blob; in het geheugen als object-URL) ──
const fotoUrl = new Map();
const dbs = {};
function db(naam, store) {
  return dbs[naam] ??= new Promise((ok, fout) => {
    const r = indexedDB.open(naam, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(store);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fout(r.error);
  });
}
async function idb(modus, werk, naam = "autofit", store = "fotos") {
  const d = await db(naam, store);
  return new Promise((ok, fout) => {
    const tx = d.transaction(store, modus, { durability: "strict" }); // strict = pas klaar als het echt op schijf staat
    const verzoek = werk(tx.objectStore(store));
    tx.oncomplete = () => ok(verzoek?.result);
    tx.onerror = tx.onabort = () => fout(tx.error);
  });
}
async function laadFotos() {
  try {
    const sleutels = await idb("readonly", (st) => st.getAllKeys());
    const waarden = await idb("readonly", (st) => st.getAll());
    sleutels.forEach((k, i) => fotoUrl.set(k, URL.createObjectURL(waarden[i])));
  } catch (fout) { console.warn("Foto's laden mislukt", fout); }
}
async function zetFoto(id, blob) {
  await idb("readwrite", (st) => st.put(blob, id));
  if (fotoUrl.has(id)) URL.revokeObjectURL(fotoUrl.get(id));
  fotoUrl.set(id, URL.createObjectURL(blob));
}
async function zelfdeFoto(a, b) {
  if (!a || !b || a.size !== b.size) return false;
  const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map((buf) => new Uint8Array(buf));
  return x.every((v, i) => v === y[i]);
}
async function wisFoto(id) {
  await idb("readwrite", (st) => st.delete(id));
  if (fotoUrl.has(id)) URL.revokeObjectURL(fotoUrl.get(id));
  fotoUrl.delete(id);
}
// Standaardfoto's (fotos/<id>.jpg) verschijnen als je zelf geen foto hebt gekozen. "Foto weg" verbergt de standaardfoto
// (autofit.zonderStandaardfoto); "Standaardfoto" zet hem terug.
const verborgen = new Set(laad("autofit.zonderStandaardfoto", []));
const bewaarVerborgen = () => localStorage.setItem("autofit.zonderStandaardfoto", JSON.stringify([...verborgen]));
const heeftStandaardfoto = (id) => Boolean(STANDAARD.fotos?.[id]);
const fotoVan = (id) => fotoUrl.get(id) || (heeftStandaardfoto(id) && !verborgen.has(id) ? `fotos/${id}.jpg?${STANDAARD.fotos[id].slice(0, 8)}` : null);
// Een eigen kopie van een standaardfoto (uit een pakket of back-up) opruimen, zodat een nieuwere standaardfoto
// zichtbaar wordt. Alleen als de kopie byte voor byte gelijk is aan de huidige of een eerdere standaardfoto.
async function ruimKopieenOp() {
  if (!crypto.subtle) return;
  for (const id of [...fotoUrl.keys()].filter(heeftStandaardfoto)) {
    try {
      const blob = await idb("readonly", (st) => st.get(id));
      const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hash === STANDAARD.fotos[id] || STANDAARD.vorigeFotos?.[id]?.includes(hash)) await wisFoto(id);
    } catch (fout) { console.warn("Foto opruimen mislukt", id, fout); }
  }
}
// ── Kopie van het logboek (IndexedDB autofit-logboek › trainingen, sleutel = id) ──
// iOS kan de app afsluiten zodra Opdrachten opent. Ontbreekt een training daarna in localStorage, dan komt hij bij het
// starten terug uit deze kopie. Een gewiste training blijft in de kopie staan als { id, weg: true }, zodat hij wegblijft.
const logKopie = (modus, werk) => idb(modus, werk, "autofit-logboek", "trainingen");
const kopieer = (...regels) => logKopie("readwrite", (st) => { for (const l of regels) st.put(l, l.id); }).catch((fout) => console.warn("Kopie van het logboek mislukt", fout));
async function herstelLogboek() {
  try {
    const kopie = new Map((await logKopie("readonly", (st) => st.getAll())).map((l) => [l.id, l]));
    wijzigLogboek(() => {
      const bekend = new Set(S.logboek.map((l) => l.id));
      for (const l of S.logboek) l.gezondheid ??= kopie.get(l.id)?.gezondheid ?? null;
      S.logboek = [...S.logboek, ...[...kopie.values()].filter((l) => !bekend.has(l.id))].filter((l) => !kopie.get(l.id)?.weg).sort((a, b) => b.start - a.start);
    });
    const nieuw = S.logboek.filter((l) => vast(l) !== vast(kopie.get(l.id) ?? null));
    if (nieuw.length) await kopieer(...nieuw);
  } catch (fout) { console.warn("Logboek herstellen mislukt", fout); }
}
// Vierkant bijsnijden en verkleinen tot 512 px (JPEG), zodat de opslag klein blijft.
function verklein(bestand) {
  return new Promise((ok, fout) => {
    const img = new Image();
    const url = URL.createObjectURL(bestand);
    img.onload = () => {
      const kant = Math.min(img.naturalWidth, img.naturalHeight);
      const maat = Math.min(512, kant);
      const c = document.createElement("canvas");
      c.width = c.height = maat;
      c.getContext("2d").drawImage(img, (img.naturalWidth - kant) / 2, (img.naturalHeight - kant) / 2, kant, kant, 0, 0, maat, maat);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? ok(b) : fout(new Error("Kon foto niet verkleinen"))), "image/jpeg", 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); fout(new Error("Kon foto niet lezen")); };
    img.src = url;
  });
}
function plaatje(o, klasse = "") {
  const url = o && fotoVan(o.id);
  return url
    ? `<img class="plaatje ${klasse}" src="${url}" alt="">`
    : `<span class="plaatje emoji ${klasse}" aria-hidden="true">${e(o?.emoji || "💪")}</span>`;
}

// ── Navigatie en schermen ──
const nav = { tab: "routines", scherm: "lijst", id: null };
function ga(tab, scherm = "lijst", id = null) {
  Object.assign(nav, { tab, scherm, id });
  toon();
  window.scrollTo(0, 0);
}
function toon() {
  let uit;
  if (nav.tab === "routines") uit = nav.scherm === "lijst" ? schermRoutines() : schermRoutine(routine(nav.id));
  else if (nav.tab === "oefeningen") uit = nav.scherm === "lijst" ? schermOefeningen() : schermOefening(oef(nav.id));
  else if (nav.tab === "logboek") uit = schermLogboek();
  else uit = schermInstellingen();
  $("#titel").textContent = uit.titel;
  $("#terug").hidden = nav.scherm === "lijst";
  $("#scherm").innerHTML = uit.html;
  document.querySelectorAll(".tabs [data-tab]").forEach((b) => b.classList.toggle("actief", b.dataset.tab === nav.tab));
}

const stapper = (veld, waarde, stap, eenheid) => `<div class="stapper">
  <button type="button" data-actie="stap" data-veld="${veld}" data-stap="${-stap}" aria-label="Minder">−</button>
  <output>${e(waarde)}${eenheid}</output>
  <button type="button" data-actie="stap" data-veld="${veld}" data-stap="${stap}" aria-label="Meer">+</button></div>`;

function schermRoutines() {
  const banner = S.inst.gewichtGezet ? "" : `<button class="banner" data-actie="naarInstellingen">Vul je gewicht in bij Instellingen voor een betere calorieschatting (nu ${fmt(S.inst.gewicht)} kg) ›</button>`;
  const kaarten = S.routines.map((r) => {
    const t = totalen(r);
    return `<div class="kaart">
      <button class="kaart-hoofd" data-actie="openRoutine" data-id="${r.id}">
        <strong>${e(r.naam)}</strong>
        <span class="zacht">${mmss(t.sec)} min · ± ${Math.round(t.kcal)} kcal · ${t.aantal} oefeningen${r.rondes > 1 ? ` × ${r.rondes}` : ""}</span>
      </button>
      <button class="speel" data-actie="start" data-id="${r.id}" aria-label="Start ${e(r.naam)}" ${t.aantal ? "" : "disabled"}>${ICOON.speel}</button>
    </div>`;
  }).join("");
  return {
    titel: "Routines",
    html: `${banner}${kaarten || `<p class="leeg">Nog geen routines.</p>`}
      <button class="knop breed" data-actie="nieuweRoutine">+ Nieuwe routine</button>`,
  };
}

function schermRoutine(r) {
  if (!r) { nav.scherm = "lijst"; return schermRoutines(); }
  const t = totalen(r);
  const rijen = r.items.map((it, i) => {
    const o = oef(it.oef);
    if (!o) return "";
    return `<li class="item">
      ${plaatje(o, "klein")}
      <div class="item-tekst"><strong>${e(o.titel)}</strong><span class="zacht">± ${fmt(kcalVoor(o.met, duurVan(o, it.sec)))} kcal</span></div>
      <button class="mini" data-actie="weg" data-i="${i}" aria-label="Verwijderen">✕</button>
      ${o.herh ? `<span class="duurlabel">${duurTekst(o)} · ${mmss(herhDuur(o.herh))}</span>` : stapper(`item:${i}`, it.sec, 5, " s")}
      <div class="volgorde">
        <button class="mini" data-actie="omhoog" data-i="${i}" aria-label="Omhoog" ${i ? "" : "disabled"}>↑</button>
        <button class="mini" data-actie="omlaag" data-i="${i}" aria-label="Omlaag" ${i < r.items.length - 1 ? "" : "disabled"}>↓</button>
      </div>
    </li>`;
  }).join("");
  return {
    titel: "Routine",
    html: `<input class="naam" data-veld="routinenaam" value="${e(r.naam)}" aria-label="Naam van de routine" autocomplete="off">
      <div class="cijfers">
        <div><strong>${mmss(t.sec)}</strong><span>minuten</span></div>
        <div><strong>${Math.round(t.kcal)}</strong><span>kcal (schatting)</span></div>
        <div><strong>${t.aantal}${r.rondes > 1 ? `×${r.rondes}` : ""}</strong><span>oefeningen</span></div>
      </div>
      <div class="instelrij"><span>Rondes</span>${stapper("rondes", r.rondes, 1, "")}</div>
      <div class="instelrij"><span>Pauze tussen oefeningen</span>${stapper("pauze", r.pauze, 1, " s")}</div>
      <label class="instelrij"><span>Soort in Gezondheid</span><select data-veld="soort">${SOORTEN.map((s) => `<option${s === soortVan(r) ? " selected" : ""}>${e(s)}</option>`).join("")}</select></label>
      <ol class="items">${rijen || `<p class="leeg">Nog geen oefeningen. Voeg ze hieronder toe.</p>`}</ol>
      <button class="knop breed" data-actie="openKiezer">+ Oefening toevoegen</button>
      <div class="knoppenrij">
        <button class="knop" data-actie="dupliceer">Dupliceren</button>
        <button class="knop gevaar" data-actie="verwijderRoutine">Verwijderen</button>
      </div>
      <div class="startbalk"><button class="knop groot accent" data-actie="start" data-id="${r.id}" ${t.aantal ? "" : "disabled"}>${ICOON.speel} Start</button></div>`,
  };
}

function schermOefeningen() {
  const rijen = S.oefeningen.map((o) => `<li><button class="rij" data-actie="openOefening" data-id="${o.id}">
      ${plaatje(o, "klein")}
      <span class="rij-tekst"><strong>${e(o.titel)}</strong><span class="zacht">${duurTekst(o)} · ± ${fmt(kcalVoor(o.met, 60))} kcal per minuut</span></span>
      <span class="pijl">›</span></button></li>`).join("");
  return {
    titel: "Oefeningen",
    html: `<ul class="lijst">${rijen}</ul><button class="knop breed" data-actie="nieuweOefening">+ Nieuwe oefening</button>`,
  };
}

function schermOefening(o) {
  if (!o) { nav.scherm = "lijst"; return schermOefeningen(); }
  const heeftFoto = Boolean(fotoVan(o.id));
  const terug = heeftStandaardfoto(o.id) && (fotoUrl.has(o.id) || verborgen.has(o.id));
  return {
    titel: "Oefening",
    html: `<div class="fotovak">${plaatje(o, "groot")}
        <div class="fotoknoppen">
          <label class="knop">${heeftFoto ? "Andere foto" : "Foto kiezen"}<input type="file" accept="image/*" data-veld="foto" hidden></label>
          ${heeftFoto ? `<button class="knop" data-actie="fotoWeg">Foto weg</button>` : ""}
          ${terug ? `<button class="knop" data-actie="standaardfoto">Standaardfoto</button>` : ""}
        </div></div>
      <label class="veld"><span>Titel</span><input data-veld="titel" value="${e(o.titel)}" autocomplete="off"></label>
      <label class="veld"><span>Emoji (als er geen foto is)</span><input data-veld="emoji" value="${e(o.emoji)}" autocomplete="off" class="kort"></label>
      <label class="veld"><span>Omschrijving</span><textarea data-veld="omschrijving" rows="4">${e(o.omschrijving)}</textarea></label>
      ${o.herh ? "" : `<div class="instelrij"><span>Standaardduur</span>${stapper("oefsec", o.sec, 5, " s")}</div>`}
      <div class="instelrij"><span>Herhalingen</span>${stapper("herh:aantal", o.herh ? o.herh.aantal : "uit", 1, o.herh ? "×" : "")}</div>
      ${o.herh ? `<div class="instelrij"><span>Aan</span>${stapper("herh:aan", o.herh.aan, 1, " s")}</div>
      <div class="instelrij"><span>Rust</span>${stapper("herh:los", o.herh.los, 1, " s")}</div>
      <label class="veld"><span>De stem zegt bij aan</span><input data-veld="herh:aanTekst" value="${e(o.herh.aanTekst)}" autocomplete="off"></label>
      <label class="veld"><span>De stem zegt bij rust</span><input data-veld="herh:losTekst" value="${e(o.herh.losTekst)}" autocomplete="off"></label>
      <p class="hint">Totaal ${mmss(herhDuur(o.herh))} min. De app telt per herhaling af en zegt wanneer je moet aanspannen en loslaten.</p>` : ""}
      <label class="veld"><span>Zwaarte (MET)</span><input data-veld="met" value="${fmt(o.met)}" inputmode="decimal" class="kort" autocomplete="off"></label>
      <p class="hint" id="kcalUitleg">${kcalUitleg(o)}</p>
      <button class="knop gevaar breed" data-actie="verwijderOefening">Oefening verwijderen</button>`,
  };
}
const kcalUitleg = (o) => `± ${fmt(kcalVoor(o.met, 60))} kcal per minuut bij ${fmt(S.inst.gewicht)} kg. MET 1 is stilzitten; zittend licht ≈ 2, matig ≈ 3, stevig ≈ 4. Actieve kcal = (MET − 1) × gewicht × uren.`;

function schermLogboek() {
  const nu = new Date();
  const maandag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - ((nu.getDay() + 6) % 7)).getTime();
  const week = S.logboek.filter((l) => l.start >= maandag);
  const rijen = S.logboek.map((l) => {
    const status = l.gezondheid === "verstuurd" ? `<span class="status ok">✓ naar Gezondheid</span>`
      : l.gezondheid === "watch" ? `<span class="status">⌚ via Watch</span>`
      : `<a class="knop klein accent" href="${gezondheidsLink(l)}" data-actie="naarGezondheid" data-id="${l.id}">Naar Gezondheid</a>`;
    return `<li class="logrij">
      <div><strong>${e(l.routine)}</strong>${l.voltooid ? "" : ` <span class="zacht">(gestopt)</span>`}
        <span class="zacht blok">${datumTekst(l.start)} · ${mmss(l.actiefSec)} min · ${Math.round(l.kcal)} kcal</span></div>
      <div class="logknoppen">${status}<button class="mini" data-actie="wisLog" data-id="${l.id}" aria-label="Verwijderen">✕</button></div>
    </li>`;
  }).join("");
  return {
    titel: "Logboek",
    html: `<div class="cijfers">
        <div><strong>${week.length}</strong><span>keer deze week</span></div>
        <div><strong>${mmss(week.reduce((s, l) => s + l.actiefSec, 0))}</strong><span>minuten</span></div>
        <div><strong>${Math.round(week.reduce((s, l) => s + l.kcal, 0))}</strong><span>kcal</span></div>
      </div>
      <ul class="lijst">${rijen || `<p class="leeg">Nog geen trainingen gedaan.</p>`}</ul>`,
  };
}

function schermInstellingen() {
  const i = S.inst;
  const schakelaar = (veld, tekst) => `<label class="instelrij"><span>${tekst}</span><input type="checkbox" class="schakel" data-veld="${veld}" ${i[veld] ? "checked" : ""}></label>`;
  return {
    titel: "Instellingen",
    html: `<h2>Training</h2>
      <label class="instelrij"><span>Gewicht (kg)</span><input data-veld="gewicht" value="${fmt(i.gewicht)}" inputmode="decimal" class="kort" autocomplete="off"></label>
      <div class="instelrij"><span>Aftellen voor de start</span>${stapper("inst:aftellen", i.aftellen, 1, " s")}</div>
      <div class="instelrij"><span>Pauze bij nieuwe routines</span>${stapper("inst:pauze", i.pauze, 1, " s")}</div>
      ${schakelaar("stem", "Stem kondigt oefeningen aan")}
      ${schakelaar("piep", "Piepjes bij aftellen")}
      ${schakelaar("ookStil", "Ook geluid als je iPhone op stil staat")}
      <p class="hint">Alleen tijdens een training; je iPhone zelf blijft op stil. Muziek of een podcast kan dan stoppen. Hoor je de stem niet? Zet dan het belgeluid aan.</p>

      <h2>Apple Gezondheid</h2>
      <label class="veld"><span>Naam van de opdracht in Opdrachten</span><input data-veld="opdracht" value="${e(i.opdracht)}" autocomplete="off"></label>
      <a class="knop breed" id="testlink" href="${testLink()}" data-actie="test">Test de koppeling (1 minuut, 1 kcal)</a>
      <p class="hint">Zet een korte testtraining in Gezondheid. Verwijder hem daarna in Gezondheid › Activiteit › Workouts.</p>
      <details class="uitleg"><summary>Opdracht instellen (eenmalig, ± 5 minuten)</summary>${UITLEG_OPDRACHT}</details>
      <details class="uitleg"><summary>Hartslag en Apple Watch</summary>${UITLEG_WATCH}</details>

      <h2>Back-up</h2>
      <p class="hint">Alles staat alleen op deze iPhone. Maak af en toe een back-up (ook van je foto's). Importeren zet een back-up terug (vervangt alles) of voegt een pakket met oefeningen en routines toe (vult aan).</p>
      <div class="knoppenrij">
        <button class="knop" data-actie="exporteer">Exporteren</button>
        <label class="knop">Importeren<input type="file" accept="application/json,.json" data-veld="import" hidden></label>
      </div>
      <p class="hint zacht" id="versie"></p>`,
  };
}

const UITLEG_OPDRACHT = `<ol class="stappen">
  <li>Open <b>Opdrachten</b> en tik op <b>+</b>. Noem de opdracht precies zoals hierboven (<b>Autofit naar Gezondheid</b>).</li>
  <li>Voeg <b>Haal woordenboek op uit</b> toe en kies als invoer <b>Invoer opdracht</b>. Deze actie heb je maar één keer nodig.</li>
  <li>Voeg <b>Leg work-out vast</b> toe (zoek op <i>work-out</i>) en kies als type <b>High Intensity Interval Training</b>. Tik op het pijltje › om alle velden te zien.</li>
  <li>Vul de velden met de variabele <b>Woordenboek</b> uit stap 2, elk met een eigen sleutel. Tik op het veld, kies <i>Selecteer variabele</i> en tik op Woordenboek. Tik daarna op het ingevoegde label Woordenboek en vul de sleutel in:
    <br><b>Datum</b>: sleutel <code>start</code>
    <br><b>Duur</b>: sleutel <code>seconden</code>, eenheid seconden (hele getallen; minuten met een decimaal leest iOS soms als 0)
    <br><b>Calorieën</b>: sleutel <code>kcal</code>, eenheid kcal
    <br><b>Afstand</b>: vast <b>0</b> (verplicht, ook bij HIIT; leeg geeft een foutmelding)</li>
  <li>Optioneel: <b>Toon melding</b> met de tekst "Opgeslagen in Gezondheid".</li>
  <li>Tik hierboven op <b>Test de koppeling</b>. De eerste keer vraagt iOS of Opdrachten workouts mag bewaren: sta dat toe.</li>
</ol>
<p><b>Lukt het niet?</b></p>
<ul class="stappen">
  <li><b>Kijk wat er binnenkomt:</b> zet tijdelijk <b>Toon resultaat</b> met Woordenboek onder stap 2 en tik op Test de koppeling. Je moet <code>start</code>, <code>seconden</code> en <code>kcal</code> zien. Leeg? Tik bovenaan op <i>Ontvang</i> en zet daar in elk geval <i>Tekst</i> aan.</li>
  <li><b>"Er heeft zich een probleem voorgedaan":</b> kijk of <b>Afstand</b> op 0 staat. Een leeg veld laat de actie mislukken.</li>
  <li><b>"endDate must be after startDate":</b> de duur komt als 0 binnen. Zet Duur in <i>elke</i> Leg work-out vast op sleutel <code>seconden</code>, eenheid seconden.</li>
  <li><b>Duur is 0 s of 5 min:</b> bekend probleem van deze actie. Verwijder Leg work-out vast en voeg hem opnieuw toe.</li>
  <li><b>Datum klopt niet:</b> tik op het label bij Datum en kies als type <i>Datum</i>.</li>
  <li><b>Niets in Gezondheid:</b> Gezondheid › je profielfoto › Apps › Opdrachten › zet Workouts aan.</li>
</ul>
<p><b>Verschillende soorten workout</b> (bijv. Core-training voor de auto, krachttraining voor kettlebell en dumbbells). De soort kies je per routine, onder Pauze. Autofit stuurt hem mee als sleutel <code>soort</code>.</p>
<ol class="stappen">
  <li>Voeg na stap 2 <b>Haal woordenboekwaarde op</b> toe: waarde voor sleutel <code>soort</code> in Woordenboek.</li>
  <li>Voeg <b>Als</b> toe: <i>Woordenboekwaarde bevat Core</i>. Zet je bestaande Leg work-out vast erin en kies type <b>Core-training</b>.</li>
  <li>Onder <b>Anders</b>: nog een <b>Als</b> met <i>Woordenboekwaarde bevat kracht</i>, met een kopie van Leg work-out vast (tik er lang op › Dupliceer) en type <b>Traditionele krachttraining</b>.</li>
  <li>Onder het binnenste <b>Anders</b>: een derde kopie met type <b>High Intensity Interval Training</b>. Elke kopie houdt dezelfde velden; kijk in elke kopie of Duur (<code>seconden</code>) en Afstand (0) gevuld zijn.</li>
</ol>
<p class="hint">Autofit stuurt dit mee: <code>start</code> (2026-12-10 07:17:05), <code>eind</code>, <code>minuten</code>, <code>seconden</code>, <code>kcal</code>, <code>routine</code> en <code>soort</code> (${SOORTEN.join(", ")}).</p>`;

const UITLEG_WATCH = `<ul class="stappen">
  <li><b>Gewoon opslaan:</b> je Watch meet op de achtergrond af en toe je hartslag. Gezondheid toont die losse metingen bij de workout, zolang start en duur kloppen. Een doorlopende meting is het niet.</li>
  <li><b>Echte hartslag:</b> start vlak voor je routine op je Watch <b>Training › HIIT</b> en stop die als je klaar bent. Je Watch meet dan doorlopend je hartslag en berekent zelf de calorieën; dat is nauwkeuriger dan de schatting van Autofit.</li>
  <li>Kies na afloop dan <b>Niet opslaan, mijn Watch heeft gemeten</b>. Anders staat de training er twee keer in.</li>
</ul>`;

// ── Gezondheid: opdracht starten met de gegevens als JSON-tekst ──
function opdrachtLink(data) {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(S.inst.opdracht)}&input=text&text=${encodeURIComponent(JSON.stringify(data))}`;
}
function gezondheidsLink(l) {
  return opdrachtLink({
    soort: SOORTEN.includes(l.soort) ? l.soort : soortVoorNaam(l.routine),
    start: lokaal(l.start),
    eind: lokaal(l.start + l.actiefSec * 1000),
    minuten: Math.round(l.actiefSec / 6) / 10,
    seconden: Math.round(l.actiefSec),
    kcal: Math.round(l.kcal),
    routine: l.routine,
  });
}
function testLink() {
  const eind = Date.now();
  return opdrachtLink({ soort: SOORTEN[0], start: lokaal(eind - 60000), eind: lokaal(eind), minuten: 1, seconden: 60, kcal: 1, routine: "Test" });
}

// ── Speler ──
const ICOON = {
  speel: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>`,
  pauze: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>`,
  vorige: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h2.5v14H5zM20 5v14L9 12z" fill="currentColor"/></svg>`,
  volgende: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 5H19v14h-2.5zM4 5v14l11-7z" fill="currentColor"/></svg>`,
};
const OMTREK = 2 * Math.PI * 46;
let spel = null;
let timer = null;
let herladenNaSpel = false;

function startRoutine(r) {
  const fasen = fasenVan(r);
  if (!fasen.length) return;
  if (S.inst.aftellen > 0) fasen.unshift({ soort: "klaar", sec: S.inst.aftellen });
  spel = { routine: r.naam, soort: soortVan(r), rondes: r.rondes, fasen, i: 0, faseStart: Date.now(), pauzeVanaf: null, gedaan: fasen.map(() => 0), start: null, piepjes: new Set(), klaar: false };
  ontgrendelGeluid();
  vraagWakeLock();
  $("#speler").hidden = false;
  document.body.classList.add("speelt");
  faseBegint(true);
  timer = setInterval(tik, 200);
}
const huidig = () => spel.fasen[spel.i];
const volgendeOefIndex = (vanaf) => { for (let j = vanaf + 1; j < spel.fasen.length; j++) if (spel.fasen[j].soort === "oefening") return j; return -1; };

function faseBegint(hoorbaar) {
  const f = huidig();
  if (f.soort !== "klaar" && !spel.start) spel.start = spel.faseStart;
  spel.piepjes = new Set();
  const ds0 = f.soort === "oefening" ? deelstap(f, 0) : null;
  spel.deel = ds0?.sleutel ?? null;
  if (hoorbaar) {
    const vj = volgendeOefIndex(spel.i);
    const volgendeTitel = vj >= 0 ? oef(spel.fasen[vj].oef).titel : "";
    const vorige = spel.fasen[spel.i - 1];
    if (f.soort === "klaar") spreek(`Maak je klaar. Eerst: ${volgendeTitel}`);
    else if (f.soort === "pauze") { piep(520, 0.25); spreek(`Pauze. Hierna: ${volgendeTitel}`); }
    else {
      piep(1040, 0.35);
      const titelErbij = !vorige || vorige.soort === "oefening";
      if (ds0) spreek(titelErbij ? `${oef(f.oef).titel}. ${ds0.tekst}` : ds0.tekst);
      else if (titelErbij) spreek(oef(f.oef).titel);
    }
  }
  tekenSpeler();
}

function tik() {
  if (!spel || spel.klaar || spel.pauzeVanaf) return;
  const nu = Date.now();
  let gewisseld = 0;
  // Met de klok rekenen: na het wegleggen van de telefoon worden gemiste fasen ingehaald.
  while ((nu - spel.faseStart) / 1000 >= huidig().sec) {
    spel.gedaan[spel.i] = huidig().sec;
    spel.faseStart += huidig().sec * 1000;
    spel.i++;
    gewisseld++;
    if (spel.i >= spel.fasen.length) { spel.i--; return einde(true, spel.faseStart); }
    if (huidig().soort !== "klaar" && !spel.start) spel.start = spel.faseStart;
  }
  if (gewisseld) faseBegint(gewisseld === 1 && !document.hidden);
  const rest = huidig().sec - (nu - spel.faseStart) / 1000;
  const tel = Math.ceil(rest);
  const ds = huidig().soort === "oefening" ? deelstap(huidig(), Math.max(0, (nu - spel.faseStart) / 1000)) : null;
  if (ds && ds.sleutel !== spel.deel) {
    spel.deel = ds.sleutel;
    if (!document.hidden) { piep(ds.aan ? 880 : 620, 0.15); spreek(ds.tekst); }
  }
  if (!ds && tel >= 1 && tel <= 3 && !spel.piepjes.has(tel)) {
    spel.piepjes.add(tel);
    if (!document.hidden && !spreektNu()) piep(880, 0.12);
  }
  tekenTijd();
}

function verstreken() { return ((spel.pauzeVanaf ?? Date.now()) - spel.faseStart) / 1000; }

function pauzeer() {
  if (spel.pauzeVanaf) { spel.faseStart += Date.now() - spel.pauzeVanaf; spel.pauzeVanaf = null; vraagWakeLock(); }
  else spel.pauzeVanaf = Date.now();
  tekenSpeler();
}
function volgende() {
  const nu = spel.pauzeVanaf ?? Date.now();
  spel.gedaan[spel.i] = Math.min(huidig().sec, verstreken());
  if (spel.i + 1 >= spel.fasen.length) return einde(true, nu);
  spel.i++;
  spel.faseStart = nu;
  faseBegint(true);
}
function vorige() {
  const nu = spel.pauzeVanaf ?? Date.now();
  if (verstreken() < 2 && spel.i > 0) {
    let j = spel.i - 1;
    while (j > 0 && spel.fasen[j].soort !== "oefening") j--;
    for (let k = j; k <= spel.i; k++) spel.gedaan[k] = 0;
    spel.i = j;
  } else spel.gedaan[spel.i] = 0;
  spel.faseStart = nu;
  faseBegint(true);
}

// Gedaan tot nu: tijd (zonder aftellen en handmatige pauzes) en kcal.
function stand() {
  let sec = 0, kcal = 0;
  spel.fasen.forEach((f, j) => {
    let d = spel.gedaan[j];
    if (j === spel.i && !spel.klaar) d = Math.min(f.sec, Math.max(0, verstreken()));
    if (f.soort === "klaar") return;
    sec += d;
    if (f.soort === "oefening") kcal += kcalVoor(oef(f.oef).met, d);
  });
  return { sec, kcal };
}

function tekenSpeler() {
  const f = huidig();
  const vj = volgendeOefIndex(spel.i);
  const o = f.soort === "oefening" ? oef(f.oef) : oef(spel.fasen[vj]?.oef);
  const oefFase = f.soort === "oefening" ? f : spel.fasen[vj];
  const plek = oefFase ? `${oefFase.nr}/${oefFase.van}${spel.rondes > 1 ? ` · ronde ${oefFase.ronde}/${spel.rondes}` : ""}` : "";
  const label = f.soort === "klaar" ? "Maak je klaar" : f.soort === "pauze" ? "Pauze · hierna" : "Oefening";
  let hierna = "";
  if (f.soort === "oefening") hierna = vj >= 0 ? `Hierna: ${e(oef(spel.fasen[vj].oef).emoji)} ${e(oef(spel.fasen[vj].oef).titel)}` : "Laatste oefening!";
  $("#speler").innerHTML = `<div class="speler fase-${f.soort}${spel.pauzeVanaf ? " gepauzeerd" : ""}">
    <div class="speler-kop">
      <button class="knop rond" data-actie="stop" aria-label="Stoppen">✕</button>
      <div class="speler-plek">${plek}</div>
      <div class="speler-rest"><span id="spRest"></span><small>over</small></div>
    </div>
    <div class="voortgang"><div id="spBalk"></div></div>
    <div class="speler-midden">
      <div class="speler-label" id="spLabel">${spel.pauzeVanaf ? "Gepauzeerd" : label}</div>
      <div class="ring">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring-achter" cx="50" cy="50" r="46"/><circle id="spRing" class="ring-voor" cx="50" cy="50" r="46" stroke-dasharray="${OMTREK}"/></svg>
        ${plaatje(o, "groot")}
      </div>
      <div class="speler-info">
        <div class="speler-tel" id="spTel"></div>
        <h2 class="speler-titel">${e(o?.titel)}</h2>
        <p class="speler-uitleg">${e(o?.omschrijving)}</p>
        <p class="speler-hierna">${hierna}</p>
      </div>
    </div>
    <div class="speler-knoppen">
      <button class="knop rond" data-actie="vorige" aria-label="Vorige">${ICOON.vorige}</button>
      <button class="knop rond groot accent" data-actie="pauze" aria-label="${spel.pauzeVanaf ? "Doorgaan" : "Pauze"}">${spel.pauzeVanaf ? ICOON.speel : ICOON.pauze}</button>
      <button class="knop rond" data-actie="volgende" aria-label="Volgende">${ICOON.volgende}</button>
    </div>
    <div class="speler-stand"><span id="spBezig"></span> bezig · <span id="spKcal"></span> kcal</div>
  </div>`;
  tekenTijd();
}
function tekenTijd() {
  if (!spel || spel.klaar) return;
  const f = huidig();
  const v = Math.min(f.sec, Math.max(0, verstreken()));
  const rest = f.sec - v;
  const later = spel.fasen.slice(spel.i + 1).reduce((s, x) => s + x.sec, 0);
  const totaal = spel.fasen.reduce((s, x) => s + x.sec, 0);
  const st = stand();
  const ds = f.soort === "oefening" ? deelstap(f, v) : null;
  const tel = ds ? ds.rest : rest;
  $("#spTel").textContent = tel >= 60 ? mmss(Math.ceil(tel)) : String(Math.ceil(tel));
  if (ds) {
    $(".speler").classList.toggle("deel-los", !ds.aan);
    if (!spel.pauzeVanaf) $("#spLabel").textContent = `${ds.tekst} · ${ds.nr}/${ds.aantal}`;
  }
  $("#spRing").style.strokeDashoffset = String(OMTREK * (v / f.sec));
  $("#spRest").textContent = mmss(rest + later);
  $("#spBalk").style.width = `${(100 * (totaal - rest - later)) / totaal}%`;
  $("#spBezig").textContent = mmss(st.sec);
  $("#spKcal").textContent = Math.round(st.kcal);
}

function einde(voltooid, eind) {
  clearInterval(timer);
  timer = null;
  laatWakeLockLos();
  if (!voltooid) spel.gedaan[spel.i] = Math.min(huidig().sec, Math.max(0, verstreken()));
  spel.klaar = true; // vanaf nu telt stand() alleen wat in gedaan staat
  const st = stand();
  const aantal = spel.fasen.filter((f, j) => f.soort === "oefening" && spel.gedaan[j] > 0).length;
  if (voltooid) { piep(1040, 0.5); spreek("Klaar! Goed gedaan."); }
  let l = null;
  if (st.sec >= 10 && spel.start) {
    l = { id: nieuwId(), routine: spel.routine, soort: spel.soort, start: spel.start, eind, actiefSec: Math.round(st.sec), kcal: Math.round(st.kcal * 10) / 10, oefeningen: aantal, voltooid, gezondheid: null };
    kopieer(l);
    wijzigLogboek(() => S.logboek.unshift(l));
  }
  tekenEinde(l, voltooid);
  setTimeout(() => { if (!spel || spel.klaar) geluidKlaar(); }, 4000); // na "Klaar! Goed gedaan."
}
function tekenEinde(l, voltooid) {
  $("#speler").innerHTML = `<div class="speler einde">
    <div class="einde-emoji">${voltooid ? "🎉" : "👍"}</div>
    <h2>${voltooid ? "Klaar, goed gedaan!" : "Gestopt"}</h2>
    ${l ? `<div class="cijfers">
        <div><strong>${mmss(l.actiefSec)}</strong><span>minuten</span></div>
        <div><strong>${Math.round(l.kcal)}</strong><span>kcal</span></div>
        <div><strong>${l.oefeningen}</strong><span>oefeningen</span></div>
      </div>
      <div id="eindeKeuze">
        <a class="knop groot accent breed" href="${gezondheidsLink(l)}" data-actie="naarGezondheid" data-id="${l.id}">❤️ Opslaan in Gezondheid</a>
        <p class="hint">Wordt opgeslagen als ${e(l.soort || soortVoorNaam(l.routine))}. Opdrachten opent even; tik daarna linksboven op ‹ Autofit om terug te gaan.</p>
        <button class="knop breed" data-actie="viaWatch" data-id="${l.id}">⌚ Niet opslaan, mijn Watch heeft gemeten</button>
      </div>`
      : `<p class="hint">Te kort om op te slaan.</p>`}
    <button class="knop breed" data-actie="sluitSpeler">Sluiten</button>
  </div>`;
}
function sluitSpeler() {
  if (spel && !spel.klaar) { clearInterval(timer); laatWakeLockLos(); }
  spel = null;
  $("#speler").hidden = true;
  $("#speler").innerHTML = "";
  document.body.classList.remove("speelt");
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  geluidKlaar();
  if (herladenNaSpel) location.reload();
  toon();
}

// ── Geluid, stem en scherm aan ──
let ac = null;
// iPhone op stil: geluid uit een web-app zwijgt dan normaal. Als geluidssessie "playback" (Audio Session API, Safari)
// klinkt het toch; muziek of een podcast stopt dan wel. Alleen tijdens de training, daarna weer "auto".
function zetSessie(soort) { try { if (navigator.audioSession) navigator.audioSession.type = soort; } catch { /* niet ondersteund */ } }
function geluidKlaar() { zetSessie("auto"); ac?.suspend().catch(() => {}); }
function ontgrendelGeluid() {
  zetSessie(S.inst.ookStil && (S.inst.stem || S.inst.piep) ? "playback" : "auto");
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { ac = null; }
}
function piep(freq, duur) {
  if (!S.inst.piep || !ac || document.hidden) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + duur + 0.05);
}
let stemNl = null;
function kiesStem() {
  if (!("speechSynthesis" in window)) return;
  const stemmen = speechSynthesis.getVoices().filter((s) => s.lang?.replace("_", "-").startsWith("nl"));
  stemNl = stemmen.find((s) => /premium|enhanced|verbeterd/i.test(s.name)) || stemmen.find((s) => s.lang.includes("NL")) || stemmen[0] || null;
}
if ("speechSynthesis" in window) { kiesStem(); speechSynthesis.addEventListener?.("voiceschanged", kiesStem); }
const spreektNu = () => "speechSynthesis" in window && speechSynthesis.speaking;
function spreek(tekst) {
  if (!S.inst.stem || !("speechSynthesis" in window) || document.hidden) return;
  if (speechSynthesis.speaking) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = "nl-NL";
  if (stemNl) u.voice = stemNl;
  u.rate = 1.05;
  speechSynthesis.speak(u);
}
let wakeLock = null;
async function vraagWakeLock() {
  try { if (!wakeLock || wakeLock.released) wakeLock = await navigator.wakeLock?.request("screen"); } catch { /* niet ondersteund of geweigerd */ }
}
function laatWakeLockLos() { wakeLock?.release().catch(() => {}); wakeLock = null; }
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !spel || spel.klaar) return;
  if (!spel.pauzeVanaf) vraagWakeLock();
  tik();
});

// ── Meldingen ──
let meldTimer;
function meld(tekst) {
  const m = $("#melding");
  m.textContent = tekst;
  m.hidden = false;
  clearTimeout(meldTimer);
  meldTimer = setTimeout(() => (m.hidden = true), 2200);
}

// ── Kiezer (oefening toevoegen aan routine) ──
function openKiezer() {
  const r = routine(nav.id);
  const tel = (id) => r.items.filter((it) => it.oef === id).length;
  $("#kiezer").innerHTML = `<div class="vel" role="dialog" aria-label="Oefening toevoegen">
    <div class="vel-kop"><strong>Oefening toevoegen</strong><button class="knop accent" data-actie="sluitKiezer">Klaar</button></div>
    <ul class="lijst">${S.oefeningen.map((o) => `<li><button class="rij" data-actie="voegToe" data-id="${o.id}">
      ${plaatje(o, "klein")}
      <span class="rij-tekst"><strong>${e(o.titel)}</strong><span class="zacht">${duurTekst(o)} · ± ${fmt(kcalVoor(o.met, duurVan(o, o.sec)))} kcal</span></span>
      <span class="aantal" data-aantal="${o.id}">${tel(o.id) ? `${tel(o.id)}×` : ""}</span><span class="plus">+</span></button></li>`).join("")}</ul>
  </div>`;
  $("#kiezer").hidden = false;
}
function sluitKiezer() { $("#kiezer").hidden = true; $("#kiezer").innerHTML = ""; toon(); }

// ── Back-up ──
const naarDataUrl = (blob) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
async function exporteer() {
  const fotos = {};
  for (const id of fotoUrl.keys()) fotos[id] = await naarDataUrl(await idb("readonly", (st) => st.get(id)));
  const data = { autofit: 1, gemaakt: new Date().toISOString(), oefeningen: S.oefeningen, routines: S.routines, instellingen: S.inst, logboek: S.logboek, fotos };
  const naam = `autofit-${lokaal(Date.now()).slice(0, 10)}.json`;
  const bestand = new File([JSON.stringify(data)], naam, { type: "application/json" });
  if (navigator.canShare?.({ files: [bestand] })) { await navigator.share({ files: [bestand] }).catch(() => {}); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(bestand);
  a.download = naam;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function importeer(bestand) {
  let data;
  try { data = JSON.parse(await bestand.text()); } catch { return meld("Dit is geen geldig Autofit-bestand"); }
  if (data?.autofit !== 1 || !Array.isArray(data.oefeningen) || !Array.isArray(data.routines)) return meld("Dit is geen Autofit-bestand");
  if (data.pakket) return voegPakketToe(data);
  if (!confirm("Alle huidige oefeningen, routines en het logboek vervangen door deze back-up?")) return;
  S.oefeningen = data.oefeningen;
  S.routines = data.routines;
  S.inst = { ...STANDAARD_INST, ...(data.instellingen || {}) };
  wijzigLogboek(() => { S.logboek = Array.isArray(data.logboek) ? data.logboek : []; });
  await logKopie("readwrite", (st) => { st.clear(); for (const l of S.logboek) st.put(l, l.id); }).catch((fout) => console.warn("Kopie van het logboek mislukt", fout));
  bewaar();
  for (const id of [...fotoUrl.keys()]) await wisFoto(id);
  for (const [id, url] of Object.entries(data.fotos || {})) await zetFoto(id, await (await fetch(url)).blob());
  await ruimKopieenOp();
  meld("Back-up teruggezet");
  toon();
}
// Pakket (JSON met "pakket": naam): oefeningen, routines en foto's toevoegen naast wat er al is.
// Wat al bestaat (zelfde id) blijft zoals het is; een foto komt er alleen bij als de oefening er nog geen heeft.
// "met" ({id: MET}) zet wel de zwaarte van oefeningen die er al zijn.
// Een standaardfoto (fotos/) krijgt geen kopie uit een pakket.
// "bijwerken": true maakt het pakket leidend: oefeningen en routines met hetzelfde id krijgen de versie uit het pakket
// (bijv. pakketten/alles.json om een eigen set terug te zetten). Logboek en instellingen blijven altijd staan.
// Foto's ook, behalve die in "vervangFotos" ([id, …], bijv. een verbeterde afbeelding): die worden vervangen als ze afwijken van het pakket.
async function voegPakketToe(data) {
  const anders = (a, b) => vast(a) !== vast(b);
  const pOef = data.oefeningen.filter((o) => o?.id && o.titel);
  const pRoutines = data.routines.filter((r) => r?.id && Array.isArray(r.items));
  const nieuweOef = pOef.filter((o) => !oef(o.id));
  const nieuweRoutines = pRoutines.filter((r) => !routine(r.id));
  const andereOef = data.bijwerken === true ? pOef.filter((o) => oef(o.id) && anders(oef(o.id), o)) : [];
  const andereRoutines = data.bijwerken === true ? pRoutines.filter((r) => routine(r.id) && anders(routine(r.id), r)) : [];
  const fotos = Object.entries(data.fotos || {}).filter(([id]) => !fotoUrl.has(id) && !heeftStandaardfoto(id) && (oef(id) || nieuweOef.some((o) => o.id === id)));
  const vervangen = [];
  for (const id of Array.isArray(data.vervangFotos) ? data.vervangFotos : []) {
    if (!fotoUrl.has(id) || !oef(id) || typeof data.fotos?.[id] !== "string") continue;
    const nieuw = await (await fetch(data.fotos[id])).blob();
    if (!(await zelfdeFoto(await idb("readonly", (st) => st.get(id)), nieuw))) vervangen.push([id, nieuw]);
  }
  const metten = Object.entries(data.met || {}).filter(([id, m]) => oef(id) && !andereOef.some((o) => o.id === id) && typeof m === "number" && m >= 1 && m <= 20 && oef(id).met !== m);
  if (!nieuweOef.length && !nieuweRoutines.length && !fotos.length && !metten.length && !andereOef.length && !andereRoutines.length && !vervangen.length) return meld("Alles uit dit pakket staat er al");
  const lijst = (delen) => delen.filter(([n]) => n).map(([n, een, meer]) => `${n} ${n === 1 ? een : meer}`);
  const zin = (d) => (d.length > 1 ? `${d.slice(0, -1).join(", ")} en ${d.at(-1)}` : d[0]);
  const toe = lijst([[nieuweOef.length, "oefening", "oefeningen"], [nieuweRoutines.length, "routine", "routines"], [fotos.length, "foto", "foto's"]]);
  const bij = lijst([[andereOef.length, "oefening", "oefeningen"], [andereRoutines.length, "routine", "routines"], [vervangen.length, "foto", "foto's"]]);
  const zinnen = [toe.length && `${zin(toe)} toevoegen`, bij.length && `${zin(bij)} bijwerken naar de versie in het pakket`,
    metten.length && `bij ${metten.length} ${metten.length === 1 ? "oefening" : "oefeningen"} die je al hebt de zwaarte (MET) aanpassen`].filter(Boolean);
  if (!confirm(`"${data.pakket}": ${zinnen.join("; ")}? Verder blijft alles staan.`)) return;
  for (const o of andereOef) S.oefeningen[S.oefeningen.indexOf(oef(o.id))] = o;
  for (const r of andereRoutines) S.routines[S.routines.indexOf(routine(r.id))] = r;
  for (const [id, m] of metten) oef(id).met = m;
  S.oefeningen.push(...nieuweOef);
  S.routines.push(...nieuweRoutines);
  bewaar();
  for (const [id, url] of fotos) await zetFoto(id, await (await fetch(url)).blob());
  for (const [id, blob] of vervangen) await zetFoto(id, blob);
  meld(`"${data.pakket}" verwerkt`);
  ga("routines");
}

// ── Gebeurtenissen ──
document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-actie]");
  if (!el) return;
  const { actie, id } = el.dataset;
  const i = Number(el.dataset.i);
  const r = nav.tab === "routines" && nav.id ? routine(nav.id) : null;
  const o = nav.tab === "oefeningen" && nav.id ? oef(nav.id) : null;
  switch (actie) {
    case "openRoutine": return ga("routines", "routine", id);
    case "openOefening": return ga("oefeningen", "oefening", id);
    case "naarInstellingen": return ga("instellingen");
    case "start": { const rt = routine(id); if (rt) startRoutine(rt); return; }
    case "nieuweRoutine": {
      const n = { id: nieuwId(), naam: "Nieuwe routine", rondes: 1, pauze: S.inst.pauze, items: [] };
      S.routines.push(n); bewaar(); ga("routines", "routine", n.id); return openKiezer();
    }
    case "openKiezer": return openKiezer();
    case "sluitKiezer": return sluitKiezer();
    case "voegToe": {
      const rt = routine(nav.id), oe = oef(id);
      rt.items.push({ oef: id, sec: oe.sec }); bewaar();
      const n = rt.items.filter((it) => it.oef === id).length;
      $(`[data-aantal="${id}"]`).textContent = `${n}×`;
      return meld(`${oe.titel} toegevoegd`);
    }
    case "weg": r.items.splice(i, 1); bewaar(); return toon();
    case "omhoog": if (i > 0) [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]]; bewaar(); return toon();
    case "omlaag": if (i < r.items.length - 1) [r.items[i + 1], r.items[i]] = [r.items[i], r.items[i + 1]]; bewaar(); return toon();
    case "dupliceer": {
      const kopie = { ...structuredClone(r), id: nieuwId(), naam: `${r.naam} (kopie)` };
      S.routines.splice(S.routines.indexOf(r) + 1, 0, kopie); bewaar(); meld("Routine gedupliceerd"); return ga("routines", "routine", kopie.id);
    }
    case "verwijderRoutine":
      if (!confirm(`Routine "${r.naam}" verwijderen?`)) return;
      S.routines = S.routines.filter((x) => x !== r); bewaar(); return ga("routines");
    case "stap": return stap(el.dataset.veld, Number(el.dataset.stap));
    case "nieuweOefening": {
      const n = { id: nieuwId(), titel: "Nieuwe oefening", emoji: "💪", met: 3, sec: 30, omschrijving: "" };
      S.oefeningen.push(n); bewaar(); ga("oefeningen", "oefening", n.id);
      const t = $('[data-veld="titel"]'); t?.focus(); t?.select(); return;
    }
    case "fotoWeg":
      if (fotoUrl.has(o.id)) await wisFoto(o.id);
      if (heeftStandaardfoto(o.id)) { verborgen.add(o.id); bewaarVerborgen(); }
      return toon();
    case "standaardfoto":
      if (fotoUrl.has(o.id)) await wisFoto(o.id);
      verborgen.delete(o.id); bewaarVerborgen();
      return toon();
    case "verwijderOefening": {
      const gebruikt = S.routines.filter((x) => x.items.some((it) => it.oef === o.id));
      const extra = gebruikt.length ? ` Hij wordt ook uit ${gebruikt.length === 1 ? "1 routine" : `${gebruikt.length} routines`} gehaald.` : "";
      if (!confirm(`Oefening "${o.titel}" verwijderen?${extra}`)) return;
      S.routines.forEach((x) => (x.items = x.items.filter((it) => it.oef !== o.id)));
      S.oefeningen = S.oefeningen.filter((x) => x !== o);
      if (fotoUrl.has(o.id)) await wisFoto(o.id);
      bewaar(); return ga("oefeningen");
    }
    case "naarGezondheid": {
      // De link opent Opdrachten; pas daarna (na de navigatie) de status bijwerken.
      zetGezondheid(id, "verstuurd");
      setTimeout(() => {
        if (spel?.klaar) { const k = $("#eindeKeuze"); if (k) k.innerHTML = `<p class="status ok groot">✓ Verstuurd naar Opdrachten</p>`; }
        else toon();
      }, 600);
      return;
    }
    case "viaWatch": {
      zetGezondheid(id, "watch");
      return sluitSpeler();
    }
    case "wisLog":
      if (!confirm("Deze training uit het logboek halen? (Niet uit Gezondheid.)")) return;
      await kopieer({ id, weg: true }); // eerst vastleggen, anders komt hij terug als de app nu sluit
      wijzigLogboek(() => { S.logboek = S.logboek.filter((x) => x.id !== id); });
      return toon();
    case "test": return;
    case "exporteer": return exporteer();
    case "stop":
      if (spel.klaar) return sluitSpeler();
    {
      const liep = !spel.pauzeVanaf;
      if (liep) pauzeer();
      if (confirm("Training stoppen?")) return einde(false, spel.pauzeVanaf);
      if (liep) pauzeer();
      return;
    }
    case "pauze": return pauzeer();
    case "volgende": return volgende();
    case "vorige": return vorige();
    case "sluitSpeler": return sluitSpeler();
  }
});

function zetGezondheid(id, status) {
  let l;
  wijzigLogboek(() => { l = S.logboek.find((x) => x.id === id); if (l) l.gezondheid = status; });
  if (l) kopieer(l);
}
function stap(veld, delta) {
  const grens = (v, min, max) => Math.min(max, Math.max(min, v));
  if (veld.startsWith("item:")) { const it = routine(nav.id).items[Number(veld.slice(5))]; it.sec = grens(it.sec + delta, 5, 600); }
  else if (veld === "rondes") { const r = routine(nav.id); r.rondes = grens(r.rondes + delta, 1, 10); }
  else if (veld === "pauze") { const r = routine(nav.id); r.pauze = grens(r.pauze + delta, 0, 60); }
  else if (veld === "oefsec") { const o = oef(nav.id); o.sec = grens(o.sec + delta, 5, 600); }
  else if (veld.startsWith("herh:")) {
    const o = oef(nav.id), k = veld.slice(5);
    if (k === "aantal") {
      const n = grens((o.herh?.aantal || 0) + delta, 0, 50);
      if (n) o.herh = { aan: 10, los: 5, aanTekst: "Aanspannen", losTekst: "Los", ...o.herh, aantal: n };
      else delete o.herh;
    } else if (o.herh) o.herh[k] = grens(o.herh[k] + delta, k === "aan" ? 1 : 0, 300);
    if (o.herh) o.sec = herhDuur(o.herh);
  }
  else if (veld === "inst:aftellen") S.inst.aftellen = grens(S.inst.aftellen + delta, 0, 30);
  else if (veld === "inst:pauze") S.inst.pauze = grens(S.inst.pauze + delta, 0, 60);
  bewaar();
  toon();
}

document.addEventListener("input", (ev) => {
  const el = ev.target;
  const veld = el.dataset.veld;
  if (!veld || el.type === "file" || el.type === "checkbox") return;
  const v = el.value;
  if (veld === "routinenaam") {
    const r = routine(nav.id); r.naam = v.trim() || "Routine";
    const kies = $('[data-veld="soort"]'); if (kies && !r.soort) kies.value = soortVan(r); // zonder eigen keuze volgt de soort de naam
  }
  else if (veld === "soort") { const r = routine(nav.id); if (SOORTEN.includes(v)) r.soort = v; }
  else if (veld.startsWith("herh:")) { const o = oef(nav.id); if (o.herh) o.herh[veld.slice(5)] = v.trim(); }
  else if (["titel", "emoji", "omschrijving"].includes(veld)) oef(nav.id)[veld] = veld === "titel" ? v.trim() || "Oefening" : v;
  else if (veld === "met") { const n = getal(v); if (n >= 1 && n <= 20) { oef(nav.id).met = n; $("#kcalUitleg").textContent = kcalUitleg(oef(nav.id)); } }
  else if (veld === "gewicht") { const n = getal(v); if (n >= 30 && n <= 300) { S.inst.gewicht = n; S.inst.gewichtGezet = true; } }
  else if (veld === "opdracht") { S.inst.opdracht = v.trim() || STANDAARD_INST.opdracht; $("#testlink").href = testLink(); }
  bewaar();
});
document.addEventListener("change", async (ev) => {
  const el = ev.target;
  const veld = el.dataset.veld;
  if (el.type === "checkbox" && veld) { S.inst[veld] = el.checked; bewaar(); return; }
  if (veld === "foto" && el.files[0]) {
    try { await zetFoto(nav.id, await verklein(el.files[0])); toon(); } catch (fout) { meld(fout.message); }
  }
  if (veld === "import" && el.files[0]) await importeer(el.files[0]);
});
// Testlink: bij het tikken de tijden verversen (anders staat er het moment van openen in).
document.addEventListener("pointerdown", (ev) => { if (ev.target.closest("#testlink")) ev.target.closest("#testlink").href = testLink(); });

$("#terug").addEventListener("click", () => ga(nav.tab));
document.querySelectorAll(".tabs [data-tab]").forEach((b) => b.addEventListener("click", () => ga(b.dataset.tab)));
$("#kiezer").addEventListener("click", (ev) => { if (ev.target.id === "kiezer") sluitKiezer(); });

// ── Thema (zoals Aantekeningen: 🌙 = nu licht, ☀️ = nu donker) ──
function toonThema() {
  const donker = document.documentElement.dataset.thema === "donker";
  $("#btnThema").textContent = donker ? "☀️" : "🌙";
  $('meta[name="theme-color"]').content = donker ? "#1f1f1f" : "#fbfaf8";
}
$("#btnThema").addEventListener("click", () => {
  const nieuw = document.documentElement.dataset.thema === "donker" ? "licht" : "donker";
  document.documentElement.dataset.thema = nieuw;
  localStorage.setItem("autofit.thema", nieuw);
  toonThema();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (ev) => {
  if (localStorage.getItem("autofit.thema")) return;
  document.documentElement.dataset.thema = ev.matches ? "donker" : "licht";
  toonThema();
});

// ── Service worker (offline). Herladen bij een nieuwe versie, maar nooit midden in een training. ──
if ("serviceWorker" in navigator) {
  const hadBaas = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadBaas) return;
    if (spel) herladenNaSpel = true;
    else location.reload();
  });
}
async function toonVersie() {
  try {
    const naam = (await caches.keys()).find((k) => k.startsWith("autofit-"));
    const v = $("#versie");
    if (v && naam) v.textContent = `Versie ${naam.replace("autofit-", "")}`;
  } catch { /* geen cache */ }
}

// ── Start ──
toonThema();
await laadFotos();
await ruimKopieenOp();
await herstelLogboek();
toon();
new MutationObserver(() => { if (nav.tab === "instellingen") toonVersie(); }).observe($("#scherm"), { childList: true });

// Voor tests in de browser
window.autofit = { S, fasenVan, totalen, kcalVoor };

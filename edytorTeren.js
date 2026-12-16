// Edytor map: malowanie terenu (krok E4). Narzędzia: rączka (przesuwanie), pędzel, wypełnienie,
// prostokąt, gumka, pipeta. Cofnij i ponów (do HISTORIA_MAX kroków), rozmiar pola do wpisania.
// Teren mapy to siatka znaków (mapa.teren.wiersze): znak materiału z dane/teren.js albo "." (tło).
// Ściany (krok W1) to osobna warstwa w tej samej siatce (mapa.sciany.wiersze): "#", "z", "l" (lód) albo ".".
// Wybrany w palecie "Ściana" przełącza narzędzia na warstwę ścian. Gumka nie zależy od palety:
// zaczęta na ścianie usuwa ściany, zaczęta gdzie indziej przywraca śnieg (usuwa lód i ubity).
// Jeden ruch palca (od dotknięcia do puszczenia) to jeden krok w historii cofania.
// Zaśnieżenie (krok D2) to trzecia warstwa w tej samej siatce (mapa.teren.snieg): cyfra 0–9 na kratkę,
// ile śniegu leży na trawie i błocie (0 = brak). Maluje się ją, gdy w palecie wybrane „Zaśnieżenie”,
// wartość z suwaka u góry. Gra jeszcze jej nie rysuje (krok D6), w edytorze widać ją jako fiolet.

const HISTORIA_MAX = 50;
// Narzędzia trybu Teren (rączka jest w obu trybach)
const NARZEDZIA = [
  { id: "raczka", ikona: "✋", nazwa: "Rączka: przesuwanie mapy", tryb: "oba" },
  { id: "pedzel", ikona: "🖌️", nazwa: "Pędzel: maluje pola", tryb: "teren" },
  { id: "wypelnienie", ikona: "🪣", nazwa: "Wypełnienie: zalewa spójny obszar", tryb: "teren" },
  { id: "prostokat", ikona: "⬛", nazwa: "Prostokąt: przeciągnij palcem", tryb: "teren" },
  { id: "linia", ikona: "📏", nazwa: "Linia: przeciągnij palcem (np. ukośna ściana)", tryb: "teren" },
  { id: "gumka", ikona: "🧽", nazwa: "Gumka: zaczęta na ścianie usuwa ściany, gdzie indziej przywraca śnieg", tryb: "teren" },
  { id: "pipeta", ikona: "💧", nazwa: "Pipeta: bierze materiał z pola", tryb: "teren" },
];

edytor.material = "lod"; // wybrany materiał (id z MATERIALY albo "tlo" = śnieg)
const ID_ZASNIEZENIA = "zasniezenie"; // pozycja palety: malowanie warstwy zaśnieżenia
edytor.zasniezenie = 5; // wartość z suwaka (0–9)
// Rozmiary pędzla: średnica w kratkach (1 kratka = CONFIG.rozmiarKratkiTerenu jednostek).
// Najmniejszy to 2: mniejsza plama znika po wygładzeniu brzegów (sprawdzone 30.11).
const ROZMIARY_PEDZLA = [2, 4, 7, 12];
edytor.pedzel = 4;
edytor.historia = { wstecz: [], naprzod: [] };
edytor.akcja = null; // trwający ruch narzędzia

// --- Siatka pól ---
function wymiarySiatki() {
  const { w, h } = rozmiarSwiata(edytor.mapa);
  const r = edytor.mapa.teren.rozmiarPola;
  return { kolumn: Math.ceil(w / r), wierszy: Math.ceil(h / r), r };
}

const ZNAK_SCIANY = "#";
const KOLOR_SCIANY = "rgba(52, 84, 150, 0.35)"; // podstawy ścian w edytorze (kratki nad wyglądem ścian)

const ZNAK_ZASPY = "z"; // niska ściana: rysuje ją najmniejszy pędzel
const ZNAK_LODU = "l"; // ściana lodowa (scianyLod.js)
const KOLOR_LODU = "rgba(40, 140, 235, 0.45)";
// Las (las.js): pozycja palety "las_<rodzaj>" na rodzaj z LAS.types, kolor kratek z koloru podkładu
const MATERIALY_LASU = Object.entries(LAS.types).map(([id, t]) => ({
  id: "las_" + id,
  nazwa: t.name,
  znak: t.znak,
  kolor: `rgba(${t.underlay_rgb.join(", ")}, 0.55)`,
  // Próbka w palecie: pierwszy sprite najczęstszej puli rodzaju
  obrazek: LAS.pools[Object.keys(t.weights_deep || t.weights_all)[0]].sprites[0].file,
}));
// Pozycje palety, które malują na warstwie ścian
const MATERIALY_SCIAN = ["sciana", "scianaLod", ...MATERIALY_LASU.map((m) => m.id)];

function czyMaterialSciany(id) {
  return MATERIALY_SCIAN.includes(id);
}

function znakMaterialu(id) {
  if (id === ID_ZASNIEZENIA) return String(edytor.zasniezenie);
  if (id === "sciana") return edytor.pedzel === ROZMIARY_PEDZLA[0] ? ZNAK_ZASPY : ZNAK_SCIANY;
  if (id === "scianaLod") return ZNAK_LODU;
  const las = MATERIALY_LASU.find((m) => m.id === id);
  if (las) return las.znak;
  return MATERIALY[id] ? MATERIALY[id].znak : ".";
}

// Warstwa, na której działają narzędzia: ściany albo teren
function warstwaEdycji() {
  if (edytor.akcja && edytor.akcja.warstwa) return edytor.akcja.warstwa; // gumka: warstwa z miejsca dotknięcia
  if (edytor.material === ID_ZASNIEZENIA) return warstwaSniegu();
  return czyMaterialSciany(edytor.material) ? edytor.mapa.sciany : edytor.mapa.teren;
}

// Warstwa zaśnieżenia do malowania: pełna siatka cyfr (pusta mapa dostaje same zera).
// pusty = znak gumki (na terenie i ścianach gumka wpisuje ".").
function warstwaSniegu() {
  const t = edytor.mapa.teren;
  const { kolumn, wierszy } = wymiarySiatki();
  if (!Array.isArray(t.snieg) || t.snieg.length !== wierszy) t.snieg = Array.from({ length: wierszy }, () => "0".repeat(kolumn));
  return { wiersze: t.snieg, pusty: "0", snieg: true };
}

// Cyfra zaśnieżenia kratki (0, gdy brak warstwy)
function zasniezeniePola(k, w) {
  const linia = (edytor.mapa.teren.snieg || [])[w];
  const z = linia ? linia[k] : undefined;
  return z >= "0" && z <= "9" ? Number(z) : 0;
}

function czySciana(k, w) {
  const linia = edytor.mapa.sciany.wiersze[w];
  return !!linia && czyZnakSciany(linia[k]);
}

// Po wczytaniu mapy: wpisujemy pełną siatkę (każde pole ma swój znak), czyścimy historię
function przygotujTerenDoEdycji() {
  uzupelnijSiatke();
  edytor.historia = { wstecz: [], naprzod: [] };
  edytor.akcja = null;
  odswiezPrzyciski();
}

// Pełna siatka dla obecnego rozmiaru świata: każde pole ma swój znak (nowe pola: materiał domyślny)
function uzupelnijSiatke() {
  const teren = edytor.mapa.teren;
  const { kolumn, wierszy } = wymiarySiatki();
  const wiersze = [];
  for (let w = 0; w < wierszy; w++) {
    let linia = "";
    for (let k = 0; k < kolumn; k++) linia += znakMaterialu(materialPola(teren, k, w));
    wiersze.push(linia);
  }
  teren.wiersze = wiersze;
  // Ściany: ta sama siatka (brak ściany = ".")
  const sciany = [];
  for (let w = 0; w < wierszy; w++) {
    let linia = "";
    for (let k = 0; k < kolumn; k++) linia += czySciana(k, w) ? edytor.mapa.sciany.wiersze[w][k] : ".";
    sciany.push(linia);
  }
  edytor.mapa.sciany.wiersze = sciany;
  // Zaśnieżenie: te same kratki (brak = 0); same zera = pusta lista (mniejszy plik mapy)
  const snieg = [];
  let jestSnieg = false;
  for (let w = 0; w < wierszy; w++) {
    let linia = "";
    for (let k = 0; k < kolumn; k++) {
      const d = zasniezeniePola(k, w);
      if (d) jestSnieg = true;
      linia += d;
    }
    snieg.push(linia);
  }
  edytor.mapa.teren.snieg = jestSnieg ? snieg : [];
}

// Pole pod punktem świata albo null (poza mapą)
function poleWPunkcie(p) {
  const { kolumn, wierszy, r } = wymiarySiatki();
  const k = Math.floor(p.x / r);
  const w = Math.floor(p.y / r);
  if (k < 0 || w < 0 || k >= kolumn || w >= wierszy) return null;
  return { k, w };
}

// Zmienia znak jednego pola; zwraca true, gdy coś się zmieniło
function ustawPole(k, w, znak) {
  const wiersze = warstwaEdycji().wiersze;
  const linia = wiersze[w];
  if (linia[k] === znak) return false;
  wiersze[w] = linia.slice(0, k) + znak + linia.slice(k + 1);
  return true;
}

// --- Historia (cofnij / ponów) ---
// Migawka: cała mapa jako tekst (historia cofania obejmuje teren, dekoracje, stanowiska, starty, świat)
function migawka() {
  return JSON.stringify(edytor.mapa);
}

function takieSame(a, b) {
  return a === b;
}

// Które kratki terenu i ścian różnią się między mapami a i b: { k0, w0, k1, w1 } (prostokąt),
// null (żadna) albo "wszystko" (inny rozmiar świata lub ustawienia terenu: trzeba całego bufora)
function zmienioneKratki(a, b) {
  const ra = rozmiarSwiata(a), rb = rozmiarSwiata(b);
  if (ra.w !== rb.w || ra.h !== rb.h) return "wszystko";
  const bezWierszy = (o) => JSON.stringify({ ...(o || {}), wiersze: null, snieg: null });
  if (bezWierszy(a.teren) !== bezWierszy(b.teren) || bezWierszy(a.sciany) !== bezWierszy(b.sciany)) return "wszystko";
  let o = null;
  const porownaj = (wa, wb) => {
    for (let w = 0; w < Math.max(wa.length, wb.length); w++) {
      const la = wa[w] || "", lb = wb[w] || "";
      if (la === lb) continue;
      let k0 = 0;
      while (la[k0] === lb[k0]) k0++;
      let k1 = Math.max(la.length, lb.length) - 1;
      while (k1 > k0 && la[k1] === lb[k1]) k1--;
      if (!o) o = { k0, w0: w, k1, w1: w };
      else o = { k0: Math.min(o.k0, k0), w0: Math.min(o.w0, w), k1: Math.max(o.k1, k1), w1: Math.max(o.w1, w) };
    }
  };
  porownaj(a.teren.wiersze, b.teren.wiersze);
  porownaj((a.sciany && a.sciany.wiersze) || [], (b.sciany && b.sciany.wiersze) || []);
  porownaj(a.teren.snieg || [], b.teren.snieg || []);
  return o;
}

function przywroc(m) {
  const stara = edytor.mapa;
  edytor.mapa = JSON.parse(m);
  zapiszRobocza();
  zaznaczDekoracje(null); // po cofnięciu zaznaczona dekoracja mogła zniknąć
  edytor.cel = null; // tak samo zaznaczony cel (edytorCele.js)
  // Bufor terenu tylko tam, gdzie zmieniły się kratki (cała przebudowa mapy z lasem trwa sekundy)
  const o = zmienioneKratki(stara, edytor.mapa);
  if (o === "wszystko") zbudujBuforEdytora();
  else if (o) przerysujTerenObszaru(o.k0, o.w0, o.k1, o.w1);
  odswiezSwiat(); // edytorStart.js: rozmiar i przekątna mogły się zmienić
  odswiezCele();
  pokazInfo();
  odswiezPrzyciski();
  edytor.doNarysowania = true;
}

function zapiszKrok(przed) {
  if (takieSame(przed, migawka())) return;
  edytor.historia.wstecz.push(przed);
  if (edytor.historia.wstecz.length > HISTORIA_MAX) edytor.historia.wstecz.shift();
  edytor.historia.naprzod = [];
  odswiezPrzyciski();
  zapiszRobocza(); // każda zmiana od razu w pamięci telefonu (edytorPlik.js)
}

function cofnij() {
  const h = edytor.historia;
  if (!h.wstecz.length) return;
  h.naprzod.push(migawka());
  przywroc(h.wstecz.pop());
}

function ponow() {
  const h = edytor.historia;
  if (!h.naprzod.length) return;
  h.wstecz.push(migawka());
  przywroc(h.naprzod.pop());
}

// --- Narzędzia ---
function zacznijTeren(p) {
  const pole = poleWPunkcie(p);
  const przed = migawka();
  const n = edytor.narzedzie;
  if (n === "pipeta") {
    if (pole && edytor.material === ID_ZASNIEZENIA) {
      ustawZasniezenie(zasniezeniePola(pole.k, pole.w)); // pipeta na zaśnieżeniu: bierze cyfrę kratki
    } else if (pole && czySciana(pole.k, pole.w)) {
      // Zaspa: najmniejszy pędzel; wysoka ściana: większy (jeśli był najmniejszy)
      const znak = edytor.mapa.sciany.wiersze[pole.w][pole.k];
      if (znak === ZNAK_ZASPY) edytor.pedzel = ROZMIARY_PEDZLA[0];
      else if (edytor.pedzel === ROZMIARY_PEDZLA[0]) edytor.pedzel = ROZMIARY_PEDZLA[1];
      const las = MATERIALY_LASU.find((m) => m.znak === znak);
      wybierzMaterial(las ? las.id : znak === ZNAK_LODU ? "scianaLod" : "sciana");
    } else if (pole) wybierzMaterial(materialPola(edytor.mapa.teren, pole.k, pole.w) || "tlo");
    wybierzNarzedzie("pedzel"); // po pobraniu materiału od razu można malować
    return;
  }
  if (n === "wypelnienie") {
    if (pole && wypelnij(pole.k, pole.w, znakMaterialu(edytor.material))) {
      zbudujBuforEdytora();
      edytor.doNarysowania = true;
    }
    zapiszKrok(przed);
    return;
  }
  edytor.akcja = { narzedzie: n, przed, ostatni: p, start: pole, koniec: pole, punktStart: p, punktKoniec: p };
  if (n === "gumka") {
    // Gumka z wybranym zaśnieżeniem zeruje zaśnieżenie; inaczej usuwa ścianę albo przywraca śnieg
    if (edytor.material === ID_ZASNIEZENIA) edytor.akcja.warstwa = warstwaSniegu();
    else edytor.akcja.warstwa = pole && czySciana(pole.k, pole.w) ? edytor.mapa.sciany : edytor.mapa.teren;
  }
  if (n === "pedzel" || n === "gumka") malujPole(pole);
  edytor.doNarysowania = true;
}

function ruchTerenu(p) {
  const a = edytor.akcja;
  if (!a) return;
  if (a.narzedzie === "pedzel" || a.narzedzie === "gumka") {
    // Pola między poprzednim a obecnym punktem, żeby szybki ruch palca nie zostawiał dziur
    const krok = edytor.mapa.teren.rozmiarPola / 3;
    const d = Math.hypot(p.x - a.ostatni.x, p.y - a.ostatni.y);
    const ile = Math.max(1, Math.ceil(d / krok));
    for (let i = 1; i <= ile; i++) {
      const t = i / ile;
      malujPole(poleWPunkcie({ x: a.ostatni.x + (p.x - a.ostatni.x) * t, y: a.ostatni.y + (p.y - a.ostatni.y) * t }));
    }
    a.ostatni = p;
  } else if (a.narzedzie === "prostokat") {
    const pole = poleWPunkcie(p);
    if (pole) a.koniec = pole;
    edytor.doNarysowania = true;
  } else if (a.narzedzie === "linia") {
    a.punktKoniec = p;
    edytor.doNarysowania = true;
  }
}

function zakonczTeren() {
  const a = edytor.akcja;
  if (!a) return;
  edytor.akcja = null;
  if (a.narzedzie === "prostokat" && a.start && a.koniec) {
    const znak = znakMaterialu(edytor.material);
    for (let w = Math.min(a.start.w, a.koniec.w); w <= Math.max(a.start.w, a.koniec.w); w++) {
      for (let k = Math.min(a.start.k, a.koniec.k); k <= Math.max(a.start.k, a.koniec.k); k++) ustawPole(k, w, znak);
    }
    zbudujBuforEdytora();
  }
  if (a.narzedzie === "linia") {
    // Pędzel wzdłuż odcinka od miejsca dotknięcia do miejsca puszczenia palca
    const { punktStart: s, punktKoniec: e } = a;
    edytor.akcja = a; // malujPole zapisuje obszar zmian w akcji
    const ile = Math.max(1, Math.ceil(Math.hypot(e.x - s.x, e.y - s.y) / (edytor.mapa.teren.rozmiarPola / 3)));
    for (let i = 0; i <= ile; i++) malujPole(poleWPunkcie({ x: s.x + ((e.x - s.x) * i) / ile, y: s.y + ((e.y - s.y) * i) / ile }));
    edytor.akcja = null;
  }
  if (a.obszar) przerysujTerenObszaru(a.obszar.k0, a.obszar.w0, a.obszar.k1, a.obszar.w1);
  zapiszKrok(a.przed);
  edytor.doNarysowania = true;
}

// Drugi palec w trakcie malowania: to był gest powiększania, więc cofamy rozpoczęty ruch
function przerwijTeren() {
  const a = edytor.akcja;
  if (!a) return;
  edytor.akcja = null;
  if (!takieSame(a.przed, migawka())) przywroc(a.przed);
  edytor.doNarysowania = true;
}

// Pędzel okrągły: wszystkie kratki w kole o średnicy edytor.pedzel wokół kratki pod palcem
function malujPole(pole) {
  if (!pole) return;
  const warstwa = warstwaEdycji();
  const znak = edytor.akcja.narzedzie === "gumka" ? warstwa.pusty || "." : znakMaterialu(edytor.material);
  const { kolumn, wierszy } = wymiarySiatki();
  const r = edytor.pedzel / 2;
  const zasieg = Math.ceil(r);
  for (let dw = -zasieg; dw <= zasieg; dw++) {
    for (let dk = -zasieg; dk <= zasieg; dk++) {
      if (dk * dk + dw * dw > r * r) continue;
      const k = pole.k + dk;
      const w = pole.w + dw;
      if (k < 0 || w < 0 || k >= kolumn || w >= wierszy) continue;
      if (ustawPole(k, w, znak)) {
        // Teren: kratka od razu uproszczona w buforze; ściana: widać kratkę podstawy (rysujScianyEdytora)
        // Zaśnieżenie: widać fiolet nad terenem (rysujZasniezenieEdytora), bufora nie zmieniamy
        if (warstwa === edytor.mapa.sciany || warstwa.snieg) edytor.doNarysowania = true;
        else odswiezPoleBufora(k, w);
        const o = edytor.akcja.obszar; // zmienione kratki: do przerysowania po puszczeniu palca
        edytor.akcja.obszar = o ? { k0: Math.min(o.k0, k), w0: Math.min(o.w0, w), k1: Math.max(o.k1, k), w1: Math.max(o.w1, w) } : { k0: k, w0: w, k1: k, w1: w };
      }
    }
  }
}

function wybierzPedzel(rozmiar) {
  edytor.pedzel = rozmiar;
  odswiezPrzyciski();
}

// Wypełnienie: wszystkie pola połączone bokami z polem startowym i mające ten sam znak
function wypelnij(k0, w0, znak) {
  const wiersze = warstwaEdycji().wiersze;
  const stary = wiersze[w0][k0];
  if (stary === znak) return false;
  const { kolumn, wierszy } = wymiarySiatki();
  const doSprawdzenia = [[k0, w0]];
  while (doSprawdzenia.length) {
    const [k, w] = doSprawdzenia.pop();
    if (k < 0 || w < 0 || k >= kolumn || w >= wierszy || wiersze[w][k] !== stary) continue;
    ustawPole(k, w, znak);
    doSprawdzenia.push([k + 1, w], [k - 1, w], [k, w + 1], [k, w - 1]);
  }
  return true;
}

// Ściany w edytorze: kolorowe kratki nad terenem (sąsiednie w wierszu jako jeden prostokąt)
function rysujScianyEdytora(c) {
  const a = edytor.akcja;
  const malujeSciany = a && warstwaEdycji() === edytor.mapa.sciany;
  if (!czyMaterialSciany(edytor.material) && !malujeSciany) return;
  const r = edytor.mapa.teren.rozmiarPola;
  edytor.mapa.sciany.wiersze.forEach((linia, w) => {
    for (let k = 0; k < linia.length; k++) {
      if (linia[k] === ".") continue;
      const znak = linia[k];
      const las = MATERIALY_LASU.find((m) => m.znak === znak);
      c.fillStyle = las ? las.kolor : znak === ZNAK_LODU ? KOLOR_LODU : KOLOR_SCIANY;
      let koniec = k;
      while (koniec < linia.length && linia[koniec] === znak) koniec++;
      c.fillRect(k * r, w * r, (koniec - k) * r, r);
      k = koniec - 1;
    }
  });
}

// Zaśnieżenie w edytorze (gdy wybrane w palecie): fioletowe kratki, im więcej śniegu, tym mocniej
function rysujZasniezenieEdytora(c) {
  if (edytor.material !== ID_ZASNIEZENIA) return;
  const r = edytor.mapa.teren.rozmiarPola;
  (edytor.mapa.teren.snieg || []).forEach((linia, w) => {
    for (let k = 0; k < linia.length; k++) {
      if (linia[k] === "0") continue;
      const znak = linia[k];
      let koniec = k;
      while (koniec < linia.length && linia[koniec] === znak) koniec++;
      c.fillStyle = `rgba(110, 40, 200, ${0.07 * Number(znak)})`;
      c.fillRect(k * r, w * r, (koniec - k) * r, r);
      k = koniec - 1;
    }
  });
}

// Suwak zaśnieżenia (0–9)
function ustawZasniezenie(v) {
  edytor.zasniezenie = Math.max(0, Math.min(9, Math.round(v)));
  document.getElementById("suwakZasniezenia").value = edytor.zasniezenie;
  document.getElementById("wartoscZasniezenia").textContent = edytor.zasniezenie;
}

// Ramka prostokąta albo linia w trakcie przeciągania
function rysujPodgladTerenu(c, piksel) {
  const a = edytor.akcja;
  if (a && a.narzedzie === "linia") {
    c.save();
    c.strokeStyle = "rgba(42, 111, 214, 0.45)";
    c.lineWidth = edytor.pedzel * edytor.mapa.teren.rozmiarPola;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(a.punktStart.x, a.punktStart.y);
    c.lineTo(a.punktKoniec.x, a.punktKoniec.y);
    c.stroke();
    c.restore();
    return;
  }
  if (!a || a.narzedzie !== "prostokat" || !a.start || !a.koniec) return;
  const r = edytor.mapa.teren.rozmiarPola;
  const x = Math.min(a.start.k, a.koniec.k) * r;
  const y = Math.min(a.start.w, a.koniec.w) * r;
  const szer = (Math.abs(a.start.k - a.koniec.k) + 1) * r;
  const wys = (Math.abs(a.start.w - a.koniec.w) + 1) * r;
  c.fillStyle = "rgba(42, 111, 214, 0.25)";
  c.fillRect(x, y, szer, wys);
  c.strokeStyle = "#2a6fd6";
  c.lineWidth = 2 * piksel;
  c.strokeRect(x, y, szer, wys);
}

// --- Paski: narzędzia (lewo), materiały (prawo), cofnij / ponów / rozmiar kratki (góra) ---
function wybierzNarzedzie(id) {
  edytor.narzedzie = id;
  // Tylko przyciski narzędzi (z data-id); przełączniki (magnes, owale) mają własny stan
  for (const b of document.querySelectorAll("#narzedzia button[data-id]")) b.classList.toggle("wlaczony", b.dataset.id === id);
}

function wybierzMaterial(id) {
  edytor.material = id;
  // Materiał spoza otwartej gałęzi (np. z pipety): otwieramy jego gałąź
  if (edytor.sciezkaTerenu && !document.querySelector(`#paletaTeren button[data-id="${id}"]`)) {
    edytor.sciezkaTerenu = sciezkaDoMaterialu(DRZEWO_TERENU(), id) || [];
    odswiezPaleteTerenu();
  }
  for (const b of document.querySelectorAll("#paletaTeren button")) b.classList.toggle("wlaczony", b.dataset.id === id);
  // Suwak zaśnieżenia tylko przy zaśnieżeniu; fiolet kratek pojawia się albo znika
  document.getElementById("poleZasniezenia").hidden = id !== ID_ZASNIEZENIA;
  edytor.doNarysowania = true;
  // Wybór materiału z gumką albo rączką w ręku: przełączamy na pędzel
  if (edytor.narzedzie === "gumka" || edytor.narzedzie === "raczka" || edytor.narzedzie === "pipeta") wybierzNarzedzie("pedzel");
}

function odswiezPrzyciski() {
  const wstecz = document.getElementById("przyciskCofnij");
  if (!wstecz || !edytor.mapa) return;
  wstecz.disabled = !edytor.historia.wstecz.length;
  document.getElementById("przyciskPonow").disabled = !edytor.historia.naprzod.length;
  for (const b of document.querySelectorAll("#poleRozmiar button")) b.classList.toggle("wlaczony", Number(b.dataset.rozmiar) === edytor.pedzel);
}

// --- Paleta terenu jako drzewo (krok 8b): Podłoże, Ściany, Las (Wysoki, Niski) ---
const MATERIALY_PALETY = {}; // id → { id, nazwa, plik | kolor | obrazek } (wypełniane w przygotujPaski)

// Węzeł: { nazwa, dzieci }, liść: id materiału. Nowe materiały z dane/teren.js same trafiają do Podłoża.
function DRZEWO_TERENU() {
  const las = (wysokosc) => MATERIALY_LASU.filter((m) => LAS.types[m.id.slice(4)].height === wysokosc).map((m) => m.id);
  return [
    { nazwa: "Podłoże", dzieci: ["tlo", ...Object.keys(MATERIALY), ID_ZASNIEZENIA] },
    { nazwa: "Ściany", dzieci: ["sciana", "scianaLod"] },
    { nazwa: "Las", dzieci: [{ nazwa: "Wysoki", dzieci: las("wysoki") }, { nazwa: "Niski", dzieci: las("niski") }] },
  ];
}

// Numery dzieci od korzenia do gałęzi, w której jest materiał id (null, gdy go nie ma)
function sciezkaDoMaterialu(dzieci, id) {
  for (let i = 0; i < dzieci.length; i++) {
    const w = dzieci[i];
    if (w === id) return [];
    if (typeof w === "object") {
      const dalej = sciezkaDoMaterialu(w.dzieci, id);
      if (dalej) return [i, ...dalej];
    }
  }
  return null;
}

function pierwszyMaterial(w) {
  return typeof w === "string" ? w : pierwszyMaterial(w.dzieci[0]);
}

function przyciskMaterialu(m, podpisTekst, poKliknieciu) {
  const b = document.createElement("button");
  b.title = podpisTekst;
  const probka = document.createElement("span");
  probka.className = "probka";
  if (m.obrazek) probka.style.background = `url("${m.obrazek}") center / contain no-repeat, ${m.kolor}`;
  else if (m.kolor) probka.style.background = m.kolor;
  else probka.style.backgroundImage = `url("${m.plik || PODLOZA.kafle.snieg[0].plik}")`;
  const podpis = document.createElement("span");
  podpis.textContent = podpisTekst;
  b.append(probka, podpis);
  b.addEventListener("click", poKliknieciu);
  return b;
}

// Kolumna palety: "⬅" do poziomu wyżej, potem gałęzie (otwierają poziom) i materiały (wybór)
function odswiezPaleteTerenu() {
  const paleta = document.getElementById("paletaTeren");
  paleta.innerHTML = "";
  let dzieci = DRZEWO_TERENU();
  let otwarty = null;
  for (const i of edytor.sciezkaTerenu) {
    otwarty = dzieci[i];
    dzieci = otwarty.dzieci;
  }
  if (otwarty) {
    const wstecz = document.createElement("button");
    wstecz.className = "wstecz";
    wstecz.textContent = "⬅ " + otwarty.nazwa;
    wstecz.title = "Poziom wyżej";
    wstecz.addEventListener("click", () => {
      edytor.sciezkaTerenu.pop();
      odswiezPaleteTerenu();
    });
    paleta.appendChild(wstecz);
  }
  dzieci.forEach((w, i) => {
    if (typeof w === "string") {
      const m = MATERIALY_PALETY[w];
      const b = przyciskMaterialu(m, m.nazwa, () => wybierzMaterial(w));
      b.dataset.id = w;
      b.classList.toggle("wlaczony", w === edytor.material);
      paleta.appendChild(b);
      return;
    }
    paleta.appendChild(
      przyciskMaterialu(MATERIALY_PALETY[pierwszyMaterial(w)], w.nazwa + " ›", () => {
        edytor.sciezkaTerenu.push(i);
        odswiezPaleteTerenu();
      })
    );
  });
}

function przygotujPaski() {
  const narzedzia = document.getElementById("narzedzia");
  for (const n of NARZEDZIA) {
    const b = document.createElement("button");
    b.dataset.id = n.id;
    b.dataset.tryb = n.tryb;
    b.textContent = n.ikona;
    b.title = n.nazwa;
    b.addEventListener("click", () => wybierzNarzedzie(n.id));
    narzedzia.appendChild(b);
  }
  const zasniezenie = { id: ID_ZASNIEZENIA, nazwa: "Zaśnieżenie", kolor: "linear-gradient(135deg, #6f8a4c 45%, #eef4fc 55%)" };
  for (const m of [{ id: "tlo", nazwa: "Śnieg", plik: null }, ...Object.entries(MATERIALY).map(([id, m]) => ({ id, nazwa: m.nazwa, plik: m.plik, kolor: m.kolor })), zasniezenie, { id: "sciana", nazwa: "Ściana", kolor: KOLOR_SCIANY }, { id: "scianaLod", nazwa: "Ściana lodu", kolor: KOLOR_LODU }, ...MATERIALY_LASU]) {
    MATERIALY_PALETY[m.id] = m;
  }
  // Na start otwarta gałąź z wybranym materiałem
  edytor.sciezkaTerenu = sciezkaDoMaterialu(DRZEWO_TERENU(), edytor.material) || [];
  odswiezPaleteTerenu();
  document.getElementById("przyciskCofnij").addEventListener("click", cofnij);
  document.getElementById("przyciskPonow").addEventListener("click", ponow);
  // Rozmiar pędzla (średnica w kratkach terenu)
  // Rozmiar pędzla: 4 przyciski z kropką coraz większą
  const pole = document.getElementById("poleRozmiar");
  ROZMIARY_PEDZLA.forEach((rozmiar, i) => {
    const b = document.createElement("button");
    b.dataset.rozmiar = rozmiar;
    b.title = `Pędzel: ${rozmiar} kratek`;
    const kropka = document.createElement("span");
    kropka.className = "kropkaPedzla";
    kropka.style.width = kropka.style.height = `${6 + i * 5}px`;
    b.appendChild(kropka);
    b.addEventListener("click", () => wybierzPedzel(rozmiar));
    pole.appendChild(b);
  });
  const suwak = document.getElementById("suwakZasniezenia");
  suwak.addEventListener("input", () => ustawZasniezenie(Number(suwak.value)));
  ustawZasniezenie(edytor.zasniezenie);
  wybierzNarzedzie("raczka");
  wybierzMaterial("lod");
  wybierzNarzedzie("raczka"); // na starcie rączka (wybór materiału przełączył na pędzel)
  odswiezPrzyciski();
}

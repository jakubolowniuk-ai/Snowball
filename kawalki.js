// Kawałki terenu blisko kamery (krok 3d). Teren rysujemy raz do płócien-kawałków (CONFIG.kawalekMapy),
// ale tylko tam, gdzie jest kamera, i trochę dalej na zapas. Kawałki daleko od kamery wyrzucamy
// z pamięci, więc długa mapa (do 8 pól) zajmuje na teren tyle samo pamięci co mała.
// Bez tego 8 pól to ok. 64 MB samego terenu, za dużo dla telefonu.
// Kawałek na zapas budujemy w kilku klatkach (krok = jeden materiał), żeby gra się nie zacinała.

// Pamięć kawałków jednej mapy. buduj(x0, y0, w, h) zwraca { plotno, kroki: [funkcje], stojace } albo null
// (pusto; stojace: dekoracje podłoża rysowane z zawodnikami, lista wypełniana przez kroki). ulamek: wielkość kawałka (ułamek pola gry w każdą stronę).
function nowaPamiecKawalkow(mapa, buduj, ulamek) {
  return { mapa, buduj, ulamek, kawalki: new Map(), wToku: null, wersja: 0 };
}

function rozmiarKawalka(p) {
  return { kw: SZEROKOSC_POLA * p.ulamek, kh: WYSOKOSC_POLA * p.ulamek };
}

// Numery kawałków (kolumny i wiersze) nachodzących na prostokąt o (jednostki świata)
function zakresKawalkow(p, o) {
  const { kw, kh } = rozmiarKawalka(p);
  const sw = p.mapa.swiat;
  return {
    k0: Math.max(0, Math.floor(o.x0 / kw)),
    k1: Math.min(Math.ceil(sw.szerokosc / kw), Math.ceil(o.x1 / kw)) - 1,
    w0: Math.max(0, Math.floor(o.y0 / kh)),
    w1: Math.min(Math.ceil(sw.wysokosc / kh), Math.ceil(o.y1 / kh)) - 1,
  };
}

// Zaczyna kawałek (k, w): płótno i lista kroków do zrobienia
function zacznijKawalek(p, k, w) {
  const { kw, kh } = rozmiarKawalka(p);
  const b = p.buduj(k * kw, w * kh, kw, kh);
  p.wToku = { klucz: k + "," + w, kawalek: b && { x: k * kw, y: w * kh, w: kw, h: kh, plotno: b.plotno, stojace: b.stojace }, kroki: b ? b.kroki : [] };
}

// Robi kroki kawałka w toku (ile = najwyżej tyle); po ostatnim kawałek jest gotowy
// Najdłuższy krok budowy kawałka (ms), do licznika płynności ?fps=1 (game.js)
const pomiarKawalkow = { max: 0 };

function budujWToku(p, ile = Infinity) {
  const t = p.wToku;
  while (ile-- > 0 && t.kroki.length) {
    const t0 = performance.now();
    t.kroki.shift()();
    pomiarKawalkow.max = Math.max(pomiarKawalkow.max, performance.now() - t0);
  }
  if (t.kroki.length) return;
  p.kawalki.set(t.klucz, t.kawalek);
  p.wToku = null;
  p.wersja++;
}

// Gotowy kawałek od razu (trzeba go zaraz narysować)
function kawalekOdRazu(p, k, w) {
  const klucz = k + "," + w;
  if (p.kawalki.has(klucz)) return p.kawalki.get(klucz);
  if (p.wToku && p.wToku.klucz !== klucz) budujWToku(p); // najpierw dokończ zaczęty
  if (!p.wToku) zacznijKawalek(p, k, w);
  budujWToku(p);
  return p.kawalki.get(klucz);
}

// Gotowe kawałki w prostokącie o. Brakujące buduje od razu (gdy trzeba je zaraz narysować),
// chyba że budujBrakujace = false.
function kawalkiWObszarze(p, o, budujBrakujace = true) {
  const { k0, k1, w0, w1 } = zakresKawalkow(p, o);
  const lista = [];
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      const kawalek = budujBrakujace ? kawalekOdRazu(p, k, w) : p.kawalki.get(k + "," + w);
      if (kawalek) lista.push(kawalek);
    }
  }
  return lista;
}

// Co klatkę: jeden krok budowy brakującego kawałka w prostokącie o (na zapas, zanim kamera
// tam dojedzie) i wyrzucenie kawałków, które nie nachodzą na prostokąt trzymaj.
function przygotujKawalki(p, o, trzymaj) {
  const t = zakresKawalkow(p, trzymaj);
  const wZakresie = (klucz) => {
    const [k, w] = klucz.split(",").map(Number);
    return k >= t.k0 && k <= t.k1 && w >= t.w0 && w <= t.w1;
  };
  for (const [klucz, kawalek] of p.kawalki) {
    if (wZakresie(klucz)) continue;
    if (kawalek) kawalek.plotno.width = 0; // Safari szybciej oddaje pamięć pustego płótna
    p.kawalki.delete(klucz);
  }
  if (p.wToku && !wZakresie(p.wToku.klucz)) {
    if (p.wToku.kawalek) p.wToku.kawalek.plotno.width = 0;
    p.wToku = null;
  }
  if (p.wToku) return budujWToku(p, 1);
  const { k0, k1, w0, w1 } = zakresKawalkow(p, o);
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      if (p.kawalki.has(k + "," + w)) continue;
      zacznijKawalek(p, k, w);
      return budujWToku(p, 1);
    }
  }
}

// Inna mapa: stare kawałki do wyrzucenia
function zwolnijKawalki(p) {
  if (!p) return;
  for (const kawalek of p.kawalki.values()) if (kawalek) kawalek.plotno.width = 0;
  if (p.wToku && p.wToku.kawalek) p.wToku.kawalek.plotno.width = 0;
  p.kawalki.clear();
  p.wToku = null;
}

// Prostokąt powiększony o dx, dy z każdej strony
function poszerzObszar(o, dx, dy = dx) {
  return { x0: o.x0 - dx, y0: o.y0 - dy, x1: o.x1 + dx, y1: o.y1 + dy };
}

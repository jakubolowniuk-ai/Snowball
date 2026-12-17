// Kawałki terenu blisko kamery (krok 3d). Teren rysujemy raz do płócien-kawałków (CONFIG.kawalekMapy),
// ale tylko tam, gdzie jest kamera, i trochę dalej na zapas. Kawałki daleko od kamery wyrzucamy
// z pamięci, więc długa mapa (do 8 pól) zajmuje na teren tyle samo pamięci co mała.
// Bez tego 8 pól to ok. 64 MB samego terenu, za dużo dla telefonu.
// Kawałek na zapas budujemy w kilku klatkach (krok = jeden materiał albo jego część), z limitem czasu
// na klatkę (CONFIG.budowaKawalkow), żeby gra się nie zacinała.

// Pamięć kawałków jednej mapy. buduj(x0, y0, w, h) zwraca { plotno, kroki: [funkcje], stojace } albo null
// (pusto; stojace: dekoracje podłoża rysowane z zawodnikami, lista wypełniana przez kroki). ulamek: wielkość kawałka (ułamek pola gry w każdą stronę).
function nowaPamiecKawalkow(mapa, buduj, ulamek) {
  return { mapa, buduj, ulamek, kawalki: new Map(), wToku: null, wersja: 0, nowe: [] };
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
  // b.w, b.h: kawałek przycięty do brzegu świata (ściany), inaczej pełny rozmiar
  p.wToku = { klucz: k + "," + w, kawalek: b && { x: k * kw, y: w * kh, w: b.w || kw, h: b.h || kh, plotno: b.plotno, stojace: b.stojace }, kroki: b ? b.kroki : [], czesci: null };
}

// Najdłuższy pojedynczy krok budowy kawałka (ms), do licznika płynności ?fps=1 (game.js)
const pomiarKawalkow = { max: 0 };

// Robi kroki kawałka w toku do chwili doKiedy (performance.now(), ms), ale zawsze co najmniej jeden.
// Krok może zwrócić generator (funkcja z yield, np. ścieżka zimowa w podloza.js): wtedy jego części
// robimy po kolei, każda to osobny krótki kawałek pracy, więc ciężki krok rozkłada się na kilka klatek.
// Po ostatnim kroku kawałek jest gotowy (trafia też do listy p.nowe: warstwa tła go dorysuje).
// Część może też oznajmić, że czeka na obrazek z wypieku (CZEKAJ_NA_OBRAZ, wypiekanie.js): wtedy w tej
// klatce kończymy z tym kawałkiem (p.czeka = true), zamiast pytać go w kółko.
function budujWToku(p, doKiedy = Infinity) {
  const t = p.wToku;
  p.czeka = false;
  do {
    const t0 = performance.now();
    if (t.czesci) {
      const r = t.czesci.next();
      if (r.done) t.czesci = null;
      else if (typeof CZEKAJ_NA_OBRAZ !== "undefined" && r.value === CZEKAJ_NA_OBRAZ) p.czeka = true;
    } else if (t.kroki.length) {
      const wynik = t.kroki.shift()();
      if (wynik && typeof wynik.next === "function") t.czesci = wynik;
    }
    pomiarKawalkow.max = Math.max(pomiarKawalkow.max, performance.now() - t0);
  } while ((t.kroki.length || t.czesci) && !p.czeka && performance.now() < doKiedy);
  if (t.kroki.length || t.czesci) return false;
  p.kawalki.set(t.klucz, t.kawalek);
  if (t.kawalek) p.nowe.push(t.kawalek);
  p.wToku = null;
  p.wersja++;
  return true;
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

// Czy w prostokącie o brakuje jakiegoś kawałka (jeszcze niezbudowanego)
function brakujeKawalkow(p, o) {
  const { k0, k1, w0, w1 } = zakresKawalkow(p, o);
  for (let w = w0; w <= w1; w++) for (let k = k0; k <= k1; k++) if (!p.kawalki.has(k + "," + w)) return true;
  return false;
}

// Brakujące kawałki w prostokącie o, od najbliższego środka punktu (x, y)
function brakujaceOdNajblizszego(p, o, x, y) {
  const { kw, kh } = rozmiarKawalka(p);
  const { k0, k1, w0, w1 } = zakresKawalkow(p, o);
  const lista = [];
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      if (p.kawalki.has(k + "," + w)) continue;
      const dx = (k + 0.5) * kw - x, dy = (w + 0.5) * kh - y;
      lista.push({ k, w, d: dx * dx + dy * dy });
    }
  }
  return lista.sort((a, b) => a.d - b.d);
}

// Co klatkę: budowa brakujących kawałków w prostokącie o (na zapas, zanim kamera tam dojedzie),
// najpierw najbliższych punktu (x, y), do chwili doKiedy (ms), i wyrzucenie kawałków, które nie
// nachodzą na prostokąt trzymaj. Zwraca true, gdy w o niczego już nie brakuje.
function przygotujKawalki(p, o, trzymaj, x, y, doKiedy) {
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
  // Mapa wypieczona: obrazki kilku najbliższych brakujących kawałków wczytujemy naraz (wypiekanie.js)
  if (p.zapowiedz) p.zapowiedz(brakujaceOdNajblizszego(p, o, x, y).slice(0, CONFIG.budowaKawalkow.zapowiedz));
  while (performance.now() < doKiedy) {
    if (!p.wToku) {
      const nast = brakujaceOdNajblizszego(p, o, x, y)[0];
      if (!nast) return true;
      zacznijKawalek(p, nast.k, nast.w);
    }
    budujWToku(p, doKiedy);
    if (p.czeka) break; // obrazek jeszcze się wczytuje: wrócimy w następnej klatce
  }
  return !p.wToku && !brakujeKawalkow(p, o);
}

// Inna mapa: stare kawałki do wyrzucenia
function zwolnijKawalki(p) {
  if (!p) return;
  for (const kawalek of p.kawalki.values()) if (kawalek) kawalek.plotno.width = 0;
  if (p.wToku && p.wToku.kawalek) p.wToku.kawalek.plotno.width = 0;
  p.kawalki.clear();
  p.wToku = null;
  p.nowe = [];
}

// Prostokąt powiększony o dx, dy z każdej strony
function poszerzObszar(o, dx, dy = dx) {
  return { x0: o.x0 - dx, y0: o.y0 - dy, x1: o.x1 + dx, y1: o.y1 + dy };
}

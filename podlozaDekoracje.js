// Dekoracje podłoża (krok D7, docs/ground-renderer.md): kępy trawy, gałązki, kamyki, kałuże, koleiny,
// zaspy, grudki, łaty śniegu i lód na asfalcie. Miejsca wybiera hash ze współrzędnych świata (siatka co
// PODLOZA.dekoracje.siatka jednostek, w oczku najwyżej jedna rzecz), więc przy każdym starcie są te same.
// Płaskie (kałuża, koleina, plamy, lód, łaty) wypalamy w kawałku terenu, stojące (kępy, kamyki, zaspy)
// rysuje draw.js razem z zawodnikami, posortowane według y (bliższe zasłaniają dalsze).

// Sprite'y kategorii, które wczytujemy (pierwsze naKategorie z każdej)
function spriteKategorii(nazwa) {
  return PODLOZA.sprite[nazwa].slice(0, PODLOZA.dekoracje.naKategorie);
}

// Kategorie dekoracji podłoża
const KATEGORIE_DEKORACJI_PODLOZA = ["kepa", "kepa_gesta", "kepa_mala", "sucha_trawa", "plama_trawy", "plama_blota", "galazka", "kamyk", "koleina", "kaluza", "zaspa", "grudka", "lata_sniegu", "sniezek", "lod"];

// Pliki dekoracji podłoża do wczytania (obrazy.js)
function plikiDekoracjiPodloza() {
  return KATEGORIE_DEKORACJI_PODLOZA.flatMap((k) => spriteKategorii(k).map((s) => s.plik));
}

// Ile rzeczy (mnożnik szans) przy obecnej jakości grafiki z Ustawień
function iloscDekoracjiPodloza() {
  const j = (typeof ZAPIS !== "undefined" && ZAPIS.ustawienia && ZAPIS.ustawienia.jakosc) || "wysoka";
  return PODLOZA.dekoracje.ilosc[j] ?? 1;
}

// Liczba 0..1 z hasha oczka (gx, gy); k = która liczba dla tego oczka
function _losOczka(gx, gy, ziarno, k) {
  return (_losTerenu(gx, gy, ziarno + 200 + k * 13) + 1) / 2;
}

// Odległość kratki (kol, wiersz) od najbliższej kratki spoza zbioru znaków, w kratkach (0 = sama kratka
// spoza zbioru, 1 = brzegowa, ...); sprawdzamy najwyżej do maks
function _glebokoscKratki(teren, kol, wiersz, znaki, maks) {
  for (let d = 0; d <= maks; d++) {
    for (let w = wiersz - d; w <= wiersz + d; w++) {
      for (let k = kol - d; k <= kol + d; k++) {
        if (Math.max(Math.abs(k - kol), Math.abs(w - wiersz)) !== d) continue;
        const linia = teren.wiersze[Math.max(0, Math.min(teren.wiersze.length - 1, w))];
        const z = linia ? linia[Math.max(0, Math.min(linia.length - 1, k))] : undefined;
        if (!z || !znaki.includes(z)) return d;
      }
    }
  }
  return maks + 1;
}

// Czy wokół kratki (w promieniu 1) jest kratka ze znakiem
function _obokZnaku(teren, kol, wiersz, znak) {
  for (let w = wiersz - 1; w <= wiersz + 1; w++) {
    const linia = teren.wiersze[w];
    if (!linia) continue;
    for (let k = kol - 1; k <= kol + 1; k++) if (linia[k] === znak) return true;
  }
  return false;
}

// Zaśnieżenie w punkcie (jak rysujZasniezenie, ale bez rozmycia): dodatnie = śnieg, wartość ~ px paczki od brzegu
function _sniegWPunkcie(teren, x, y) {
  if (!teren.snieg || !teren.snieg.length) return -100;
  const r = teren.rozmiarPola;
  const fx = x / r - 0.5, fy = y / r - 0.5;
  const k = Math.floor(fx), w = Math.floor(fy), tx = fx - k, ty = fy - w;
  const c = (kk, ww) => cyfraZasniezenia(teren, Math.max(0, kk), Math.max(0, ww));
  const gora = c(k, w) + (c(k + 1, w) - c(k, w)) * tx;
  const dol = c(k, w + 1) + (c(k + 1, w + 1) - c(k, w + 1)) * tx;
  return pokrywaSniezna(x, y, (gora + (dol - gora) * ty) / 9, teren.ziarno || 0);
}

// Co leży w oczku: { kat (kategoria sprite'a), skala: [od, do], obrot: [od, do], plaska, alfa } albo null.
// los(k): kolejne liczby 0..1 z hasha oczka
function _wybierzDekoracje(teren, x, y, los, ilosc) {
  const d = PODLOZA.dekoracje;
  const sz = d.szanse, sk = d.skale;
  const r = teren.rozmiarPola;
  const kol = Math.floor(x / r), wiersz = Math.floor(y / r);
  const linia = teren.wiersze[wiersz];
  const znak = linia ? linia[kol] : undefined;
  const T = MATERIALY.trawa.znak, B = MATERIALY.bloto.znak, A = MATERIALY.asfalt.znak;
  const p = los(1); // jedna liczba na wybór: kolejne progi to kolejne rodzaje
  let prog = 0;
  const jest = (szansa) => {
    prog += szansa * ilosc;
    return p < prog;
  };
  const rzecz = (kat, skala, obrot = [0, 0], plaska = false, alfa = 1) => ({ kat, skala, obrot, plaska, alfa });
  if (znak === T || znak === B) {
    // Na brzegu obszaru trawy i błota (obok śniegu) nic: tam leży kołnierz
    if (_glebokoscKratki(teren, kol, wiersz, T + B, 1) < 1) return null;
    const snieg = _sniegWPunkcie(teren, x, y);
    if (snieg > 0) {
      // Pod śniegiem: kępy wystające tuż przy brzegu pokrywy, dalej zaspy i grudki
      if (snieg < 20 && jest(sz.kepaSpodSniegu)) return rzecz(los(2) < 0.6 ? "kepa_mala" : "kepa", sk.kepaMala);
      if (snieg > 10 && jest(sz.zaspa)) return rzecz("zaspa", sk.zaspa);
      if (snieg > 6 && jest(sz.grudka)) return rzecz("grudka", sk.grudka);
      if (jest(sz.kamyk)) return rzecz("kamyk", sk.kamyk);
      if (jest(sz.galazka)) return rzecz("galazka", sk.galazka, [0, 6.28], true);
      return null;
    }
    if (znak === B) {
      const gleboko = _glebokoscKratki(teren, kol, wiersz, B, 2) >= 2;
      if (gleboko) {
        if (jest(sz.kaluza)) return rzecz("kaluza", sk.kaluza, [-0.15, 0.15], true);
        if (jest(sz.koleina)) return rzecz("koleina", sk.koleina, [-0.5, -0.2], true, 0.95);
        if (jest(sz.plamaTrawy)) return rzecz("plama_trawy", sk.plama, [-0.3, 0.3], true);
      } else if (jest(sz.granica)) return rzecz(los(2) < 0.5 ? "kepa" : "kepa_mala", sk.kepa); // kępy na granicy z trawą
      if (jest(sz.kamyk)) return rzecz("kamyk", sk.kamyk);
      return null;
    }
    // Trawa bez śniegu
    if (_obokZnaku(teren, kol, wiersz, B) && jest(sz.plamaBlota)) return rzecz("plama_blota", sk.plama, [-0.3, 0.3], true);
    if (jest(sz.trawa)) {
      if (los(2) < sz.sucha) return rzecz("sucha_trawa", sk.kepa);
      const q = los(3);
      return rzecz(q < 0.5 ? "kepa" : q < 0.8 ? "kepa_gesta" : "kepa_mala", sk.kepa);
    }
    if (jest(sz.galazka)) return rzecz("galazka", sk.galazka, [0, 6.28], true);
    if (jest(sz.kamyk)) return rzecz("kamyk", sk.kamyk);
    return null;
  }
  if (znak === A) {
    const g = _glebokoscKratki(teren, kol, wiersz, A, 2);
    if (g >= 2 && jest(sz.lod)) return rzecz("lod", sk.lod, [-0.3, 0.3], true);
    if (g === 1) {
      if (jest(sz.lata)) return rzecz("lata_sniegu", sk.lata, [0, 6.28], true);
      if (jest(sz.sniezek)) return rzecz("sniezek", sk.sniezek, [0, 6.28], true);
    }
  }
  return null; // kamień, lód, ubity śnieg, zwykły śnieg: bez dekoracji
}

// Dekoracje podłoża w prostokącie świata (x0, y0, W, H): { plaskie, stojace }. Stojące: te, których środek
// leży w prostokącie (każda należy do jednego kawałka). Płaskie: także te, które tylko na niego zachodzą
// (wypalamy je w każdym kawałku, na który wystają). Element: { plik, x, y, w, h, obrot, odbicie, alfa, podstawa }.
function dekoracjePodloza(mapa, x0, y0, W, H) {
  const wynik = { plaskie: [], stojace: [] };
  const teren = mapa.teren;
  if (!teren || !teren.wiersze) return wynik;
  const ilosc = iloscDekoracjiPodloza();
  if (ilosc <= 0) return wynik;
  const G = PODLOZA.dekoracje.siatka;
  const ziarno = teren.ziarno || 0;
  const zapas = 45; // jednostek: najdalej tyle płaska rzecz wystaje poza swój środek
  const sw = mapa.swiat;
  for (let gy = Math.floor((y0 - zapas) / G); gy <= Math.floor((y0 + H + zapas) / G); gy++) {
    for (let gx = Math.floor((x0 - zapas) / G); gx <= Math.floor((x0 + W + zapas) / G); gx++) {
      const los = (k) => _losOczka(gx, gy, ziarno, k);
      const x = (gx + 0.1 + 0.8 * los(4)) * G, y = (gy + 0.1 + 0.8 * los(5)) * G;
      if (x < 0 || y < 0 || x >= sw.szerokosc || y >= sw.wysokosc) continue;
      const wSrodku = x >= x0 && x < x0 + W && y >= y0 && y < y0 + H;
      const r = _wybierzDekoracje(teren, x, y, los, ilosc);
      if (!r || (!r.plaska && !wSrodku)) continue;
      const lista = spriteKategorii(r.kat);
      const s = lista[Math.floor(los(6) * lista.length) % lista.length];
      const skala = r.skala[0] + (r.skala[1] - r.skala[0]) * los(7);
      const w = s.szer * skala, h = s.wys * skala;
      if (r.plaska && (x + w < x0 || x - w > x0 + W || y + h < y0 || y - h > y0 + H)) continue;
      const e = { plik: s.plik, x, y, w, h, obrot: r.obrot[0] + (r.obrot[1] - r.obrot[0]) * los(8), odbicie: los(9) < 0.5, alfa: r.alfa, podstawa: y + h * 0.3 };
      (r.plaska ? wynik.plaskie : wynik.stojace).push(e);
    }
  }
  return wynik;
}

// Rysuje jedną dekorację podłoża (środek w x, y) na płótnie rysującym we współrzędnych świata
function rysujDekoracjePodloza(c, e) {
  const obraz = OBRAZY[e.plik];
  if (!obraz) return;
  c.save();
  c.translate(e.x, e.y);
  if (e.obrot) c.rotate(e.obrot);
  if (e.odbicie) c.scale(-1, 1);
  if (e.alfa !== 1) c.globalAlpha = e.alfa;
  c.drawImage(obraz, -e.w / 2, -e.h / 2, e.w, e.h);
  c.restore();
}

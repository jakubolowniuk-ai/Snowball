// Wypieczone mapy (krok W1, plan Jakuba 16.12): teren i ściany (z lasem) policzone raz narzędziem
// narzedzia/wypiecz.js i zapisane jako obrazki, po jednym na kawałek mapy (kawalki.js). Gra tylko je
// wczytuje i wkleja, zamiast liczyć śnieg, ścieżki i las w telefonie.
// Spis wypieczonych map: dane/wypieczone.js. Podpis = krótki kod policzony z zawartości mapy: gdy mapa
// zmieni się po wypieczeniu, podpis się nie zgadza i gra buduje mapę jak dawniej (stary obrazek nigdy
// nie trafi na nową mapę). Pliki leżą w assets/mapy/<mapa>/<podpis>/, więc nowy wypiek ma nowe adresy
// (telefon nie pokaże starych obrazków z pamięci).
// Otwarta z dysku (file://) gra nie wczyta głębi ścian z obrazka (przeglądarka blokuje odczyt pikseli),
// więc wtedy też buduje mapę sama. Adres z ?bezWypieku=1 wyłącza wypiekanie (do porównań i dla narzędzia).

// Znak dla kawalki.js: krok budowy czeka na obrazek (w tej klatce nic więcej z tym kawałkiem nie robimy)
const CZEKAJ_NA_OBRAZ = { czekaj: true };

const _podpisy = new WeakMap(); // mapa -> podpis (liczony raz)

// Krótki kod tekstu (FNV-1a, 32 bity, szesnastkowo)
function _kodTekstu(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// Podpis mapy: to, od czego zależy wygląd terenu i ścian, plus wersja wypieku i wielkość kawałków
function podpisMapy(mapa) {
  if (_podpisy.has(mapa)) return _podpisy.get(mapa);
  const podpis = liczPodpisMapy(mapa);
  _podpisy.set(mapa, podpis);
  return podpis;
}

// To samo bez zapamiętania (edytor: mapa zmienia się w trakcie)
function liczPodpisMapy(mapa) {
  const t = mapa.teren || {};
  return _kodTekstu(
    JSON.stringify([
      WYPIECZONE.wersja,
      CONFIG.kawalekMapy,
      CONFIG.rozdzielczoscTerenu,
      mapa.swiat,
      t.rozmiarPola,
      t.ziarno || 0,
      t.wiersze || [],
      t.snieg || [],
      (mapa.sciany && mapa.sciany.wiersze) || [],
    ])
  );
}

// Nazwa mapy w MAPY (np. "przetrwanie_1"); wersja robocza z edytora nie ma nazwy
function nazwaMapyWMapach(mapa) {
  return Object.keys(MAPY).find((k) => MAPY[k] === mapa) || null;
}

// Wypiek tej mapy: { katalog, sciany: Set kluczy kawałków ścian } albo null (budujemy jak dawniej)
function wypiekMapy(mapa) {
  if (location.protocol === "file:" || new URLSearchParams(location.search).has("bezWypieku")) return null;
  const nazwa = nazwaMapyWMapach(mapa);
  const w = nazwa && WYPIECZONE.mapy[nazwa];
  if (!w || w.podpis !== podpisMapy(mapa)) return null;
  return { katalog: `assets/mapy/${nazwa}/${w.podpis}/`, sciany: new Set(w.sciany) };
}

// Obrazki kawałków: wczytywane z wyprzedzeniem (kawałki najbliżej kamery), oddawane po wklejeniu
const _obrazyWypieku = new Map(); // adres -> Image

function obrazWypieku(adres) {
  let o = _obrazyWypieku.get(adres);
  if (!o) {
    o = new Image();
    o.decoding = "async";
    o.src = adres;
    _obrazyWypieku.set(adres, o);
  }
  return o;
}

function zwolnijObrazyWypieku() {
  _obrazyWypieku.clear();
}

// Generator: czeka (CZEKAJ_NA_OBRAZ) aż obrazki się wczytają; zwraca true, gdy wszystkie są dobre
function* _czekajNaObrazy(obrazy) {
  while (obrazy.some((o) => !o.complete)) yield CZEKAJ_NA_OBRAZ;
  return obrazy.every((o) => o.naturalWidth > 0);
}

// Gdy obrazka nie ma (np. brak internetu i pustej pamięci): zwykłe kroki budowy kawałka
function* _krokiZwykle(kroki) {
  for (const k of kroki) {
    const wynik = k();
    if (wynik && typeof wynik.next === "function") yield* wynik;
  }
}

function _adresTerenu(w, k, wiersz) {
  return `${w.katalog}t_${k}_${wiersz}.webp`;
}

function _adresScian(w, k, wiersz) {
  return `${w.katalog}s_${k}_${wiersz}.webp`;
}

function _adresGlebi(w, k, wiersz) {
  return `${w.katalog}g_${k}_${wiersz}.png`;
}

// Kawałek terenu z wypieku: zamiast kroków rysowania jeden krok, który wkleja obrazek. Dekoracje
// podłoża stojące między postaciami liczy się dalej z danych mapy (szybko, bez rysowania).
function kawalekTerenuZWypieku(w, mapa, x0, y0, W, H, b) {
  const { kw, kh } = { kw: SZEROKOSC_POLA * CONFIG.kawalekMapy, kh: WYSOKOSC_POLA * CONFIG.kawalekMapy };
  const adres = _adresTerenu(w, Math.round(x0 / kw), Math.round(y0 / kh));
  const c = b.plotno.getContext("2d");
  const zwykle = b.kroki;
  b.kroki = [
    function* () {
      const o = obrazWypieku(adres);
      const dobry = yield* _czekajNaObrazy([o]);
      _obrazyWypieku.delete(adres);
      if (!dobry) return yield* _krokiZwykle(zwykle);
      c.drawImage(o, x0, y0, W, H); // c rysuje we współrzędnych świata (teren.js)
      b.stojace.push(...dekoracjePodloza(mapa, x0, y0, W, H).stojace);
    },
  ];
  return b;
}

// Kawałek ścian z wypieku: obrazek ścian i obrazek głębi (do zasłaniania postaci, sciany.js)
function kawalekScianZWypieku(w, x0, y0, W, H, b, glebia) {
  const k = Math.round(x0 / SZEROKOSC_POLA), wiersz = Math.round(y0 / WYSOKOSC_POLA);
  if (!w.sciany.has(k + "," + wiersz)) return b; // tego kawałka nie wypieczono: budujemy jak dawniej
  const a1 = _adresScian(w, k, wiersz), a2 = _adresGlebi(w, k, wiersz);
  const c = b.plotno.getContext("2d");
  const zwykle = b.kroki;
  b.kroki = [
    function* () {
      const o = obrazWypieku(a1), g = obrazWypieku(a2);
      const dobry = yield* _czekajNaObrazy([o, g]);
      _obrazyWypieku.delete(a1);
      _obrazyWypieku.delete(a2);
      if (!dobry) return yield* _krokiZwykle(zwykle);
      c.drawImage(o, x0, y0, W, H);
      wczytajGlebie(g, glebia, Math.round(x0), Math.round(y0));
    },
  ];
  return b;
}

// Głębia w obrazku: 1 piksel = 1 jednostka świata, wartość (y + 1) * 2 w kanałach czerwonym (starszy bajt)
// i zielonym (młodszy). -1 (bez ściany) = 0.
function wczytajGlebie(obraz, glebia, x0, y0) {
  const w = obraz.naturalWidth, h = obraz.naturalHeight;
  const p = document.createElement("canvas");
  p.width = w;
  p.height = h;
  const c = p.getContext("2d", { willReadFrequently: true });
  c.drawImage(obraz, 0, 0);
  const d = c.getImageData(0, 0, w, h).data;
  for (let j = 0; j < h && y0 + j < glebia.h; j++) {
    for (let i = 0; i < w && x0 + i < glebia.w; i++) {
      const o = (j * w + i) * 4;
      glebia.dane[(y0 + j) * glebia.w + x0 + i] = (d[o] * 256 + d[o + 1]) / 2 - 1;
    }
  }
  p.width = 0;
}

// Obrazki kawałków, które gra zbuduje za chwilę (lista { k, w } od najbliższego): zaczynamy je wczytywać
function zapowiedzKawalkiTerenu(w, lista) {
  for (const { k, w: wiersz } of lista) obrazWypieku(_adresTerenu(w, k, wiersz));
}

function zapowiedzKawalkiScian(w, lista) {
  for (const { k, w: wiersz } of lista) {
    if (!w.sciany.has(k + "," + wiersz)) continue;
    obrazWypieku(_adresScian(w, k, wiersz));
    obrazWypieku(_adresGlebi(w, k, wiersz));
  }
}

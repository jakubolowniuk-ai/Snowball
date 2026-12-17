// Rysowanie ścian (pagórków ze śniegu) z maski kratek: mapa.sciany.wiersze, "#" = ściana,
// "z" = niska zaspa, "l" = ściana lodowa (wnętrze w scianyLod.js).
// Ta sama droga co teren (teren.js): maska -> rozmycie -> falowanie -> próg, potem bryła:
// sylwetka podstawy "podniesiona" o wysokość frontu, pagórek z oświetleniem (kroki W2–W3, docs/walls-renderer.md).
// Wygląd w dane/sciany.js. W grze ściany są na osobnej warstwie (kawałki płócien liczone raz na mapę),
// rysowanej co klatkę pod postaciami i przyciętej do granicy świata (zamieć). Postać stojąca za
// ścianą jest zasłaniana: dla każdego miejsca ściany pamiętamy "głębię" (y dołu ściany w tej
// kolumnie) i nad postacią dorysowujemy te kawałki ściany, które są bliżej nas niż jej stopy.

const ZNAK_SCIANY_MAPY = "#"; // wysoka ściana
const ZNAK_ZASPY_MAPY = "z"; // niska ściana (zaspa): prawie sam biały wierzch

// Ile jednostek poza zmienionymi kratkami ściany może się zmienić obraz (do przerysowania w edytorze)
function zasiegScian() {
  const G = WYGLAD_SCIAN;
  const sciana = Math.ceil(3 * G.ksztalt.rozmycie + G.wysokosc + G.cien.y + 3 * G.cien.rozmycie + G.kontur.grubosc) + 4;
  return Math.max(sciana, zasiegLasu()); // las: drzewa sięgają wyżej (las.js)
}

function mapaMaSciany(mapa) {
  return !!mapa.sciany && mapa.sciany.wiersze.some(liniaMaSciane);
}

// Maksimum z okna [j, j + h] w każdej kolumnie (bryła: podstawa przesunięta w górę o 0..h próbek)
function _podniesWGore(a, nx, ny, h) {
  const wynik = new Float32Array(a.length);
  const kolejka = new Int32Array(ny);
  for (let i = 0; i < nx; i++) {
    let poczatek = 0;
    let koniec = 0;
    // Od dołu do góry: okno to próbki j..j+h, czyli poniżej obecnej
    for (let j = ny - 1; j >= 0; j--) {
      const v = a[j * nx + i];
      while (koniec > poczatek && a[kolejka[koniec - 1] * nx + i] <= v) koniec--;
      kolejka[koniec++] = j;
      while (kolejka[poczatek] > j + h) poczatek++;
      wynik[j * nx + i] = a[kolejka[poczatek] * nx + i];
    }
  }
  return wynik;
}

// Odległość (w próbkach) od brzegu bryły dla każdej próbki w bryle (dwa przejścia, przybliżenie)
function _odlegloscOdBrzegu(b, nx, ny) {
  const d = new Float32Array(b.length);
  const DUZO = 1e6;
  for (let i = 0; i < b.length; i++) d[i] = b[i] > 0.5 ? DUZO : 0;
  const P = Math.SQRT2;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      if (!d[o]) continue;
      let v = d[o];
      if (i > 0) v = Math.min(v, d[o - 1] + 1);
      if (j > 0) {
        v = Math.min(v, d[o - nx] + 1);
        if (i > 0) v = Math.min(v, d[o - nx - 1] + P);
        if (i < nx - 1) v = Math.min(v, d[o - nx + 1] + P);
      }
      d[o] = v;
    }
  }
  for (let j = ny - 1; j >= 0; j--) {
    for (let i = nx - 1; i >= 0; i--) {
      const o = j * nx + i;
      if (!d[o]) continue;
      let v = d[o];
      if (i < nx - 1) v = Math.min(v, d[o + 1] + 1);
      if (j < ny - 1) {
        v = Math.min(v, d[o + nx] + 1);
        if (i < nx - 1) v = Math.min(v, d[o + nx + 1] + P);
        if (i > 0) v = Math.min(v, d[o + nx - 1] + P);
      }
      d[o] = v;
    }
  }
  // Próbki bez żadnego brzegu w siatce (nie powinno się zdarzyć): duża odległość
  for (let i = 0; i < d.length; i++) if (d[i] >= DUZO) d[i] = 100;
  return d;
}

// Rysuje ściany w prostokącie świata (x0, y0, W, H) na płótnie c (współrzędne świata, R = pikseli na
// jednostkę): najpierw niskie (zaspy), potem wysokie
// glebia (opcjonalnie, w grze): mapa "y dołu ściany" dla każdej jednostki świata, do zasłaniania postaci
function rysujSciany(c, mapa, x0, y0, W, H, R, glebia) {
  if (!mapaMaSciany(mapa)) return;
  if (!mapa.sciany.wiersze.some((l) => /[#zl]/.test(l))) {
    rysujLas(c, mapa, x0, y0, W, H, glebia); // sam las, bez ścian
    return;
  }
  rysujRodzajScian(c, mapa, ZNAK_ZASPY_MAPY, WYGLAD_SCIAN.wysokoscNiskiej, x0, y0, W, H, false, glebia);
  rysujRodzajScian(c, mapa, ZNAK_SCIANY_MAPY, WYGLAD_SCIAN.wysokosc, x0, y0, W, H, true, glebia);
  rysujRodzajScian(c, mapa, ZNAK_LODU_MAPY, WYGLAD_SCIAN.wysokosc, x0, y0, W, H, true, glebia); // lód (scianyLod.js)
  rysujLas(c, mapa, x0, y0, W, H, glebia); // las i krzaki (las.js)
}

// Jeden rodzaj ścian (znak w mapie) o wysokości frontu HH; wysoka = z sopelkami, kamykami, kryształami u podstawy.
// Znak lodu: ta sama bryła, ale wnętrze z bloków lodu (scianyLod.js).
function rysujRodzajScian(c, mapa, znak, HH, x0, y0, W, H, wysoka, glebia) {
  const G = WYGLAD_SCIAN;
  const lod = znak === ZNAK_LODU_MAPY;
  const k = G.ksztalt;
  const wiersze = mapa.sciany.wiersze;
  const r = mapa.teren.rozmiarPola;
  const S = KSZTALT_TERENU.krok;
  const kolumn = Math.ceil((mapa.swiat.szerokosc) / r);
  const wierszy = Math.ceil((mapa.swiat.wysokosc) / r);
  const ziarno = (mapa.teren.ziarno || 0) + 31;
  const M = Math.ceil((3 * k.rozmycie + 2) / S) * S; // margines na rozmycie
  const Mc = Math.ceil(G.cien.x + G.cien.y + 3 * G.cien.rozmycie + G.kontur.grubosc); // margines na cień i kontur
  // Kratki ścian, które mogą być widać w prostokącie (ściana sięga HH w górę od podstawy)
  const k0 = Math.max(0, Math.floor((x0 - M - Mc) / r));
  const k1 = Math.min(kolumn - 1, Math.floor((x0 + W + M + Mc) / r));
  const w0 = Math.max(0, Math.floor((y0 - M - Mc) / r));
  const w1 = Math.min(wierszy - 1, Math.floor((y0 + H + M + Mc + HH) / r));
  let bk0 = Infinity, bk1 = -1, bw0 = Infinity, bw1 = -1;
  for (let w = w0; w <= w1; w++) {
    const linia = wiersze[w];
    if (!linia) continue;
    const i = linia.indexOf(znak, k0);
    if (i < 0 || i > k1) continue;
    bw0 = Math.min(bw0, w);
    bw1 = w;
    bk0 = Math.min(bk0, i);
    bk1 = Math.max(bk1, linia.lastIndexOf(znak, k1));
  }
  if (bw1 < 0) return;
  // Siatka obliczeń: wokół znalezionych kratek, ale nie dalej niż prostokąt z marginesami
  const ox0 = bk0 === 0 ? -Infinity : bk0 * r;
  const ox1 = bk1 === kolumn - 1 ? Infinity : (bk1 + 1) * r;
  const oy0 = bw0 === 0 ? -Infinity : bw0 * r;
  const oy1 = bw1 === wierszy - 1 ? Infinity : (bw1 + 1) * r;
  const ax = Math.floor(Math.max(x0 - M - Mc, ox0 - M - Mc) / S) * S;
  const ay = Math.floor(Math.max(y0 - M - Mc, oy0 - HH - M - Mc) / S) * S;
  const bx = Math.min(x0 + W + M + Mc, ox1 + M + Mc);
  const by = Math.min(y0 + H + M + Mc + HH, oy1 + M + Mc);
  if (bx <= ax || by <= ay) return;
  const nx = Math.ceil((bx - ax) / S);
  const ny = Math.ceil((by - ay) / S);
  // 1. Sylwetka podstawy (jak brzeg terenu)
  const a = maskaKratek(wiersze, znak, ax, ay, nx, ny, S, r, kolumn, wierszy);
  _rozmyj(a, nx, ny, k.rozmycie / S);
  for (let j = 0; j < ny; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 0; i < nx; i++) {
      const v0 = a[j * nx + i];
      if (v0 <= 0.001) continue;
      let v = v0;
      const waga = Math.min(1, 4 * v0 * (1 - v0));
      if (waga > 0.01) {
        const x = ax + (i + 0.5) * S;
        v += (szumTerenu(x, y, k.szumDuzy, ziarno) + k.szumMalyUdzial * szumTerenu(x, y, k.szumMaly, ziarno + 7)) * k.falowanie * waga;
      }
      a[j * nx + i] = Math.min(1, Math.max(0, (v - k.prog) / k.miekkosc + 0.5));
    }
  }
  // 2. Bryła: podstawa podniesiona o 0..HH
  const bryla = _podniesWGore(a, nx, ny, Math.round(HH / S));
  if (glebia) zapiszGlebie(glebia, bryla, ax, ay, nx, ny, S, x0, y0, W, H);
  // 3. Strefy: rb = ile jednostek bryły od jej dolnej krawędzi (w tej kolumnie), wygładzone
  const n = nx * ny;
  const rb = new Float32Array(n);
  for (let i = 0; i < nx; i++) {
    let ile = 0;
    for (let j = ny - 1; j >= 0; j--) {
      ile = bryla[j * nx + i] > 0.5 ? ile + S : 0;
      rb[j * nx + i] = ile;
    }
  }
  _rozmyj(rb, nx, ny, G.wygladzenieFrontu / S);
  // 4. Pagórek: wysokość rośnie od brzegu bryły, światło z nachylenia
  const P = G.pagorek;
  const odl = _odlegloscOdBrzegu(bryla, nx, ny);
  const h = new Float32Array(n);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      const d = odl[o] * S;
      if (!d) continue;
      h[o] = 1 - Math.exp(-d / P.zasieg) + szumTerenu(ax + i * S, ay + j * S, P.szumSkala, ziarno + 3) * P.szum * Math.min(1, d / (P.zasieg / 2));
    }
  }
  _rozmyj(h, nx, ny, P.wygladzenie / S);
  const dl = Math.hypot(...P.swiatlo);
  const [Lx, Ly, Lz] = P.swiatlo.map((v) => v / dl);
  // 5. Kolory: front od dołu (niebieski -> jasny), wyżej wierzch (biały, cieniowany)
  const B = G.brzeg;
  const obraz = new ImageData(nx, ny);
  const px = obraz.data;
  const rbnT = new Float32Array(n); // do ozdób: odległość od dołu z nierównym brzegiem
  const wzT = new Float32Array(n); // do ozdób: ile tu wierzchu (0..1)
  const czapaT = lod ? new Float32Array(n) : null; // lód: ile tu czapy śniegu (0..1)
  const kolLodu = [0, 0, 0];
  for (let j = 1; j < ny - 1; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 1; i < nx - 1; i++) {
      const o = j * nx + i;
      const bb = bryla[o];
      if (bb <= 0.001) continue;
      const x = ax + (i + 0.5) * S;
      if (lod) {
        // Światło wierzchu jak niżej, kolor z bloków lodu i czapy
        const nX = (-P.stromosc * (h[o + 1] - h[o - 1])) / (2 * S);
        const nY = (-P.stromosc * (h[o + nx] - h[o - nx])) / (2 * S);
        const nd = Math.hypot(nX, nY, 1);
        const cien = Math.min(1, Math.max(-1, ((nX * Lx + nY * Ly + Lz) / nd - Lz) * P.kontrast));
        czapaT[o] = kolorLodu(x, y, rb[o], HH, cien, ziarno, kolLodu);
        rbnT[o] = rb[o];
        wzT[o] = Math.min(1, Math.max(0, rb[o] - 1.05 * HH)); // wierzch (kryształy tylko tu)
        const q4 = o * 4;
        for (let q = 0; q < 3; q++) px[q4 + q] = Math.min(255, Math.max(0, Math.round(kolLodu[q])));
        px[q4 + 3] = Math.round(bb * 255);
        continue;
      }
      // Nierówna granica front/wierzch
      const rbn = rb[o] + szumTerenu(x, y, B.szumDuzy, ziarno + 11) * B.silaDuza + szumTerenu(x, y, B.szumMaly, ziarno + 12) * B.silaMala;
      const t = Math.pow(Math.min(1, Math.max(0, rbn / HH)), 0.75);
      const wz = Math.min(1, Math.max(0, (rbn - G.przejscie.od * HH) / ((G.przejscie.do - G.przejscie.od) * HH)));
      rbnT[o] = rbn;
      wzT[o] = wz;
      // Światło: normalna z nachylenia wysokości
      const nX = (-P.stromosc * (h[o + 1] - h[o - 1])) / (2 * S);
      const nY = (-P.stromosc * (h[o + nx] - h[o - nx])) / (2 * S);
      const nd = Math.hypot(nX, nY, 1);
      const cien = Math.min(1, Math.max(-1, ((nX * Lx + nY * Ly + Lz) / nd - Lz) * P.kontrast));
      const ziarno2 = 1 + szumTerenu(x, y, 3, ziarno + 13) * P.ziarnistosc;
      // Cień pod nawisem: najmocniejszy tuż pod granicą z wierzchem, słabnie w dół frontu
      const nawis = rbn < HH && HH > 3 * G.nawis.szer ? Math.exp(-(HH - rbn) / G.nawis.szer) * G.nawis.sila : 0;
      const q4 = o * 4;
      for (let q = 0; q < 3; q++) {
        let front = G.front.dol[q] + (G.front.gora[q] - G.front.dol[q]) * t;
        front += (G.nawis.kolor[q] - front) * nawis;
        let wierzch = G.wierzch[q];
        if (cien < 0) wierzch += (P.cien[q] - wierzch) * -cien * P.silaCienia;
        else wierzch += (255 - wierzch) * cien * P.silaSwiatla;
        px[q4 + q] = Math.min(255, Math.round((front + (wierzch - front) * wz) * (wz > 0 ? ziarno2 : 1)));
      }
      px[q4 + 3] = Math.round(bb * 255);
    }
  }
  const brylaPlotno = document.createElement("canvas");
  brylaPlotno.width = nx;
  brylaPlotno.height = ny;
  brylaPlotno.getContext("2d").putImageData(obraz, 0, 0);
  // 4. Rysowanie: cień na podłożu, kontur (bryła odbita dookoła), bryła
  c.save();
  c.beginPath();
  c.rect(x0, y0, W, H);
  c.clip();
  c.imageSmoothingEnabled = true;
  const cien = Float32Array.from(bryla);
  _rozmyj(cien, nx, ny, G.cien.rozmycie / S);
  for (let i = 0; i < cien.length; i++) cien[i] *= G.cien.sila;
  c.drawImage(_plotnoZAlfy(cien, nx, ny, G.cien.kolor), ax + G.cien.x, ay + G.cien.y, nx * S, ny * S);
  const kontur = _plotnoZAlfy(bryla, nx, ny, lod ? WYGLAD_LODU.kontur : G.kontur.kolor);
  const g = G.kontur.grubosc;
  for (let n = 0; n < 8; n++) {
    const kat = (n * Math.PI) / 4;
    c.drawImage(kontur, ax + Math.cos(kat) * g, ay + Math.sin(kat) * g, nx * S, ny * S);
  }
  c.drawImage(brylaPlotno, ax, ay, nx * S, ny * S);
  // 6. Ozdoby (krok W4)
  const siatka = { ax, ay, nx, ny, S, bryla, rbn: rbnT, wz: wzT, rb, HH, ziarno, czapa: czapaT };
  if (lod) {
    rysujPeknieciaLodu(c, siatka);
    rysujGrudkiLodu(c, siatka);
    rysujSopleLodu(c, siatka);
    rysujKrysztalyPodstawy(c, siatka, WYGLAD_LODU.krysztaly);
    rysujKrysztalyWierzchu(c, siatka, WYGLAD_LODU.krysztaly);
    c.restore();
    return;
  }
  rysujOzdobyWierzchu(c, siatka);
  if (wysoka) {
    rysujKamyki(c, siatka);
    rysujSopelki(c, siatka);
    rysujKrysztalyPodstawy(c, siatka);
  }
  rysujKrysztalyWierzchu(c, siatka);
  c.restore();
}

// --- Zasłanianie postaci (krok W5) ---
// Głębia: dla każdej jednostki świata w bryle ściany y dołu tej bryły w tej kolumnie (tam stoi
// przód ściany). Postać, której stopy są wyżej niż ta wartość, stoi za ścianą.
function zapiszGlebie(g, bryla, ax, ay, nx, ny, S, x0, y0, W, H) {
  for (let i = 0; i < nx; i++) {
    const wx = Math.floor(ax + (i + 0.5) * S);
    if (wx < x0 || wx >= x0 + W || wx < 0 || wx >= g.w) continue;
    let dno = -1;
    for (let j = ny - 1; j >= 0; j--) {
      if (bryla[j * nx + i] <= 0.05) {
        dno = -1;
        continue;
      }
      if (dno < 0) dno = ay + (j + 0.5) * S;
      const wy = Math.floor(ay + (j + 0.5) * S);
      if (wy < y0 || wy >= y0 + H || wy < 0 || wy >= g.h) continue;
      const o = wy * g.w + wx;
      if (dno > g.dane[o]) g.dane[o] = dno;
    }
  }
}

// Głębia poszerzona o kilka jednostek (kontur i ozdoby wystają trochę poza bryłę), w prostokącie
// (x0, y0)–(x1, y1); wartości spoza prostokąta tylko się czyta
function _poszerzGlebie(g, r, x0 = 0, y0 = 0, x1 = g.w, y1 = g.h) {
  for (const _ of _poszerzGlebieCzesci(g, r, x0, y0, x1, y1)); // wszystkie części od razu
}

// To samo w częściach (generator): pasy wierszy w kolejnych klatkach, wynik wpisany na końcu
function* _poszerzGlebieCzesci(g, r, x0 = 0, y0 = 0, x1 = g.w, y1 = g.h) {
  const ax = Math.max(0, Math.floor(x0)), bx = Math.min(g.w, Math.ceil(x1));
  const ay = Math.max(0, Math.floor(y0)), by = Math.min(g.h, Math.ceil(y1));
  const sz = bx - ax;
  const tmp = new Float32Array(sz * (by - ay));
  // Najpierw w poziomie (z zapasem r w pionie, bo drugi krok czyta wiersze sąsiednie)
  const ay2 = Math.max(0, ay - r), by2 = Math.min(g.h, by + r);
  const tmp2 = new Float32Array(sz * (by2 - ay2));
  for (let y = ay2; y < by2; y++) {
    for (let x = ax; x < bx; x++) {
      let m = -1;
      for (let d = Math.max(0, x - r); d <= Math.min(g.w - 1, x + r); d++) m = Math.max(m, g.dane[y * g.w + d]);
      tmp2[(y - ay2) * sz + x - ax] = m;
    }
    if ((y - ay2) % 64 === 63) yield;
  }
  for (let y = ay; y < by; y++) {
    for (let x = ax; x < bx; x++) {
      let m = -1;
      for (let d = Math.max(ay2, y - r); d <= Math.min(by2 - 1, y + r); d++) m = Math.max(m, tmp2[(d - ay2) * sz + x - ax]);
      tmp[(y - ay) * sz + x - ax] = m;
    }
    if ((y - ay) % 64 === 63) yield;
  }
  for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) g.dane[y * g.w + x] = tmp[(y - ay) * sz + x - ax];
}

// Warstwa ścian w grze (krok L3b): kawałki płócien wielkości pola gry, budowane tylko blisko kamery
// (kawalki.js, jak teren) i wyrzucane z pamięci daleko od niej. Kawałek buduje się w kilku krokach
// (jeden rodzaj ściany albo ćwiartka lasu na klatkę), żeby gra się nie zacinała. Głębia (do
// zasłaniania postaci) jest jedna na cały świat i uzupełnia się z każdym zbudowanym kawałkiem.
let _warstwaScian = null;
let _warstwaScianMapa = null;

function warstwaScian() {
  const mapa = stan.mapa;
  if (!mapa) return null;
  if (_warstwaScianMapa !== mapa) {
    if (_warstwaScian) zwolnijKawalki(_warstwaScian.pamiec);
    _warstwaScianMapa = mapa;
    _warstwaScian = mapaMaSciany(mapa) ? zbudujWarstweScian(mapa) : null;
  }
  return _warstwaScian;
}

// Gotowe kawałki ścian (bez pustych)
function kawalkiScian(w) {
  return [...w.pamiec.kawalki.values()].filter(Boolean);
}

function zbudujWarstweScian(mapa) {
  const glebia = { w: Math.ceil(mapa.swiat.szerokosc), h: Math.ceil(mapa.swiat.wysokosc), dane: null };
  glebia.dane = new Float32Array(glebia.w * glebia.h).fill(-1);
  // Mapa wypieczona (wypiekanie.js): kawałki i głębia z obrazków zamiast rysowania
  const wypiek = typeof wypiekMapy === "function" ? wypiekMapy(mapa) : null;
  const pamiec = nowaPamiecKawalkow(
    mapa,
    (x0, y0, W, H) => {
      const b = zbudujKawalekScian(mapa, x0, y0, W, H, glebia);
      return b && wypiek ? kawalekScianZWypieku(wypiek, x0, y0, Math.min(W, mapa.swiat.szerokosc - x0), Math.min(H, mapa.swiat.wysokosc - y0), b, glebia) : b;
    },
    1
  );
  if (wypiek) pamiec.zapowiedz = (lista) => zapowiedzKawalkiScian(wypiek, lista);
  return { pamiec, glebia };
}

// Czy w kratkach wokół prostokąta (z zapasem) jest znak ze zbioru znaki?
function _znakiWObszarze(mapa, znaki, x0, y0, x1, y1) {
  const r = mapa.teren.rozmiarPola;
  const k0 = Math.max(0, Math.floor(x0 / r));
  const k1 = Math.ceil(x1 / r);
  const w0 = Math.max(0, Math.floor(y0 / r));
  const w1 = Math.min(mapa.sciany.wiersze.length - 1, Math.ceil(y1 / r));
  for (let w = w0; w <= w1; w++) {
    const linia = mapa.sciany.wiersze[w];
    for (let k = k0; k <= Math.min(k1, linia.length - 1); k++) if (znaki.includes(linia[k])) return true;
  }
  return false;
}

// Na ile części w każdą stronę dzielimy las w kawałku ścian (więcej = krótsze kroki budowy)
const CZESCI_LASU = 2;

// Kawałek warstwy ścian (prostokąt świata): płótno i kroki rysowania (kawalki.js) albo null (pusto)
function zbudujKawalekScian(mapa, x0, y0, W, H, glebia) {
  const sw = mapa.swiat;
  W = Math.min(W, sw.szerokosc - x0);
  H = Math.min(H, sw.wysokosc - y0);
  if (W <= 0 || H <= 0) return null;
  const z = zasiegScian();
  const ma = (znaki, x = x0, y = y0, w = W, h = H) => _znakiWObszarze(mapa, znaki, x - z, y - z, x + w + z, y + h + z);
  const kroki = [];
  const R = CONFIG.rozdzielczoscTerenu;
  const plotno = document.createElement("canvas");
  plotno.width = Math.round(W * R);
  plotno.height = Math.round(H * R);
  const c = plotno.getContext("2d");
  c.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  const G = WYGLAD_SCIAN;
  if (ma(ZNAK_ZASPY_MAPY)) kroki.push(() => rysujRodzajScian(c, mapa, ZNAK_ZASPY_MAPY, G.wysokoscNiskiej, x0, y0, W, H, false, glebia));
  if (ma(ZNAK_SCIANY_MAPY)) kroki.push(() => rysujRodzajScian(c, mapa, ZNAK_SCIANY_MAPY, G.wysokosc, x0, y0, W, H, true, glebia));
  if (ma(ZNAK_LODU_MAPY)) kroki.push(() => rysujRodzajScian(c, mapa, ZNAK_LODU_MAPY, G.wysokosc, x0, y0, W, H, true, glebia));
  if (ma(ZNAKI_LASU)) {
    // Las w częściach (każda w osobnej klatce, CZESCI_LASU x CZESCI_LASU); losowanie od pozycji, więc części się zszywają
    for (let fy = 0; fy < CZESCI_LASU; fy++) {
      for (let fx = 0; fx < CZESCI_LASU; fx++) {
        const cw = W / CZESCI_LASU, ch = H / CZESCI_LASU;
        if (!ma(ZNAKI_LASU, x0 + fx * cw, y0 + fy * ch, cw, ch)) continue; // część bez lasu: bez kroku
        kroki.push(() => rysujLasCzesci(c, mapa, x0 + fx * cw, y0 + fy * ch, cw, ch, glebia)); // generator: części w kolejnych klatkach
      }
    }
  }
  if (!kroki.length) {
    plotno.width = 0;
    return null;
  }
  kroki.push(() => _poszerzGlebieCzesci(glebia, 5, x0, y0, x0 + W, y0 + H));
  return { plotno, kroki, w: W, h: H }; // przy brzegu świata płótno jest mniejsze niż kawałek
}

// Przycięcie do granicy świata (w Wielkiej arenie zamieć zmniejsza świat: ściany poza nim znikają)
function _przytnijDoSwiata(ctx, stan) {
  const s = stan.swiat;
  ctx.beginPath();
  ctx.rect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  ctx.clip();
}

// Co klatkę: ściany pod postaciami (ctx rysuje we współrzędnych świata)
function rysujWarstweScian(ctx, stan) {
  const w = warstwaScian();
  if (!w) return;
  const s = stan.swiat;
  // Ściana rośnie w górę od podstawy: przy dolnej granicy (zamieć) część ściany, której podstawa
  // jest już poza granicą, wystaje do środka. Ten pas rysujemy osobno, z maską z głębi.
  const zwezony = s.y1 < w.glebia.h - 1;
  const pas = zwezony ? zasiegScian() : 0; // cała wysokość ściany z cieniem i ozdobami
  ctx.save();
  ctx.beginPath();
  ctx.rect(s.x0, s.y0, s.x1 - s.x0, s.y1 - pas - s.y0);
  ctx.clip();
  // Gotowe kawałki na ekranie (brakujące buduje warstwaTla.js; dopóki ich nie ma, gra czeka z napisem "Ładowanie...")
  for (const k of kawalkiWObszarze(w.pamiec, obszarKamery(), false)) ctx.drawImage(k.plotno, k.x, k.y, k.w, k.h);
  ctx.restore();
  if (zwezony) {
    const p = pasDolnejGranicy(w, s, pas);
    if (p) {
      ctx.save();
      _przytnijDoSwiata(ctx, stan);
      ctx.drawImage(p.plotno, p.x0, p.y0, p.w, p.h);
      ctx.restore();
    }
  }
}

// Pas ścian nad dolną granicą świata: tylko kawałki, których podstawa jest w środku (głębia <= granica).
// Liczony od nowa, gdy granica przesunie się o 2 jednostki (zamieć zwęża świat powoli).
let _pasGranicy = null;

function pasDolnejGranicy(w, s, pas) {
  const g = w.glebia;
  const y1 = Math.round(s.y1 / 2) * 2;
  const x0 = Math.max(0, Math.floor(s.x0));
  const x1 = Math.min(g.w, Math.ceil(s.x1));
  const y0 = Math.max(0, y1 - pas);
  const klucz = [x0, x1, y1].join(",");
  if (_pasGranicy && _pasGranicy.klucz === klucz && _pasGranicy.warstwa === w) return _pasGranicy;
  const rw = x1 - x0;
  const rh = Math.min(g.h, y1 + 2) - y0;
  if (rw <= 0 || rh <= 0) return null;
  const obraz = new ImageData(rw, rh);
  for (let j = 0; j < rh; j++) {
    for (let i = 0; i < rw; i++) {
      const d = g.dane[(y0 + j) * g.w + x0 + i];
      if (d <= y1) obraz.data[(j * rw + i) * 4 + 3] = 255; // bez ściany (-1) albo podstawa w środku
    }
  }
  const maska = document.createElement("canvas");
  maska.width = rw;
  maska.height = rh;
  maska.getContext("2d").putImageData(obraz, 0, 0);
  const R = CONFIG.rozdzielczoscTerenu;
  const plotno = document.createElement("canvas");
  plotno.width = rw * R;
  plotno.height = rh * R;
  const c = plotno.getContext("2d");
  c.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  for (const k of kawalkiScian(w)) {
    if (k.x >= x1 || k.x + k.w <= x0 || k.y >= y0 + rh || k.y + k.h <= y0) continue;
    c.drawImage(k.plotno, k.x, k.y, k.w, k.h);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(maska, 0, 0, plotno.width, plotno.height);
  _pasGranicy = { klucz, warstwa: w, plotno, x0, y0, w: rw, h: rh }; // warstwa: inna mapa = liczymy od nowa
  return _pasGranicy;
}

// Po narysowaniu postaci: dorysowuje nad nią kawałki ścian, które stoją bliżej nas niż jej stopy
const _zaslona = { plotno: null, maska: null };

function zaslonScianami(ctx, stan, z) {
  const w = warstwaScian();
  if (!w) return;
  const g = w.glebia;
  const fy = stopyY(z);
  const { szer, wys } = rozmiarPostaci(z);
  const x0 = Math.max(0, Math.floor(z.x - szer * 0.6));
  const x1 = Math.min(g.w, Math.ceil(z.x + szer * 0.6));
  const y0 = Math.max(0, Math.floor(fy - wys * 1.1));
  const y1 = Math.min(g.h, Math.ceil(fy + 2));
  if (x1 <= x0 || y1 <= y0) return;
  const rw = x1 - x0;
  const rh = y1 - y0;
  // Maska: 1 tam, gdzie ściana jest bliżej nas niż stopy postaci
  const obraz = new ImageData(rw, rh);
  let jest = false;
  for (let j = 0; j < rh; j++) {
    for (let i = 0; i < rw; i++) {
      const d = g.dane[(y0 + j) * g.w + x0 + i];
      if (d > fy && d <= stan.swiat.y1) {
        obraz.data[(j * rw + i) * 4 + 3] = 255;
        jest = true;
      }
    }
  }
  if (!jest) return;
  if (!_zaslona.plotno) {
    _zaslona.plotno = document.createElement("canvas");
    _zaslona.maska = document.createElement("canvas");
  }
  const R = CONFIG.rozdzielczoscTerenu;
  const p = _zaslona.plotno;
  const m = _zaslona.maska;
  m.width = rw;
  m.height = rh;
  m.getContext("2d").putImageData(obraz, 0, 0);
  p.width = rw * R;
  p.height = rh * R;
  const c = p.getContext("2d");
  c.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  for (const k of kawalkiScian(w)) {
    if (k.x >= x1 || k.x + k.w <= x0 || k.y >= y1 || k.y + k.h <= y0) continue;
    c.drawImage(k.plotno, k.x, k.y, k.w, k.h);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-in";
  c.imageSmoothingEnabled = true;
  c.drawImage(m, 0, 0, p.width, p.height);
  ctx.save();
  _przytnijDoSwiata(ctx, stan);
  ctx.drawImage(p, x0, y0, rw, rh);
  ctx.restore();
}

// --- Ozdoby ścian (krok W4) ---
// Losowa liczba 0..1 zależna tylko od pozycji (a, b) i ziarna (zawsze ta sama dla tego miejsca)
function _los01(a, b, ziarno) {
  return (_losTerenu(a, b, ziarno) + 1) / 2;
}

function _miedzy(zakres, u) {
  return zakres[0] + (zakres[1] - zakres[0]) * u;
}

function _rgb(k, a = 1) {
  return `rgba(${k[0]}, ${k[1]}, ${k[2]}, ${a})`;
}

// Indeks próbki w punkcie świata albo -1 (poza siatką)
function _probka(s, x, y) {
  const i = Math.floor((x - s.ax) / s.S);
  const j = Math.floor((y - s.ay) / s.S);
  if (i < 1 || j < 1 || i >= s.nx - 1 || j >= s.ny - 1) return -1;
  return j * s.nx + i;
}

// Dla każdego punktu siatki świata (co "krok" jednostek) w obszarze siatki obliczeń woła f(gx, gy, x, y)
function _naSiatce(s, krok, f) {
  const x1 = s.ax + s.nx * s.S;
  const y1 = s.ay + s.ny * s.S;
  for (let gy = Math.floor(s.ay / krok); gy <= Math.floor(y1 / krok); gy++) {
    for (let gx = Math.floor(s.ax / krok); gx <= Math.floor(x1 / krok); gx++) f(gx, gy);
  }
}

// Wierzch: grupki niebieskich kropek i białe grudki śniegu
function rysujOzdobyWierzchu(c, s) {
  const O = WYGLAD_SCIAN.ozdoby;
  const K = O.kropki;
  _naSiatce(s, K.siatka, (gx, gy) => {
    if (_los01(gx, gy, s.ziarno + 40) > K.szansa) return;
    const x = (gx + _los01(gx, gy, s.ziarno + 41)) * K.siatka;
    const y = (gy + _los01(gx, gy, s.ziarno + 42)) * K.siatka;
    const o = _probka(s, x, y);
    if (o < 0 || s.wz[o] < 0.9 || s.bryla[o] < 0.95) return;
    const ile = 3 + Math.floor(_los01(gx, gy, s.ziarno + 43) * 3);
    const kat = _los01(gx, gy, s.ziarno + 44) * Math.PI * 2;
    for (let n = 0; n < ile; n++) {
      const r = _miedzy(K.promien, _los01(gx * 7 + n, gy, s.ziarno + 45)) * (1 - n * 0.12);
      const px = x + Math.cos(kat) * n * K.promien[1] * 2.4;
      const py = y + Math.sin(kat) * n * K.promien[1] * 2.4 * 0.6;
      c.fillStyle = _rgb(K.kolor);
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = _rgb(K.srodek);
      c.beginPath();
      c.arc(px - r * 0.2, py - r * 0.2, r * 0.5, 0, Math.PI * 2);
      c.fill();
    }
  });
  const G = O.grudki;
  _naSiatce(s, G.siatka, (gx, gy) => {
    if (_los01(gx, gy, s.ziarno + 50) > G.szansa) return;
    const x = (gx + _los01(gx, gy, s.ziarno + 51)) * G.siatka;
    const y = (gy + _los01(gx, gy, s.ziarno + 52)) * G.siatka;
    const o = _probka(s, x, y);
    if (o < 0 || s.wz[o] < 0.9 || s.bryla[o] < 0.95) return;
    c.fillStyle = _rgb(G.cien);
    c.beginPath();
    c.ellipse(x, y + 1.8, G.szer / 2, G.wys / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(x, y, G.szer / 2, G.wys / 2, 0, 0, Math.PI * 2);
    c.fill();
  });
}

// Front: małe szare kamyki w środkowym pasie frontu
function rysujKamyki(c, s) {
  const K = WYGLAD_SCIAN.ozdoby.kamyki;
  _naSiatce(s, K.siatka, (gx, gy) => {
    if (_los01(gx, gy, s.ziarno + 60) > K.szansa) return;
    const x = (gx + _los01(gx, gy, s.ziarno + 61)) * K.siatka;
    const y = (gy + _los01(gx, gy, s.ziarno + 62)) * K.siatka;
    const o = _probka(s, x, y);
    if (o < 0 || s.bryla[o] < 0.95 || s.rbn[o] < 0.25 * s.HH || s.rbn[o] > 0.8 * s.HH) return;
    c.fillStyle = _rgb(K.kolor);
    c.beginPath();
    c.ellipse(x, y, K.szer / 2, K.wys / 2, 0, 0, Math.PI * 2);
    c.fill();
  });
}

// Sopelki: wiszą pod nawisem (miejsca, gdzie front przechodzi w wierzch), w kępach
function rysujSopelki(c, s) {
  const P = WYGLAD_SCIAN.ozdoby.sopelki;
  const x1 = s.ax + s.nx * s.S;
  for (let n = Math.ceil(s.ax / P.odstep); n * P.odstep < x1; n++) {
    // Kępy: tylko tam, gdzie gładki szum wzdłuż osi x jest wysoki; część sopelków pomijamy
    const xs = n * P.odstep + (_los01(n, 0, s.ziarno + 70) - 0.5) * P.odstep * 0.6;
    if (szumTerenu(xs, 0, P.kepy, s.ziarno + 71) < P.progKepy) continue;
    if (_los01(n, 1, s.ziarno + 72) < P.pomin) continue;
    const i = Math.floor((xs - s.ax) / s.S);
    if (i < 1 || i >= s.nx - 1) continue;
    // Nawis w tej kolumnie: przejście z frontu (rbn < HH) w wierzch (rbn >= HH) idąc w górę
    for (let j = s.ny - 2; j > 1; j--) {
      const o = j * s.nx + i;
      if (s.bryla[o] < 0.9 || s.rbn[o] >= s.HH || s.rbn[o - s.nx] < s.HH || s.bryla[o - s.nx] < 0.9) continue;
      const y = s.ay + (j + 0.5) * s.S;
      const dluzszy = n % P.coKtory === 0;
      const L = _miedzy(dluzszy ? P.dluzszy : P.dlugosc, _los01(n, j, s.ziarno + 73));
      const w = _miedzy(P.szer, _los01(n, j, s.ziarno + 74)) + L / 9 / 2.16;
      const pochyl = (_los01(n, j, s.ziarno + 75) - 0.5) * 2 * P.pochylenie;
      rysujSopel(c, xs, y, L, w, pochyl, _los01(n, j, s.ziarno + 76) < P.smuga, P);
    }
  }
}

function rysujSopel(c, x, y, L, w, pochyl, smuga, P) {
  const czubX = x + pochyl;
  const czubY = y + L;
  if (smuga) {
    // Jaśniejsza zmarznięta smuga pod sopelkiem
    c.fillStyle = "rgba(235, 247, 255, 0.35)";
    c.fillRect(czubX - w * 0.2, y, w * 0.4, L * 1.3);
  }
  c.beginPath();
  c.moveTo(x - w / 2, y);
  c.lineTo(x + w / 2, y);
  c.lineTo(czubX, czubY);
  c.closePath();
  c.fillStyle = _rgb(P.kolor);
  c.fill();
  c.beginPath(); // ciemniejsza prawa połowa
  c.moveTo(x, y);
  c.lineTo(x + w / 2, y);
  c.lineTo(czubX, czubY);
  c.closePath();
  c.fillStyle = _rgb(P.ciemny);
  c.fill();
  c.beginPath(); // kontur
  c.moveTo(x - w / 2, y);
  c.lineTo(czubX, czubY);
  c.lineTo(x + w / 2, y);
  c.strokeStyle = _rgb(P.kontur);
  c.lineWidth = 0.5;
  c.stroke();
  c.beginPath(); // biały refleks po lewej
  c.moveTo(x - w * 0.22, y + 1);
  c.lineTo(x - w * 0.22 + (czubX - x) * 0.6, y + L * 0.6);
  c.strokeStyle = "rgba(255, 255, 255, 0.8)";
  c.lineWidth = 0.6;
  c.stroke();
  // Grudka śniegu u nasady (zakrywa ostre cięcie)
  c.fillStyle = _rgb(P.grudka);
  c.beginPath();
  c.ellipse(x, y + 0.6, w * 0.45, 1.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.ellipse(x, y, w * 0.45, 1.15, 0, 0, Math.PI * 2);
  c.fill();
}

// Kryształy lodu: kępa 2–4 kryształów stojących na (x, y)
function rysujKepeKrysztalow(c, x, y, a, b, ziarno, K = WYGLAD_SCIAN.ozdoby.krysztaly) {
  const ile = 2 + Math.floor(_los01(a, b, ziarno) * 3);
  for (let n = 0; n < ile; n++) {
    const u = (k) => _los01(a * 5 + n, b, ziarno + k);
    const kx = x + (u(1) - 0.5) * 9;
    const ky = y + (u(2) - 0.5) * 3;
    const h = _miedzy(K.wys, u(3)) * (n === 0 ? 1 : 0.75);
    const w = _miedzy(K.szer, u(4));
    const kat = (u(5) - 0.5) * 2 * K.pochylenie;
    rysujKrysztal(c, kx, ky, h, w, kat, K);
  }
}

function rysujKrysztal(c, x, y, h, w, kat, K) {
  c.save();
  c.translate(x, y);
  c.rotate(kat);
  const ksztalt = () => {
    c.beginPath();
    c.moveTo(-w / 2, 0);
    c.lineTo(-w / 2, -h * 0.7);
    c.lineTo(0, -h);
    c.lineTo(w / 2, -h * 0.7);
    c.lineTo(w / 2, 0);
    c.closePath();
  };
  ksztalt();
  c.fillStyle = _rgb(K.jasny);
  c.fill();
  c.beginPath(); // ciemna prawa ścianka
  c.moveTo(0, 0);
  c.lineTo(0, -h);
  c.lineTo(w / 2, -h * 0.7);
  c.lineTo(w / 2, 0);
  c.closePath();
  c.fillStyle = _rgb(K.ciemny);
  c.fill();
  ksztalt();
  c.strokeStyle = _rgb(K.kontur);
  c.lineWidth = 0.9;
  c.lineJoin = "round";
  c.stroke();
  c.beginPath(); // biały refleks
  c.moveTo(-w * 0.25, -h * 0.15);
  c.lineTo(-w * 0.25, -h * 0.65);
  c.strokeStyle = "rgba(255, 255, 255, 0.85)";
  c.lineWidth = 0.7;
  c.stroke();
  c.beginPath(); // błysk na czubku
  c.moveTo(-2.2, -h);
  c.lineTo(2.2, -h);
  c.moveTo(0, -h - 2.2);
  c.lineTo(0, -h + 2.2);
  c.strokeStyle = "rgba(255, 255, 255, 0.9)";
  c.lineWidth = 0.5;
  c.stroke();
  c.restore();
}

// Przy podstawie: najwyżej jedna kępa w każdym pasie "odstepPodstawy" jednostek wzdłuż x
function rysujKrysztalyPodstawy(c, s, K = WYGLAD_SCIAN.ozdoby.krysztaly) {
  const x1 = s.ax + s.nx * s.S;
  for (let n = Math.floor(s.ax / K.odstepPodstawy); n * K.odstepPodstawy < x1; n++) {
    if (_los01(n, 3, s.ziarno + 80) > K.szansaPodstawy) continue;
    const x = (n + 0.15 + _los01(n, 4, s.ziarno + 81) * 0.7) * K.odstepPodstawy;
    const i = Math.floor((x - s.ax) / s.S);
    if (i < 1 || i >= s.nx - 1) continue;
    // Najniższa podstawa ściany w tej kolumnie (dół bryły)
    for (let j = s.ny - 2; j > 1; j--) {
      const o = j * s.nx + i;
      if (s.bryla[o] > 0.5 && s.bryla[o + s.nx] <= 0.5) {
        rysujKepeKrysztalow(c, x, s.ay + (j + 0.5) * s.S, n, 5, s.ziarno + 82, K);
        break;
      }
    }
  }
}

// Na wierzchu: rzadkie kępy kryształów
function rysujKrysztalyWierzchu(c, s, K = WYGLAD_SCIAN.ozdoby.krysztaly) {
  _naSiatce(s, K.siatkaWierzchu, (gx, gy) => {
    if (_los01(gx, gy, s.ziarno + 90) > K.szansaWierzchu) return;
    const x = (gx + _los01(gx, gy, s.ziarno + 91)) * K.siatkaWierzchu;
    const y = (gy + _los01(gx, gy, s.ziarno + 92)) * K.siatkaWierzchu;
    const o = _probka(s, x, y);
    if (o < 0 || s.wz[o] < 0.9 || s.bryla[o] < 0.95) return;
    rysujKepeKrysztalow(c, x, y, gx, gy, s.ziarno + 93, K);
  });
}

// Rysowanie ścian (pagórków ze śniegu) z maski kratek: mapa.sciany.wiersze, "#" = ściana.
// Ta sama droga co teren (teren.js): maska -> rozmycie -> falowanie -> próg, potem bryła:
// sylwetka podstawy "podniesiona" o wysokość frontu, pagórek z oświetleniem (kroki W2–W3, docs/walls-renderer.md).
// Wygląd w dane/sciany.js. Ściany na razie rysują się razem z terenem, pod postaciami.

const ZNAK_SCIANY_MAPY = "#"; // wysoka ściana
const ZNAK_ZASPY_MAPY = "z"; // niska ściana (zaspa): prawie sam biały wierzch

// Ile jednostek poza zmienionymi kratkami ściany może się zmienić obraz (do przerysowania w edytorze)
function zasiegScian() {
  const G = WYGLAD_SCIAN;
  return Math.ceil(3 * G.ksztalt.rozmycie + G.wysokosc + G.cien.y + 3 * G.cien.rozmycie + G.kontur.grubosc) + 4;
}

function mapaMaSciany(mapa) {
  return !!mapa.sciany && mapa.sciany.wiersze.some((l) => l.includes(ZNAK_SCIANY_MAPY) || l.includes(ZNAK_ZASPY_MAPY));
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
function rysujSciany(c, mapa, x0, y0, W, H, R) {
  if (!mapaMaSciany(mapa)) return;
  rysujRodzajScian(c, mapa, ZNAK_ZASPY_MAPY, WYGLAD_SCIAN.wysokoscNiskiej, x0, y0, W, H);
  rysujRodzajScian(c, mapa, ZNAK_SCIANY_MAPY, WYGLAD_SCIAN.wysokosc, x0, y0, W, H);
}

// Jeden rodzaj ścian (znak w mapie) o wysokości frontu HH
function rysujRodzajScian(c, mapa, znak, HH, x0, y0, W, H) {
  const G = WYGLAD_SCIAN;
  const k = G.ksztalt;
  const wiersze = mapa.sciany.wiersze;
  const r = mapa.teren.rozmiarPola;
  const S = KSZTALT_TERENU.krok;
  const kolumn = Math.ceil((mapa.swiat.szerokoscPol * SZEROKOSC_POLA) / r);
  const wierszy = Math.ceil((mapa.swiat.wysokoscPol * WYSOKOSC_POLA) / r);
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
  for (let j = 1; j < ny - 1; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 1; i < nx - 1; i++) {
      const o = j * nx + i;
      const bb = bryla[o];
      if (bb <= 0.001) continue;
      const x = ax + (i + 0.5) * S;
      // Nierówna granica front/wierzch
      const rbn = rb[o] + szumTerenu(x, y, B.szumDuzy, ziarno + 11) * B.silaDuza + szumTerenu(x, y, B.szumMaly, ziarno + 12) * B.silaMala;
      const t = Math.pow(Math.min(1, Math.max(0, rbn / HH)), 0.75);
      const wz = Math.min(1, Math.max(0, (rbn - 0.55 * HH) / (0.5 * HH)));
      // Światło: normalna z nachylenia wysokości
      const nX = (-P.stromosc * (h[o + 1] - h[o - 1])) / (2 * S);
      const nY = (-P.stromosc * (h[o + nx] - h[o - nx])) / (2 * S);
      const nd = Math.hypot(nX, nY, 1);
      const cien = Math.min(1, Math.max(-1, ((nX * Lx + nY * Ly + Lz) / nd - Lz) * P.kontrast));
      const ziarno2 = 1 + szumTerenu(x, y, 3, ziarno + 13) * P.ziarnistosc;
      const q4 = o * 4;
      for (let q = 0; q < 3; q++) {
        const front = G.front.dol[q] + (G.front.gora[q] - G.front.dol[q]) * t;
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
  const kontur = _plotnoZAlfy(bryla, nx, ny, G.kontur.kolor);
  const g = G.kontur.grubosc;
  for (let n = 0; n < 8; n++) {
    const kat = (n * Math.PI) / 4;
    c.drawImage(kontur, ax + Math.cos(kat) * g, ay + Math.sin(kat) * g, nx * S, ny * S);
  }
  c.drawImage(brylaPlotno, ax, ay, nx * S, ny * S);
  c.restore();
}

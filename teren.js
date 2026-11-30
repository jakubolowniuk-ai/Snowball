// Rysowanie terenu mapy: siatka pól (stan.mapa.teren), każde pole ma materiał z dane/teren.js.
// Brzegi materiałów są miękkie i nieregularne (rysujTerenMiekki). Tekstura to "wzór" (pattern):
// obrazek powtarzany w nieskończoność, przyklejony do współrzędnych świata.

// Wzór (pattern) materiału albo null, gdy tekstura jeszcze się nie wczytała
function wzorMaterialu(ctx, id) {
  const m = MATERIALY[id];
  const obraz = m && OBRAZY[m.plik];
  if (!obraz) return null;
  const wzor = ctx.createPattern(obraz, "repeat");
  const skala = m.szer / obraz.width; // jednostek pola na piksel tekstury
  wzor.setTransform(new DOMMatrix().scale(skala));
  return wzor;
}

// Drugi wariant tekstury: ten sam obrazek obrócony o 180° i przesunięty (krok T3)
function wzorWariantu(ctx, id) {
  const m = MATERIALY[id];
  const obraz = m && OBRAZY[m.plik];
  if (!obraz) return null;
  const wzor = ctx.createPattern(obraz, "repeat");
  const skala = m.szer / obraz.width;
  const wys = obraz.height * skala;
  wzor.setTransform(new DOMMatrix().translate(m.szer * 0.37, wys * 0.61).rotate(180).scale(skala));
  return wzor;
}

// Znak w mapie -> id materiału ("." albo nieznany znak = brak)
const _materialPoZnaku = {};
for (const [id, m] of Object.entries(MATERIALY)) _materialPoZnaku[m.znak] = id;

// Materiał pola (kolumna, wiersz) albo null (brak materiału, widać tło)
function materialPola(teren, kol, wiersz) {
  const linia = teren.wiersze[wiersz];
  const znak = linia ? linia[kol] : undefined;
  if (znak !== undefined) return _materialPoZnaku[znak] || null;
  return MATERIALY[teren.domyslny] ? teren.domyslny : null; // poza wpisanymi wierszami: domyślny
}

// Bufor terenu: teren rysujemy RAZ do osobnych płócien (po jednym na pole gry, 1000 x 500
// jednostek), a w każdej klatce tylko je kopiujemy (jak obrazek tła). Rysowanie tekstur co klatkę
// było dla telefonu za wolne. Pola bez materiału zostają przezroczyste (widać pod nimi tło).
let _bufor = null;
let _buforMapa = null;

// Czy mapa ma jakikolwiek materiał (bez materiałów nie budujemy bufora, rysuje się samo tło)
function mapaMaTeren(mapa) {
  const t = mapa.teren;
  if (!t) return false;
  if (MATERIALY[t.domyslny] && t.wiersze.length * t.rozmiarPola < mapa.swiat.wysokoscPol * WYSOKOSC_POLA) return true;
  return t.wiersze.some((linia) => [...linia].some((z) => _materialPoZnaku[z]));
}

// Zwykłe tło w kawałku bufora: w Arenie obrazek tła, w Wielkiej arenie powtórzony śnieg
function rysujPodkladTla(c, x0, y0) {
  const obraz = OBRAZY[TLO];
  if (!obraz) return;
  if (jestWielka(stan)) {
    c.fillStyle = wzorSniegu(c, true);
    c.fillRect(x0, y0, SZEROKOSC_POLA, WYSOKOSC_POLA);
  } else {
    const s = SPRITY[TLO];
    c.drawImage(obraz, -s.poleX, -s.poleY, s.szer, s.wys);
  }
}

// --- Miękkie brzegi (krok T2) ---
// Dla każdego materiału: maska kratek (1 = ten materiał) -> rozmycie -> falowanie przy brzegu
// -> próg. Wynik to przezroczystość (alfa), przez którą prześwituje tekstura materiału.

// Losowa liczba -1..1 dla punktu siatki szumu (zawsze ta sama dla tego punktu)
function _losTerenu(ix, iy, ziarno) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(ziarno, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h & 0xffff) / 32767.5 - 1;
}

// Gładki szum (wartości -1..1) we współrzędnych świata; skala = wielkość fal w jednostkach
function szumTerenu(x, y, skala, ziarno) {
  const fx = x / skala;
  const fy = y / skala;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  let tx = fx - ix;
  let ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const a = _losTerenu(ix, iy, ziarno);
  const b = _losTerenu(ix + 1, iy, ziarno);
  const c = _losTerenu(ix, iy + 1, ziarno);
  const d = _losTerenu(ix + 1, iy + 1, ziarno);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

// Promienie 3 rozmyć pudełkowych, które razem dają prawie rozmycie Gaussa o danej sigmie (w próbkach)
function _promienieRozmycia(sigma) {
  const n = 3;
  let wl = Math.floor(Math.sqrt((12 * sigma * sigma) / n + 1));
  if (wl % 2 === 0) wl--;
  const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
  const wynik = [];
  for (let i = 0; i < n; i++) wynik.push(((i < m ? wl : wl + 2) - 1) / 2);
  return wynik;
}

// Rozmycie pudełkowe w jednej osi (krok = 1 poziomo albo nx pionowo); brzeg tablicy powielony
function _pudelko(z, cel, dl, ile, krokWiersza, krok, r) {
  const d = 1 / (2 * r + 1);
  for (let l = 0; l < ile; l++) {
    const p = l * krokWiersza;
    const w = (i) => z[p + Math.min(dl - 1, Math.max(0, i)) * krok];
    let suma = 0;
    for (let i = -r; i <= r; i++) suma += w(i);
    for (let i = 0; i < dl; i++) {
      cel[p + i * krok] = suma * d;
      suma += w(i + r + 1) - w(i - r);
    }
  }
}

function _rozmyj(dane, nx, ny, sigma) {
  const tmp = new Float32Array(dane.length);
  for (const r of _promienieRozmycia(sigma)) {
    if (r < 1) continue;
    _pudelko(dane, tmp, nx, ny, nx, 1, r);
    _pudelko(tmp, dane, ny, nx, 1, nx, r);
  }
}

// Ile jednostek poza zmienionymi kratkami może się zmienić wygląd (do przerysowania w edytorze)
function zasiegMiekkichBrzegow() {
  return Math.max(...Object.values(MATERIALY).map((m) => 3 * m.ksztalt.rozmycie)) + 4;
}

// Rysuje materiały terenu z miękkimi brzegami w prostokącie świata (x0, y0, W, H) na płótnie c
// (c rysuje we współrzędnych świata, R = pikseli na jednostkę). Kawałki liczone osobno łączą się
// bez szwów, bo maska i szum biorą też kratki spoza prostokąta.
function rysujTerenMiekki(c, mapa, x0, y0, W, H, R) {
  const teren = mapa.teren;
  const r = teren.rozmiarPola;
  const S = KSZTALT_TERENU.krok;
  const kolumn = Math.ceil((mapa.swiat.szerokoscPol * SZEROKOSC_POLA) / r);
  const wierszy = Math.ceil((mapa.swiat.wysokoscPol * WYSOKOSC_POLA) / r);
  const ziarno = teren.ziarno || 0;
  for (const [id, m] of Object.entries(MATERIALY)) {
    const k = m.ksztalt;
    const M = Math.ceil((3 * k.rozmycie + 2) / S) * S; // margines na rozmycie
    const ax = x0 - M;
    const ay = y0 - M;
    const nx = Math.ceil((W + 2 * M) / S);
    const ny = Math.ceil((H + 2 * M) / S);
    // Maska: kratki poza światem jak najbliższa kratka na brzegu (lód przy brzegu mapy nie blednie)
    const kol = new Int32Array(nx);
    for (let i = 0; i < nx; i++) kol[i] = Math.min(kolumn - 1, Math.max(0, Math.floor((ax + (i + 0.5) * S) / r)));
    const maska = new Float32Array(nx * ny);
    let jest = false;
    for (let j = 0; j < ny; j++) {
      const w = Math.min(wierszy - 1, Math.max(0, Math.floor((ay + (j + 0.5) * S) / r)));
      const linia = teren.wiersze[w];
      if (!linia || !linia.includes(m.znak)) continue;
      for (let i = 0; i < nx; i++) {
        if (linia[kol[i]] === m.znak) {
          maska[j * nx + i] = 1;
          jest = true;
        }
      }
    }
    if (!jest) continue;
    _rozmyj(maska, nx, ny, k.rozmycie / S);
    // Falowanie przy brzegu i próg -> alfa (obrazek: biały z przezroczystością)
    const obraz = new ImageData(nx, ny);
    const px = obraz.data;
    const alfa = new Float32Array(nx * ny); // to samo co px[...+3], do detali (T4)
    for (let j = 0; j < ny; j++) {
      const y = ay + (j + 0.5) * S;
      for (let i = 0; i < nx; i++) {
        const v0 = maska[j * nx + i];
        if (v0 <= 0.001) continue;
        let v = v0;
        const waga = Math.min(1, 4 * v0 * (1 - v0)); // falowanie tylko przy brzegu
        if (waga > 0.01) {
          const x = ax + (i + 0.5) * S;
          const szum = szumTerenu(x, y, KSZTALT_TERENU.szumDuzy, ziarno) + 0.4 * szumTerenu(x, y, KSZTALT_TERENU.szumMaly, ziarno + 7);
          v += szum * k.falowanie * waga;
        }
        const a = Math.min(1, Math.max(0, (v - k.prog) / k.miekkosc + 0.5));
        const o = (j * nx + i) * 4;
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(a * 255);
        alfa[j * nx + i] = a;
      }
    }
    const siatka = { ax, ay, nx, ny, S };
    if (m.detale && m.detale.cienPod) rysujCienPod(c, alfa, siatka, m.detale.cienPod);
    const maskaPlotno = document.createElement("canvas");
    maskaPlotno.width = nx;
    maskaPlotno.height = ny;
    maskaPlotno.getContext("2d").putImageData(obraz, 0, 0);
    // Warstwa: maska powiększona (wygładzona), potem tekstura tylko tam, gdzie maska
    const warstwa = document.createElement("canvas");
    warstwa.width = Math.max(1, Math.round(W * R));
    warstwa.height = Math.max(1, Math.round(H * R));
    const lc = warstwa.getContext("2d");
    lc.scale(warstwa.width / W, warstwa.height / H);
    lc.translate(-x0, -y0);
    lc.imageSmoothingEnabled = true;
    lc.drawImage(maskaPlotno, ax, ay, nx * S, ny * S);
    lc.globalCompositeOperation = "source-in";
    lc.fillStyle = wzorMaterialu(lc, id) || "rgba(0,0,0,0)";
    lc.fillRect(x0, y0, W, H);
    // Drugi wariant tekstury w dużych plamach (tylko tam, gdzie już jest materiał: source-atop)
    const wariant = warstwaWariantu(id, x0, y0, W, H, warstwa.width, warstwa.height, ziarno);
    if (wariant) {
      lc.globalCompositeOperation = "source-atop";
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.drawImage(wariant, 0, 0);
    }
    if (m.detale) {
      lc.setTransform(warstwa.width / W, 0, 0, warstwa.height / H, -x0 * (warstwa.width / W), -y0 * (warstwa.height / H));
      lc.globalCompositeOperation = "source-atop"; // detale tylko na materiale
      rysujBrzegLodu(lc, alfa, siatka, m.detale);
      if (m.detale.polysk) rysujPolyski(lc, alfa, siatka, m.detale.polysk, x0, y0, W, H, ziarno);
    }
    c.drawImage(warstwa, x0, y0, W, H);
  }
}

// --- Detale lodu (krok T4) ---
// Obrazek z tablicy wartości (kolor stały, przezroczystość z tablicy) rysowany na siatce próbek
function _plotnoZAlfy(wartosci, nx, ny, kolor) {
  const obraz = new ImageData(nx, ny);
  const px = obraz.data;
  for (let i = 0; i < wartosci.length; i++) {
    const o = i * 4;
    px[o] = kolor[0];
    px[o + 1] = kolor[1];
    px[o + 2] = kolor[2];
    px[o + 3] = Math.round(Math.min(1, Math.max(0, wartosci[i])) * 255);
  }
  const p = document.createElement("canvas");
  p.width = nx;
  p.height = ny;
  p.getContext("2d").putImageData(obraz, 0, 0);
  return p;
}

// Cień pod taflą: rozmyty kształt przesunięty w dół, pod materiałem (widać go tuż pod dolnym brzegiem)
function rysujCienPod(c, alfa, s, d) {
  const cien = Float32Array.from(alfa);
  _rozmyj(cien, s.nx, s.ny, d.rozmycie / s.S);
  for (let i = 0; i < cien.length; i++) cien[i] *= d.sila;
  c.save();
  c.imageSmoothingEnabled = true;
  c.drawImage(_plotnoZAlfy(cien, s.nx, s.ny, d.kolor), s.ax, s.ay + d.przesuniecie, s.nx * s.S, s.ny * s.S);
  c.restore();
}

// Cień wewnętrzny (słabnie w głąb tafli) i jasna linia tuż przy brzegu
function rysujBrzegLodu(lc, alfa, s, d) {
  const n = alfa.length;
  if (d.cienWewnetrzny) {
    const glab = Float32Array.from(alfa);
    _rozmyj(glab, s.nx, s.ny, d.cienWewnetrzny.szer / s.S);
    const cien = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = Math.min(1, Math.max(0, 2 * (1 - glab[i]))); // 1 przy brzegu, 0 w głębi
      cien[i] = alfa[i] * t * t * d.cienWewnetrzny.sila;
    }
    lc.drawImage(_plotnoZAlfy(cien, s.nx, s.ny, d.cienWewnetrzny.kolor), s.ax, s.ay, s.nx * s.S, s.ny * s.S);
  }
  if (d.linia) {
    const blisko = Float32Array.from(alfa);
    _rozmyj(blisko, s.nx, s.ny, 1.2 / s.S);
    const linia = new Float32Array(n);
    for (let i = 0; i < n; i++) linia[i] = alfa[i] * Math.max(0, 1 - Math.abs(blisko[i] - 0.65) / 0.2) * d.linia.sila;
    lc.drawImage(_plotnoZAlfy(linia, s.nx, s.ny, d.linia.kolor), s.ax, s.ay, s.nx * s.S, s.ny * s.S);
  }
}

// Połyski: małe białe krzyżyki w losowych (ale zawsze tych samych) miejscach, tylko w głębi tafli
function rysujPolyski(lc, alfa, s, d, x0, y0, W, H, ziarno) {
  const g = d.siatka;
  lc.strokeStyle = "#fff";
  lc.lineWidth = 0.7;
  lc.lineCap = "round";
  for (let gy = Math.floor(y0 / g); gy <= Math.floor((y0 + H) / g); gy++) {
    for (let gx = Math.floor(x0 / g); gx <= Math.floor((x0 + W) / g); gx++) {
      if ((_losTerenu(gx, gy, ziarno + 21) + 1) / 2 > d.szansa) continue;
      const x = (gx + (_losTerenu(gx, gy, ziarno + 22) + 1) / 2) * g;
      const y = (gy + (_losTerenu(gx, gy, ziarno + 23) + 1) / 2) * g;
      const i = Math.floor((x - s.ax) / s.S);
      const j = Math.floor((y - s.ay) / s.S);
      if (i < 0 || j < 0 || i >= s.nx || j >= s.ny || alfa[j * s.nx + i] < 0.95) continue;
      const r = (d.dlugosc / 2) * (0.6 + 0.4 * (_losTerenu(gx, gy, ziarno + 24) + 1) / 2);
      lc.globalAlpha = d.sila;
      lc.beginPath();
      lc.moveTo(x - r, y);
      lc.lineTo(x + r, y);
      lc.moveTo(x, y - r);
      lc.lineTo(x, y + r);
      lc.stroke();
    }
  }
  lc.globalAlpha = 1;
}

// Płótno z drugim wariantem tekstury widocznym w plamach szumu o dużej skali (piksele szer x wys)
function warstwaWariantu(id, x0, y0, W, H, szer, wys, ziarno) {
  const wzor = wzorWariantu(document.createElement("canvas").getContext("2d"), id);
  if (!wzor) return null;
  const S = KSZTALT_TERENU.wariantKrok;
  const nx = Math.ceil(W / S) + 2;
  const ny = Math.ceil(H / S) + 2;
  const obraz = new ImageData(nx, ny);
  const px = obraz.data;
  let jest = false;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i - 0.5) * S;
      const y = y0 + (j - 0.5) * S;
      const s = szumTerenu(x, y, KSZTALT_TERENU.wariantSkala, ziarno + 13);
      const a = Math.min(1, Math.max(0, s * KSZTALT_TERENU.wariantOstrosc + 0.5));
      const o = (j * nx + i) * 4;
      px[o] = px[o + 1] = px[o + 2] = 255;
      px[o + 3] = Math.round(a * 255);
      if (a > 0) jest = true;
    }
  }
  if (!jest) return null;
  const maska = document.createElement("canvas");
  maska.width = nx;
  maska.height = ny;
  maska.getContext("2d").putImageData(obraz, 0, 0);
  const plotno = document.createElement("canvas");
  plotno.width = szer;
  plotno.height = wys;
  const c = plotno.getContext("2d");
  c.scale(szer / W, wys / H);
  c.translate(-x0, -y0);
  c.imageSmoothingEnabled = true;
  c.drawImage(maska, x0 - S, y0 - S, nx * S, ny * S);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = wzorWariantu(c, id);
  c.fillRect(x0, y0, W, H);
  return plotno;
}

function zbudujBufor(mapa) {
  const R = CONFIG.rozdzielczoscTerenu; // pikseli bufora na jednostkę pola
  const kawalki = [];
  for (let py = 0; py < mapa.swiat.wysokoscPol; py++) {
    for (let px = 0; px < mapa.swiat.szerokoscPol; px++) {
      const x0 = px * SZEROKOSC_POLA;
      const y0 = py * WYSOKOSC_POLA;
      const plotno = document.createElement("canvas");
      plotno.width = Math.round(SZEROKOSC_POLA * R);
      plotno.height = Math.round(WYSOKOSC_POLA * R);
      const c = plotno.getContext("2d");
      c.scale(R, R);
      c.translate(-x0, -y0);
      // Najpierw zwykłe tło (pod polami bez materiału), żeby w grze nie rysować go drugi raz
      rysujPodkladTla(c, x0, y0);
      rysujTerenMiekki(c, mapa, x0, y0, SZEROKOSC_POLA, WYSOKOSC_POLA, R);
      kawalki.push({ x: x0, y: y0, plotno });
    }
  }
  return kawalki;
}

// Gotowy bufor terenu tej mapy albo null (mapa bez materiałów albo tekstury jeszcze się wczytują)
function buforTerenu() {
  const mapa = stan.mapa;
  if (!mapa || !mapa.teren) return null;
  if (_buforMapa !== mapa) {
    if (!mapaMaTeren(mapa)) return null;
    // Bufor budujemy dopiero, gdy tekstury i tło są wczytane (inaczej zostałby pusty)
    if (!OBRAZY[TLO] || Object.values(MATERIALY).some((m) => !OBRAZY[m.plik])) return null;
    _bufor = zbudujBufor(mapa);
    _buforMapa = mapa;
  }
  return _bufor;
}

// Rysuje teren razem z tłem pod nim (we współrzędnych świata): kopiuje gotowe kawałki bufora
function rysujTeren(ctx) {
  const bufor = buforTerenu();
  if (!bufor) return;
  for (const k of bufor) {
    ctx.drawImage(k.plotno, k.x, k.y, SZEROKOSC_POLA, WYSOKOSC_POLA);
  }
}

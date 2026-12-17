// Rysowanie terenu mapy: siatka pól (stan.mapa.teren), każde pole ma materiał z dane/teren.js.
// Brzegi materiałów są miękkie i nieregularne (rysujTerenMiekki). Tekstura to "wzór" (pattern):
// obrazek powtarzany w nieskończoność, przyklejony do współrzędnych świata.

// Wzór (pattern) materiału (albo kolor) lub null, gdy tekstura jeszcze się nie wczytała
function wzorMaterialu(ctx, id) {
  const m = MATERIALY[id];
  if (m && !m.plik && m.kolor) return m.kolor; // materiał bez tekstury (na razie kamień): jednolity kolor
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

// Bufor terenu: teren rysujemy RAZ do osobnych płócien (kawałki CONFIG.kawalekMapy, kawalki.js),
// a potem tylko je kopiujemy (jak obrazek tła). Rysowanie tekstur co klatkę było dla telefonu
// za wolne. Kawałki powstają tylko blisko kamery, dalekie wyrzucamy z pamięci (krok 3d).
let _bufor = null; // pamięć kawałków (kawalki.js)
let _buforMapa = null;
let _buforIlosc = null; // ilość dekoracji podłoża (jakość grafiki), dla której zbudowano bufor

// Czy mapa ma jakikolwiek materiał (bez materiałów nie budujemy bufora, rysuje się samo tło)
function mapaMaTeren(mapa) {
  const t = mapa.teren;
  if (!t) return false;
  if (MATERIALY[t.domyslny] && t.wiersze.length * t.rozmiarPola < mapa.swiat.wysokosc) return true;
  return t.wiersze.some((linia) => [...linia].some((z) => _materialPoZnaku[z]));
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
  const ostatni = dl - 1;
  for (let l = 0; l < ile; l++) {
    const p = l * krokWiersza;
    let suma = r * z[p];
    for (let i = 0; i <= r; i++) suma += z[p + Math.min(i, ostatni) * krok];
    for (let i = 0; i < dl; i++) {
      cel[p + i * krok] = suma * d;
      const wej = i + r + 1;
      const wyj = i - r;
      suma += z[p + (wej < dl ? wej : ostatni) * krok] - z[p + (wyj > 0 ? wyj : 0) * krok];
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

// Maska kratek ze znakiem "znak" (albo jednym ze znaków, gdy znak ma ich kilka) na siatce próbek (nx x ny, co S jednostek od ax, ay): płynne
// przejście między środkami kratek (bez schodków), 1 = kratka ze znakiem. Kratki poza światem jak
// najbliższa kratka na brzegu (lód przy brzegu mapy nie blednie). Wspólne dla terenu i ścian.
function maskaKratek(wiersze, znak, ax, ay, nx, ny, S, r, kolumn, wierszy) {
  const kl = new Int32Array(nx);
  const kp = new Int32Array(nx);
  const tx = new Float32Array(nx);
  for (let i = 0; i < nx; i++) {
    const f = (ax + (i + 0.5) * S) / r - 0.5;
    const c = Math.floor(f);
    tx[i] = f - c;
    kl[i] = Math.min(kolumn - 1, Math.max(0, c));
    kp[i] = Math.min(kolumn - 1, Math.max(0, c + 1));
  }
  const maska = new Float32Array(nx * ny);
  // Kilka znaków: wiersz zamieniony na jeden znak "\u0001" tam, gdzie jest któryś z nich (raz na wiersz)
  if (znak.length > 1) {
    const wzor = new RegExp("[" + znak.replace(/[\]\\^-]/g, "\\$&") + "]", "g");
    const pamiec = new Map();
    const zamien = (linia) => {
      if (!linia) return linia;
      if (!pamiec.has(linia)) pamiec.set(linia, linia.replace(wzor, "\u0001"));
      return pamiec.get(linia);
    };
    return maskaKratek(wiersze.map(zamien), "\u0001", ax, ay, nx, ny, S, r, kolumn, wierszy);
  }
  const jest = (linia, k) => (linia && linia[k] === znak ? 1 : 0);
  const ma = (linia) => linia && linia.includes(znak);
  for (let j = 0; j < ny; j++) {
    const f = (ay + (j + 0.5) * S) / r - 0.5;
    const c = Math.floor(f);
    const ty = f - c;
    const lg = wiersze[Math.min(wierszy - 1, Math.max(0, c))];
    const ld = wiersze[Math.min(wierszy - 1, Math.max(0, c + 1))];
    const mg = ma(lg);
    const md = ma(ld);
    if (!mg && !md) continue;
    for (let i = 0; i < nx; i++) {
      const g = mg ? jest(lg, kl[i]) + (jest(lg, kp[i]) - jest(lg, kl[i])) * tx[i] : 0;
      const d = md ? jest(ld, kl[i]) + (jest(ld, kp[i]) - jest(ld, kl[i])) * tx[i] : 0;
      maska[j * nx + i] = g + (d - g) * ty;
    }
  }
  return maska;
}

// Ile jednostek poza zmienionymi kratkami może się zmienić wygląd (do przerysowania w edytorze)
function zasiegMiekkichBrzegow() {
  return Math.max(PODLOZA.sciezka.margines, ...Object.values(MATERIALY).map((m) => 3 * m.ksztalt.rozmycie)) + 4;
}

// Rysuje materiały terenu z miękkimi brzegami w prostokącie świata (x0, y0, W, H) na płótnie c
// (c rysuje we współrzędnych świata, R = pikseli na jednostkę). Kawałki liczone osobno łączą się
// bez szwów, bo maska i szum biorą też kratki spoza prostokąta.
// tylko: id jednego materiału (budowa kawałka po kawałku w kolejnych klatkach) albo brak = wszystkie
// Znaki kratek, w których materiał leży: jego własny i materiałów, pod które sięga (podSpodem,
// np. trawa pod błotem, żeby między nimi nie prześwitywał śnieg)
function znakiMaterialu(m) {
  return m.znak + (m.podSpodem || []).map((id) => MATERIALY[id].znak).join("");
}

function rysujTerenMiekki(c, mapa, x0, y0, W, H, R, tylko = null) {
  for (const _ of rysujTerenMiekkiCzesci(c, mapa, x0, y0, W, H, R, tylko)); // wszystkie części od razu (edytor)
}

// To samo w częściach: generator (funkcja z yield), który zatrzymuje się po każdej cięższej części
// pracy. Kawałki gry (kawalki.js) robią każdą część w osobnej klatce, więc gra się nie zacina.
function* rysujTerenMiekkiCzesci(c, mapa, x0, y0, W, H, R, tylko = null) {
  const teren = mapa.teren;
  const r = teren.rozmiarPola;
  const S = KSZTALT_TERENU.krok;
  const kolumn = Math.ceil((mapa.swiat.szerokosc) / r);
  const wierszy = Math.ceil((mapa.swiat.wysokosc) / r);
  const ziarno = teren.ziarno || 0;
  const doPiksela = (x, x0p) => x0p + Math.floor((x - x0p) * R) / R; // na całe piksele płótna c
  // Jeden materiał (krok budowy kawałka albo część całości w edytorze)
  const rysujMaterial = function* (id, m) {
    const k = m.ksztalt;
    const znaki = znakiMaterialu(m);
    // Margines na rozmycie (ścieżka zimowa: także na kołnierz i cień, podloza.js)
    const M = Math.ceil(Math.max(3 * k.rozmycie + 2, m.zimowa ? PODLOZA.sciezka.margines : 0) / S) * S;
    // Kratki z tym materiałem w pobliżu prostokąta: liczymy tylko wokół nich (krok T5)
    const k0 = Math.max(0, Math.floor((x0 - M) / r));
    const k1 = Math.min(kolumn - 1, Math.floor((x0 + W + M) / r));
    const w0 = Math.max(0, Math.floor((y0 - M) / r));
    const w1 = Math.min(wierszy - 1, Math.floor((y0 + H + M) / r));
    let bk0 = Infinity, bk1 = -1, bw0 = Infinity, bw1 = -1;
    for (let w = w0; w <= w1; w++) {
      const linia = teren.wiersze[w];
      if (!linia) continue;
      for (const z of znaki) {
        let i = linia.indexOf(z, k0);
        if (i < 0 || i > k1) continue;
        bw0 = Math.min(bw0, w);
        bw1 = w;
        bk0 = Math.min(bk0, i);
        i = linia.lastIndexOf(z, k1);
        bk1 = Math.max(bk1, i);
      }
    }
    if (bw1 < 0) return;
    // Obszar w świecie (kratki przy brzegu świata ciągną się dalej, bo poza światem = kratka brzegowa)
    const ox0 = bk0 === 0 ? -Infinity : bk0 * r;
    const ox1 = bk1 === kolumn - 1 ? Infinity : (bk1 + 1) * r;
    const oy0 = bw0 === 0 ? -Infinity : bw0 * r;
    const oy1 = bw1 === wierszy - 1 ? Infinity : (bw1 + 1) * r;
    // Prostokąt warstwy (to, co rysujemy) i siatka obliczeń (warstwa + margines)
    const lx0 = doPiksela(Math.max(x0, ox0 - M), x0);
    const ly0 = doPiksela(Math.max(y0, oy0 - M), y0);
    const lx1 = Math.min(x0 + W, ox1 + M);
    const ly1 = Math.min(y0 + H, oy1 + M);
    if (lx1 <= lx0 || ly1 <= ly0) return;
    const lW = Math.min(x0 + W - lx0, Math.ceil((lx1 - lx0) * R) / R);
    const lH = Math.min(y0 + H - ly0, Math.ceil((ly1 - ly0) * R) / R);
    const ax = lx0 - M;
    const ay = ly0 - M;
    const nx = Math.ceil((lW + 2 * M) / S);
    const ny = Math.ceil((lH + 2 * M) / S);
    const maska = maskaKratek(teren.wiersze, znaki, ax, ay, nx, ny, S, r, kolumn, wierszy);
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
          const szum = szumTerenu(x, y, KSZTALT_TERENU.szumDuzy, ziarno) + KSZTALT_TERENU.szumMalyUdzial * szumTerenu(x, y, KSZTALT_TERENU.szumMaly, ziarno + 7);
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
    if (m.zimowa) {
      yield; // kształt policzony, dalej podłoże zimowe w częściach
      yield* rysujSciezkeZimowa(c, mapa, m, alfa, siatka, lx0, ly0, lW, lH, R, ziarno); // podloza.js
      return;
    }
    if (m.detale && m.detale.cienPod) {
      c.save();
      c.beginPath();
      c.rect(x0, y0, W, H); // cień nie wychodzi poza prostokąt (sąsiedni kawałek rysuje swój)
      c.clip();
      rysujCienPod(c, alfa, siatka, m.detale.cienPod);
      c.restore();
    }
    const maskaPlotno = document.createElement("canvas");
    maskaPlotno.width = nx;
    maskaPlotno.height = ny;
    maskaPlotno.getContext("2d").putImageData(obraz, 0, 0);
    // Warstwa: maska powiększona (wygładzona), potem tekstura tylko tam, gdzie maska
    const warstwa = document.createElement("canvas");
    warstwa.width = Math.max(1, Math.round(lW * R));
    warstwa.height = Math.max(1, Math.round(lH * R));
    const lc = warstwa.getContext("2d");
    lc.scale(warstwa.width / lW, warstwa.height / lH);
    lc.translate(-lx0, -ly0);
    lc.imageSmoothingEnabled = true;
    lc.drawImage(maskaPlotno, ax, ay, nx * S, ny * S);
    lc.globalCompositeOperation = "source-in";
    lc.fillStyle = wzorMaterialu(lc, id) || "rgba(0,0,0,0)";
    lc.fillRect(lx0, ly0, lW, lH);
    // Drugi wariant tekstury w dużych plamach (tylko tam, gdzie już jest materiał: source-atop)
    const wariant = warstwaWariantu(id, lx0, ly0, lW, lH, warstwa.width, warstwa.height, ziarno);
    lc.globalCompositeOperation = "source-atop";
    if (wariant) lc.drawImage(wariant, lx0, ly0, lW, lH);
    if (m.detale) {
      rysujBrzegLodu(lc, alfa, siatka, m.detale); // detale tylko na materiale (source-atop)
      if (m.detale.polysk) rysujPolyski(lc, alfa, siatka, m.detale.polysk, lx0, ly0, lW, lH, ziarno);
    }
    c.drawImage(warstwa, lx0, ly0, lW, lH);
  };
  for (const [id, m] of Object.entries(MATERIALY)) {
    if (tylko && id !== tylko) continue;
    yield* rysujMaterial(id, m);
    // Zaśnieżenie trawy i błota (podloza.js, krok D6): zaraz po ostatnim z tych gruntów
    // (kawałki gry robią je osobnym krokiem, zbudujKawalekTerenu)
    if (!tylko && id === OSTATNI_ZASNIEZALNY) yield* rysujZasniezenie(c, mapa, x0, y0, W, H, R);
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

// Jeden kawałek bufora (prostokąt świata x0, y0, W, H): płótno i kroki rysowania (kawalki.js
// robi je w kolejnych klatkach): zwykłe tło, potem po jednym materiale
function zbudujKawalekTerenu(mapa, x0, y0, W, H) {
  const R = CONFIG.rozdzielczoscTerenu; // pikseli bufora na jednostkę pola
  const plotno = document.createElement("canvas");
  plotno.width = Math.round(W * R);
  plotno.height = Math.round(H * R);
  const c = plotno.getContext("2d");
  c.scale(R, R);
  c.translate(-x0, -y0);
  // Najpierw śnieg (pod polami bez materiału, podloza.js), żeby w grze nie rysować go drugi raz
  const kroki = [() => rysujSnieg(c, x0, y0, W, H)];
  for (const id of Object.keys(MATERIALY)) {
    kroki.push(() => rysujTerenMiekkiCzesci(c, mapa, x0, y0, W, H, R, id)); // generator: części w kolejnych klatkach
    if (id === OSTATNI_ZASNIEZALNY) kroki.push(() => rysujZasniezenie(c, mapa, x0, y0, W, H, R)); // osobny krok: krótsze klatki
  }
  // Dekoracje podłoża (podlozaDekoracje.js): płaskie wypalone w kawałku, stojące do rysowania z zawodnikami
  const stojace = [];
  kroki.push(() => {
    const d = dekoracjePodloza(mapa, x0, y0, W, H);
    for (const e of d.plaskie) rysujDekoracjePodloza(c, e);
    stojace.push(...d.stojace);
  });
  return { plotno, kroki, stojace };
}

// Gotowy bufor terenu tej mapy albo null (mapa bez materiałów albo tekstury jeszcze się wczytują)
function buforTerenu() {
  const mapa = stan.mapa;
  if (!mapa || !mapa.teren) return null;
  if (_buforMapa !== mapa || _buforIlosc !== iloscDekoracjiPodloza()) {
    if (!mapaMaTeren(mapa)) return null;
    // Bufor budujemy dopiero, gdy tekstury i śnieg są wczytane (inaczej zostałby pusty)
    if (!podlozaGotowe() || Object.values(MATERIALY).some((m) => m.plik && !OBRAZY[m.plik])) return null;
    if (!plikiDekoracjiPodloza().every((p) => OBRAZY[p])) return null;
    zwolnijKawalki(_bufor); // kawalki.js: płótna poprzedniej mapy
    pomiarKawalkow.max = 0; // licznik ?fps=1 liczy od nowa dla tej mapy
    // Mapa wypieczona (wypiekanie.js): kawałki z obrazków zamiast rysowania
    const wypiek = typeof wypiekMapy === "function" ? wypiekMapy(mapa) : null;
    if (typeof zwolnijObrazyWypieku === "function") zwolnijObrazyWypieku();
    _bufor = nowaPamiecKawalkow(
      mapa,
      (x0, y0, W, H) => {
        const b = zbudujKawalekTerenu(mapa, x0, y0, W, H);
        return wypiek ? kawalekTerenuZWypieku(wypiek, mapa, x0, y0, W, H, b) : b;
      },
      CONFIG.kawalekMapy
    );
    if (wypiek) _bufor.zapowiedz = (lista) => zapowiedzKawalkiTerenu(wypiek, lista);
    _buforMapa = mapa;
    _buforIlosc = iloscDekoracjiPodloza();
  }
  return _bufor;
}

// Stojące dekoracje podłoża (kępy, kamyki, zaspy) z gotowych kawałków terenu: draw.js rysuje je razem
// z zawodnikami, według y. Kawałki są tylko blisko kamery, więc lista jest krótka.
function stojaceDekoracjePodloza() {
  if (!_bufor || _buforMapa !== stan.mapa) return [];
  const wynik = [];
  for (const k of _bufor.kawalki.values()) if (k && k.stojace) wynik.push(...k.stojace);
  return wynik;
}

// Rysuje teren razem z tłem pod nim (we współrzędnych świata) w prostokącie o: kopiuje gotowe kawałki
// bufora. Przycięte do świata (poza nim nic nie rysujemy).
function rysujTeren(ctx, o) {
  const bufor = buforTerenu();
  if (!bufor) return;
  const sw = bufor.mapa.swiat;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, sw.szerokosc, sw.wysokosc);
  ctx.clip();
  // Tylko gotowe kawałki; w miejscu brakujących szybki śnieg (kawałek dorysuje się, gdy będzie gotowy,
  // warstwaTla.js). Budowa nie dzieje się tutaj, żeby rysowanie tła nie zatrzymywało gry.
  const { kw, kh } = rozmiarKawalka(bufor);
  const { k0, k1, w0, w1 } = zakresKawalkow(bufor, o);
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      const klucz = k + "," + w;
      if (bufor.kawalki.has(klucz)) {
        const c = bufor.kawalki.get(klucz);
        if (c) ctx.drawImage(c.plotno, c.x, c.y, c.w, c.h);
      } else {
        ctx.fillStyle = wzorSniegu(ctx) || CONFIG.kolorSniegu;
        ctx.fillRect(k * kw, w * kh, kw, kh);
      }
    }
  }
  ctx.restore();
}

// Podłoża zimowe (krok D, docs/ground-renderer.md): śnieg z paczki (D1) i ścieżki zimowe, czyli
// asfalt (D3) i kamień (D4) z kołnierzem śnieżnym. Śnieg = 3 bezszwowe kafle (dane/podloza.js)
// zmieszane w dużych plamach szumu i jasnoniebieskie plamy na wierzchu. Szum liczymy ze
// współrzędnych świata (szumTerenu z teren.js), więc kawałki terenu, warstwa tła i edytor
// rysują to samo w tym samym miejscu, bez szwów.

// Ścieżki kafli śniegu (do wczytania razem z innymi grafikami)
function plikiSniegu() {
  return PODLOZA.kafle.snieg.map((k) => k.plik);
}

// Wszystkie grafiki podłoży potrzebne do rysowania terenu (śnieg, asfalt, szron, trawa, błoto, kamienie)
function plikiPodlozy() {
  const k = PODLOZA.kafle;
  return [...k.snieg, ...k.asfalt, ...k.szron, ...k.trawa, ...k.bloto, ...PODLOZA.kamienie.flat()].map((p) => p.plik);
}

// Czy wszystkie kafle śniegu są wczytane
function sniegGotowy() {
  return plikiSniegu().every((p) => OBRAZY[p]);
}

// Czy wszystkie grafiki podłoży są wczytane (wtedy można budować teren)
function podlozaGotowe() {
  return plikiPodlozy().every((p) => OBRAZY[p]);
}

// Wzór (pattern: obrazek powtarzany bez końca) kafla, przyklejony do współrzędnych świata,
// przesunięty o (dx, dy) jednostek; null, gdy obrazek się nie wczytał
function wzorKafla(ctx, kafel, dx = 0, dy = 0) {
  const obraz = OBRAZY[kafel.plik];
  if (!obraz) return null;
  const wzor = ctx.createPattern(obraz, "repeat");
  wzor.setTransform(new DOMMatrix().translate(dx, dy).scale(kafel.szer / obraz.width));
  return wzor;
}

function wzorKaflaSniegu(ctx, i) {
  const [dx, dy] = PODLOZA.snieg.przesuniecia[i] || [0, 0];
  return wzorKafla(ctx, PODLOZA.kafle.snieg[i], dx, dy);
}

// Szybki śnieg: sam pierwszy kafel (w edytorze w trakcie malowania); null, gdy się nie wczytał
function wzorSniegu(ctx) {
  return wzorKaflaSniegu(ctx, 0);
}

// Szum o rozkładzie zbliżonym do paczki (średnia 0, odchylenie ok. 1); skala w jednostkach
function _szumPodloza(x, y, skala, ziarno) {
  return szumTerenu(x, y, skala, ziarno) / 0.43;
}

// Maska na siatce co S jednostek (kratki zawsze w tych samych miejscach świata), jako małe płótno.
// wartosc(x, y) daje przezroczystość 0..1 w punkcie świata, kolor [r, g, b].
// Zwraca { plotno, x, y, w, h } (prostokąt świata, który płótno pokrywa) albo null, gdy maska pusta.
function _maskaPodloza(x0, y0, W, H, S, wartosc, kolor) {
  const i0 = Math.floor(x0 / S) - 1;
  const j0 = Math.floor(y0 / S) - 1;
  const nx = Math.ceil((x0 + W) / S) + 2 - i0;
  const ny = Math.ceil((y0 + H) / S) + 2 - j0;
  const obraz = new ImageData(nx, ny);
  const px = obraz.data;
  let jest = false;
  for (let j = 0; j < ny; j++) {
    const y = (j0 + j + 0.5) * S;
    for (let i = 0; i < nx; i++) {
      const a = wartosc((i0 + i + 0.5) * S, y);
      if (a <= 0) continue;
      const o = (j * nx + i) * 4;
      px[o] = kolor[0];
      px[o + 1] = kolor[1];
      px[o + 2] = kolor[2];
      px[o + 3] = Math.round(Math.min(1, a) * 255);
      jest = true;
    }
  }
  if (!jest) return null;
  const plotno = document.createElement("canvas");
  plotno.width = nx;
  plotno.height = ny;
  plotno.getContext("2d").putImageData(obraz, 0, 0);
  return { plotno, x: i0 * S, y: j0 * S, w: nx * S, h: ny * S };
}

// Płótno pomocnicze na jeden blok (używane wiele razy, żeby nie tworzyć nowych)
let _blokSniegu = null;
const BLOK_SNIEGU = 512; // pikseli: duże obszary (warstwa tła, edytor) robimy blokami tej wielkości

// Splat: pierwszy kafel to baza, kolejne nakładane w plamach szumu (p.skalaPlam, p.prog, p.szerokosc),
// żeby nie było widać powtórzeń. c rysuje we współrzędnych świata (bez obrotu).
function rysujSplat(c, kafle, p, x0, y0, W, H, ziarno) {
  const [dx, dy] = p.przesuniecia[0] || [0, 0];
  c.fillStyle = wzorKafla(c, kafle[0], dx, dy);
  c.fillRect(x0, y0, W, H);
  const t = c.getTransform(); // świat -> piksele płótna (a = pikseli na jednostkę)
  for (let i = 1; i < kafle.length; i++) {
    const maska = _maskaPodloza(x0, y0, W, H, PODLOZA.snieg.krokMaski, (x, y) => (_szumPodloza(x, y, p.skalaPlam, ziarno + i) - p.prog) / p.szerokosc, [255, 255, 255]);
    const [ex, ey] = p.przesuniecia[i] || [0, 0];
    if (maska) _nalozWzorPrzezMaske(c, t, x0, y0, W, H, maska, (b) => wzorKafla(b, kafle[i], ex, ey));
  }
}

// Rysuje śnieg w prostokącie świata (x0, y0, W, H) na płótnie c, które rysuje we współrzędnych
// świata (bez obrotu). Nic nie robi, gdy kafle się nie wczytały.
function rysujSnieg(c, x0, y0, W, H, ziarno = 0) {
  if (!sniegGotowy() || W <= 0 || H <= 0) return;
  const p = PODLOZA.snieg;
  rysujSplat(c, PODLOZA.kafle.snieg, p, x0, y0, W, H, ziarno + 50);
  // Jasnoniebieskie plamy (od razu kolorem, bez bloków)
  const niebieskie = _maskaPodloza(x0, y0, W, H, p.krokMaski, (x, y) => (p.udzialNiebieskich * _szumPodloza(x, y, p.skalaNiebieskich, ziarno + 31) - p.progNiebieskich) * p.silaNiebieskich, p.kolorNiebieskich);
  if (niebieskie) {
    c.save();
    c.beginPath();
    c.rect(x0, y0, W, H);
    c.clip();
    c.imageSmoothingEnabled = true;
    c.drawImage(niebieskie.plotno, niebieskie.x, niebieskie.y, niebieskie.w, niebieskie.h);
    c.restore();
  }
}

// Wzór (z funkcji wzor(ctx)) przez maskę, blokami w pikselach płótna c (t = przekształcenie świat -> piksele).
// Brzegi bloków leżą na całych pikselach, więc bloki łączą się bez szwów.
function _nalozWzorPrzezMaske(c, t, x0, y0, W, H, maska, wzor) {
  const a = t.a;
  const px0 = Math.floor(a * x0 + t.e), py0 = Math.floor(t.d * y0 + t.f);
  const px1 = Math.ceil(a * (x0 + W) + t.e), py1 = Math.ceil(t.d * (y0 + H) + t.f);
  if (!_blokSniegu) {
    _blokSniegu = document.createElement("canvas");
    _blokSniegu.width = _blokSniegu.height = BLOK_SNIEGU;
  }
  const b = _blokSniegu.getContext("2d");
  for (let by = py0; by < py1; by += BLOK_SNIEGU) {
    for (let bx = px0; bx < px1; bx += BLOK_SNIEGU) {
      const bw = Math.min(BLOK_SNIEGU, px1 - bx), bh = Math.min(BLOK_SNIEGU, py1 - by);
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = "source-over";
      b.clearRect(0, 0, bw, bh);
      // Blok rysuje we współrzędnych świata, przesunięty o swój lewy górny piksel
      b.setTransform(a, 0, 0, t.d, t.e - bx, t.f - by);
      b.imageSmoothingEnabled = true;
      b.drawImage(maska.plotno, maska.x, maska.y, maska.w, maska.h);
      b.globalCompositeOperation = "source-in";
      b.fillStyle = wzor(b);
      b.fillRect(maska.x, maska.y, maska.w, maska.h);
      // Na płótno c w pikselach (bez przekształcenia świata)
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(_blokSniegu, 0, 0, bw, bh, bx, by, bw, bh);
      c.restore();
    }
  }
}

// --- Ścieżki zimowe: asfalt i kamień (kroki D3, D4) ---

// Odległość każdej próbki z jest=1 do najbliższej próbki z jest=0 (w próbkach), dokładna
// odległość euklidesowa (EDT, metoda Felzenszwalba: najpierw wiersze, potem kolumny)
function _odleglosci(jest, nx, ny) {
  const DUZO = 1e20;
  const n = Math.max(nx, ny);
  const f = new Float64Array(n), d = new Float64Array(n), z = new Float64Array(n + 1);
  const v = new Int32Array(n);
  const wynik = new Float64Array(nx * ny);
  const jeden = (dl) => {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < dl; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < dl; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) f[i] = jest[j * nx + i] ? DUZO : 0;
    jeden(nx);
    for (let i = 0; i < nx; i++) wynik[j * nx + i] = d[i];
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) f[j] = wynik[j * nx + i];
    jeden(ny);
    for (let j = 0; j < ny; j++) wynik[j * nx + i] = Math.sqrt(d[j]);
  }
  return wynik;
}

// Tablica przesunięta o (dx, dy) próbek: wynik[j][i] = a[j − dy][i − dx] (poza tablicą: brzeg)
function _przesun(a, nx, ny, dx, dy) {
  const w = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const jj = Math.min(ny - 1, Math.max(0, j - dy));
    for (let i = 0; i < nx; i++) w[j * nx + i] = a[jj * nx + Math.min(nx - 1, Math.max(0, i - dx))];
  }
  return w;
}

// Nowe płótno z warstwą w prostokącie świata (x, y, w, h) przy R pikselach na jednostkę
function _warstwaSwiata(x, y, w, h, R) {
  const p = document.createElement("canvas");
  p.width = Math.max(1, Math.round(w * R));
  p.height = Math.max(1, Math.round(h * R));
  const c = p.getContext("2d");
  c.scale(p.width / w, p.height / h);
  c.translate(-x, -y);
  c.imageSmoothingEnabled = true;
  return { plotno: p, c };
}

// Prosty generator liczb z ziarnem (mulberry32): ten sam układ kamieni przy każdym starcie
function _generator(ziarno) {
  let a = ziarno >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Układ kamieni w kaflu (raz, potem z pamięci): rzędy kamieni jak w wypieku paczki (bake_states).
// Każdy kamień: nr (0..16), środek (x, y), skala (do wymiarów z dane/podloza.js), obrót, odbicie.
// Kafel powtarza się w świecie; kamień przy brzegu kafla wystaje do sąsiedniego (rysujemy go z każdym powtórzeniem).
let _ukladKamieni = null;
function ukladKamieni() {
  if (_ukladKamieni) return _ukladKamieni;
  const k = PODLOZA.kamien;
  const P = PODLOZA.sciezka.pxPaczki;
  const los = _generator(3);
  const lista = [];
  for (let y = 0; y < k.kafel; y += k.rzad) {
    const rzad = [];
    let suma = 0;
    while (suma < k.kafel - 30) {
      const nr = Math.floor(los() * PODLOZA.kamienie.length);
      const czysty = PODLOZA.kamienie[nr][0];
      const h = k.rzad * (k.wysokosc[0] + los() * (k.wysokosc[1] - k.wysokosc[0]));
      let sk = h / (czysty.wys / P); // skala: px paczki kamienia -> px w kaflu
      if ((czysty.szer / P) * sk > k.maxSzer) sk = k.maxSzer / (czysty.szer / P);
      const szer = (czysty.szer / P) * sk * 0.95;
      rzad.push({ nr, sk, szer });
      suma += szer;
    }
    const kk = k.kafel / suma; // rozciągnięcie rzędu do szerokości kafla
    let x = -rzad[0].szer * 0.5 * (rzad.length % 2);
    for (const r of rzad) {
      const w = r.szer * kk;
      const drganie = (los() * 2 - 1) * k.drganie;
      const obrot = (los() * 2 - 1) * k.obrot;
      const odbicie = los() < 0.5;
      los(); // odcień (paczka: 0,96..1,04) pomijamy, żeby nie zmieniać kolorów
      lista.push({ nr: r.nr, x: (x + w / 2) * P, y: (y + k.rzad / 2 + drganie) * P, skala: r.sk * kk, obrot, odbicie });
      x += w;
    }
  }
  _ukladKamieni = { lista, kafel: k.kafel * P };
  return _ukladKamieni;
}

// Stan kamienia (0 czysty, 1 czapka, 2 pół, 3 śnieg, 4 lód, 5 pęknięty) ze świata: strefy lodu i śniegu
// z szumu, a w strefie los z hasha (ten sam kamień w tym samym miejscu ma zawsze ten sam stan)
function stanKamienia(x, y, nr, i, j, ziarno) {
  const k = PODLOZA.kamien;
  const lod = Math.min(1, Math.max(0, (_szumPodloza(x, y, k.skalaLodu, ziarno + 81) - k.progLodu) / k.szerLodu));
  const snieg = Math.min(1, Math.max(0, (_szumPodloza(x, y, k.skalaSniegu, ziarno + 82) - k.progSniegu) / k.szerSniegu));
  const q = (_losTerenu(nr * 7919 + i, j * 104729 + nr, ziarno + 91) + 1) / 2;
  if (lod > 0.55) return q < 0.6 ? 4 : 5;
  if (snieg > 0.5) return q < 0.35 ? 1 : q < 0.7 ? 2 : 3;
  return q < 0.25 ? 1 : q < 0.32 ? 2 : 0;
}

// Powierzchnia kamienia w prostokącie świata (x0, y0, W, H): fuga (pod lodem jaśniejsza) i kamienie
function rysujKamienie(c, x0, y0, W, H, ziarno, lodFugi) {
  const k = PODLOZA.kamien;
  c.fillStyle = `rgb(${k.fuga.join(",")})`;
  c.fillRect(x0, y0, W, H);
  if (lodFugi) c.drawImage(lodFugi.plotno, lodFugi.x, lodFugi.y, lodFugi.w, lodFugi.h);
  const { lista, kafel: T } = ukladKamieni();
  const zapas = 60; // jednostek: kamień wystaje najwyżej tyle poza swój środek
  const i0 = Math.floor((x0 - zapas) / T), i1 = Math.floor((x0 + W + zapas) / T);
  const j0 = Math.floor((y0 - zapas) / T), j1 = Math.floor((y0 + H + zapas) / T);
  lista.forEach((s, nr) => {
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = i * T + s.x, y = j * T + s.y;
        if (x < x0 - zapas || x > x0 + W + zapas || y < y0 - zapas || y > y0 + H + zapas) continue;
        const stan = PODLOZA.kamienie[s.nr][stanKamienia(x, y, nr, i, j, ziarno)];
        const obraz = OBRAZY[stan.plik];
        if (!obraz) continue;
        const w = stan.szer * s.skala, h = stan.wys * s.skala;
        c.save();
        c.translate(x, y);
        c.rotate(s.obrot);
        if (s.odbicie) c.scale(-1, 1);
        c.drawImage(obraz, -w / 2, -h / 2, w, h);
        c.restore();
      }
    }
  });
}

// Podłoże zimowe (asfalt, kamień, trawa, błoto) w prostokącie warstwy (lx0, ly0, lW, lH) na płótnie c.
// alfa: miękki kształt podłoża na siatce próbek s = { ax, ay, nx, ny, S } (z rysujTerenMiekki).
// Kolejno: (błoto: kołnierz błota na trawie), powierzchnia (przyciemniona przy brzegu, asfalt ze szronem)
// przez miękki kształt, cień pod kołnierzem, kołnierz w kolorze śniegu dookoła (z niebieskawą dolną
// krawędzią), obwódka od strony podłoża. Ustawienia rodzaju: PODLOZA[m.zimowa] (dane/podloza.js).
// Generator: zatrzymuje się (yield) między cięższymi częściami pracy (kawalki.js robi je w kolejnych klatkach).
function* rysujSciezkeZimowa(c, mapa, m, alfaDokladna, s, lx0, ly0, lW, lH, R, ziarno) {
  const P = PODLOZA.sciezka.pxPaczki;
  const ps = PODLOZA.sciezka;
  const rodzaj = PODLOZA[m.zimowa];
  const brzeg = rodzaj.brzeg === true ? ps.brzeg : rodzaj.brzeg || null; // przyciemnienie przy brzegu
  // Brzeg liczymy na rzadszej siatce (co ps.krok próbek kształtu), bo na telefonie dokładna była za wolna
  const kr = ps.krok;
  const { ax, ay } = s;
  const nx = Math.ceil(s.nx / kr), ny = Math.ceil(s.ny / kr), S = s.S * kr;
  const n = nx * ny;
  const alfa = new Float32Array(n);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let suma = 0, ile = 0;
      for (let b = 0; b < kr; b++) {
        const jj = j * kr + b;
        if (jj >= s.ny) continue;
        for (let a = 0; a < kr; a++) {
          const ii = i * kr + a;
          if (ii >= s.nx) continue;
          suma += alfaDokladna[jj * s.nx + ii];
          ile++;
        }
      }
      alfa[j * nx + i] = suma / ile;
    }
  }
  const naPx = S / P; // próbka -> px paczki
  const skala = (sigmaPx) => 1.19 * sigmaPx * P; // szum paczki n(sigma px) -> skala szumTerenu w jednostkach
  // Odległość od brzegu: d w środku, dz na zewnątrz, sd = d − dz (px paczki)
  const jest = new Uint8Array(n);
  for (let i = 0; i < n; i++) jest[i] = alfa[i] > 0.5 ? 1 : 0;
  const dw = _odleglosci(jest, nx, ny);
  for (let i = 0; i < n; i++) jest[i] = 1 - jest[i];
  const dz = _odleglosci(jest, nx, ny);
  yield;
  // Sąsiedztwo gruntów z rodzaj.bezKolnierza: tam bez kołnierza
  const t = mapa.teren;
  const r = t.rozmiarPola;
  const kolumn = Math.ceil(mapa.swiat.szerokosc / r), wierszy = Math.ceil(mapa.swiat.wysokosc / r);
  let obce;
  if (rodzaj.kolnierzTylkoPrzySniegu) {
    // Błoto: kołnierz tylko tam, gdzie obok jest śnieg (poza trawą i błotem), bo trawa leży też pod błotem
    obce = maskaKratek(t.wiersze, MATERIALY.trawa.znak + MATERIALY.bloto.znak, ax, ay, nx, ny, S, r, kolumn, wierszy);
    for (let i = 0; i < n; i++) obce[i] = 1 - obce[i];
    _rozmyj(obce, nx, ny, rodzaj.kolnierzTylkoPrzySniegu / S);
    for (let i = 0; i < n; i++) obce[i] = 1 - Math.min(1, obce[i] * 3);
  } else {
    obce = maskaKratek(t.wiersze, rodzaj.bezKolnierza, ax, ay, nx, ny, S, r, kolumn, wierszy);
    _rozmyj(obce, nx, ny, ps.bezKolnierzaObokGruntu.rozmycie / S);
  }
  const asfalt = m.zimowa === "asfalt";
  const kol = ps.kolnierz;
  const ciemno = new Float32Array(n), snieg = new Float32Array(n), wewn = new Float32Array(n), sd = new Float32Array(n);
  const sz = PODLOZA.asfalt.szron, kp = PODLOZA.kamien;
  const szron = asfalt ? new Float32Array(n) : null;
  const lodFugi = m.zimowa === "kamien" ? new Float32Array(n) : null;
  // Kołnierz liczymy jako płynne pole (przejście na 3 próbki), a ostry brzeg dopiero w pikselach
  // (_kolnierzWPikselach): tak brzeg jest gładki i wyraźny, bez schodków rzadkiej siatki.
  const Wp = 3 * naPx; // szerokość przejścia pola w px paczki
  const pole = new Float32Array(n), zgoda = new Float32Array(n);
  for (let j = 0; j < ny; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      const x = ax + (i + 0.5) * S;
      const d = dw[o] * naPx;
      const sdo = d - dz[o] * naPx;
      sd[o] = sdo;
      if (brzeg) ciemno[o] = Math.max(0, 1 - d / brzeg.glebokosc) * brzeg.sila * alfa[o];
      wewn[o] = Math.min(1, Math.max(0, (sdo + 1) / 3));
      zgoda[o] = 1 - Math.min(1, obce[o] * 2); // obok gruntów z bezKolnierza bez kołnierza
      if (szron && sdo > -2) szron[o] = Math.min(1, Math.max(0, (_szumPodloza(x, y, sz.skala, ziarno + 71) - sz.prog) / sz.szerokosc)) * sz.sila * alfa[o];
      if (lodFugi) lodFugi[o] = Math.min(1, Math.max(0, (_szumPodloza(x, y, kp.skalaLodu, ziarno + 81) - kp.progLodu) / kp.szerLodu));
      if (sdo < -kol.zasieg - Wp || sdo > kol.srodek + 40 || zgoda[o] <= 0) continue; // daleko od brzegu albo obok obcego gruntu: bez kołnierza
      // Grudki: szum drobniejszy niż 2 próbki pomijamy (na rzadkiej siatce dawałby postrzępione plamki)
      let grudki = _szumPodloza(x, y, skala(24), ziarno + 21) + 0.7 * _szumPodloza(x, y, skala(10), ziarno + 22);
      if (skala(4) >= 2 * S) grudki += 0.3 * _szumPodloza(x, y, skala(4), ziarno + 23);
      const fsd = kol.srodek - sdo + kol.stromosc * kol.grudki * grudki; // f w px paczki
      pole[o] = Math.min(1, Math.max(0, fsd / Wp + 0.5), Math.max(0, (sdo + kol.zasieg) / Wp + 0.5));
      snieg[o] = Math.min(1, Math.max(0, (pole[o] - 0.5) * (Wp / naPx) + 0.5)) * zgoda[o];
    }
  }
  yield;
  // Czy gdziekolwiek jest kołnierz (błoto w środku trawy go nie ma: wtedy bez cienia i kołnierza, szybciej)
  let jestKolnierz = false;
  for (let o = 0; o < n && !jestKolnierz; o++) if (snieg[o] > 0) jestKolnierz = true;
  // Cień pod kołnierzem: kołnierz przesunięty w prawo i w dół, rozmyty, minus sam kołnierz
  const c2 = ps.cien;
  const cien = _przesun(snieg, nx, ny, Math.round((c2.dx * P) / S), Math.round((c2.dy * P) / S));
  _rozmyj(cien, nx, ny, (c2.rozmycie * P) / S);
  // Dolna krawędź zaspy: śnieg nad miejscem bez śniegu
  const pod = _przesun(snieg, nx, ny, 0, -Math.max(1, Math.round((ps.dolKrawedzi.przesuniecie * P) / S)));
  const dol = new Float32Array(n);
  for (let o = 0; o < n; o++) {
    cien[o] = Math.min(1, Math.max(0, cien[o] - snieg[o])) * c2.sila * (sd[o] > -2 ? 1 : 0);
    dol[o] = Math.min(1, Math.max(0, (snieg[o] - pod[o]) * 1.1)) * wewn[o];
  }
  const naSiatke = (plotno, cel) => cel.drawImage(plotno, ax, ay, nx * S, ny * S);
  // Śnieg dookoła (na kołnierz): kopia tego, co już jest na płótnie c pod ścieżką (śnieg z kawałka)
  const kolnierz = jestKolnierz && _warstwaSwiata(lx0, ly0, lW, lH, R);
  const tc = c.getTransform();
  if (kolnierz) kolnierz.c.drawImage(c.canvas, lx0 * tc.a + tc.e, ly0 * tc.d + tc.f, lW * tc.a, lH * tc.d, lx0, ly0, lW, lH);
  // 1. Powierzchnia
  const pow = _warstwaSwiata(lx0, ly0, lW, lH, R);
  if (asfalt) rysujSplat(pow.c, PODLOZA.kafle.asfalt, PODLOZA.asfalt, lx0, ly0, lW, lH, ziarno + 90);
  else if (m.zimowa === "trawa") rysujSplat(pow.c, PODLOZA.kafle.trawa, rodzaj, lx0, ly0, lW, lH, ziarno + 110);
  else if (m.zimowa === "bloto") rysujSplat(pow.c, PODLOZA.kafle.bloto, rodzaj, lx0, ly0, lW, lH, ziarno + 120);
  else rysujKamienie(pow.c, lx0, ly0, lW, lH, ziarno, { plotno: _plotnoZAlfy(lodFugi, nx, ny, kp.fugaLod), x: ax, y: ay, w: nx * S, h: ny * S });
  if (asfalt) {
    // Szron: dwa kafle szronu (biały z przezroczystością) tylko w strefach szumu
    const sw = _warstwaSwiata(lx0, ly0, lW, lH, R);
    sw.c.globalAlpha = sz.przezroczystosc;
    PODLOZA.kafle.szron.forEach((kafel, i) => {
      const [dx, dy] = sz.przesuniecia[i] || [0, 0];
      sw.c.fillStyle = wzorKafla(sw.c, kafel, dx, dy);
      sw.c.fillRect(lx0, ly0, lW, lH);
    });
    sw.c.globalAlpha = 1;
    sw.c.globalCompositeOperation = "destination-in";
    naSiatke(_plotnoZAlfy(szron, nx, ny, [255, 255, 255]), sw.c);
    sw.c.globalCompositeOperation = "source-in";
    sw.c.fillStyle = `rgb(${sz.kolor.join(",")})`;
    sw.c.fillRect(lx0, ly0, lW, lH);
    pow.c.drawImage(sw.plotno, lx0, ly0, lW, lH);
  }
  yield;
  // Błoto wylewa się na trawę (przed powierzchnią błota, która przykrywa jego wnętrze)
  if (rodzaj.kolnierzBlota) yield* _kolnierzBlota(c, mapa, rodzaj.kolnierzBlota, pow.plotno, alfaDokladna, s, lx0, ly0, lW, lH, R, ziarno);
  if (brzeg) naSiatke(_plotnoZAlfy(ciemno, nx, ny, brzeg.kolor), pow.c);
  pow.c.globalCompositeOperation = "destination-in";
  pow.c.drawImage(_plotnoZAlfy(alfaDokladna, s.nx, s.ny, [255, 255, 255]), ax, ay, s.nx * s.S, s.ny * s.S);
  c.drawImage(pow.plotno, lx0, ly0, lW, lH);
  if (!kolnierz) return;
  yield;
  // 2–4. Cień, kołnierz (śnieg dookoła z niebieskawą dolną krawędzią), obwódka; tylko w warstwie
  c.save();
  c.beginPath();
  c.rect(lx0, ly0, lW, lH);
  c.clip();
  c.imageSmoothingEnabled = true;
  naSiatke(_plotnoZAlfy(cien, nx, ny, rodzaj.cien), c);
  naSiatke(_plotnoZAlfy(dol, nx, ny, ps.dolKrawedzi.kolor), kolnierz.c);
  const piksele = _kolnierzWPikselach(pole, zgoda, wewn, { ax, ay, nx, ny, S }, lx0, ly0, lW, lH, kolnierz.plotno.width, kolnierz.plotno.height, Wp, ps.obwodka);
  kolnierz.c.globalCompositeOperation = "destination-in";
  kolnierz.c.drawImage(piksele.snieg, lx0, ly0, lW, lH);
  c.drawImage(kolnierz.plotno, lx0, ly0, lW, lH);
  c.drawImage(piksele.obwodka, lx0, ly0, lW, lH);
  c.restore();
}

// Kołnierz błota (krok D5): błoto wylewa się na trawę poszarpanym paskiem z ciemnym brzegiem; im dalej
// od błota, tym jaśniejsze i bardziej dziurawe. Liczony na dokładnej siatce kształtu s (co 1 jednostkę),
// ostry brzeg dopiero w pikselach (_kolnierzWPikselach). powierzchnia: płótno z błotem (warstwa lx0, ly0, lW, lH).
function* _kolnierzBlota(c, mapa, kb, powierzchnia, alfa, s, lx0, ly0, lW, lH, R, ziarno) {
  const P = PODLOZA.sciezka.pxPaczki;
  const { ax, ay, nx, ny, S } = s;
  const n = nx * ny;
  const naPx = S / P; // próbka -> px paczki
  const skala = (sigmaPx) => 1.19 * sigmaPx * P;
  const miedzy = (v) => Math.min(1, Math.max(0, v));
  // Odległość od błota (px paczki)
  const jest = new Uint8Array(n);
  for (let i = 0; i < n; i++) jest[i] = alfa[i] > 0.5 ? 0 : 1;
  const dz = _odleglosci(jest, nx, ny);
  // Kołnierz tylko na trawie (trawa leży też pod błotem, więc maska trawy i błota razem)
  const t = mapa.teren;
  const r = t.rozmiarPola;
  const grunt = maskaKratek(t.wiersze, MATERIALY.trawa.znak + MATERIALY.bloto.znak, ax, ay, nx, ny, S, r, Math.ceil(mapa.swiat.szerokosc / r), Math.ceil(mapa.swiat.wysokosc / r));
  _rozmyj(grunt, nx, ny, MATERIALY.trawa.ksztalt.rozmycie / S);
  const Wp = 3 * naPx; // szerokość przejścia pola (px paczki)
  const zasieg = kb.od + kb.do + Wp;
  const pole = new Float32Array(n), zgoda = new Float32Array(n), wewn = new Float32Array(n);
  const ziarnistosc = new Float32Array(n), odcien = new Float32Array(n);
  for (let j = 0; j < ny; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      const d = dz[o] * naPx;
      wewn[o] = 1 - alfa[o];
      zgoda[o] = miedzy((grunt[o] - 0.5) / 0.2);
      odcien[o] = miedzy(d / kb.dalekoPx) * kb.dalekoSila;
      if (d > zasieg) continue;
      if (d <= 0) {
        pole[o] = ziarnistosc[o] = 1;
        continue;
      }
      const x = ax + (i + 0.5) * S;
      const poszarpanie = miedzy(0.7 * _szumPodloza(x, y, skala(5), ziarno + 41) + 0.8 * _szumPodloza(x, y, skala(2), ziarno + 42) + 0.5);
      pole[o] = miedzy((kb.od + kb.do * Math.pow(poszarpanie, 1.3) - d) / Wp + 0.5);
      const ziarno2 = miedzy(0.9 * _szumPodloza(x, y, skala(2), ziarno + 47) + 0.5);
      ziarnistosc[o] = miedzy(1 - (Math.max(0, d - kb.pelnyDo) / kb.zanik) * (1 - ziarno2 * 0.5));
    }
  }
  yield;
  const naSiatke = (plotno, cel) => cel.drawImage(plotno, ax, ay, nx * S, ny * S);
  // Treść: błoto lekko przyciemnione, dalej od błota przybarwione na jaśniejszy brąz
  const kol = _warstwaSwiata(lx0, ly0, lW, lH, R);
  kol.c.drawImage(powierzchnia, lx0, ly0, lW, lH);
  kol.c.fillStyle = `rgba(0, 0, 0, ${kb.przyciemnienie})`;
  kol.c.fillRect(lx0, ly0, lW, lH);
  naSiatke(_plotnoZAlfy(odcien, nx, ny, kb.kolor), kol.c);
  const piksele = _kolnierzWPikselach(pole, zgoda, wewn, s, lx0, ly0, lW, lH, kol.plotno.width, kol.plotno.height, Wp, { kolor: kb.krawedz, sila: kb.silaKrawedzi }, 1.5);
  kol.c.globalCompositeOperation = "destination-in";
  kol.c.drawImage(piksele.snieg, lx0, ly0, lW, lH);
  naSiatke(_plotnoZAlfy(ziarnistosc, nx, ny, [255, 255, 255]), kol.c);
  c.save();
  c.beginPath();
  c.rect(lx0, ly0, lW, lH);
  c.clip();
  c.drawImage(piksele.obwodka, lx0, ly0, lW, lH);
  c.drawImage(kol.plotno, lx0, ly0, lW, lH);
  c.restore();
}

// Kołnierz i obwódka w pełnej rozdzielczości warstwy (szer x wys pikseli nad prostokątem świata x0, y0, W, H):
// pole kołnierza z rzadkiej siatki g (gładko, dwuliniowo), potem ostry brzeg (ok. 2 px paczki).
// Obwódka: kołnierz poszerzony o grubosc px paczki minus kołnierz, tylko tam, gdzie wewn (np. od strony ścieżki).
function _kolnierzWPikselach(pole, zgoda, wewn, g, x0, y0, W, H, szer, wys, Wp, obwodka, grubosc = 2) {
  const sn = new ImageData(szer, wys), ob = new ImageData(szer, wys);
  const ps = sn.data, po = ob.data;
  const k = Wp / 2, rr = grubosc / Wp;
  const { ax, ay, nx, ny, S } = g;
  const [cr, cg, cb] = obwodka.kolor;
  const i0 = new Int32Array(szer), i1 = new Int32Array(szer), tx = new Float32Array(szer);
  for (let px = 0; px < szer; px++) {
    const f = (x0 + ((px + 0.5) * W) / szer - ax) / S - 0.5;
    const c = Math.floor(f);
    tx[px] = f - c;
    i0[px] = Math.min(nx - 1, Math.max(0, c));
    i1[px] = Math.min(nx - 1, Math.max(0, c + 1));
  }
  const dwu = (a, r0, r1, px, ty) => {
    const g0 = a[r0 + i0[px]] + (a[r0 + i1[px]] - a[r0 + i0[px]]) * tx[px];
    const g1 = a[r1 + i0[px]] + (a[r1 + i1[px]] - a[r1 + i0[px]]) * tx[px];
    return g0 + (g1 - g0) * ty;
  };
  for (let py = 0; py < wys; py++) {
    const f = (y0 + ((py + 0.5) * H) / wys - ay) / S - 0.5;
    const c = Math.floor(f);
    const ty = f - c;
    const r0 = Math.min(ny - 1, Math.max(0, c)) * nx, r1 = Math.min(ny - 1, Math.max(0, c + 1)) * nx;
    for (let px = 0; px < szer; px++) {
      const v = dwu(pole, r0, r1, px, ty);
      if (v <= 0.5 - rr - 1 / k) continue; // daleko od kołnierza
      const z = dwu(zgoda, r0, r1, px, ty);
      const a = Math.min(1, Math.max(0, (v - 0.5) * k + 0.5)) * z;
      const dl = Math.min(1, Math.max(0, (v - 0.5 + rr) * k + 0.5)) * z;
      const o = (py * szer + px) * 4;
      ps[o] = ps[o + 1] = ps[o + 2] = 255;
      ps[o + 3] = Math.round(a * 255);
      const w = Math.max(0, dl - a) * dwu(wewn, r0, r1, px, ty) * obwodka.sila;
      if (w > 0) {
        po[o] = cr;
        po[o + 1] = cg;
        po[o + 2] = cb;
        po[o + 3] = Math.round(w * 255);
      }
    }
  }
  const naPlotno = (dane) => {
    const p = document.createElement("canvas");
    p.width = szer;
    p.height = wys;
    p.getContext("2d").putImageData(dane, 0, 0);
    return p;
  };
  return { snieg: naPlotno(sn), obwodka: naPlotno(ob) };
}

// --- Zaśnieżenie trawy i błota (krok D6) ---

// Po którym materiale rysujemy zaśnieżenie (rysujTerenMiekki): nad trawą i błotem, pod asfaltem i resztą
const OSTATNI_ZASNIEZALNY = "bloto";

// Odwrotność rozkładu normalnego (przybliżenie Acklama): taki próg p, że P(X < p) = q dla X o rozkładzie N(0, 1)
function _kwantylNormalny(q) {
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
  const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const cc = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
  const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const ogon = (r) => (((((cc[0] * r + cc[1]) * r + cc[2]) * r + cc[3]) * r + cc[4]) * r + cc[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  if (q < 0.02425) return ogon(Math.sqrt(-2 * Math.log(q)));
  if (q > 1 - 0.02425) return -ogon(Math.sqrt(-2 * Math.log(1 - q)));
  const r0 = q - 0.5, r = r0 * r0;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * r0) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Cyfra zaśnieżenia kratki (0..9) albo 0
function cyfraZasniezenia(teren, kol, wiersz) {
  const linia = (teren.snieg || [])[wiersz];
  const z = linia ? linia.charCodeAt(kol) - 48 : 0;
  return z > 0 && z <= 9 ? z : 0;
}

// Cyfry zaśnieżenia / 9 na siatce próbek (nx x ny co S jednostek od ax, ay), płynnie między środkami kratek
function _poleCyfr(teren, ax, ay, nx, ny, S, kolumn, wierszy) {
  const r = teren.rozmiarPola;
  const wynik = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const f = (ay + (j + 0.5) * S) / r - 0.5;
    const w = Math.floor(f), ty = f - w;
    const wg = Math.min(wierszy - 1, Math.max(0, w)), wd = Math.min(wierszy - 1, Math.max(0, w + 1));
    for (let i = 0; i < nx; i++) {
      const g = (ax + (i + 0.5) * S) / r - 0.5;
      const k = Math.floor(g), tx = g - k;
      const kl = Math.min(kolumn - 1, Math.max(0, k)), kp = Math.min(kolumn - 1, Math.max(0, k + 1));
      const gora = cyfraZasniezenia(teren, kl, wg) + (cyfraZasniezenia(teren, kp, wg) - cyfraZasniezenia(teren, kl, wg)) * tx;
      const dol = cyfraZasniezenia(teren, kl, wd) + (cyfraZasniezenia(teren, kp, wd) - cyfraZasniezenia(teren, kl, wd)) * tx;
      wynik[j * nx + i] = (gora + (dol - gora) * ty) / 9;
    }
  }
  return wynik;
}

// Pokrywa śnieżna w punkcie świata: dodatnia = śnieg, wartość ~ odległość od brzegu pokrywy w px paczki.
// pokrycie: część obszaru pod śniegiem (0..1, z cyfry). Wspólne dla rysowania i dekoracji (D7).
function pokrywaSniezna(x, y, pokrycie, ziarno) {
  if (pokrycie <= 0.005) return -100;
  if (pokrycie >= 0.995) return 100;
  const z = PODLOZA.zasniezenie;
  const P = PODLOZA.sciezka.pxPaczki;
  let fs = 0;
  for (let k = 0; k < z.skale.length; k++) fs += z.udzialy[k] * _szumPodloza(x, y, 1.19 * z.skale[k] * P * z.powiekszenie, ziarno + 81 + k);
  return (fs - z.odchylenie * _kwantylNormalny(1 - pokrycie)) * z.ostrosc;
}

// Zaśnieżenie (cyfry z mapa.teren.snieg) w prostokącie świata (x0, y0, W, H) na płótnie c: śnieg z paczki
// w plamach szumu nad trawą i błotem, z cieniem, niebieskawą dolną krawędzią i obwódką (jak kołnierz ścieżek)
// Generator: zatrzymuje się (yield) między cięższymi częściami pracy (kawalki.js robi je w kolejnych klatkach).
function* rysujZasniezenie(c, mapa, x0, y0, W, H, R) {
  const t = mapa.teren;
  if (!t.snieg || !t.snieg.length || !sniegGotowy()) return;
  const z = PODLOZA.zasniezenie, ps = PODLOZA.sciezka;
  const P = ps.pxPaczki;
  const r = t.rozmiarPola;
  const kolumn = Math.ceil(mapa.swiat.szerokosc / r), wierszy = Math.ceil(mapa.swiat.wysokosc / r);
  const M = z.margines, S = z.krok;
  // Czy w pobliżu jest jakakolwiek zaśnieżona kratka
  const k0 = Math.max(0, Math.floor((x0 - M) / r)), k1 = Math.min(kolumn - 1, Math.floor((x0 + W + M) / r));
  const w0 = Math.max(0, Math.floor((y0 - M) / r)), w1 = Math.min(wierszy - 1, Math.floor((y0 + H + M) / r));
  let jest = false;
  for (let w = w0; w <= w1 && !jest; w++) {
    const linia = t.snieg[w];
    if (linia && /[1-9]/.test(linia.slice(k0, k1 + 1))) jest = true;
  }
  if (!jest) return;
  const ax = Math.floor((x0 - M) / S) * S, ay = Math.floor((y0 - M) / S) * S;
  const nx = Math.ceil((x0 + W + M - ax) / S), ny = Math.ceil((y0 + H + M - ay) / S);
  const n = nx * ny;
  const cyfry = _poleCyfr(t, ax, ay, nx, ny, S, kolumn, wierszy);
  _rozmyj(cyfry, nx, ny, z.rozmycie / S);
  const grunt = maskaKratek(t.wiersze, MATERIALY.trawa.znak + MATERIALY.bloto.znak, ax, ay, nx, ny, S, r, kolumn, wierszy);
  _rozmyj(grunt, nx, ny, MATERIALY.trawa.ksztalt.rozmycie / S);
  const ziarno = t.ziarno || 0;
  const naPx = S / P;
  const Wp = 3 * naPx;
  const pole = new Float32Array(n), snieg = new Float32Array(n);
  const jeden = new Float32Array(n).fill(1);
  for (let j = 0; j < ny; j++) {
    const y = ay + (j + 0.5) * S;
    for (let i = 0; i < nx; i++) {
      const o = j * nx + i;
      const pokrycie = cyfry[o] * Math.min(1, Math.max(0, (grunt[o] - 0.5) / 0.2));
      const odl = pokrywaSniezna(ax + (i + 0.5) * S, y, pokrycie, ziarno);
      pole[o] = Math.min(1, Math.max(0, odl / Wp + 0.5));
      snieg[o] = Math.min(1, Math.max(0, (pole[o] - 0.5) * (Wp / naPx) + 0.5));
    }
  }
  yield;
  // Cień (przesunięty w prawo i w dół, rozmyty, minus sam śnieg) i dolna krawędź jak przy kołnierzu
  const c2 = ps.cien;
  const cien = _przesun(snieg, nx, ny, Math.round((c2.dx * P) / S), Math.round((c2.dy * P) / S));
  _rozmyj(cien, nx, ny, (c2.rozmycie * P) / S);
  const pod = _przesun(snieg, nx, ny, 0, -Math.max(1, Math.round((ps.dolKrawedzi.przesuniecie * P) / S)));
  const dol = new Float32Array(n);
  // Cień, dolna krawędź i obwódka tylko nad trawą i błotem (wewn): przy brzegu gruntu śnieg pokrywy
  // styka się ze zwykłym śniegiem i rysowały się tam linie wyglądające jak obrys trawnika
  const wewn = new Float32Array(n);
  for (let o = 0; o < n; o++) {
    wewn[o] = Math.min(1, Math.max(0, (grunt[o] - 0.6) / 0.3));
    cien[o] = Math.min(1, Math.max(0, cien[o] - snieg[o])) * c2.sila * wewn[o];
    dol[o] = Math.min(1, Math.max(0, (snieg[o] - pod[o]) * 1.1)) * wewn[o];
  }
  const naSiatke = (plotno, cel) => cel.drawImage(plotno, ax, ay, nx * S, ny * S);
  const warstwa = _warstwaSwiata(x0, y0, W, H, R);
  rysujSnieg(warstwa.c, x0, y0, W, H);
  yield;
  naSiatke(_plotnoZAlfy(dol, nx, ny, ps.dolKrawedzi.kolor), warstwa.c);
  const piksele = _kolnierzWPikselach(pole, jeden, wewn, { ax, ay, nx, ny, S }, x0, y0, W, H, warstwa.plotno.width, warstwa.plotno.height, Wp, ps.obwodka);
  warstwa.c.globalCompositeOperation = "destination-in";
  warstwa.c.drawImage(piksele.snieg, x0, y0, W, H);
  c.save();
  c.beginPath();
  c.rect(x0, y0, W, H);
  c.clip();
  c.imageSmoothingEnabled = true;
  naSiatke(_plotnoZAlfy(cien, nx, ny, z.cien), c);
  c.drawImage(warstwa.plotno, x0, y0, W, H);
  c.drawImage(piksele.obwodka, x0, y0, W, H);
  c.restore();
}

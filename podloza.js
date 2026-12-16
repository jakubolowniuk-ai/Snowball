// Podłoża zimowe (krok D, docs/ground-renderer.md). Na razie: śnieg z paczki (krok D1).
// Śnieg = 3 bezszwowe kafle (dane/podloza.js) zmieszane w dużych plamach szumu i jasnoniebieskie
// plamy na wierzchu. Szum liczymy ze współrzędnych świata (szumTerenu z teren.js), więc kawałki
// terenu, warstwa tła i edytor rysują ten sam śnieg w tym samym miejscu, bez szwów.

// Ścieżki kafli śniegu (do wczytania razem z innymi grafikami)
function plikiSniegu() {
  return PODLOZA.kafle.snieg.map((k) => k.plik);
}

// Czy wszystkie kafle śniegu są wczytane
function sniegGotowy() {
  return plikiSniegu().every((p) => OBRAZY[p]);
}

// Wzór (pattern: obrazek powtarzany bez końca) kafla śniegu nr i, przyklejony do współrzędnych świata
function wzorKaflaSniegu(ctx, i) {
  const k = PODLOZA.kafle.snieg[i];
  const obraz = OBRAZY[k.plik];
  if (!obraz) return null;
  const wzor = ctx.createPattern(obraz, "repeat");
  const [dx, dy] = PODLOZA.snieg.przesuniecia[i] || [0, 0];
  wzor.setTransform(new DOMMatrix().translate(dx, dy).scale(k.szer / obraz.width));
  return wzor;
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

// Rysuje śnieg w prostokącie świata (x0, y0, W, H) na płótnie c, które rysuje we współrzędnych
// świata (bez obrotu). Nic nie robi, gdy kafle się nie wczytały.
function rysujSnieg(c, x0, y0, W, H, ziarno = 0) {
  if (!sniegGotowy() || W <= 0 || H <= 0) return;
  const p = PODLOZA.snieg;
  // 1. Baza: pierwszy kafel
  c.fillStyle = wzorKaflaSniegu(c, 0);
  c.fillRect(x0, y0, W, H);
  // 2. Kolejne kafle w plamach szumu: maska -> blok z wzorem kafla tylko tam, gdzie maska
  const S = p.krokMaski;
  const t = c.getTransform(); // świat -> piksele płótna (a = pikseli na jednostkę)
  for (let i = 1; i < PODLOZA.kafle.snieg.length; i++) {
    const maska = _maskaPodloza(x0, y0, W, H, S, (x, y) => (_szumPodloza(x, y, p.skalaPlam, ziarno + 50 + i) - p.prog) / p.szerokosc, [255, 255, 255]);
    if (maska) _nalozWzorPrzezMaske(c, t, x0, y0, W, H, maska, i);
  }
  // 3. Jasnoniebieskie plamy (od razu kolorem, bez bloków)
  const niebieskie = _maskaPodloza(x0, y0, W, H, S, (x, y) => (p.udzialNiebieskich * _szumPodloza(x, y, p.skalaNiebieskich, ziarno + 31) - p.progNiebieskich) * p.silaNiebieskich, p.kolorNiebieskich);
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

// Kafel nr i przez maskę, blokami w pikselach płótna c (t = przekształcenie świat -> piksele).
// Brzegi bloków leżą na całych pikselach, więc bloki łączą się bez szwów.
function _nalozWzorPrzezMaske(c, t, x0, y0, W, H, maska, i) {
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
      b.fillStyle = wzorKaflaSniegu(b, i);
      b.fillRect(maska.x, maska.y, maska.w, maska.h);
      // Na płótno c w pikselach (bez przekształcenia świata)
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(_blokSniegu, 0, 0, bw, bh, bx, by, bw, bh);
      c.restore();
    }
  }
}

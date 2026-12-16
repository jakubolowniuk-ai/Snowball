// Las i krzaki (docs/forest-renderer.md): 7 rodzajów malowanych w edytorze na warstwie ścian
// (znaki "1".."7" w mapa.sciany.wiersze, dane w dane/las.js). Las blokuje ruch i śnieżki jak ściana
// (kolizja z kratek mapy, przeszkody.js). Rysowanie: maska rodzaju (jak sylwetka ściany) → odległość
// od brzegu → rozsiew sprite'ów na stałej siatce świata → cień na ziemi, podkład, sprite'y po y stopy.
// Las rysuje się do warstwy ścian (sciany.js) i tak jak ściana zasłania postać, która stoi za nim.
// Losowość tylko z pozycji, ziarna mapy i rodzaju: ta sama mapa = ten sam las, bez szwów.

const ZNAKI_LASU = "1234567";

// Rodzaj lasu dla znaku (wpis z LAS.types z polem id) albo null
const _rodzajeLasu = {};
for (const [id, t] of Object.entries(LAS.types)) _rodzajeLasu[t.znak] = Object.assign({ id }, t);

function rodzajLasu(znak) {
  return _rodzajeLasu[znak] || null;
}

function czyLasWysoki(znak) {
  const r = rodzajLasu(znak);
  return !!r && r.height === "wysoki";
}

// Wysokość lasu do rozbryzgu śnieżki (jednostki): wysoki = średnie drzewo, niski = krzak
function wysokoscLasu(znak) {
  return czyLasWysoki(znak) ? 110 : 40;
}

// Wszystkie pliki sprite'ów lasu (do wczytania przy starcie)
function plikiLasu() {
  return Object.values(LAS.pools).flatMap((p) => p.sprites.map((s) => s.file));
}

function mapaMaLas(mapa) {
  return !!mapa.sciany && mapa.sciany.wiersze.some((l) => /[1-7]/.test(l));
}

// Piksele specyfikacji na jednostki
function _jLasu(px) {
  return px / LAS.pxNaJednostke;
}

// Ile jednostek wokół zmienionej kratki las może zmienić obraz (drzewa rosną w górę od stopy)
function zasiegLasu() {
  let maxW = 0;
  for (const p of Object.values(LAS.pools)) maxW = Math.max(maxW, _jLasu(p.target_height_px[1]) * 1.15);
  return Math.ceil(maxW + _jLasu(LAS.scatter.step_y) + 20);
}

// Losowa liczba 0..1 z pozycji na siatce rozsiewu (a, b), ziarna i numeru (k)
function _losLasu(a, b, ziarno, k) {
  return (_losTerenu(a * 31 + k, b, ziarno) + 1) / 2;
}

// Wybór klucza ze słownika wag { klucz: waga } liczbą u z 0..1
function _wybierzWage(wagi, u) {
  const klucze = Object.keys(wagi);
  let suma = 0;
  for (const k of klucze) suma += wagi[k];
  let x = u * suma;
  for (const k of klucze) {
    x -= wagi[k];
    if (x < 0) return k;
  }
  return klucze[klucze.length - 1];
}

// Kształt sprite'a w przybliżeniu (do podkładu i zasłaniania): elipsa w dolnej części obrazka.
// Drzewa są stożkowe, krzaki okrągłe. Zwraca { rx, ry, cy } względem stopy (cy w górę).
function _ksztaltSprite(pula, szer, wys) {
  const drzewo = wys > szer * 1.3;
  if (drzewo) return { rx: szer * 0.3, ry: wys * 0.36, cy: wys * 0.44 };
  return { rx: szer * 0.36, ry: wys * 0.34, cy: wys * 0.42 };
}

// Rysuje las w prostokącie świata (x0, y0, W, H) na płótnie c (współrzędne świata).
// glebia (w grze): mapa "y przodu" do zasłaniania postaci, jak przy ścianach.
function rysujLas(c, mapa, x0, y0, W, H, glebia) {
  for (const _ of rysujLasCzesci(c, mapa, x0, y0, W, H, glebia)); // wszystkie części od razu
}

// To samo w częściach: generator (funkcja z yield) zatrzymuje się po każdym rodzaju lasu, po cieniu
// i co kilkadziesiąt sprite'ów; kawałki gry (kawalki.js) robią części w kolejnych klatkach.
function* rysujLasCzesci(c, mapa, x0, y0, W, H, glebia) {
  if (!mapaMaLas(mapa)) return;
  const k = WYGLAD_SCIAN.ksztalt; // sylwetka jak brzeg ściany (rozmycie 12 px, falowanie, próg)
  const wiersze = mapa.sciany.wiersze;
  const r = mapa.teren.rozmiarPola;
  const S = 2; // próbka maski lasu: 2 jednostki (brzegi i tak zakrywają sprite'y; 4 razy mniej liczenia)
  const kolumn = Math.ceil(mapa.swiat.szerokosc / r);
  const wierszy = Math.ceil(mapa.swiat.wysokosc / r);
  const ziarno = (mapa.teren.ziarno || 0) + 57;
  const sx = _jLasu(LAS.scatter.step_x);
  const sy = _jLasu(LAS.scatter.step_y);
  const zasieg = zasiegLasu();
  // Obszar rozsiewu: sprite'y, które mogą sięgać do prostokąta (szerokie krzaki na boki, drzewa w górę)
  const rx0 = x0 - 60;
  const rx1 = x0 + W + 60;
  const ry0 = y0 - 10;
  const ry1 = y0 + H + zasieg;
  // Siatka maski z zapasem na rozmycie i odległość od brzegu
  const M = Math.ceil(3 * k.rozmycie + _jLasu(LAS.edt_classes.mid_below_px) + 4);
  const ax = Math.floor((rx0 - M) / S) * S;
  const ay = Math.floor((ry0 - M) / S) * S;
  const nx = Math.ceil((rx1 + M - ax) / S);
  const ny = Math.ceil((ry1 + M - ay) / S);
  const n = nx * ny;
  const sprity = []; // { y (stopa), x, plik, szer, wys, odbicie, jasnosc }
  const rodzaje = [];
  // Kratki, które mogą wpłynąć na obszar (do szybkiego pominięcia rodzajów, których tu nie ma)
  const k0 = Math.max(0, Math.floor(ax / r) - 1);
  const k1 = Math.min(kolumn - 1, Math.ceil((ax + nx * S) / r) + 1);
  const w0 = Math.max(0, Math.floor(ay / r) - 1);
  const w1 = Math.min(wierszy - 1, Math.ceil((ay + ny * S) / r) + 1);
  const wObszarze = (znak) => {
    for (let w = w0; w <= w1; w++) {
      const l = wiersze[w];
      if (!l) continue;
      const i = l.indexOf(znak, k0);
      if (i >= 0 && i <= k1) return true;
    }
    return false;
  };
  for (const [nr, rodzaj] of Object.values(_rodzajeLasu).entries()) {
    if (!wObszarze(rodzaj.znak)) continue;
    // 1. Maska rodzaju: kratki → rozmycie → falowanie przy brzegu → próg (jak ściany)
    const a = maskaKratek(wiersze, rodzaj.znak, ax, ay, nx, ny, S, r, kolumn, wierszy);
    _rozmyj(a, nx, ny, k.rozmycie / S);
    let jest = false;
    for (let j = 0; j < ny; j++) {
      const y = ay + (j + 0.5) * S;
      for (let i = 0; i < nx; i++) {
        const v0 = a[j * nx + i];
        if (v0 <= 0.001) continue;
        let v = v0;
        const waga = Math.min(1, 4 * v0 * (1 - v0));
        if (waga > 0.01) {
          const x = ax + (i + 0.5) * S;
          v += (szumTerenu(x, y, k.szumDuzy, ziarno + nr) + k.szumMalyUdzial * szumTerenu(x, y, k.szumMaly, ziarno + nr + 7)) * k.falowanie * waga;
        }
        a[j * nx + i] = Math.min(1, Math.max(0, (v - k.prog) / k.miekkosc + 0.5));
        if (a[j * nx + i] > 0.5) jest = true;
      }
    }
    if (!jest) continue;
    yield;
    // 2. Odległość od brzegu maski (własna dla rodzaju)
    const odl = _odlegloscOdBrzegu(a, nx, ny);
    rodzaje.push({ rodzaj, maska: a });
    // 3. Rozsiew: stała siatka świata, punkt tylko w masce
    const sc = LAS.scatter;
    const e = LAS.edt_classes;
    for (let ry = Math.floor((ry0 - 8) / sy) - 1; ry * sy < ry1; ry++) {
      const yy = _jLasu(8) + ry * sy;
      for (let rxi = Math.floor(rx0 / sx) - 1; rxi * sx < rx1; rxi++) {
        const u = (q) => _losLasu(rxi, ry, ziarno + nr * 101, q);
        const x = rxi * sx + (u(1) * 2 - 1) * sx * sc.jitter_x + (Math.abs(ry) % 2 ? sx * sc.odd_row_offset_x : 0);
        const y = yy + (u(2) * 2 - 1) * sy * sc.jitter_y;
        if (x < rx0 || x >= rx1 || y < ry0 || y >= ry1) continue;
        const i = Math.floor((x - ax) / S);
        const j = Math.floor((y - ay) / S);
        if (i < 0 || j < 0 || i >= nx || j >= ny || a[j * nx + i] <= 0.5) continue;
        const d = odl[j * nx + i] * S * LAS.pxNaJednostke; // w pikselach specyfikacji
        const wagi = rodzaj.weights_all || (d < e.edge_below_px ? rodzaj.weights_edge : d < e.mid_below_px ? rodzaj.weights_mid : rodzaj.weights_deep);
        const pula = _wybierzWage(wagi, u(3));
        const P = LAS.pools[pula];
        const s = P.sprites[Math.min(P.sprites.length - 1, Math.floor(u(4) * P.sprites.length))];
        let wys = _jLasu(P.target_height_px[0] + (P.target_height_px[1] - P.target_height_px[0]) * u(5));
        if ((pula === "bush_e" || pula === "bush_d" || pula === "bush_b") && s.h > s.w * 1.15) wys *= 1.15;
        const jasnosc = sc.brightness[0] + (sc.brightness[1] - sc.brightness[0]) * u(7);
        sprity.push({ x, y, rodzaj: rodzaj.id, pula, plik: s.file, szer: (wys * s.w) / s.h, wys, odbicie: u(6) < sc.flip_chance, jasnosc });
      }
    }
    yield;
  }
  if (!rodzaje.length) return;
  sprity.sort((p, q) => p.y - q.y || p.x - q.x);
  c.save();
  c.beginPath();
  c.rect(x0, y0, W, H);
  c.clip();
  c.imageSmoothingEnabled = true;
  // 4. Cień na ziemi (maski przesunięte w prawo i w dół, rozmyte), potem podkład każdego rodzaju
  const G = LAS.ground_shadow;
  const cien = new Float32Array(n);
  for (const { maska } of rodzaje) for (let o = 0; o < n; o++) cien[o] = Math.max(cien[o], maska[o] > 0.5 ? 1 : 0);
  _rozmyj(cien, nx, ny, _jLasu(G.blur_px) / S);
  for (let o = 0; o < n; o++) cien[o] *= G.alpha;
  c.drawImage(_plotnoZAlfy(cien, nx, ny, G.rgb), ax + _jLasu(G.shift_px[1]), ay + _jLasu(G.shift_px[0]), nx * S, ny * S);
  yield;
  const cialo = new Float32Array(n); // podkład i sprite'y razem: do zasłaniania postaci
  for (const { rodzaj } of rodzaje) {
    const pokrycie = new Float32Array(n);
    for (const p of sprity) {
      if (p.rodzaj !== rodzaj.id) continue;
      _wpiszElipse(pokrycie, p, ax, ay, nx, ny, S);
    }
    const podklad = _domknij(pokrycie, nx, ny, _jLasu(LAS.underlay.close_kernel_px) / 2 / S);
    _rozmyj(podklad, nx, ny, _jLasu(LAS.underlay.blur_px) / S);
    c.drawImage(_plotnoZAlfy(podklad, nx, ny, rodzaj.underlay_rgb), ax, ay, nx * S, ny * S);
    for (let o = 0; o < n; o++) cialo[o] = Math.max(cialo[o], podklad[o]);
    yield;
  }
  // 5. Sprite'y od najdalszego (najwyżej na ekranie) do najbliższego; kotwica: dół środek, 4% w górę
  let narysowane = 0;
  for (const p of sprity) {
    if (p.x + p.szer / 2 < x0 || p.x - p.szer / 2 > x0 + W || p.y - p.wys > y0 + H || p.y + p.wys * 0.04 < y0 - p.wys) continue;
    rysujSpriteLasu(c, p);
    _wpiszElipse(cialo, p, ax, ay, nx, ny, S);
    if (++narysowane % 60 === 0) yield;
  }
  c.restore();
  if (glebia) zapiszGlebie(glebia, cialo, ax, ay, nx, ny, S, x0, y0, W, H);
}

// Wpisuje przybliżony kształt sprite'a (elipsę) do siatki wartości 0..1
function _wpiszElipse(t, p, ax, ay, nx, ny, S) {
  const e = _ksztaltSprite(p.pula, p.szer, p.wys);
  const cx = p.x;
  const cy = p.y - e.cy;
  const i0 = Math.max(0, Math.floor((cx - e.rx - ax) / S));
  const i1 = Math.min(nx - 1, Math.ceil((cx + e.rx - ax) / S));
  const j0 = Math.max(0, Math.floor((cy - e.ry - ay) / S));
  const j1 = Math.min(ny - 1, Math.ceil((cy + e.ry - ay) / S));
  for (let j = j0; j <= j1; j++) {
    const dy = (ay + (j + 0.5) * S - cy) / e.ry;
    for (let i = i0; i <= i1; i++) {
      const dx = (ax + (i + 0.5) * S - cx) / e.rx;
      if (dx * dx + dy * dy <= 1) t[j * nx + i] = 1;
    }
  }
}

// Domknięcie (najpierw poszerzenie, potem zwężenie o promień): zasypuje szczeliny między sprite'ami
function _domknij(a, nx, ny, promien) {
  const n = nx * ny;
  const poza = new Float32Array(n);
  for (let o = 0; o < n; o++) poza[o] = a[o] > 0.5 ? 0 : 1;
  const dPoza = _odlegloscOdBrzegu(poza, nx, ny); // odległość od pokrycia (na zewnątrz)
  const szersze = new Float32Array(n);
  for (let o = 0; o < n; o++) szersze[o] = a[o] > 0.5 || dPoza[o] <= promien ? 1 : 0;
  const dW = _odlegloscOdBrzegu(szersze, nx, ny); // odległość od brzegu poszerzonego
  const wynik = new Float32Array(n);
  for (let o = 0; o < n; o++) wynik[o] = szersze[o] && dW[o] > promien ? 1 : 0;
  return wynik;
}

// Jeden sprite: odbicie w poziomie i jasność. Jaśniej: ten sam sprite dodany jeszcze raz z małym
// kryciem ("lighter"); ciemniej: czarna sylwetka sprite'a z małym kryciem. Bez płócien na każdy sprite.
const _sylwetkiLasu = {}; // plik → czarna sylwetka (pół rozdzielczości, wystarczy przy kryciu 6%)

function _sylwetkaLasu(plik, obraz) {
  if (!_sylwetkiLasu[plik]) {
    const t = document.createElement("canvas");
    t.width = Math.max(1, Math.round(obraz.width / 2));
    t.height = Math.max(1, Math.round(obraz.height / 2));
    const tc = t.getContext("2d");
    tc.drawImage(obraz, 0, 0, t.width, t.height);
    tc.globalCompositeOperation = "source-in";
    tc.fillStyle = "#000";
    tc.fillRect(0, 0, t.width, t.height);
    _sylwetkiLasu[plik] = t;
  }
  return _sylwetkiLasu[plik];
}

function rysujSpriteLasu(c, p) {
  const obraz = OBRAZY[p.plik];
  if (!obraz) return;
  const dol = p.y + p.wys * 0.04;
  c.save();
  if (p.odbicie) {
    c.translate(p.x, 0);
    c.scale(-1, 1);
  } else c.translate(p.x, 0);
  const x = -p.szer / 2;
  const y = dol - p.wys;
  c.drawImage(obraz, x, y, p.szer, p.wys);
  if (p.jasnosc > 1.01) {
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = p.jasnosc - 1;
    c.drawImage(obraz, x, y, p.szer, p.wys);
  } else if (p.jasnosc < 0.99) {
    c.globalAlpha = 1 - p.jasnosc;
    c.drawImage(_sylwetkaLasu(p.plik, obraz), x, y, p.szer, p.wys);
  }
  c.restore();
}

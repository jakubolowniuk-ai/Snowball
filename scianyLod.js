// Ściana lodowa (znak "l"): wnętrze bryły to mur z bloków lodu pod czapą śniegu
// (docs/ice-wall-renderer.md). Bryłę, cień i kontur liczy sciany.js tak samo jak dla ściany
// śnieżnej; tu są tylko kolor piksela frontu/czapy i ozdoby (pęknięcia, sople, grudki).
// Wygląd w dane/sciany.js (WYGLAD_LODU). Losowość tylko z pozycji na mapie i ziarna
// (ta sama mapa = ten sam obraz, bez szwów między kawałkami).

const ZNAK_LODU_MAPY = "l";

// Prosty generator liczb 0..1 z ziarnem (mulberry32): ta sama liczba startowa = ten sam ciąg
function _generatorLodu(ziarno) {
  let a = ziarno | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grubość czapy śniegu w punkcie (x, y): udział wysokości frontu plus fale
function gruboscCzapyLodu(x, y, HH, ziarno) {
  const C = WYGLAD_LODU.czapa;
  return C.udzial * HH + szumTerenu(x, y, C.szumDuzy, ziarno + 101) * C.silaDuza + szumTerenu(x, y, C.szumMaly, ziarno + 102) * C.silaMala;
}

// Kolor jednego piksela ściany lodowej. rb = ile jednostek od dołu bryły, cien = -1..1 (światło
// z nachylenia wierzchu). Wpisuje [r, g, b] do "wynik", zwraca ile tu czapy (0..1).
function kolorLodu(x, y, rb, HH, cien, ziarno, wynik) {
  const L = WYGLAD_LODU;
  const granica = HH - gruboscCzapyLodu(x, y, HH, ziarno); // tu front przechodzi w czapę
  const czapa = Math.min(1, Math.max(0, rb - granica + 0.5)); // miękko na jednej jednostce
  // Front: rzędy bloków od dołu bryły
  const ICEH = HH * (1 - L.czapa.udzial);
  const rowh = ICEH / 2;
  const rzad = Math.floor(rb / rowh);
  const v = (rb - rzad * rowh) / rowh; // 0 = dół bloku, 1 = góra
  const xo = x + (rzad % 2) * L.blok * 0.5;
  const bx = Math.floor(xo / L.blok);
  const u = (xo - bx * L.blok) / L.blok; // 0 = lewa krawędź bloku
  const jb = _los01(bx, rzad, ziarno + 103);
  const tt = Math.pow(Math.min(1, Math.max(0, rb / ICEH)), 0.9);
  const hl = Math.min(1, Math.max(0, 1 - u / 0.16)) * 0.35 + Math.min(1, Math.max(0, 1 - (1 - v) / 0.12)) * 0.25;
  const dk = Math.min(1, Math.max(0, 1 - v / 0.14)) * 0.3 + Math.min(1, Math.max(0, (u - 0.84) / 0.16)) * 0.22;
  const szew = Math.min(1, Math.max(0, 1 - u / 0.045) + Math.max(0, 1 - v / 0.04));
  const smuga = 1 + szumTerenu(x, y, 10, ziarno + 104) * 0.09;
  const plama = Math.max(0, szumTerenu(x, y, 18, ziarno + 105)) * 12;
  const blysk = Math.min(1, Math.max(0, Math.sin((x + rb) * 0.0884 + bx * 1.7) * 3 - 2.2)) * Math.max(0, 1 - v) * 0.22;
  const odNawisu = Math.min(1, Math.max(0, 1 - (rb - granica) / L.szerNawisu)) * 0.9; // cień pod nawisem czapy
  const wglebienie = Math.exp(-((rb - HH) * (rb - HH))) * 0.7; // wgłębienie tam, gdzie zaczyna się wierzch
  const cienCzapy = rb >= HH ? Math.max(0, -cien) * 0.55 : 0;
  const DOD = [0.4, 0.7, 0.5]; // jasność bloku mocniej w zielonym (lód bardziej turkusowy)
  for (let q = 0; q < 3; q++) {
    let f = L.front.dol[q] + (L.front.gora[q] - L.front.dol[q]) * tt + (jb - 0.5) * 2 * L.front.rozrzut * DOD[q];
    f += (L.swiatlo[q] - f) * hl * 0.8;
    f += (L.ciemny[q] - f) * dk * 0.8;
    f += (L.szew[q] - f) * szew * 0.9;
    f = f * smuga + plama;
    f += (L.polysk[q] - f) * blysk;
    let s = L.czapaKolor[q];
    s += (L.czapaCien[q] - s) * cienCzapy;
    s += (L.podNawisem[q] - s) * odNawisu;
    s += (L.wglebienie[q] - s) * wglebienie;
    wynik[q] = f + (s - f) * czapa;
  }
  return czapa;
}

// --- Ozdoby lodu (po narysowaniu bryły) ---
// s: siatka obliczeń ze sciany.js; s.czapa = ile czapy w próbce (0..1)

// Pęknięcia i bąbelki w części bloków; tylko na lodzie (nie na czapie, nie poza bryłą)
function rysujPeknieciaLodu(c, s) {
  const L = WYGLAD_LODU;
  const P = L.pekniecia;
  const R = CONFIG.rozdzielczoscTerenu;
  const rowh = (s.HH * (1 - L.czapa.udzial)) / 2;
  const warstwa = document.createElement("canvas");
  warstwa.width = Math.ceil(s.nx * s.S * R);
  warstwa.height = Math.ceil(s.ny * s.S * R);
  const w = warstwa.getContext("2d");
  w.setTransform(R, 0, 0, R, -s.ax * R, -s.ay * R);
  w.lineCap = "round";
  w.lineJoin = "round";
  const px = 1 / 2.16; // jeden piksel specyfikacji w jednostkach
  let cos = false;
  for (let rzad = 0; rzad < 2; rzad++) {
    const b0 = Math.floor(s.ax / L.blok) - 1;
    const b1 = Math.ceil((s.ax + s.nx * s.S) / L.blok) + 1;
    for (let b = b0; b <= b1; b++) {
      const h1 = _los01(b, rzad, s.ziarno + 110);
      if (h1 >= P.szansa + P.babelki) continue;
      const cx = (b + 0.5) * L.blok - (rzad % 2) * L.blok * 0.5; // środek bloku
      const i = Math.floor((cx - s.ax) / s.S);
      if (i < 1 || i >= s.nx - 1) continue;
      // Odcinki kolumny w tym rzędzie lodu (kilka ścian w jednej kolumnie: kilka odcinków)
      let pocz = -1;
      for (let j = 1; j < s.ny; j++) {
        const o = j * s.nx + i;
        const jest = j < s.ny - 1 && s.bryla[o] > 0.5 && s.czapa[o] < 0.5 && Math.floor(s.rb[o] / rowh) === rzad;
        if (jest && pocz < 0) pocz = j;
        if (jest || pocz < 0) continue;
        const dl = (j - pocz) * s.S;
        const cy = s.ay + ((pocz + j) / 2) * s.S;
        pocz = -1;
        if (dl < 6.5) continue;
        const r = _generatorLodu(Math.imul(b, 7919) + Math.imul(rzad, 104729) + Math.imul(Math.round(cy / 4), 15485863) + s.ziarno);
        cos = true;
        if (h1 < P.szansa) {
          let x = cx + (r() - 0.5) * 9.2;
          let y = cy - rowh * 0.3;
          const kier = r() < 0.5 ? 1 : -1;
          const pkt = [[x, y]];
          const ile = 4 + Math.floor(r() * 3);
          for (let n = 0; n < ile; n++) {
            x += kier * (2 + r() * 5) * px;
            y += (3 + r() * 5) * px;
            pkt.push([x, y]);
            if (r() < 0.3) {
              w.strokeStyle = _rgb(P.odnoga);
              w.lineWidth = px;
              w.beginPath();
              w.moveTo(x, y);
              w.lineTo(x - kier * (3 + r() * 5) * px, y + (2 + r() * 4) * px);
              w.stroke();
            }
          }
          const linia = (dx, kolor, gr) => {
            w.strokeStyle = _rgb(kolor);
            w.lineWidth = gr;
            w.beginPath();
            pkt.forEach(([a, bb], k) => (k ? w.lineTo(a + dx, bb + dx) : w.moveTo(a + dx, bb + dx)));
            w.stroke();
          };
          linia(px, P.cien, px);
          linia(0, P.kolor, (r() < 0.5 ? 2 : 1) * px);
        } else {
          const ile = 2 + Math.floor(r() * 3);
          for (let n = 0; n < ile; n++) {
            const bxp = cx + (r() - 0.5) * 28 * px;
            const byp = cy + (-10 + r() * 22) * px;
            const rad = (1 + r()) * px;
            w.fillStyle = _rgb(P.babel);
            w.strokeStyle = _rgb(P.babelKontur);
            w.lineWidth = px;
            w.beginPath();
            w.arc(bxp, byp, rad, 0, Math.PI * 2);
            w.fill();
            w.stroke();
          }
        }
      }
    }
  }
  if (!cos) return;
  // Maska: tylko lód (bryła bez czapy), z kryciem pęknięć
  const maska = new Float32Array(s.nx * s.ny);
  for (let o = 0; o < maska.length; o++) maska[o] = s.bryla[o] > 0.5 ? (1 - s.czapa[o]) * P.krycie : 0;
  w.setTransform(1, 0, 0, 1, 0, 0);
  w.globalCompositeOperation = "destination-in";
  w.imageSmoothingEnabled = true;
  w.drawImage(_plotnoZAlfy(maska, s.nx, s.ny, [0, 0, 0]), 0, 0, warstwa.width, warstwa.height);
  c.drawImage(warstwa, s.ax, s.ay, s.nx * s.S, s.ny * s.S);
}

// Dolne krawędzie czapy w kolumnie i (idąc w górę: lód przechodzi w czapę). Zwraca listę y.
function _krawedzieCzapy(s, i) {
  const wynik = [];
  for (let j = s.ny - 2; j > 1; j--) {
    const o = j * s.nx + i;
    if (s.bryla[o] > 0.9 && s.czapa[o] < 0.5 && s.czapa[o - s.nx] >= 0.5 && s.bryla[o - s.nx] > 0.9) wynik.push(s.ay + j * s.S);
  }
  return wynik;
}

// Sople spod czapy. Miejsca losowane po odcinkach mapy (co "odcinek" jednostek) zawsze tym samym
// ciągiem liczb, niezależnie od tego, czy w danym miejscu jest ściana: kawałki mapy się zgadzają.
function rysujSopleLodu(c, s) {
  const P = WYGLAD_LODU.sople;
  const ODCINEK = 150;
  const px = 1 / 2.16;
  const x1 = s.ax + s.nx * s.S;
  const miedzy = (z, u) => z[0] + (z[1] - z[0]) * u;
  for (let n = Math.floor(s.ax / ODCINEK) - 1; n * ODCINEK < x1; n++) {
    const r = _generatorLodu(Math.imul(n, 2654435761) + s.ziarno + 120);
    let x = n * ODCINEK;
    while (x < (n + 1) * ODCINEK) {
      if (r() < P.szansaPrzerwy) {
        x += miedzy(P.przerwa, r());
        continue;
      }
      let xx = x;
      const ile = P.wKepie[0] + Math.floor(r() * (P.wKepie[1] - P.wKepie[0] + 1));
      for (let k = 0; k < ile; k++) {
        const kol = xx;
        xx += miedzy(P.krok, r());
        const pomin = r() < P.pomin;
        const L = miedzy(P.dlugosc, r()) + (r() < P.szansaDluzszego ? miedzy(P.dluzszy, r()) : 0);
        const w = miedzy(P.szer, r()) + L / 9;
        const jit = (r() - 0.5) * 6 * px;
        if (pomin) continue;
        const i = Math.floor((kol - s.ax) / s.S);
        if (i < 1 || i >= s.nx - 1) continue;
        for (const y of _krawedzieCzapy(s, i)) rysujSopelLodu(c, kol - 7 * px, y, L, w, jit, P);
      }
      x = xx + miedzy(P.poKepie, r());
    }
  }
}

function rysujSopelLodu(c, x0, y, L, w, jit, P) {
  const px = 1 / 2.16;
  const ksztalt = [[x0 - w / 2, y - px], [x0 - w * 0.34, y + L * 0.45], [x0 + jit, y + L], [x0 + w * 0.34, y + L * 0.45], [x0 + w / 2, y - px]];
  const sciezka = (pkt, zamknij) => {
    c.beginPath();
    pkt.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b)));
    if (zamknij) c.closePath();
  };
  sciezka(ksztalt, true);
  c.fillStyle = _rgb(P.kolor);
  c.fill();
  sciezka([[x0, y - px], [x0 + jit, y + L], [x0 + w * 0.34, y + L * 0.45], [x0 + w / 2, y - px]], true);
  c.fillStyle = _rgb(P.ciemny);
  c.fill();
  sciezka(ksztalt, false);
  c.strokeStyle = _rgb(P.kontur);
  c.lineWidth = px;
  c.lineJoin = "round";
  c.stroke();
  c.beginPath(); // biały refleks
  c.moveTo(x0 - w * 0.18, y + 2 * px);
  c.lineTo(x0 - w * 0.08, y + L * 0.55);
  c.strokeStyle = "#fff";
  c.lineWidth = px;
  c.stroke();
}

// Grudki śniegu u podstawy frontu (najwyżej jedna na "co" jednostek)
function rysujGrudkiLodu(c, s) {
  const G = WYGLAD_LODU.grudki;
  const px = 1 / 2.16;
  const x1 = s.ax + s.nx * s.S;
  for (let n = Math.floor(s.ax / G.co); n * G.co < x1; n++) {
    if (_los01(n, 6, s.ziarno + 130) > G.szansa) continue;
    const x = (n + 0.2 + _los01(n, 7, s.ziarno + 131) * 0.6) * G.co;
    const i = Math.floor((x - s.ax) / s.S);
    if (i < 1 || i >= s.nx - 1) continue;
    const pw = G.polSzer[0] + (G.polSzer[1] - G.polSzer[0]) * _los01(n, 8, s.ziarno + 132);
    for (let j = s.ny - 2; j > 1; j--) {
      const o = j * s.nx + i;
      if (!(s.bryla[o] > 0.5 && s.bryla[o + s.nx] <= 0.5)) continue;
      const y = s.ay + (j - 1) * s.S;
      c.fillStyle = _rgb(G.kolor);
      c.beginPath();
      c.ellipse(x, y + px, pw, G.polWys, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = _rgb(G.cien);
      c.beginPath();
      c.ellipse(x + 2 * px, y + 4 * px, Math.max(1, pw - 2 * px), 3 * px, 0, 0, Math.PI);
      c.fill();
    }
  }
}

// Płatki śniegu na ekranie (krok D8, docs/ground-renderer.md): sprite'y płatków z paczki spadają powoli
// nad światem (pod padem i napisami). Ile ich i jak duże: PODLOZA.platki (dane/podloza.js), liczone do
// wielkości płótna, więc na każdym telefonie wyglądają tak samo. Wyłączane w Ustawieniach (ZAPIS.ustawienia.platki).
// To tylko wygląd: losujemy przez Math.random, bo płatki nie wpływają na rozgrywkę (logika gry ich nie widzi).

const _platki = { lista: [], czas: 0, kamera: null, szer: 0, wys: 0 };

// Pliki płatków do wczytania (obrazy.js)
function plikiPlatkow() {
  return PODLOZA.sprite.platek.map((s) => s.plik);
}

// Losowy rodzaj płatka według wag (numer sprite'a)
function _rodzajPlatka() {
  const wagi = Object.entries(PODLOZA.platki.wagi);
  const suma = wagi.reduce((a, [, w]) => a + w, 0);
  let r = Math.random() * suma;
  for (const [nr, w] of wagi) {
    r -= w;
    if (r <= 0) return Number(nr);
  }
  return Number(wagi[0][0]);
}

// Nowy płatek w losowym miejscu płótna (szer x wys pikseli); naGorze: wlatuje od góry
function _nowyPlatek(szer, wys, naGorze) {
  const p = PODLOZA.platki;
  const rodzaj = _rodzajPlatka();
  const zakres = rodzaj === 0 ? p.skalaDuzego : p.skala;
  const miedzy = (z) => z[0] + Math.random() * (z[1] - z[0]);
  return {
    rodzaj,
    skala: miedzy(zakres),
    alfa: miedzy(p.alfa),
    spadanie: miedzy(p.spadanie),
    faza: Math.random() * Math.PI * 2,
    obrot: Math.random() * Math.PI * 2,
    x: Math.random() * szer,
    y: naGorze ? -20 : Math.random() * wys,
  };
}

// Rysuje płatki na ctx (płótno gry). Wołane co klatkę po narysowaniu świata, przed padem.
function rysujPlatki(ctx, stan) {
  if (ZAPIS.ustawienia.platki === false) return;
  const p = PODLOZA.platki;
  const szer = ctx.canvas.width, wys = ctx.canvas.height;
  const skalaEkranu = wys / 840; // płatki z paczki mierzone na obrazie 1400 x 840
  const t = ctx.getTransform(); // jednostki pola -> piksele płótna
  // Ile płatków: proporcjonalnie do powierzchni płótna (nowy rozmiar: zaczynamy od nowa)
  if (szer !== _platki.szer || wys !== _platki.wys) {
    const ile = Math.round((p.naEkran * szer * wys) / (1400 * 840));
    _platki.lista = Array.from({ length: ile }, () => _nowyPlatek(szer, wys, false));
    _platki.szer = szer;
    _platki.wys = wys;
  }
  const teraz = performance.now() / 1000;
  const dt = Math.min(0.1, Math.max(0, teraz - (_platki.czas || teraz)));
  _platki.czas = teraz;
  // Paralaksa: płatki przesuwają się z kamerą wolniej niż świat (są "bliżej" i "dalej" naraz)
  const k = stan.kamera;
  let dx = 0, dy = 0;
  if (_platki.kamera && k) {
    dx = (k.x - _platki.kamera.x) * t.a * p.paralaksa;
    dy = (k.y - _platki.kamera.y) * t.d * p.paralaksa;
  }
  _platki.kamera = k ? { x: k.x, y: k.y } : null;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const P = PODLOZA.sciezka.pxPaczki;
  for (const f of _platki.lista) {
    f.faza += dt;
    f.y += f.spadanie * skalaEkranu * dt - dy;
    f.x += Math.sin(f.faza) * p.kolysanie * skalaEkranu * dt - dx;
    // Poza płótnem: wraca z drugiej strony (spadł na dół: nowy u góry)
    if (f.y > wys + 20) Object.assign(f, _nowyPlatek(szer, wys, true));
    if (f.y < -30) f.y += wys + 40;
    if (f.x < -20) f.x += szer + 40;
    if (f.x > szer + 20) f.x -= szer + 40;
    const s = PODLOZA.sprite.platek[f.rodzaj];
    const obraz = s && OBRAZY[s.plik];
    if (!obraz) continue;
    const w = (s.szer / P) * f.skala * skalaEkranu, h = (s.wys / P) * f.skala * skalaEkranu;
    ctx.globalAlpha = f.alfa;
    ctx.translate(f.x, f.y);
    ctx.rotate(f.obrot);
    ctx.drawImage(obraz, -w / 2, -h / 2, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}

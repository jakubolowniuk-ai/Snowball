// Dotyk i mysz przez Pointer Events (jedno API dla obu).
// Każdy palec ma swój numer (pointerId), dzięki temu obsługujemy dwa palce naraz:
// jeden na joysticku (ruch), drugi gdziekolwiek indziej (celowanie i rzut).

// Podpina obsługę wskaźnika do canvasa.
// ekranNaPlansze: funkcja zamieniająca współrzędne ekranu na współrzędne planszy.
function podepnijSterowanie(canvas, stan, ekranNaPlansze) {
  let palecPada = null; // numer palca na joysticku (null = nikt)
  let palecCelu = null; // numer palca, który celuje (null = nikt)

  // Punkty z ekranNaPlansze są w oknie ekranu (bez kamery): tak sprawdzamy pad.
  // Celowanie samo przelicza je na punkty świata (z przesunięciem kamery).
  canvas.addEventListener("pointerdown", (e) => {
    if (stan.wMenu) return;
    const p = ekranNaPlansze(e.clientX, e.clientY);

    // Ikona w drugim rogu: przenosi pad na tamtą stronę (gdy kciuk nie trzyma pada)
    if (palecPada === null && naIkoniePada(p)) {
      przelaczStronePada();
      return;
    }
    if (palecPada === null && naPadzie(p)) {
      // Pad można złapać zawsze, także przy ogłuszeniu (zawodnik ruszy, gdy minie)
      palecPada = e.pointerId;
      pad.dotykany = true;
      ustawWychylenie(p);
    } else if (
      !naPadzie(p) &&
      !naIkoniePada(p) &&
      palecCelu === null &&
      graczMozeSterowac(stan) &&
      (stan.gracz.przeladowanie <= 0 || maEfekt(stan.gracz, "miotacz"))
    ) {
      // Celowanie: nie przy ogłuszeniu, nie po końcu poziomu i nie w trakcie przeładowania
      // (z Miotaczem przeładowania nie ma)
      palecCelu = e.pointerId;
      zacznijCelowanie(stan, p);
    } else {
      return; // trzeci palec i kolejne pomijamy
    }
    // Dalej dostajemy ruchy palca, nawet gdy wyjedzie poza canvas albo poza pad
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    const p = ekranNaPlansze(e.clientX, e.clientY);
    if (e.pointerId === palecPada) ustawWychylenie(p);
    // Po trafieniu gra sama przerywa celowanie; wtedy ruchy palca pomijamy
    if (e.pointerId === palecCelu && stan.celowanie) przesunCelowanie(stan, p);
  });

  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerId === palecPada) {
      palecPada = null;
      puscPad(); // gałka wraca na środek, zawodnik staje
    }
    if (e.pointerId === palecCelu) {
      palecCelu = null;
      rzuc(stan, ekranNaPlansze(e.clientX, e.clientY));
    }
  });

  // Przerwany dotyk (np. przyszło powiadomienie): puszczamy pad, rzutu nie ma
  canvas.addEventListener("pointercancel", (e) => {
    if (e.pointerId === palecPada) {
      palecPada = null;
      puscPad();
    }
    if (e.pointerId === palecCelu) {
      palecCelu = null;
      stan.celowanie = null;
    }
  });
}

// --- Celowanie i rzut gracza (palec poza padem) ---

// p: punkt w oknie ekranu. Zapamiętujemy go, bo w Wielkiej arenie kamera się przesuwa,
// a cel ma zostać pod palcem (x, y w świecie liczymy przed każdym krokiem logiki).
function zacznijCelowanie(stan, p) {
  const s = oknoNaSwiat(p);
  // Z Miotaczem: przytrzymany palec strzela seriami (pierwszy strzał od razu)
  const miotacz = maEfekt(stan.gracz, "miotacz");
  stan.celowanie = { oknoX: p.x, oknoY: p.y, x: s.x, y: s.y, czas: 0, miotacz, doStrzalu: 0 };
}

function przesunCelowanie(stan, p) {
  const c = stan.celowanie;
  c.oknoX = p.x;
  c.oknoY = p.y;
  const s = oknoNaSwiat(p);
  c.x = s.x;
  c.y = s.y;
}

// Puszczenie palca celującego (p: punkt w oknie ekranu): rzut w miejsce palca albo anulowanie.
// Przy Miotaczu puszczenie tylko kończy strzelanie (amunicja zostaje).
function rzuc(stan, pOkno) {
  const c = stan.celowanie;
  stan.celowanie = null;
  if (!c || c.miotacz) return;
  const p = oknoNaSwiat(pOkno);

  const g = stan.gracz;
  const d = odleglosc(g.x, g.y, p.x, p.y);
  if (d < j(CONFIG.promienAnulowania)) return; // za blisko zawodnika: anulowane
  wykonajRzut(stan, g, p.x, p.y, c.czas);
}

// --- Joystick (pad) ---

// Stan pada (nie zeruje się między poziomami: kciuk może zostać na padzie).
// wychylX, wychylY: wychylenie gałki od -1 do 1 (długość wektora najwyżej 1)
// lewy: pad w lewym rogu (wybór gracza ikoną, zapamiętany w telefonie)
const pad = { wychylX: 0, wychylY: 0, dotykany: false, lewy: !!ZAPIS.ustawienia.padLewy };

// Środek pada: dolny róg WIDOCZNEGO ekranu (nie pola gry), z marginesem; prawy albo lewy
function pozycjaPada() {
  const odKrawedzi = jSterowania(CONFIG.marginesPadu) + jSterowania(CONFIG.promienPadu);
  const x = pad.lewy ? widoczny.x0 + odKrawedzi : widoczny.x1 - odKrawedzi;
  return { x, y: widoczny.y1 - odKrawedzi };
}

// Ikona w drugim dolnym rogu (tam, gdzie pada nie ma), na wysokości środka pada
// (tuż przy dolnej krawędzi bywała schowana za zaokrąglonym rogiem ekranu, uwaga Jakuba 6.12)
function pozycjaIkonyPada() {
  const r = jSterowania(CONFIG.promienIkonyPadu);
  const odKrawedzi = jSterowania(CONFIG.marginesPadu) + r;
  const x = pad.lewy ? widoczny.x1 - odKrawedzi : widoczny.x0 + odKrawedzi;
  return { x, y: widoczny.y1 - jSterowania(CONFIG.marginesPadu + CONFIG.promienPadu) };
}

// Czy punkt p (jednostki pola, okno ekranu) łapie ikonę? (zapas jak przy padzie)
function naIkoniePada(p) {
  const s = pozycjaIkonyPada();
  return odleglosc(p.x, p.y, s.x, s.y) <= jSterowania(CONFIG.promienIkonyPadu) + jSterowania(CONFIG.promienDotykuPadu);
}

// Dotknięcie ikony: pad przenosi się na jej stronę, ikona na drugą
function przelaczStronePada() {
  pad.lewy = !pad.lewy;
  puscPad();
  ZAPIS.ustawienia.padLewy = pad.lewy;
  zapiszZapis();
}

// Czy punkt p (jednostki pola) łapie pad?
function naPadzie(p) {
  const s = pozycjaPada();
  return odleglosc(p.x, p.y, s.x, s.y) <= jSterowania(CONFIG.promienPadu) + jSterowania(CONFIG.promienDotykuPadu);
}

// Ustawia wychylenie gałki według palca w punkcie p; gałka nie wychodzi poza podstawę
function ustawWychylenie(p) {
  const s = pozycjaPada();
  let wx = (p.x - s.x) / jSterowania(CONFIG.promienPadu);
  let wy = (p.y - s.y) / jSterowania(CONFIG.promienPadu);
  const dl = Math.hypot(wx, wy);
  if (dl > 1) {
    wx /= dl;
    wy /= dl;
  }
  pad.wychylX = wx;
  pad.wychylY = wy;
}

function puscPad() {
  pad.wychylX = 0;
  pad.wychylY = 0;
  pad.dotykany = false;
}


// Przed każdym krokiem logiki: sterowanie gracza do stanu gry (rdzeń nie czyta dotyku).
// Kierunek z pada trafia do stan.gracz.ruch, cel pod palcem przeliczamy na świat (kamera jedzie),
// a widok ekranu (z miejscem pada) do stan.widok.
function przedKrokiem() {
  stan.gracz.ruch = { x: pad.wychylX, y: pad.wychylY };
  if (stan.celowanie) przesunCelowanie(stan, { x: stan.celowanie.oknoX, y: stan.celowanie.oknoY });
  aktualizujWidok();
}

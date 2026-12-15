// Świat, kamera, zamieć, strzałki i menu. Mapa z przekątną (dawna Arena) albo bez (dawna Wielka arena).
// Świat: obszar, po którym chodzą postacie (jednostki pola). Na mapie z przekątną świat = pole gry.
// Kamera: okno wielkości jednego pola, które pokazuje fragment świata.
// stan.kamera.x, stan.kamera.y to lewy górny róg okna w świecie (w Arenie zawsze 0, 0).

const WA = () => CONFIG.tryby.wielkaArena; // skrót do ustawień map bez przekątnej (dawna Wielka arena)

// Mapa bez przekątnej (dawna Wielka arena): kamera za graczem, przeciwnicy podchodzą,
// stanowiska neutralne, zamieć (w Mapach testowych)
function bezPrzekatnej(stan) {
  return !!stan.mapa && !stan.mapa.przekatna;
}

// Granice świata dla obecnego trybu
function ustawSwiat(stan) {
  // Rozmiar świata z mapy (Arena: jedno pole, Wielka arena: kilka pól)
  stan.swiat = { x0: 0, y0: 0, x1: stan.mapa.swiat.szerokosc, y1: stan.mapa.swiat.wysokosc };
  // Pełny świat na starcie (zamieć zwęża stan.swiat, a ten zostaje bez zmian)
  stan.swiatPelny = { ...stan.swiat };
}

// --- Zamieć (Wielka arena) ---
// Po czasDoZwezania sekundach granice świata (stan.swiat) zwężają się liniowo
// przez czasZwezania sekund do rozmiaru jednego pola, w stronę środka świata.

// Zamieć w zadaniu kampanii tylko z modyfikatorem "zamiec" (meta w rogu znikłaby w mgle)
function zamiecWlaczona(stan) {
  return !stan.zadanie || maModyfikator(stan, "zamiec"); // cele.js
}

function postepZamieci(stan) {
  if (!zamiecWlaczona(stan)) return 0;
  const t = stan.czasPoziomu - WA().czasDoZwezania;
  return Math.min(Math.max(t / WA().czasZwezania, 0), 1); // 0 = pełny świat, 1 = jedno pole
}

// Czy punkt jest poza obecnymi granicami (z zapasem)?
function pozaGranica(stan, x, y, zapas) {
  const s = stan.swiat;
  return x < s.x0 - zapas || x > s.x1 + zapas || y < s.y0 - zapas || y > s.y1 + zapas;
}

function chmurkaZamieci(stan, x, y) {
  stan.chmurki.push({
    x,
    y,
    czas: 0,
    obloczek: `assets/efekty/obloczek_sniegu_${1 + Math.floor(los() * 2)}.png`,
    rozbryzg: null,
  });
}

function aktualizujZamiec(stan, dt) {
  if (!bezPrzekatnej(stan)) return;
  // Nowe granice: liniowo od pełnego świata do jednego pola wokół środka
  const p = postepZamieci(stan);
  const P = stan.swiatPelny;
  const sx = (P.x0 + P.x1) / 2;
  const sy = (P.y0 + P.y1) / 2;
  // Przetrwanie: do polaPoZamieci pól (Jakub 10.12), inne mapy: do jednego pola; nie więcej niż pełny świat
  const skala = stan.przetrwanie ? Math.sqrt(CONFIG.przetrwanie.polaPoZamieci) : 1;
  const pw = Math.min(SZEROKOSC_POLA * skala, P.x1 - P.x0) / 2;
  const ph = Math.min(WYSOKOSC_POLA * skala, P.y1 - P.y0) / 2;
  const koniec = { x0: sx - pw, y0: sy - ph, x1: sx + pw, y1: sy + ph };
  for (const k of ["x0", "y0", "x1", "y1"]) stan.swiat[k] = P[k] + (koniec[k] - P[k]) * p;
  if (p <= 0) return;

  // Przeszkody, stanowiska i bonusy poza granicą znikają z chmurką
  usunPrzeszkodyPoza(stan);
  for (const st of stan.stanowiska) {
    if (st.amunicja >= 0 && !st.zniknelo && pozaGranica(stan, st.x, st.y, 0)) {
      st.amunicja = 0; // przeciwnicy od razu je zostawią
      st.zniknelo = true;
      chmurkaZamieci(stan, st.x, st.y - 15);
    }
  }
  stan.stanowiska = stan.stanowiska.filter((st) => !st.zniknelo);
  for (const b of stan.bonusy) if (pozaGranica(stan, b.x, b.y, 0)) chmurkaZamieci(stan, b.x, b.y);
  stan.bonusy = stan.bonusy.filter((b) => !pozaGranica(stan, b.x, b.y, 0));
  usunWiezyczkiPoza(stan);

  // Wiatr: postać poza granicą jest spychana do środka (przez przeszkody, bez obrażeń)
  const v = j(WA().predkoscWiatru) * dt;
  for (const z of wszystkiePostacie(stan)) {
    if (z.wyeliminowany) continue;
    z.wiatr = pozaGranica(stan, z.x, z.y, -PROMIEN_POSTACI);
    if (!z.wiatr) continue;
    const dx = sx - z.x;
    const dy = sy - z.y;
    const d = Math.hypot(dx, dy) || 1;
    z.x += (dx / d) * Math.min(v, d);
    z.y += (dy / d) * Math.min(v, d);
  }
}

// Ostrzeżenie: ostatnie sekundy przed zwężaniem
function ostrzezenieZamieci(stan) {
  if (!bezPrzekatnej(stan) || !zamiecWlaczona(stan)) return false;
  const doZwezania = WA().czasDoZwezania - stan.czasPoziomu;
  return doZwezania > 0 && doZwezania <= WA().ostrzezenieZamieci;
}

// Zamieć na brzegu: poza granicą biała mgła, przy granicy płynne przejście
function rysujZamiec(ctx, stan) {
  if (!bezPrzekatnej(stan) || postepZamieci(stan) <= 0) return;
  const s = stan.swiat;
  const e = widokSwiata();
  const g = j(WA().szerokoscZamieci);
  const mgla = WA().gestoscZamieci;
  const kolor = WA().kolorZamieci; // "r, g, b"
  ctx.save();
  ctx.fillStyle = `rgba(${kolor}, ${mgla})`;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, s.y0 - e.y0); // nad granicą
  ctx.fillRect(e.x0, s.y1, e.x1 - e.x0, e.y1 - s.y1); // pod
  ctx.fillRect(e.x0, s.y0, s.x0 - e.x0, s.y1 - s.y0); // na lewo
  ctx.fillRect(s.x1, s.y0, e.x1 - s.x1, s.y1 - s.y0); // na prawo
  const brzegi = [
    [s.x0, s.y0, s.x0, s.y0 + g, s.x0, s.y0, s.x1 - s.x0, g],
    [s.x0, s.y1, s.x0, s.y1 - g, s.x0, s.y1 - g, s.x1 - s.x0, g],
    [s.x0, s.y0, s.x0 + g, s.y0, s.x0, s.y0, g, s.y1 - s.y0],
    [s.x1, s.y0, s.x1 - g, s.y0, s.x1 - g, s.y0, g, s.y1 - s.y0],
  ];
  for (const [x1, y1, x2, y2, rx, ry, rw, rh] of brzegi) {
    const gr = ctx.createLinearGradient(x1, y1, x2, y2);
    gr.addColorStop(0, `rgba(${kolor}, ${mgla})`);
    gr.addColorStop(1, `rgba(${kolor}, 0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(rx, ry, rw, rh);
  }
  // Płatki śniegu niesione wiatrem w mgle (proste kreski, przesuwają się z czasem)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 2;
  const t = stan.czasPoziomu;
  for (let i = 0; i < 80; i++) {
    const x = e.x0 + ((i * 137.5 + t * 160) % (e.x1 - e.x0));
    const y = e.y0 + ((i * 71.3 + t * 40) % (e.y1 - e.y0));
    if (!pozaGranica(stan, x, y, -g * 0.5)) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10, y + 3);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Kamera ---
// stan.kamera: { x, y } (w stanie gry, bo od niej zależy, kogo przeciwnicy "widzą" na ekranie gracza)

// Gdzie kamera chce być: gracz na środku okna, ale okno nie wychodzi poza świat.
// W trakcie zwężania trzyma się pełnego świata (żeby było widać zamieć),
// po zwężeniu do jednego pola staje w miejscu.
function celKamery(stan) {
  const s = bezPrzekatnej(stan) && postepZamieci(stan) < 1 ? stan.swiatPelny : stan.swiat;
  const x = stan.gracz.x - SZEROKOSC_POLA / 2;
  const y = stan.gracz.y - WYSOKOSC_POLA / 2;
  return {
    x: Math.min(Math.max(x, s.x0), Math.max(s.x0, s.x1 - SZEROKOSC_POLA)),
    y: Math.min(Math.max(y, s.y0), Math.max(s.y0, s.y1 - WYSOKOSC_POLA)),
  };
}

// Kamera od razu na miejscu (start poziomu)
function ustawKamere(stan) {
  if (!bezPrzekatnej(stan)) {
    stan.kamera.x = 0;
    stan.kamera.y = 0;
    return;
  }
  const c = celKamery(stan);
  stan.kamera.x = c.x;
  stan.kamera.y = c.y;
}

// Kamera łagodnie podąża za graczem (im większe wygladzanieKamery, tym szybciej)
function aktualizujKamere(stan, dt) {
  if (!bezPrzekatnej(stan)) return;
  const c = celKamery(stan);
  const k = 1 - Math.exp(-WA().wygladzanieKamery * dt);
  stan.kamera.x += (c.x - stan.kamera.x) * k;
  stan.kamera.y += (c.y - stan.kamera.y) * k;
}

// Punkt z okna ekranu (jednostki pola) na punkt w świecie
function oknoNaSwiat(p) {
  return { x: p.x + stan.kamera.x, y: p.y + stan.kamera.y };
}

// Widoczny fragment świata (cały ekran, razem z marginesami)
function widokSwiata() {
  const w = stan.widok; // widoczny fragment okna (ekran.js wpisuje go do stanu gry)
  return { x0: w.x0 + stan.kamera.x, y0: w.y0 + stan.kamera.y, x1: w.x1 + stan.kamera.x, y1: w.y1 + stan.kamera.y };
}

// Czy punkt świata jest na ekranie (z zapasem)?
function naEkranie(x, y, zapas) {
  const w = widokSwiata();
  return x >= w.x0 - zapas && x <= w.x1 + zapas && y >= w.y0 - zapas && y <= w.y1 + zapas;
}

// --- Start w Wielkiej arenie ---

// Przeciwnicy na linii w lewej górnej części świata (jak w Arenie, ale w większym świecie)
function pozycjePrzeciwnikowWielka(n) {
  const a = stan.mapa.start.przeciwnicy.wartosc; // linia startu z mapy (0 = róg)
  const W = polaSzer(stan.mapa); // w ułamkach szerokości pola
  const H = polaWys(stan.mapa) / CONFIG.ASPECT;
  const pozycje = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    pozycje.push({ x: t * a * W, y: (1 - t) * a * H });
  }
  return pozycje;
}

// --- Przeciwnik w Wielkiej arenie ---

// Rzuca tylko, gdy sam jest w widoku kamery (gracz go widzi) i gracz jest w zasięgu
// (także za przeszkodą: trafi, gdy gracz wychyla się do rzutu)
function mozeRzucicWielka(stan, z) {
  const g = celPrzeciwnika(stan, z); // najbliższy z drużyny przeciwnej (niewidzialny: zapamiętane miejsce)
  if (!g) return false;
  if (!naEkranie(z.x, z.y, j(WA().marginesWidoku))) return false;
  return odleglosc(z.x, z.y, g.x, g.y) <= j(WA().maxOdlegloscRzutuAI);
}

// Idealna odległość od celu w Wielkiej arenie: z przedziału odległości rzutu typu
// (losowana raz i trzymana do następnego rzutu). Postać bez typu: odlegloscAI.
function idealnaOdlegloscWielka(z) {
  const t = z.typ && CONFIG.typy[z.typ];
  if (!t) return j(WA().odlegloscAI);
  if (z.ai.odlRzutu === null) z.ai.odlRzutu = j(losuj(t.odlegloscRzutuMin, t.odlegloscRzutuMax));
  return z.ai.odlRzutu;
}

// Dokąd iść: daleko od gracza - podchodzi, za blisko - cofa się, w sam raz - kręci się w pobliżu
function celWielkiejAreny(stan, z) {
  const g = celPrzeciwnika(stan, z) || z; // brak celu: kręci się w miejscu
  const d = odleglosc(z.x, z.y, g.x, g.y) || 1;
  const idealna = idealnaOdlegloscWielka(z);
  const kx = (z.x - g.x) / d; // kierunek od gracza do przeciwnika
  const ky = (z.y - g.y) / d;
  let x;
  let y;
  if (d > idealna * 1.25 || d < idealna * 0.6) {
    // Punkt na linii gracz-przeciwnik w odległości idealnej, z małym losowym przesunięciem
    const bok = losuj(-0.3, 0.3) * idealna;
    x = g.x + kx * idealna - ky * bok;
    y = g.y + ky * idealna + kx * bok;
  } else {
    const kat = los() * Math.PI * 2;
    const odl = j(CONFIG.wedrowka) * losuj(0.3, 1);
    x = z.x + Math.cos(kat) * odl;
    y = z.y + Math.sin(kat) * odl;
  }
  const cel = { druzyna: z.druzyna, x, y };
  ograniczDoSwojejStrony(cel);
  return cel;
}

// --- Strzałki do przeciwników poza ekranem ---

// Rysowane w oknie ekranu (bez kamery): przy krawędzi, w stronę przeciwnika; złota strzałka do mety
function rysujStrzalki(ctx, stan) {
  if (!bezPrzekatnej(stan)) return;
  for (const z of stan.przeciwnicy) {
    if (z.wyeliminowany || naEkranie(z.x, z.y, 0)) continue;
    rysujStrzalke(ctx, stan, z.x, z.y, CONFIG.kolorZielony, 1);
  }
  // Niebieskie strzałki do leżących rzeczy (cel "zbieranie")
  for (const l of stan.lupy) {
    if (l.typ === "rzecz" && !naEkranie(l.x, l.y, 0)) rysujStrzalke(ctx, stan, l.x, l.y, CONFIG.rzeczy.kolor, 0.8);
    if (l.typ === "przedmiot" && !naEkranie(l.x, l.y, 0)) rysujStrzalke(ctx, stan, l.x, l.y, CONFIG.przedmiot.kolor, 1.5);
  }
  const m = metaPlanszy(stan); // cele.js
  if (m && CONFIG.meta.strzalka && !naEkranie(m.x, m.y, 0)) rysujStrzalke(ctx, stan, m.x, m.y, CONFIG.meta.kolor, 1.5);
}

// Jedna strzałka przy krawędzi ekranu w stronę punktu świata (x, y); wielkosc: mnożnik rozmiaru
function rysujStrzalke(ctx, stan, wx, wy, kolor, wielkosc) {
  const m = j(WA().strzalkaMargines);
  const r = j(WA().strzalkaRozmiar) * wielkosc;
  const srodekX = (widoczny.x0 + widoczny.x1) / 2;
  const srodekY = (widoczny.y0 + widoczny.y1) / 2;
  // Kierunek od środka ekranu do punktu (w oknie ekranu)
  const dx = wx - stan.kamera.x - srodekX;
  const dy = wy - stan.kamera.y - srodekY;
  // Punkt na krawędzi ekranu (z marginesem) w tym kierunku
  const polW = (widoczny.x1 - widoczny.x0) / 2 - m;
  const polH = (widoczny.y1 - widoczny.y0) / 2 - m;
  const k = Math.min(polW / Math.abs(dx || 1e-6), polH / Math.abs(dy || 1e-6));
  ctx.save();
  ctx.translate(srodekX + dx * k, srodekY + dy * k);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = kolor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = r * 0.25;
  ctx.beginPath();
  ctx.moveTo(r * 1.2, 0);
  ctx.lineTo(-r * 0.8, -r * 0.9);
  ctx.lineTo(-r * 0.4, 0);
  ctx.lineTo(-r * 0.8, r * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Menu ---

const menu = document.getElementById("menu");

function pokazMenu(stan) {
  stan.wMenu = true;
  odswiezMenu(); // poziom kampanii, zadania, monety (menu.js)
  stan.kamera.x = 0; // tło za menu bez przesunięcia
  stan.kamera.y = 0;
  menu.style.display = "flex";
  puscPad();
  stan.celowanie = null;
}

// Start gry z menu: nowe losowe ziarno (każda rozgrywka inna; kolejne poziomy idą dalej tym ciągiem).
// zadanie: id zadania kampanii (menu.js; mapa z zadania) albo null (mapa z Map testowych
// albo z adresu ?mapa=, mapy.js)
// tryb (opcjonalnie): { przetrwanie: trudność (config.js → przetrwanie.poziomy) } albo { szybkaMisja: true } (krok 6)
// Najpierw wybór slotów bonusów (sloty.js), potem plansza. tryb.naStart (opcjonalnie): co zapisać
// przy starcie (zużycie powtórki, odliczanie Przetrwania); "Wróć" w wyborze bonusów tego nie robi.
function zacznijMape(stan, poziom = CONFIG.poziomStartowy, zadanie = null, tryb = {}) {
  wybierzSloty((sloty) => zacznijMapeZeSlotami(stan, poziom, zadanie, tryb, sloty));
}

function zacznijMapeZeSlotami(stan, poziom, zadanie, tryb, sloty) {
  if (tryb.naStart) tryb.naStart();
  stan.sloty = sloty; // rodzaje bonusów na pasku (zebrane na planszy dochodzą, lupy.js)
  odswiezPasekZapasu();
  stan.zadanie = zadanie;
  stan.przetrwanie = tryb.przetrwanie ? nowePrzetrwanie(tryb.przetrwanie) : null; // przetrwanie.js
  stan.szybkaMisja = !!tryb.szybkaMisja;
  stan.ekwipunek = statystykiEkwipunku(ZAPIS.ekwipunek); // ekwipunek.js: gracz dostaje je w zacznijPoziom
  stan.skorka = { ...ZAPIS.skorki.wybrane }; // skorki.js: kolor kurtki gracza (element → kolor)
  stan.wMenu = false;
  menu.style.display = "none";
  okienkoMap.style.display = "none";
  zacznijPoziom(stan, poziom, losoweZiarno());
  if (czySamouczek(zadanie)) zacznijSamouczek(stan); // samouczek.js
}

// --- Mapy testowe (krok E8): wszystkie mapy do wyboru, od wybranego poziomu ---
const okienkoMap = document.getElementById("okienkoMap");
let poziomTestowy = CONFIG.poziomStartowy;

function pokazMapyTestowe() {
  const lista = document.getElementById("listaMap");
  lista.innerHTML = "";
  // Rozdział Testy: zadania na mapach testowych (dane/zadania.js), z celem i składem przeciwników
  for (const id of ZADANIA_TESTOWE) {
    if (!zadanieGotowe(id)) continue;
    const b = document.createElement("button");
    b.className = "zadanieTestowe";
    const nazwa = document.createElement("b");
    nazwa.textContent = "🧪 " + ZADANIA[id].nazwa;
    const opis = document.createElement("span");
    opis.textContent = "zadanie testowe";
    b.append(nazwa, opis);
    b.addEventListener("click", () => {
      okienkoMap.style.display = "none";
      zacznijZadanie(stan, id);
    });
    lista.appendChild(b);
  }
  for (const m of mapyTestowe()) {
    const b = document.createElement("button");
    const nazwa = document.createElement("b");
    nazwa.textContent = (m.robocza ? "✱ " : "") + m.nazwa;
    // Opis: rozmiar w polach gry i przekątna (dawniej Arena / Wielka arena)
    const opis = document.createElement("span");
    const rozmiar = `${+polaSzer(m.mapa).toFixed(2)}×${+polaWys(m.mapa).toFixed(2)} pola`;
    opis.textContent = rozmiar + (m.mapa.przekatna ? " · przekątna" : "") + (m.robocza ? " · z edytora" : "");
    b.append(nazwa, opis);
    b.addEventListener("click", () => {
      wybranaMapa = m.mapa;
      zacznijMape(stan, poziomTestowy);
    });
    lista.appendChild(b);
  }
  odswiezPoziomTestowy();
  okienkoMap.style.display = "flex";
}

function odswiezPoziomTestowy() {
  document.getElementById("poziomTestowy").textContent = poziomTestowy;
}

function zmienPoziomTestowy(zmiana) {
  const max = Math.max(...Object.keys(CONFIG.skladPoziomow).map(Number)); // najwyższy opisany poziom (20)
  poziomTestowy = Math.min(max, Math.max(1, poziomTestowy + zmiana));
  odswiezPoziomTestowy();
}

document.getElementById("przyciskMapyTestowe").addEventListener("click", pokazMapyTestowe);
document.getElementById("zamknijMapy").addEventListener("click", () => (okienkoMap.style.display = "none"));
document.getElementById("poziomMniej").addEventListener("click", () => zmienPoziomTestowy(-1));
document.getElementById("poziomWiecej").addEventListener("click", () => zmienPoziomTestowy(1));

// Przyciski nad grą: pauza (pauza.js), "Dalej" i pasek zapasu
function aktualizujPrzyciski(stan) {
  aktualizujPrzyciskPauzy(stan);
  // "Dalej" w czasie zbierania łupów po wygranej
  przyciskDalej.style.display = !stan.wMenu && stan.zbieranie && !stan.koniec ? "block" : "none";
  pasekZapasu.style.display = stan.wMenu ? "none" : "flex";
}

// --- Pasek zapasu bonusów (krok K5): ikona i liczba sztuk; dotknięcie włącza bonus ---
const pasekZapasu = document.getElementById("pasekZapasu");

function odswiezPasekZapasu() {
  pasekZapasu.innerHTML = "";
  const z = zapas();
  for (const t of CONFIG.bonusy.typy) {
    if (!(z[t.id] > 0)) continue;
    if (stan.sloty && !stan.sloty.includes(t.id)) continue; // tylko sloty tej planszy (krok 7a)
    const b = document.createElement("button");
    b.title = t.nazwa;
    if (t.grafika) {
      const img = document.createElement("img");
      img.src = t.grafika;
      img.alt = t.nazwa;
      b.appendChild(img);
    } else {
      b.style.background = t.kolor;
    }
    const ile = document.createElement("span");
    ile.textContent = z[t.id];
    b.appendChild(ile);
    b.addEventListener("click", () => uzyjZZapasu(stan, t.id));
    pasekZapasu.appendChild(b);
  }
}

const przyciskDalej = document.getElementById("przyciskDalej");
przyciskDalej.addEventListener("click", () => {
  if (stan.zbieranie) stan.zbieranie.zostalo = 0;
});

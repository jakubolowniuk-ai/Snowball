// Pętla gry: stały krok logiki (krokCzasu), rysowanie co klatkę ekranu, start gry.

let poprzedniCzas = 0;

// Licznik płynności (adres z ?fps=1): klatki na sekundę i czas logiki oraz rysowania
const pokazFps = new URLSearchParams(location.search).has("fps");
const pomiar = { klatki: [], logika: [], rysowanie: [] }; // ostatnie 60 klatek (ms)
function zapiszPomiar(lista, ms) {
  lista.push(ms);
  if (lista.length > 60) lista.shift();
}
function srednia(lista) {
  return lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : 0;
}
// Rysowane w rogu ekranu, nad grą
function rysujPomiar() {
  const ms = srednia(pomiar.klatki);
  const tekst = `FPS ${ms ? Math.round(1000 / ms) : 0} | klatka ${ms.toFixed(1)} ms | logika ${srednia(pomiar.logika).toFixed(1)} ms | rysowanie ${srednia(pomiar.rysowanie).toFixed(1)} ms | gęstość ${gestoscEkranu} | kawałek terenu max ${Math.round(pomiarKawalkow.max)} ms`;
  ctx.save();
  ctx.font = `${j(0.018)}px sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const x = widoczny.x0 + j(0.01);
  const y = widoczny.y0 + j(0.01);
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x - j(0.005), y - j(0.004), ctx.measureText(tekst).width + j(0.01), j(0.026));
  ctx.fillStyle = "#ffffff";
  ctx.fillText(tekst, x, y);
  ctx.restore();
}

// Czas, który jeszcze nie został policzony krokami logiki (sekundy)
let zaleglyCzas = 0;

// Kroki logiki za czas dt: tyle stałych kroków krokCzasu, ile się mieści; reszta czeka do następnej
// klatki. Mała tolerancja (10% kroku): przy ekranie 60 Hz klatki trwają raz trochę krócej, raz
// trochę dłużej niż krok, a bez tolerancji czasem wypadałyby 0 albo 2 kroki (szarpanie).
function krokiLogiki(dt) {
  const krok = CONFIG.krokCzasu;
  zaleglyCzas += dt;
  while (zaleglyCzas > krok * 0.9) {
    przedKrokiem(); // sterowanie gracza do stanu gry (input.js)
    aktualizuj(krok);
    zaleglyCzas -= krok;
    if (stan.wMenu) zaleglyCzas = 0; // np. koniec gry przeniósł do menu
  }
}

// Mapa się ładuje: kawałki terenu lub ścian na ekranie nie są jeszcze zbudowane (warstwaTla.js).
// Wtedy gra stoi, a napis "Ładowanie..." zostaje, aż ekran będzie gotowy.
let ladowanieMapy = false;

function klatka(teraz) {
  // Czas od poprzedniej klatki w sekundach (max 0,1 s, gdy karta była w tle)
  const dt = Math.min((teraz - poprzedniCzas) / 1000, 0.1);
  if (pokazFps) zapiszPomiar(pomiar.klatki, teraz - poprzedniCzas);
  poprzedniCzas = teraz;

  sprawdzRozmiarEkranu(); // ekran.js: po obrocie albo zmianie paska systemu
  // Tło na osobnej warstwie (rysowane od nowa tylko po zmianie) i budowa kawałków z limitem czasu
  const b = CONFIG.budowaKawalkow;
  aktualizujWarstweTla(performance.now() + (ladowanieMapy ? b.przyLadowaniu : b.wGrze));
  wyczyscPlansze();
  // Ładowanie zaczyna się, gdy brakuje czegoś na ekranie, a kończy, gdy gotowa jest cała warstwa tła
  ladowanieMapy = !stan.wMenu && !widokGotowy(ladowanieMapy);
  if (ladowanieMapy) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 20, 45, 0.35)";
    ctx.fillRect(widoczny.x0, widoczny.y0, widoczny.x1 - widoczny.x0, widoczny.y1 - widoczny.y0);
    rysujNapis(ctx, "Ładowanie...");
    ctx.restore();
  } else if (!stan.wMenu) {
    const t0 = performance.now();
    if (!graWstrzymana()) krokiLogiki(dt); // pauza albo ekran wyniku: plansza stoi (pauza.js)
    sprawdzDialogi(stan); // dialog.js: rozmowa w trakcie gry (telefon od mamy, kartka)
    if (stan.koniec && stan.koniec.zakonczona && !wynikPokazany) pokazWynik(stan); // wynik.js
    if (!stan.koniec && wynikPokazany) wynikPokazany = false; // nowa plansza po "Jeszcze raz" ruszyła
    const t1 = performance.now();
    rysujScene(ctx, stan);
    if (pokazFps) {
      zapiszPomiar(pomiar.logika, t1 - t0);
      zapiszPomiar(pomiar.rysowanie, performance.now() - t1);
    }
  }
  if (pokazFps) rysujPomiar();
  aktualizujPrzyciski(stan);
  requestAnimationFrame(klatka);
}

// Start: ekran, sterowanie i pierwszy poziom pod menu (stan gry musi istnieć do rysowania tła)
dopasujDoEkranu();
aktualizujWidok();
podepnijSterowanie(canvas, stan, ekranNaPlansze);
zacznijPoziom(stan, 1);

// Najpierw napis "Ładowanie...", gra rusza po wczytaniu wszystkich obrazków
aktualizujWarstweTla();
rysujNapis(ctx, "Ładowanie...");
wczytajObrazy(() => {
  // Adres z ?mapa=nazwa (np. z edytora): gra startuje od razu na tej mapie, bez menu
  const mapaZAdresu = MAPY[new URLSearchParams(location.search).get("mapa")];
  if (mapaZAdresu) zacznijMape(stan);
  else pokazMenu(stan); // po wczytaniu: menu z wyborem trybu
  poprzedniCzas = performance.now();
  requestAnimationFrame(klatka);
});

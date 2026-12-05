// Strefy zasadzek (krok 3b): gdy gracz wejdzie w strefę, z miejsca wejścia wychodzi grupa przeciwników.
// Miejsca stref i wejść są w mapie (strefy: [{ id, x, y, szer, wys }], wejscia: [{ id, x, y }],
// ułamki szerokości pola, x, y = lewy górny róg strefy). Kto wychodzi, jest w zadaniu
// (grupy: [{ strefa, wejscie, sklad, powrot }]). Każda grupa wychodzi raz. Grupa z powrot: true
// czeka na drogę powrotną (gracz niesie przedmiot, cel "przedmiot"), pozostałe działają od startu.
// W grze strefy i wejścia są niewidoczne. Logika bez rysowania, losowanie tylko przez los().

// Grupy zadania (pusta lista dla planszy spoza kampanii)
function grupyPlanszy(stan) {
  return (stan.zadanie && ZADANIA[stan.zadanie].grupy) || [];
}

// Start planszy: żadna grupa jeszcze nie wyszła; brakujące strefy i wejścia = błąd w konsoli
function zacznijStrefy(stan) {
  stan.grupyWyszly = []; // numery grup (indeksy w grupy zadania), które już wyszły
  const strefy = stan.mapa.strefy || [];
  const wejscia = stan.mapa.wejscia || [];
  for (const g of grupyPlanszy(stan)) {
    if (!strefy.some((s) => s.id === g.strefa)) console.error(`Zadanie ${stan.zadanie}: mapa nie ma strefy "${g.strefa}"`);
    if (!wejscia.some((w) => w.id === g.wejscie)) console.error(`Zadanie ${stan.zadanie}: mapa nie ma wejścia "${g.wejscie}"`);
  }
}

// Czy punkt (jednostki świata) leży w strefie (ułamki szerokości pola)?
function wStrefie(s, x, y) {
  return x >= j(s.x) && x <= j(s.x + s.szer) && y >= j(s.y) && y <= j(s.y + s.wys);
}

// Co krok: gracz w strefie wywołuje jej grupy (te, które już mogą wyjść)
function aktualizujStrefy(stan) {
  const grupy = grupyPlanszy(stan);
  if (!grupy.length) return;
  const g = stan.gracz;
  if (g.wyeliminowany) return;
  grupy.forEach((grupa, i) => {
    if (stan.grupyWyszly.includes(i)) return;
    if (grupa.powrot && !g.niesiePrzedmiot) return; // grupa powrotu: tylko gdy gracz niesie przedmiot
    const s = (stan.mapa.strefy || []).find((x) => x.id === grupa.strefa);
    if (!s || !wStrefie(s, g.x, g.y)) return;
    stan.grupyWyszly.push(i);
    wypuscGrupe(stan, grupa);
  });
}

// Grupa wychodzi z miejsca wejścia: przeciwnicy w małym kółku wokół niego, od razu na planszy
// (bez kolejki maxNaraz), bez czekania na napis z początku planszy
function wypuscGrupe(stan, grupa) {
  const w = (stan.mapa.wejscia || []).find((x) => x.id === grupa.wejscie);
  if (!w) return;
  const typy = typyZeSkladu(grupa.sklad || []);
  const r = CONFIG.strefy.rozrzutGrupy;
  typy.forEach((wpis, i) => {
    const kat = (i / typy.length) * Math.PI * 2;
    const start = typy.length > 1 ? { x: w.x + Math.cos(kat) * r, y: w.y + Math.sin(kat) * r } : { x: w.x, y: w.y };
    const p = nowyPrzeciwnik(stan, wpis, start);
    p.ai.przerwa -= CONFIG.czasNapisuLevel; // jak wejście z kolejki: napis "Level N" już minął
    stan.przeciwnicy.push(p);
  });
}

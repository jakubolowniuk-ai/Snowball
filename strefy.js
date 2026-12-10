// Strefy zasadzek (krok 3b): gdy gracz wejdzie w strefę, z miejsca wejścia wychodzi grupa przeciwników.
// Miejsca stref i wejść są w mapie (strefy: [{ id, x, y, szer, wys }], wejscia: [{ id, x, y }],
// ułamki szerokości pola, x, y = lewy górny róg strefy). Kto wychodzi, jest w zadaniu
// (grupy: [{ strefa, wejscie, sklad, powrot }]). Każda grupa wychodzi raz. Grupa z powrot: true
// czeka na drogę powrotną (gracz niesie przedmiot albo był na mecie, cele.js), pozostałe działają od startu.
// Dopływ (krok 9b): zadanie z polem doplyw { odstep: [min, max] s, typy, zycia } dostaje nowego
// przeciwnika co chwilę, z losowego miejsca wejścia mapy (bez wejść: lewy górny róg, jak Przetrwanie);
// z ilu: tylu naraz, a z zKazdejStrony: true zza różnych krawędzi ekranu gracza (krok 9d).
// W grze strefy i wejścia są niewidoczne. Logika bez rysowania, losowanie tylko przez los().

// Grupy zadania (pusta lista dla planszy spoza kampanii)
function grupyPlanszy(stan) {
  return (stan.zadanie && ZADANIA[stan.zadanie].grupy) || [];
}

// Start planszy: żadna grupa jeszcze nie wyszła; brakujące strefy i wejścia = błąd w konsoli
function zacznijStrefy(stan) {
  stan.grupyWyszly = []; // numery grup (indeksy w grupy zadania), które już wyszły
  const d = doplywPlanszy(stan);
  stan.doNastepnego = d ? d.odstep[1] : 0; // sekundy do następnego przeciwnika z dopływu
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
    if (grupa.powrot && !drogaPowrotna(stan)) return; // grupa powrotu: tylko w drodze powrotnej (cele.js)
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

// Dopływ przeciwników zadania albo null
function doplywPlanszy(stan) {
  return (stan.zadanie && ZADANIA[stan.zadanie].doplyw) || null;
}

// Co krok: nowy przeciwnik z dopływu co odstep sekund (losowo między min a max), aż do końca planszy
function aktualizujDoplyw(stan, dt) {
  const d = doplywPlanszy(stan);
  if (!d || stan.koniec || stan.czasPoziomu < CONFIG.czasNapisuLevel) return;
  stan.doNastepnego -= dt;
  if (stan.doNastepnego > 0) return;
  stan.doNastepnego = losuj(d.odstep[0], d.odstep[1]);
  const typ = d.typy[Math.floor(los() * d.typy.length)];
  const wejscia = stan.mapa.wejscia || [];
  // Z każdej strony: boki w losowej kolejności (tasowanie), każdy nowy przeciwnik z innego
  const boki = ["gora", "dol", "lewo", "prawo"];
  for (let i = boki.length - 1; i > 0; i--) {
    const k = Math.floor(los() * (i + 1));
    [boki[i], boki[k]] = [boki[k], boki[i]];
  }
  for (let i = 0; i < (d.ilu || 1); i++) {
    const typ = d.typy[Math.floor(los() * d.typy.length)];
    const start = d.zKazdejStrony
      ? zaKrawedziaEkranu(stan, boki[i % 4])
      : wejscia.length
        ? wejscia[Math.floor(los() * wejscia.length)]
        : miejsceWejscia(stan); // przetrwanie.js
    const p = nowyPrzeciwnik(stan, { typ, zycia: d.zycia || 1 }, { x: start.x, y: start.y });
    p.ai.przerwa -= CONFIG.czasNapisuLevel;
    stan.przeciwnicy.push(p);
  }
  usunDawnoLezacych(stan); // przetrwanie.js: na planszy zostaje maxLezacych wyeliminowanych
}

// Punkt tuż za krawędzią widoku gracza (bok: "gora", "dol", "lewo", "prawo"), losowo wzdłuż niej,
// ale w świecie (gdy widok sięga brzegu świata: na brzegu). Ułamki szerokości pola, jak starty map.
function zaKrawedziaEkranu(stan, bok) {
  const w = widokSwiata(); // tryby.js
  const s = stan.swiat;
  const m = PROMIEN_POSTACI * 2;
  let x = w.x0 + los() * (w.x1 - w.x0);
  let y = w.y0 + los() * (w.y1 - w.y0);
  if (bok === "gora") y = w.y0 - m;
  if (bok === "dol") y = w.y1 + m;
  if (bok === "lewo") x = w.x0 - m;
  if (bok === "prawo") x = w.x1 + m;
  x = Math.min(Math.max(x, s.x0 + m), s.x1 - m);
  y = Math.min(Math.max(y, s.y0 + m), s.y1 - m);
  return { x: x / SZEROKOSC_POLA, y: y / SZEROKOSC_POLA };
}

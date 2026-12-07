// Przetrwanie (krok 6, brief 4.12): wielka mapa, przeciwnicy dochodzą co chwilę bez końca, po
// czasDoZwezania s zamieć (tryby.js). Koniec, gdy gracz padnie; nagroda rośnie z czasem przetrwania.
// Logika bez rysowania i bez zapisu: stan.przetrwanie ustawia menu (typy z poziomu kampanii).
// Odczekanie między grami i nagroda w monetach: przetrwanieDostepne, nagrodaPrzetrwania (zapis w menu.js).

// stan.przetrwanie na start: { typy: lista typów przeciwników (trudność z poziomu kampanii), doNastepnego }
function nowePrzetrwanie(typy) {
  return { typy, doNastepnego: CONFIG.przetrwanie.odstepMax };
}

// Skład na start planszy: kilku przeciwników z pierwszego typu
function skladPrzetrwania(stan) {
  const P = CONFIG.przetrwanie;
  return [{ typ: stan.przetrwanie.typy[0], ile: P.naStart, zycia: P.zycia }];
}

// Miejsce wejścia nowego przeciwnika: lewy górny róg obecnego świata (zamieć go przesuwa),
// losowo w kwadracie o boku rozrzutWejscia. Zwraca punkt w ułamkach pola (jak starty map).
function miejsceWejscia(stan) {
  const s = stan.swiat;
  const m = PROMIEN_POSTACI * 2;
  const bok = j(CONFIG.przetrwanie.rozrzutWejscia);
  const x = s.x0 + m + los() * bok;
  const y = s.y0 + m + los() * bok;
  return { x: x / SZEROKOSC_POLA, y: y / SZEROKOSC_POLA };
}

// Co klatkę: odliczanie do następnego przeciwnika; limit naraz (maxNaraz, 0 = bez limitu)
function aktualizujPrzetrwanie(stan, dt) {
  const p = stan.przetrwanie;
  if (!p) return;
  const P = CONFIG.przetrwanie;
  usunDawnoLezacych(stan);
  const zywych = stan.przeciwnicy.filter((z) => !z.wyeliminowany).length;
  if (P.maxNaraz && zywych >= P.maxNaraz) return;
  p.doNastepnego -= dt;
  if (p.doNastepnego > 0) return;
  p.doNastepnego = losuj(P.odstepMin, P.odstepMax);
  const typ = p.typy[Math.floor(los() * p.typy.length)];
  const z = nowyPrzeciwnik(stan, { typ, zycia: P.zycia }, miejsceWejscia(stan));
  stan.przeciwnicy.push(z);
}

// Wyeliminowani leżą na planszy; w długim Przetrwaniu zostawiamy tylko maxLezacych ostatnich
// (mniej do rysowania i do przeglądania co klatkę)
function usunDawnoLezacych(stan) {
  const lezacy = stan.przeciwnicy.filter((z) => z.wyeliminowany);
  const nadmiar = lezacy.length - CONFIG.przetrwanie.maxLezacych;
  if (nadmiar <= 0) return;
  const usun = new Set(lezacy.slice(0, nadmiar));
  stan.przeciwnicy = stan.przeciwnicy.filter((z) => !usun.has(z));
}

// Nagroda w monetach za czas przetrwania (sekundy): rośnie szybciej niż czas
function nagrodaPrzetrwania(czas) {
  const P = CONFIG.przetrwanie;
  const minuty = czas / 60;
  return Math.floor(minuty * P.monetyNaMinute * (1 + P.wzrostNagrody * minuty));
}

// Czas jako "1:05"
function czasMinuty(czas) {
  const s = Math.floor(czas);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

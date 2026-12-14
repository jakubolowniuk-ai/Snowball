// Przetrwanie (krok 6, brief 4.12): wielka mapa, przeciwnicy dochodzą co chwilę bez końca, po
// czasDoZwezania s zamieć (tryby.js). Koniec, gdy gracz padnie; nagroda rośnie z czasem przetrwania.
// Logika bez rysowania i bez zapisu: stan.przetrwanie ustawia menu (trudność z poziomu kampanii).
// Odczekanie między grami i nagroda w monetach: przetrwanieDostepne, nagrodaPrzetrwania (zapis w menu.js).

// stan.przetrwanie na start: { poziom: trudność z poziomu kampanii (config.js → przetrwanie.poziomy,
// kopia, żeby stan dał się zapisać do JSON), doNastepnego }
function nowePrzetrwanie(poziom) {
  return { poziom: JSON.parse(JSON.stringify(poziom)), doNastepnego: CONFIG.przetrwanie.tempo[0].odstep };
}

// Trudność dla id poziomu kampanii; poziom bez wpisu bierze ostatni wpis (dalsze poziomy jeszcze nie ustalone)
function poziomPrzetrwania(id) {
  const p = CONFIG.przetrwanie.poziomy;
  return p[id] || Object.values(p)[Object.values(p).length - 1];
}

// Szansa lepszego koloru i +1 życia w chwili czas (s): 0 przed zamiecią, potem co wzrost.co s o krok
function szansaWzrostu(czas) {
  const W = CONFIG.przetrwanie.wzrost;
  const od = CONFIG.tryby.wielkaArena.czasDoZwezania; // zamieć
  if (czas < od) return 0;
  return Math.min(W.maxSzansy, (Math.floor((czas - od) / W.co) + 1) * W.krok);
}

// Nowy przeciwnik Przetrwania: kolor według udziałów poziomu, po zamieci z szansą lepszy kolor
// (o jeden, a z drugim losowaniem o dwa) i +1 życie. czas: sekundy planszy. Zwraca wpis składu { typ, zycia }.
function losujPrzeciwnikaPrzetrwania(stan, czas) {
  const P = CONFIG.przetrwanie;
  const { kolory, zycia } = stan.przetrwanie.poziom;
  const typy = Object.keys(kolory);
  let r = los() * typy.reduce((s, t) => s + kolory[t], 0);
  let typ = typy[typy.length - 1];
  for (const t of typy) {
    r -= kolory[t];
    if (r < 0) {
      typ = t;
      break;
    }
  }
  let ile = zycia[typ] || 1;
  const szansa = szansaWzrostu(czas);
  if (szansa > 0) {
    const kol = P.kolejnosc;
    const najlepszy = Math.max(...typy.map((t) => kol.indexOf(t)));
    const granica = Math.min(kol.length - 1, najlepszy + P.wzrost.kolorowPonad);
    let i = kol.indexOf(typ);
    if (los() < szansa) {
      i++;
      if (los() < szansa) i++; // przy dłuższej grze nawet o dwa
    }
    typ = kol[Math.min(Math.max(i, kol.indexOf(typ)), granica)];
    if (los() < szansa) ile++;
    ile = Math.min(ile, P.wzrost.maxZyc);
  }
  return { typ, zycia: ile };
}

// Skład na start planszy: naStart przeciwników wylosowanych jak nowi
function skladPrzetrwania(stan) {
  const sklad = [];
  for (let i = 0; i < CONFIG.przetrwanie.naStart; i++) sklad.push({ ...losujPrzeciwnikaPrzetrwania(stan, 0), ile: 1 }); // start planszy: czas 0
  return sklad;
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

// Co klatkę: odliczanie do następnych przeciwników (tempo rośnie z czasem); limit naraz (maxNaraz, 0 = bez limitu)
function aktualizujPrzetrwanie(stan, dt) {
  const p = stan.przetrwanie;
  if (!p) return;
  const P = CONFIG.przetrwanie;
  usunDawnoLezacych(stan);
  const zywych = stan.przeciwnicy.filter((z) => !z.wyeliminowany).length;
  if (P.maxNaraz && zywych >= P.maxNaraz) return;
  p.doNastepnego -= dt;
  if (p.doNastepnego > 0) return;
  const tempo = tempoPrzetrwania(stan);
  p.doNastepnego = tempo.odstep;
  for (let i = 0; i < tempo.ilu; i++) {
    stan.przeciwnicy.push(nowyPrzeciwnik(stan, losujPrzeciwnikaPrzetrwania(stan, stan.czasPoziomu), miejsceWejscia(stan)));
  }
}

// Obecne tempo: ostatni wpis z CONFIG.przetrwanie.tempo, którego "od" już minęło
function tempoPrzetrwania(stan) {
  let wynik = CONFIG.przetrwanie.tempo[0];
  for (const t of CONFIG.przetrwanie.tempo) if (stan.czasPoziomu >= t.od) wynik = t;
  return wynik;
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

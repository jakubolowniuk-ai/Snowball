// Rdzeń gry: stan planszy, postacie, śnieżki, trafienia, ruch i krok logiki (aktualizuj).
// Bez canvasa i bez dotyku: ten sam kod może kiedyś działać na serwerze.
// Odległość dwóch punktów
function odleglosc(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Nowy numer (id) obiektu planszy: postaci, wieżyczki, śnieżki, bonusu. Zamiast trzymać
// w jednym obiekcie drugi obiekt (np. śnieżka → rzucający), trzymamy jego numer, więc stan gry
// da się zapisać do JSON (tekstowy zapis danych) i odtworzyć.
function noweId(stan) {
  stan.nastepneId = (stan.nastepneId || 0) + 1;
  return stan.nastepneId;
}

// Nowa postać na starcie poziomu
function nowaPostac(druzyna, start) {
  return {
    id: noweId(stan),
    druzyna,
    x: j(start.x),
    y: j(start.y),
    trafienia: 0, // liczą się przez cały poziom
    ogluszenie: 0, // ile sekund ogłuszenia zostało (0 = nieogłuszony)
    przeladowanie: 0, // ile sekund przeładowania zostało (0 = może rzucać)
    przeladowanieCalosc: 0, // ile trwało całe obecne przeładowanie (do rysowania postępu)
    bonusy: [], // aktywne bonusy postaci: { typ, pozostalo }
    wyeliminowany: false,
    // Wspólne ustawienia (gracz i przeciwnicy ze starej tabeli); typ przeciwnika je zmienia
    kolor: druzyna === "czerwoni" ? CONFIG.kolorGracza : CONFIG.kolorPrzeciwnika, // kolor atlasu
    maxTrafien: CONFIG.trafieniaDoEliminacji, // tyle trafień eliminuje (liczba żyć)
    czasOgluszenia: CONFIG.czasOgluszenia,
    mnoznikPredkosci: 1,
    mnoznikPrzeladowania: 1,
  };
}

// Przeciwnik dostaje typ: kolor, ogłuszenie, prędkość, przeładowanie.
// Życia (maxTrafien) nie są w typie: ustawia je wpis składu poziomu albo bonus Sojusznik.
function ustawTyp(z, typId) {
  const t = CONFIG.typy[typId];
  z.typ = typId;
  z.kolor = t.kolor;
  z.czasOgluszenia = t.czasOgluszenia;
  z.mnoznikPredkosci = t.mnoznikPredkosci;
  z.mnoznikPrzeladowania = t.mnoznikPrzeladowania;
}

// Parametry zachowania przeciwnika (AI) z jego typu
function parametryPrzeciwnika(stan, z) {
  return CONFIG.typy[z.typ];
}

// Skład przeciwników planszy: z zadania kampanii (dane/zadania.js) albo, w Mapach testowych,
// skład poziomu testowego z config.js. Poziom bez wpisu w skladPoziomow bierze skład najbliższego niższego.
function skladPlanszy(stan) {
  if (stan.zadanie) return ZADANIA[stan.zadanie].sklad;
  if (stan.przetrwanie) return skladPrzetrwania(stan); // przetrwanie.js
  const numery = Object.keys(CONFIG.skladPoziomow).map(Number).filter((n) => n <= stan.poziom);
  return CONFIG.skladPoziomow[Math.max(...numery)];
}

// Lista przeciwników ze składu: { typ, zycia } (np. [{ typ: "zielony", zycia: 1 }, ...])
function typyZeSkladu(sklad) {
  // Wpisy przeplatane, od ostatniego wpisu (najnowszy kolor) do pierwszego, żeby przy limicie
  // maxNaraz najnowsze kolory były na planszy od startu, a w kolejce czekały Zielone (decyzja Jakuba 27.11)
  const lista = [];
  const zostalo = sklad.map(({ typ, ile, zycia }) => ({ typ, ile, zycia })).reverse();
  while (zostalo.some((s) => s.ile > 0)) {
    for (const s of zostalo) {
      if (s.ile > 0) {
        lista.push({ typ: s.typ, zycia: s.zycia });
        s.ile -= 1;
      }
    }
  }
  return lista;
}

// Wszystkie postacie: gracze, ich sojusznicy (bonus Sojusznik) i przeciwnicy
function wszystkiePostacie(stan) {
  return [...stan.gracze, ...stan.sojusznicy, ...stan.przeciwnicy];
}

// Postać albo wieżyczka o numerze id (także wyeliminowana), albo null
function obiektPoId(stan, id) {
  return wszystkiePostacie(stan).find((z) => z.id === id) || stan.wiezyczki.find((w) => w.id === id) || null;
}

// Czy postać z jest graczem (sterowanym przez człowieka, nie przez komputer)?
function jestGraczem(z) {
  return !!z.gracz;
}

// Stan gry (wypełnia go zacznijPoziom). wMenu: widać menu.
// gracze: lista graczy (dziś jeden), lokalny: numer na liście gracza z tego telefonu.
// Cały stan da się zapisać do JSON: zapisStanu() i wczytajStan() (bez obiektów przeglądarki).
// zadanie: id zadania kampanii (dane/zadania.js) albo null (Mapy testowe).
const stan = { wMenu: true, zadanie: null, gracze: [], lokalny: 0, kamera: { x: 0, y: 0 } };
// stan.gracz: skrót do gracza z tego telefonu (nie zapisuje się w JSON, bo to ten sam obiekt co w liście)
Object.defineProperty(stan, "gracz", { get: () => stan.gracze[stan.lokalny], enumerable: false });

// Stan gry jako tekst JSON (do testów, a później do serwera)
function zapisStanu() {
  return JSON.stringify(stan);
}

// Odtwarza stan z tekstu JSON. Gdy mapa się nie zmieniła, zostaje ten sam obiekt mapy
// (rysowanie terenu i ścian rozpoznaje mapę po obiekcie i nie buduje ich od nowa).
function wczytajStan(tekst) {
  const mapa = stan.mapa;
  const dane = JSON.parse(tekst);
  for (const k of Object.keys(stan)) if (!(k in dane)) delete stan[k];
  Object.assign(stan, dane);
  if (mapa && JSON.stringify(mapa) === JSON.stringify(stan.mapa)) stan.mapa = mapa;
}

// Pozycje startowe n przeciwników w Arenie: rzędy równoległe do przekątnej w lewym górnym
// trójkącie. Pierwszy rząd na liniaPrzeciwnikow, kolejne bliżej rogu (co odstepRzedow),
// najwyżej maxWRzedzie w rzędzie i tyle, ile się zmieści przy minOdstep; rzędy nieparzyste
// przesunięte o pół odstępu (naprzemiennie).
function pozycjePrzeciwnikow(n) {
  const wysokosc = 1 / CONFIG.ASPECT; // wysokość pola jako ułamek szerokości
  const r = CONFIG.rozmiarPostaci / 2; // promień postaci (ułamek szerokości): zapas od brzegu
  const odstep = CONFIG.minOdstep * CONFIG.rozmiarPostaci;
  const pozycje = [];
  const linia = stan.mapa.start.przeciwnicy.wartosc; // pierwszy rząd z mapy
  let a = linia;
  for (let rzad = 0; pozycje.length < n; rzad++, a -= CONFIG.odstepRzedow) {
    // Brak miejsca w trójkącie (bardzo dużo przeciwników): kolejni znów od pierwszego rzędu
    if (a < 4 * CONFIG.rozmiarPostaci) a = linia - CONFIG.odstepRzedow / 2;
    // Punkt rzędu: (t × a, (1 - t) × a × wysokosc); t tylko tam, gdzie postać nie dotyka brzegu
    const tMin = r / a;
    const tMax = 1 - r / (a * wysokosc);
    const dlugosc = Math.max(tMax - tMin, 0) * Math.hypot(a, a * wysokosc);
    const miesci = Math.floor(dlugosc / odstep - 0.5);
    const ile = Math.max(1, Math.min(n - pozycje.length, CONFIG.maxWRzedzie, miesci));
    const przesuniecie = rzad % 2 ? 0.5 : 0; // rzędy nieparzyste o pół miejsca dalej
    for (let i = 0; i < ile; i++) {
      const t = tMin + (tMax - tMin) * ((i + 0.5 + przesuniecie) / (ile + 0.5));
      pozycje.push({ x: t * a, y: (1 - t) * a * wysokosc });
    }
  }
  return pozycje;
}

// Ustawia wszystko od nowa na początek poziomu o numerze "poziom".
// ziarno: liczba startowa losowości (losowosc.js). Bez niej losowość idzie dalej tym samym ciągiem
// (następny poziom po wygranej), a gdy jeszcze go nie ma, ziarno jest losowe.
function zacznijPoziom(stan, poziom, ziarno) {
  if (ziarno !== undefined || stan.los === undefined) ustawZiarno(stan, ziarno);
  stan.poziom = poziom;
  stan.samouczek = null; // samouczek włącza tryby.js (zacznijMape) dla zadania z samouczkiem
  // Układ planszy z pliku mapy (mapy/*.js): mapa zadania kampanii albo mapa wybrana w Mapach testowych
  // Przetrwanie: mapa z config.js (przetrwanie.js)
  stan.mapa = stan.zadanie
    ? przygotujMape(MAPY[ZADANIA[stan.zadanie].mapa])
    : stan.przetrwanie
      ? przygotujMape(MAPY[CONFIG.przetrwanie.mapa])
      : mapaTestowa(); // mapy.js
  const bledy = bledyMapy(stan.mapa);
  if (bledy.length) console.error("Błędy mapy: " + bledy.join("; "));
  ustawSwiat(stan); // Arena: świat = pole; Wielka arena: większy świat
  zacznijPrzeszkody(stan); // wszystkie dekoracje i ściany z powrotem (zamieć mogła je usunąć)
  const wielka = bezPrzekatnej(stan);
  const gracz = nowaPostac("czerwoni", stan.mapa.start.gracz);
  gracz.gracz = true;
  ubierzGracza(stan, gracz); // statystyki ekwipunku (ekwipunek.js), gdy stan.ekwipunek jest ustawiony
  if (stan.skorka && stan.skorka.kurtka) gracz.kolor = stan.skorka.kurtka; // skórka: atlas w kolorze kurtki
  stan.gracze = [gracz];
  stan.lokalny = 0;
  stan.sojusznicy = []; // sojusznicy gracza (bonus Sojusznik), nowy poziom ich usuwa
  const typy = typyZeSkladu(skladPlanszy(stan));
  const ilu = !typy.length ? 0 : wielka ? Math.max(1, Math.round(typy.length * CONFIG.tryby.wielkaArena.mnoznikPrzeciwnikow)) : typy.length;
  const pozycje = wielka ? pozycjePrzeciwnikowWielka(ilu) : pozycjePrzeciwnikow(ilu);
  // Wszyscy przeciwnicy poziomu; pierwszych maxNaraz wchodzi od razu, reszta czeka w kolejce
  const wszyscy = pozycje.map((p, i) => nowyPrzeciwnik(stan, typy[i % typy.length], p));
  const naraz = CONFIG.maxNaraz || wszyscy.length;
  stan.przeciwnicy = wszyscy.slice(0, naraz);
  stan.kolejka = wszyscy.slice(naraz);
  stan.doWejscia = CONFIG.opoznienieWejscia;
  stan.czasPoziomu = 0; // ile sekund trwa obecny poziom
  stan.celowanie = null; // { x, y, czas } gdy palec celuje; czas = ile sekund ładuje się siła
  stan.sniezki = []; // śnieżki w locie
  stan.chmurki = []; // białe chmurki po trafieniach
  stan.koniec = null; // { wynik: "wygrana" | "przegrana", czas } po końcu poziomu
  stan.zdobyte = { monety: 0, bonusy: {}, przedmioty: [] }; // co gracz zebrał na tej planszy (ekran wyniku)
  zacznijStanowiska(stan); // stos i armatka z pełną amunicją
  zacznijBonusy(stan); // bonusy na planszy znikają, licznik od nowa
  zacznijLupy(stan); // łupy z poprzedniego poziomu znikają
  zacznijCel(stan, [...stan.przeciwnicy, ...stan.kolejka]); // np. rzeczy do zebrania (cele.js)
  ustawKamere(stan);
}

// Nowy przeciwnik z wpisu składu { typ, zycia } w punkcie start (ułamki szerokości pola)
function nowyPrzeciwnik(stan, wpis, start) {
  const p = nowaPostac("zieloni", start);
  ustawTyp(p, wpis.typ);
  p.maxTrafien = wpis.zycia; // życia ze składu poziomu
  ograniczDoSwojejStrony(p); // nie za blisko brzegu
  wypchnijZPrzeszkod(p); // nie w środku dekoracji
  p.ai = nowyStanAI(parametryPrzeciwnika(stan, p));
  return p;
}

// Miękkie odpychanie: dwaj żywi przeciwnicy bliżej niż rozmiarPostaci rozsuwają się powoli.
// Sojusznik gracza odsuwa się od gracza (gracz się nie przesuwa).
function odepchnijPrzeciwnikow(stan, dt) {
  const g = stan.gracz;
  for (const s of stan.sojusznicy) {
    if (s.wyeliminowany || g.wyeliminowany) continue;
    const dx = s.x - g.x || 1; // ten sam punkt: w poziomie
    const dy = s.y - g.y;
    const d = Math.hypot(dx, dy);
    if (d >= j(CONFIG.rozmiarPostaci)) continue;
    const przesun = (j(CONFIG.rozmiarPostaci) - d) * Math.min(1, CONFIG.odpychaniePrzeciwnikow * dt);
    s.x += (dx / d) * przesun;
    s.y += (dy / d) * przesun;
    ograniczDoSwojejStrony(s);
    wypchnijZPrzeszkod(s);
  }
  const zywi = stan.przeciwnicy.filter((p) => !p.wyeliminowany);
  const min = j(CONFIG.rozmiarPostaci);
  const k = Math.min(1, CONFIG.odpychaniePrzeciwnikow * dt);
  for (let i = 0; i < zywi.length; i++) {
    for (let n = i + 1; n < zywi.length; n++) {
      const a = zywi[i];
      const b = zywi[n];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d === 0) {
        dx = 1; // ten sam punkt: rozsuwamy w poziomie
        d = 1;
      }
      const przesun = ((min - d) / 2) * k;
      a.x -= (dx / d) * przesun;
      a.y -= (dy / d) * przesun;
      b.x += (dx / d) * przesun;
      b.y += (dy / d) * przesun;
      for (const p of [a, b]) {
        ograniczDoSwojejStrony(p);
        wypchnijZPrzeszkod(p);
      }
    }
  }
}

// Kolejka (gdy ustawiony maxNaraz): gdy na planszy jest mniej żywych niż maxNaraz,
// po opoznienieWejscia s wchodzi następny z kolejki (na swoje miejsce startowe)
function aktualizujKolejke(stan, dt) {
  if (!stan.kolejka.length) return;
  const zywych = stan.przeciwnicy.filter((p) => !p.wyeliminowany).length;
  if (zywych >= CONFIG.maxNaraz) {
    stan.doWejscia = CONFIG.opoznienieWejscia;
    return;
  }
  stan.doWejscia -= dt;
  if (stan.doWejscia > 0) return;
  const p = stan.kolejka.shift();
  p.ai.przerwa -= CONFIG.czasNapisuLevel; // napis "Level N" już minął
  stan.przeciwnicy.push(p);
  stan.doWejscia = CONFIG.opoznienieWejscia;
}

// Czy gracz może teraz sterować (ruch i rzut)
function graczMozeSterowac(stan) {
  return !stan.koniec && !stan.gracz.wyeliminowany && stan.gracz.ogluszenie <= 0;
}

// --- Trafienia ---

// Czy postać jest wychylona zza osłony: w zamachu (gracz ładuje rzut, przeciwnik unosi śnieżkę)
// albo chwilę po rzucie
function wychylony(stan, z) {
  if (z === stan.gracz && stan.celowanie) return true;
  if (z.ai && z.ai.unoszenie) return true;
  return z.wychylonyDo > stan.czasPoziomu;
}

// Postacie wychylone zza osłony, które śnieżka sn może trafić
function wychyleniCele(stan, sn) {
  return wszystkiePostacie(stan).filter((z) => {
    if (z.id === sn.rzucajacyId || z.wyeliminowany || !wychylony(stan, z)) return false;
    return z.druzyna !== sn.druzyna || CONFIG.trafianieSwoich || sn.upita;
  });
}

// Czy śnieżka sn przelatuje nad dekoracją p: to osłona rzucającego albo osłona wychylonej
// postaci, którą ta śnieżka może trafić
function nadOslona(stan, sn, p) {
  if (!p.niska) return false; // wysokie dekoracje zawsze zatrzymują
  if (sn.pomijane && sn.pomijane.includes(p.id)) return true;
  return wychyleniCele(stan, sn).some((z) => oslonyStop(z.x, stopyY(z)).includes(p));
}

// To samo dla niskich kratek ścian: funkcja (k, w) dla przeszkodaNaOdcinku. Zbiór kratek
// liczymy dopiero, gdy śnieżka natrafi na ścianę (zwykle nie natrafia)
function nadOslonaKratki(stan, sn) {
  let zbior = null;
  return (k, w) => {
    if (!zbior) {
      zbior = new Set(sn.pomijaneKratki || []);
      for (const z of wychyleniCele(stan, sn)) for (const kl of kratkiOslonyStop(z.x, stopyY(z))) zbior.add(kl);
    }
    return zbior.has(k + "," + w);
  };
}

// Większa postać (typ ze "skala", np. boss): rysowana większa wokół punktu stóp (draw.js)
// i z tyle samo większym obszarem trafienia śnieżką
function skalaPostaci(z) {
  const typ = z.typ && CONFIG.typy[z.typ];
  return (typ && typ.skala) || 1;
}

// Powielenie (decyzja Jakuba 13.12, pole "powielenie" typu w config.js): przeciwnik, który stracił
// już co najmniej część "prog" życia, po kolejnym trafieniu z szansą "szansa" robi obok swoją kopię
// z tą samą liczbą żyć. Każdy najwyżej raz, kopia już się nie powiela. Kopia bossa też jest bossem.
function powielPoTrafieniu(stan, z, trafieniaPrzed) {
  const p = z.typ && CONFIG.typy[z.typ].powielenie;
  if (!p || z.druzyna === stan.gracz.druzyna || z.powielony) return;
  if (trafieniaPrzed < z.maxTrafien * p.prog) return;
  if (p.szansa < 1 && los() >= p.szansa) return;
  z.powielony = true;
  const k = nowyPrzeciwnik(stan, { typ: z.typ, zycia: z.maxTrafien }, { x: 0, y: 0 });
  const kat = los() * Math.PI * 2;
  const d = j(CONFIG.rozmiarPostaci) * skalaPostaci(z) * 1.5;
  k.x = z.x + Math.cos(kat) * d;
  k.y = z.y + Math.sin(kat) * d;
  ograniczDoSwojejStrony(k);
  wypchnijZPrzeszkod(k);
  k.trafienia = z.trafienia;
  k.powielony = true; // kopia się nie powiela
  k.kopia = true;
  stan.przeciwnicy.push(k);
  chmurkaSniegu(stan, k.x, k.y);
}

// sn: śnieżka, która trafiła (Bombka może ją odbić); może być pusta
function trafienie(stan, z, sn) {
  // Bombka (tarcza) zatrzymuje trafienie (odbija albo pochłania): bez zliczenia i ogłuszenia
  if (tarczaPochlania(stan, z, sn)) return;
  if (odbicieTypu(stan, z, sn)) return; // boss: odbicie z szansą (bonusy.js)
  const trafieniaPrzed = z.trafienia;
  z.trafienia += 1;
  if (czyBoss(z)) stan.ostatniBossId = z.id; // pasek u góry pokazuje bossa, w którego trafiono (draw.js)
  if (z.trafienia >= z.maxTrafien) {
    z.wyeliminowany = true;
    zostawLup(stan, z); // przeciwnik może zostawić monetę (lupy.js)
    poEliminacji(stan, z); // cel "zdobycz": z ostatniego wypada zdobycz (cele.js)
    z.ogluszenie = 0;
    z.bonusy = []; // wyeliminowanych efekty bonusów nie obejmują
  } else {
    z.ogluszenie = z.czasOgluszenia;
    powielPoTrafieniu(stan, z, trafieniaPrzed);
  }
  if (z.gracz) poTrafieniuGracza(stan, z); // niesiony przedmiot może spaść (cele.js)
  zacznijAnimacjeTrafienia(z, z.wyeliminowany); // ogłuszenie albo upadek
  // Obłoczek i rozbryzg na wysokości tułowia, losowo wybrane grafiki
  const tulow = stopyY(z) - rozmiarPostaci(z).wys * 0.45;
  stan.chmurki.push({
    x: z.x,
    y: tulow,
    czas: 0,
    obloczek: `assets/efekty/obloczek_sniegu_${1 + Math.floor(los() * 2)}.png`,
    rozbryzg: `assets/efekty/rozbryzg_${1 + Math.floor(los() * 8)}.png`,
  });

  // Krótka wibracja (ekran.js; tam, gdzie nie ma ekranu, np. na serwerze, jej nie ma)
  if (typeof wibracja === "function") wibracja(CONFIG.wibracjaTrafienia);

  // Trafiony gracz traci celowanie (pad zostaje pod kciukiem), przeciwnik traci uniesiony rzut
  if (z === stan.gracz) stan.celowanie = null;
  if (z.ai) z.ai.unoszenie = null;
}

// Najmniejsza odległość punktu (px, py) od odcinka (ax, ay)-(bx, by)
function odlegloscOdOdcinka(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const dl2 = dx * dx + dy * dy;
  let t = dl2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / dl2 : 0;
  t = Math.min(Math.max(t, 0), 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// Przesuwa śnieżkę i sprawdza, czy po drodze kogoś trafiła.
// Sprawdzamy cały odcinek z tej klatki, żeby szybka śnieżka nie "przeskoczyła" postaci.
// Zwraca true, gdy śnieżka ma zniknąć.
function lotSniezki(stan, sn, dt) {
  const przed = pozycjaSniezki(sn);
  sn.poprzX = przed.x; // pozycja z poprzedniej klatki (do zbijania śnieżek)
  sn.poprzY = przed.y;
  // Spowolnienie śnieżek zmienia tylko prędkość, więc po końcu efektu śnieżka nie skacze
  const predkosc = sn.predkosc * mnoznikPredkosciSniezki(stan, sn);
  sn.przebyte = Math.min(sn.przebyte + predkosc * dt, sn.dlugosc);
  const po = pozycjaSniezki(sn);

  let pierwszy = null;
  let najblizej = Infinity;
  for (const z of wszystkiePostacie(stan)) {
    if (z.id === sn.rzucajacyId || z.wyeliminowany) continue;
    // Swoich (drużyna rzucającego) nie trafia, chyba że rzucał upity albo trafianieSwoich: true
    if (z.druzyna === sn.druzyna && !CONFIG.trafianieSwoich && !sn.upita) continue;
    // Niewidzialny (gracz, przeciwnik, boss): śnieżka przelatuje przez niego (decyzja Jakuba 9.12)
    if (maEfekt(z, "niewidzialnosc")) continue;
    // Większa postać (typ ze "skala", np. boss) ma tyle samo większy obszar trafienia (9.12)
    const zasiegTrafienia = PROMIEN_POSTACI * skalaPostaci(z) + j(CONFIG.promienSniezki);
    if (odlegloscOdOdcinka(z.x, z.y, przed.x, przed.y, po.x, po.y) > zasiegTrafienia) continue;
    // Gdy na odcinku jest kilka postaci, trafia ta bliżej początku
    const d = Math.hypot(z.x - przed.x, z.y - przed.y);
    if (d < najblizej) {
      najblizej = d;
      pierwszy = z;
    }
  }
  // Wieżyczka drużyny przeciwnej na drodze? (jak postać; swojej nie trafia, chyba że rzucał upity)
  let wiez = null;
  const zasiegWiezyczki = j(typBonusu("wiezyczka").promienTrafienia) + j(CONFIG.promienSniezki);
  for (const w of stan.wiezyczki) {
    if (w.id === sn.rzucajacyId) continue;
    if (w.druzyna === sn.druzyna && !CONFIG.trafianieSwoich && !sn.upita) continue;
    if (odlegloscOdOdcinka(w.x, w.y, przed.x, przed.y, po.x, po.y) > zasiegWiezyczki) continue;
    const d = Math.hypot(w.x - przed.x, w.y - przed.y);
    if (d < najblizej) {
      najblizej = d;
      wiez = w;
      pierwszy = null; // wieżyczka jest bliżej startu niż postać
    }
  }
  // Bonus na drodze? (traktowany jak postać; zbiera go każda śnieżka, gdy przeciwnicyZbierajaBonusy)
  let bonus = null;
  if (sniezkaZbieraBonusy(stan, sn)) {
    const zasiegBonusu = j(CONFIG.bonusy.promienTrafienia) + j(CONFIG.promienSniezki);
    for (const b of stan.bonusy) {
      if (odlegloscOdOdcinka(b.x, b.y, przed.x, przed.y, po.x, po.y) > zasiegBonusu) continue;
      const d = Math.hypot(b.x - przed.x, b.y - przed.y);
      if (d < najblizej) {
        najblizej = d;
        bonus = b;
        pierwszy = null; // bonus jest bliżej startu niż postać
        wiez = null;
      }
    }
  }

  // Łup (moneta) na drodze? Zbiera go tylko drużyna gracza, jak bonus
  let lup = null;
  if (sniezkaZbieraLupy(stan, sn)) {
    for (const l of stan.lupy) {
      if (odlegloscOdOdcinka(l.x, l.y, przed.x, przed.y, po.x, po.y) > promienLupu(l) + j(CONFIG.promienSniezki)) continue;
      const d = Math.hypot(l.x - przed.x, l.y - przed.y);
      if (d < najblizej) {
        najblizej = d;
        lup = l;
        pierwszy = null;
        bonus = null;
        wiez = null;
      }
    }
  }

  // Przeszkoda na drodze? Sprawdzamy tor cienia (na wysokości stóp).
  const stopy = PROMIEN_POSTACI * 0.85;
  const p = przeszkodaNaOdcinku(przed.x, przed.y + stopy, po.x, po.y + stopy, (d) => nadOslona(stan, sn, d), nadOslonaKratki(stan, sn));
  if (p && ((!pierwszy && !bonus && !wiez && !lup) || Math.hypot(p.x - przed.x, p.y - stopy - przed.y) < najblizej)) {
    trafKrucha(stan, p, sn.druzyna); // zaspa do rozbicia: trafienie (gracz i sojusznik)
    // Śnieżka rozbija się o przeszkodę: sam rozbryzg, bez trafienia.
    // Rozbryzg nie wyżej niż czubek grafiki przeszkody.
    const czubek = p.sciana ? p.y - stopy - p.wysokosc : p.y - rozmiarGrafiki(p.sciezka).wys * SPRITY[p.sciezka].kotwicaY;
    stan.chmurki.push({
      x: po.x,
      y: Math.max(po.y - po.wysokosc, czubek),
      czas: 0,
      obloczek: null,
      rozbryzg: `assets/efekty/rozbryzg_${1 + Math.floor(los() * 8)}.png`,
    });
    return true;
  }
  if (bonus) {
    zdobadzBonus(stan, obiektPoId(stan, sn.rzucajacyId), bonus);
    return true;
  }
  if (lup) {
    zbierzLup(stan, lup);
    return true;
  }
  if (wiez) {
    trafienieWiezyczki(stan, wiez);
    return true;
  }
  if (pierwszy) {
    trafienie(stan, pierwszy, sn);
    return true;
  }
  return sn.przebyte >= sn.dlugosc;
}

// --- Zbijanie śnieżek ---

// Czy rzucający ma typ, którego śnieżki zbijają się z innymi (zbijaSniezki w config.js)
function zbijajaca(sn) {
  const t = sn.typ && CONFIG.typy[sn.typ];
  return !!(t && t.zbijaSniezki);
}

// Najmniejsza odległość dwóch śnieżek w tej klatce. Obie leciały prosto od poprzedniej pozycji
// do obecnej, więc liczymy najbliższe zbliżenie w czasie klatki (szybkie śnieżki lecące na siebie
// nie przeskoczą przez siebie między klatkami).
function zblizenieSniezek(a, b) {
  const pa = pozycjaSniezki(a);
  const pb = pozycjaSniezki(b);
  const ax = a.poprzX ?? pa.x, ay = a.poprzY ?? pa.y;
  const bx = b.poprzX ?? pb.x, by = b.poprzY ?? pb.y;
  const dx = ax - bx, dy = ay - by; // odstęp na początku klatki
  const vx = pa.x - ax - (pb.x - bx), vy = pa.y - ay - (pb.y - by); // zmiana odstępu w klatce
  const v2 = vx * vx + vy * vy;
  const t = v2 > 0 ? Math.min(Math.max(-(dx * vx + dy * vy) / v2, 0), 1) : 0;
  return { d: Math.hypot(dx + vx * t, dy + vy * t), x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, wys: (pa.wysokosc + pb.wysokosc) / 2 };
}

// Śnieżka typu z zbijaSniezki i śnieżka drużyny przeciwnej, które się zderzą, znikają z rozbryzgiem
function zbijSniezki(stan) {
  const zbite = new Set();
  const lista = stan.sniezki;
  for (let i = 0; i < lista.length; i++) {
    for (let k = i + 1; k < lista.length; k++) {
      const a = lista[i];
      const b = lista[k];
      if (zbite.has(a) || zbite.has(b)) continue;
      if (a.druzyna === b.druzyna) continue;
      if (!zbijajaca(a) && !zbijajaca(b)) continue;
      const z = zblizenieSniezek(a, b);
      if (z.d > j(CONFIG.promienZderzeniaSniezek)) continue;
      zbite.add(a);
      zbite.add(b);
      stan.chmurki.push({
        x: z.x,
        y: z.y - z.wys,
        czas: 0,
        obloczek: null,
        rozbryzg: `assets/efekty/rozbryzg_${1 + Math.floor(los() * 8)}.png`,
      });
    }
  }
  if (zbite.size) stan.sniezki = lista.filter((sn) => !zbite.has(sn));
}

// Wygrana: cel planszy spełniony (cele.js). Przegrana: gracz wyeliminowany.
function sprawdzKoniec(stan) {
  if (stan.koniec) return;
  if (stan.gracze.every((g) => g.wyeliminowany)) {
    stan.koniec = { wynik: "przegrana", czas: 0 };
  } else if (celSpelniony(stan)) { // cele.js
    // Po eliminacji wszystkich najpierw chwila na zebranie łupów (lupy.js); na mecie od razu koniec
    if (celPlanszy(stan).typ === "eliminacja" && trwaZbieranie(stan)) return;
    if (czekaSkrzyniaPoBossie(stan)) return; // cele.js: najpierw rozbij skrzynię z bossa
    stan.koniec = { wynik: "wygrana", czas: 0 };
  }
  if (stan.koniec) {
    stan.celowanie = null;
  }
}

// --- Rzut ---

// Liniowe przejście od a do b, gdy t idzie od 0 do 1
function pomiedzy(a, b, t) {
  return a + (b - a) * t;
}

// Siła od 0 do 1 zależnie od czasu przytrzymania
function sila(czas) {
  return Math.min(czas / CONFIG.MAX_CHARGE, 1);
}

function zasieg(s) {
  return j(pomiedzy(CONFIG.zasiegMin, CONFIG.zasiegMax, s));
}

// Miotacz gracza: dopóki palec trzyma, strzał co odstepStrzalow w punkt pod palcem
function strzelajZMiotacza(stan, dt) {
  const c = stan.celowanie;
  const g = stan.gracz;
  if (!c || !c.miotacz) return;
  if (!maEfekt(g, "miotacz")) {
    stan.celowanie = null; // skończyły się gałki albo czas: koniec strzelania
    return;
  }
  c.doStrzalu -= dt;
  if (c.doStrzalu > 0) return;
  const typ = typBonusu("miotacz");
  c.doStrzalu = typ.odstepStrzalow;
  if (odleglosc(g.x, g.y, c.x, c.y) < j(CONFIG.promienAnulowania)) return; // za blisko: nie strzela
  wykonajRzut(stan, g, c.x, c.y, 0, typ.silaStrzalu, true);
}

// Rzut postaci z w punkt (celX, celY) po ładowaniu siły przez czasLadowania sekund.
// Te same reguły dla gracza i przeciwników. silaTypu: siła wylosowana przez przeciwnika
// z typem (wtedy zamach i siła to osobne liczby); bez niej siła wynika z czasu ładowania.
// miotacz: strzał z Miotacza (siła podana, bez przeładowania, zużywa gałkę Miotacza).
function wykonajRzut(stan, z, celX, celY, czasLadowania, silaTypu, miotacz = false) {
  const d = odleglosc(z.x, z.y, celX, celY);
  if (d === 0) return;
  // Pełna siła: każdy rzut z maksymalną prędkością (przeładowanie i tak bez zmian)
  const pelna = maEfekt(z, "pelnaSila");
  const zTypu = silaTypu !== undefined;
  const s = pelna ? 1 : zTypu ? silaTypu : sila(czasLadowania);
  const kx = (celX - z.x) / d;
  const ky = (celY - z.y) / d;

  zacznijAnimacjeRzutu(z); // rzut, przedłużenie, powrót (śnieżka wylatuje teraz)
  if (z === stan.gracz && stan.samouczek) stan.samouczek.rzut = true;
  // Rzut zza przeszkody: śnieżka leci nad dekoracją, przy której stoi rzucający; przez chwilę
  // po rzucie rzucający jest wychylony (można go trafić mimo tej dekoracji)
  const oslony = oslonyStop(z.x, stopyY(z));
  const oslonyKratki = kratkiOslonyStop(z.x, stopyY(z)); // niska zaspa i niski las przy stopach
  z.wychylonyDo = stan.czasPoziomu + CONFIG.oslona.czasWychylenia;

  // Gwiazdka: wachlarz śnieżek (kąty z config.js), bez niej jedna śnieżka prosto
  // Typ z wachlarzem (boss) rzuca wachlarzem zawsze
  const gwiazdka = z.bonusy.find((ab) => ab.typ === "gwiazdka");
  const typ = z.typ && CONFIG.typy[z.typ];
  const katy = gwiazdka ? typBonusu("gwiazdka").katyWachlarza : (typ && typ.katyWachlarza) || [0];
  for (const katStopnie of katy) {
    const a = (katStopnie * Math.PI) / 180;
    stan.sniezki.push({
      ...nowaSniezka(stan, z), // numer śnieżki i rzucającego (rzucającego śnieżka nie trafia)
      startX: z.x,
      startY: z.y,
      kierX: kx * Math.cos(a) - ky * Math.sin(a), // kierunek obrócony o kąt
      kierY: kx * Math.sin(a) + ky * Math.cos(a),
      // Leci do celu; gdy zasięg zależy od siły, najwyżej do końca zasięgu;
      // w Wielkiej arenie najwyżej na szerokość widoku
      dlugosc: Math.min(
        CONFIG.zasiegZalezyOdSily ? Math.min(d, zasieg(s)) : d,
        bezPrzekatnej(stan) ? j(CONFIG.tryby.wielkaArena.zasiegSniezki) : Infinity
      ),
      predkosc: j(pomiedzy(CONFIG.predkoscSniezkiMin, CONFIG.predkoscSniezkiMax, s)),
      przebyte: 0,
      upita: maEfekt(z, "upicie"), // rzucona przez upitego: może trafić swoich
      pomijane: oslony.map((p) => p.id), // dekoracje, nad którymi przelatuje (osłona rzucającego)
      pomijaneKratki: oslonyKratki, // kratki "k,w" niskich ścian, nad którymi przelatuje
    });
  }
  // Wachlarz to jeden rzut, także dla Pełnej siły
  if (gwiazdka) zuzyjRzutEfektu(z, "gwiazdka");
  if (pelna) zuzyjRzutEfektu(z, "pelnaSila");

  // Miotacz: bez przeładowania między strzałami, każdy strzał to jedna gałka
  if (miotacz) {
    zuzyjRzutEfektu(z, "miotacz");
    return;
  }

  // Przeładowanie: stały czas plus faktyczny czas ładowania siły (także z Pełną siłą);
  // stos, armatka i Kakao je skracają, Spowolnienie przeciwników wydłuża
  // (przeciwnik z typem: mnożnik typu i czas równoważny sile, nie długość zamachu)
  const ladowanie = zTypu ? silaTypu * CONFIG.MAX_CHARGE : Math.min(czasLadowania, CONFIG.MAX_CHARGE);
  const normalne = CONFIG.czasPrzeladowania * z.mnoznikPrzeladowania + ladowanie;
  z.przeladowanie = przeladowanieZeStanowiskiem(stan, z, normalne);
  z.przeladowanieCalosc = z.przeladowanie;
}

// --- Ruch ---

// Każda drużyna chodzi tylko po swojej połowie pola
// Granica drużyn to przekątna pola od lewego dolnego do prawego górnego rogu.
// Czerwoni grają w prawym dolnym trójkącie, zieloni w lewym górnym.
// Zwraca odległość punktu od przekątnej: dodatnia po stronie czerwonych.
function odlegloscOdPrzekatnej(x, y) {
  const W = SZEROKOSC_POLA;
  const H = WYSOKOSC_POLA;
  // Przekątna to x/W + y/H = 1; dzielimy przez długość wektora (1/W, 1/H)
  return (x / W + y / H - 1) / Math.hypot(1 / W, 1 / H);
}

// Każda drużyna zostaje na swojej stronie przekątnej i w świecie.
// W Wielkiej arenie nie ma przekątnej: ograniczają tylko granice świata.
function ograniczDoSwojejStrony(z) {
  const r = PROMIEN_POSTACI;
  const W = SZEROKOSC_POLA;
  const H = WYSOKOSC_POLA;
  // Postać niesiona wiatrem zamieci jest poza granicą: trzymamy ją tylko w pełnym świecie
  const s = z.wiatr ? stan.swiatPelny : stan.swiat;
  const wPolu = () => {
    z.x = Math.min(Math.max(z.x, s.x0 + r), s.x1 - r);
    z.y = Math.min(Math.max(z.y, s.y0 + r), s.y1 - r);
  };
  wPolu();
  if (bezPrzekatnej(stan)) return;
  // Strona: czerwoni co najmniej r za przekątną (+), zieloni co najmniej r przed nią (-)
  const znak = z.druzyna === "czerwoni" ? 1 : -1;
  const d = odlegloscOdPrzekatnej(z.x, z.y) * znak;
  if (d < r) {
    // Przesuwamy prostopadle do przekątnej, na jej właściwą stronę
    const dl = Math.hypot(1 / W, 1 / H);
    const nx = (1 / W / dl) * znak;
    const ny = (1 / H / dl) * znak;
    z.x += nx * (r - d);
    z.y += ny * (r - d);
    wPolu();
  }
}

// Prędkość postaci w jednostkach na sekundę (Laska cukrowa zwiększa, Spowolnienie zmniejsza)
function predkoscPostaci(z) {
  const laska = maEfekt(z, "laska") ? typBonusu("laska").mnoznikPredkosci : 1;
  const wolno = maEfekt(z, "spowolnieniePrzeciwnikow") ? typBonusu("spowolnieniePrzeciwnikow").mnoznikPredkosci : 1;
  const ciezar = z.mnoznikNiesienia || 1; // niesiony przedmiot z modyfikatorem "spowolnienie" (cele.js)
  const baza = z.gracz ? CONFIG.predkoscGracza : CONFIG.predkoscZawodnika; // gracz wolniej (Jakub 14.12)
  return j(baza) * z.mnoznikPredkosci * laska * wolno * ciezar; // z.mnoznikPredkosci: z typu
}

// Krok postaci w stronę punktu, z limitem prędkości. Zwraca true, gdy doszła.
function idzDo(z, celX, celY, dt) {
  // Postać z AI: gdy ściana zasłania drogę, idzie po trasie wokół (przeszkody.js)
  if (z.ai) {
    const t = z.ai.trasa;
    if (!t || Math.hypot(t.celX - celX, t.celY - celY) > j(CONFIG.omijanie.zmianaCelu) || stan.czasPoziomu - t.czas > CONFIG.omijanie.coIle) {
      z.ai.trasa = { celX, celY, czas: stan.czasPoziomu, punkty: trasaWokolScian(z, celX, celY) || [] };
    }
    const punkty = z.ai.trasa.punkty;
    if (punkty.length > 1) {
      // Punkt pośredni: po dojściu następny
      if (idzProsto(z, punkty[0].x, punkty[0].y, dt)) punkty.shift();
      return false;
    }
  }
  return idzProsto(z, celX, celY, dt);
}

function idzProsto(z, celX, celY, dt) {
  const dx = celX - z.x;
  const dy = celY - z.y;
  const dystans = Math.hypot(dx, dy);
  const v = predkoscPostaci(z);
  if (dystans <= v * dt) {
    // Doszła: poza lodem staje dokładnie w punkcie, na lodzie sunie dalej (poslizgi)
    if (!naLodzie(z)) {
      z.x = celX;
      z.y = celY;
      z.vx = z.vy = 0;
      ograniczDoSwojejStrony(z);
      if (!z.wiatr) wypchnijZPrzeszkod(z); // przez przeszkody nie da się przejść (wiatr przenosi)
      z.ruszonyW = stan.czasPoziomu;
    }
    return true;
  }
  const k = kierunekPoUpiciu(z, dx / dystans, dy / dystans); // upity idzie krzywo
  ruszPostac(z, k.dx * v, k.dy * v, dt);
  return false;
}

// Początek opisu nowej śnieżki rzuconej przez r (postać albo wieżyczkę): numer śnieżki, numer
// rzucającego, jego drużyna i typ (śnieżka nie trzyma samego rzucającego, tylko te dane)
function nowaSniezka(stan, r) {
  return {
    id: noweId(stan),
    rzucajacyId: r.id,
    druzyna: r.druzyna,
    typ: r.typ || null, // typ przeciwnika (zbijanie śnieżek)
    odGracza: jestGraczem(r), // rzucił gracz (zbiera bonusy)
    zWiezyczki: !!r.wiezyczka, // strzał wieżyczki przelatuje przez bonusy
  };
}

// Najwyższy punkt łuku: rośnie z długością lotu, ale nie ponad maxWysokoscLuku
function wysokoscLukuSniezki(sn) {
  return Math.min(CONFIG.wysokoscLuku * sn.dlugosc, j(CONFIG.maxWysokoscLuku));
}

// Pozycja śnieżki na ziemi (cień) i wysokość nad ziemią (łuk, tylko wygląd)
function pozycjaSniezki(sn) {
  const t = sn.przebyte / sn.dlugosc;
  return {
    x: sn.startX + sn.kierX * sn.przebyte,
    y: sn.startY + sn.kierY * sn.przebyte,
    wysokosc: 4 * t * (1 - t) * wysokoscLukuSniezki(sn),
  };
}

// Ruch gracza: kierunek z z.ruch (input.js wpisuje tu wychylenie pada przed każdym krokiem).
// Kierunek wybiera tylko stronę, zawodnik idzie zawsze z pełną prędkością (decyzja Jakuba 2.12).
// Poniżej strefy martwej stoi.
function ruchGracza(z, dt) {
  const r = z.ruch || { x: 0, y: 0 };
  const m = Math.hypot(r.x, r.y);
  if (m <= CONFIG.strefaMartwaPadu) return; // bez ruchu: na lodzie postać sunie dalej (poslizgi)
  const v = predkoscPostaci(z); // zawsze pełna prędkość (z Laską też)
  const k = kierunekPoUpiciu(z, r.x / m, r.y / m); // upity idzie krzywo
  ruszPostac(z, k.dx * v, k.dy * v, dt);
}

// --- Poślizg na lodzie (krok P3) ---

// Czy stopy postaci stoją na kratce lodu?
function naLodzie(z) {
  const t = stan.mapa && stan.mapa.teren;
  if (!t || !t.wiersze.length) return false;
  return materialPola(t, Math.floor(z.x / t.rozmiarPola), Math.floor(stopyY(z) / t.rozmiarPola)) === "lod";
}

// Ruch postaci z chcianą prędkością (vx, vy) jednostek na sekundę. Poza lodem od razu taka
// prędkość; na lodzie prędkość dochodzi do chcianej płynnie (bezwładność). Kolizje jak dawniej.
function ruszPostac(z, vx, vy, dt) {
  const x0 = z.x;
  const y0 = z.y;
  const lod = naLodzie(z);
  if (lod) {
    const L = CONFIG.lod;
    // Buty z ekwipunku skracają rozpędzanie i hamowanie (mnoznikPoslizgu, ekwipunek.js)
    const czas = (vx || vy ? L.rozpedzanie : L.hamowanie) * (z.mnoznikPoslizgu ?? 1);
    const k = Math.min(1, (3 * dt) / czas); // ok. 95% zmiany w "czas" sekund
    z.vx = (z.vx || 0) + (vx - (z.vx || 0)) * k;
    z.vy = (z.vy || 0) + (vy - (z.vy || 0)) * k;
  } else {
    z.vx = vx;
    z.vy = vy;
  }
  z.x += z.vx * dt;
  z.y += z.vy * dt;
  ograniczDoSwojejStrony(z);
  if (!z.wiatr) wypchnijZPrzeszkod(z);
  // Na lodzie zderzenie (ściana, przeszkoda, przekątna) zabiera prędkość w tę stronę
  if (lod && dt > 0) {
    z.vx = (z.x - x0) / dt;
    z.vy = (z.y - y0) / dt;
  }
  z.ruszonyW = stan.czasPoziomu; // ta klatka: postać już się ruszyła
}

// Po ruchu wszystkich: kto w tej klatce się nie ruszył (puścił pad, stoi, ogłuszony), a ma
// prędkość, ten na lodzie sunie i hamuje; poza lodem staje od razu
function poslizgi(stan, dt) {
  for (const z of wszystkiePostacie(stan)) {
    if (z.wyeliminowany || z.ruszonyW === stan.czasPoziomu) continue;
    if (!z.vx && !z.vy) continue;
    if (!naLodzie(z)) {
      z.vx = 0;
      z.vy = 0;
      continue;
    }
    ruszPostac(z, 0, 0, dt);
    if (Math.hypot(z.vx, z.vy) < 1) z.vx = z.vy = 0;
  }
}

// Samouczek: stan.samouczek = { ruch, rzut, zbior, startX, startY, zrobiony } (albo null). Ruch zaliczony,
// gdy gracz odejdzie od startu o samouczek.odlegloscRuchu; rzut zaznacza wykonajRzut.
function postepSamouczka(stan) {
  const s = stan.samouczek;
  if (!s || s.zrobiony) return;
  if (!s.ruch && odleglosc(stan.gracz.x, stan.gracz.y, s.startX, s.startY) >= j(CONFIG.samouczek.odlegloscRuchu)) s.ruch = true;
  if (s.ruch && s.rzut) s.zrobiony = true;
}

// --- Aktualizacja świata ---
function aktualizuj(dt) {
  stan.czasPoziomu += dt;
  for (const p of wszystkieDekoracje()) if (p.drzenie > 0) p.drzenie -= dt; // trafione kruche zaspy

  // Ładowanie siły, dopóki palec celuje (cel pod palcem przelicza input.js przed krokiem)
  if (stan.celowanie) stan.celowanie.czas += dt;
  if (graczMozeSterowac(stan)) strzelajZMiotacza(stan, dt);

  // Lot śnieżek: znikają po trafieniu albo na końcu lotu.
  // Śnieżki odbite przez Bombkę w tej klatce trafiają do nowej listy i też zostają.
  const lecace = stan.sniezki;
  stan.sniezki = [];
  const zostaja = lecace.filter((sn) => !lotSniezki(stan, sn, dt));
  stan.sniezki = zostaja.concat(stan.sniezki);
  zbijSniezki(stan);
  aktualizujCienie(stan); // Kolega-cień zbija śnieżki drużyny przeciwnej (bonusy.js)
  zbierajWejsciem(stan); // łupy i bonusy pod stopami drużyny gracza (lupy.js)

  // Odliczanie ogłuszenia i przeładowania (niezależnie od siebie)
  for (const z of wszystkiePostacie(stan)) {
    if (z.ogluszenie > 0) z.ogluszenie = Math.max(z.ogluszenie - dt, 0);
    if (z.przeladowanie > 0) z.przeladowanie = Math.max(z.przeladowanie - dt, 0);
  }

  // Chmurki śniegu znikają po chwili
  for (const ch of stan.chmurki) ch.czas += dt;
  stan.chmurki = stan.chmurki.filter((ch) => ch.czas < (ch.trwa || CONFIG.czasChmurki));

  // Animacje zawodników (także po końcu poziomu, żeby upadek wyeliminowanego się odegrał)
  aktualizujAnimacje(stan, dt);

  // Koniec poziomu: napis, a po chwili ekran wyniku (wynik.js)
  aktualizujLupy(stan, dt);
  sprawdzKoniec(stan);
  if (stan.koniec) {
    stan.koniec.czas += dt;
    if (stan.koniec.czas >= CONFIG.czasNapisuKonca) stan.koniec.zakonczona = true; // dalej decyduje ekran wyniku
    return;
  }

  // Zamieć w Wielkiej arenie: zwężanie świata, wiatr, znikanie rzeczy poza granicą
  aktualizujZamiec(stan, dt);

  // Bonusy: pojawianie, znikanie, odliczanie (stoją w trakcie napisu i po końcu poziomu)
  aktualizujBonusy(stan, dt);

  // Kolejka przeciwników (gdy ustawiony maxNaraz) i grupy ze stref zasadzek (strefy.js)
  aktualizujKolejke(stan, dt);
  aktualizujCel(stan); // cel "meta" z powrotem (cele.js)
  aktualizujStrefy(stan);
  aktualizujDoplyw(stan, dt); // przeciwnicy dochodzący co chwilę w zadaniu (strefy.js)
  aktualizujPrzetrwanie(stan, dt); // nowi przeciwnicy w Przetrwaniu (przetrwanie.js)

  // Przeciwnicy (ruch, uniki, rzuty) - logika w ai.js. W samouczku czekają, aż gracz się
  // ruszy i rzuci (samouczek.js)
  const samouczekTrwa = stan.samouczek && !stan.samouczek.zrobiony;
  if (!samouczekTrwa) for (const p of stan.przeciwnicy) aktualizujPrzeciwnika(stan, p, dt);
  for (const s of stan.sojusznicy) aktualizujPrzeciwnika(stan, s, dt); // ten sam kod AI, druga strona

  // Wieżyczki z bonusu strzelają same
  aktualizujWiezyczki(stan, dt);

  // Przeciwnicy nie stoją jeden na drugim
  odepchnijPrzeciwnikow(stan, dt);

  // Gracz: ruch z joysticka (ogłuszony stoi, ale kciuk może zostać na padzie)
  if (graczMozeSterowac(stan)) ruchGracza(stan.gracz, dt);
  postepSamouczka(stan);
  poslizgi(stan, dt); // na lodzie: kto się nie ruszył, sunie dalej

  // Kamera podąża za graczem (tylko w Wielkiej arenie)
  aktualizujKamere(stan, dt);

}


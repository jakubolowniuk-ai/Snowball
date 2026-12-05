// Sterowanie przeciwnikiem (AI, czyli "sztuczna inteligencja" komputera).
// Przeciwnik ma te same reguły co gracz: ten sam limit prędkości, siła, zasięg,
// przeładowanie i ogłuszenie. Różni się tylko tym, że decyzje podejmuje komputer.

// Stan "myślenia" przeciwnika na początku poziomu
function nowyStanAI(param) {
  return {
    cel: null, // punkt, do którego idzie (null = stoi)
    postoj: losuj(param.postojMin, param.postojMax), // ile jeszcze postoi
    // Pierwszy rzut zaraz po napisie "Level N", gdy gracz jest w zasięgu (decyzja Jakuba 1.12;
    // wcześniej doliczana była jeszcze zwykła przerwa). Mały losowy rozrzut, żeby nie rzucali naraz.
    przerwa: CONFIG.czasNapisuLevel + losuj(0, CONFIG.opoznienieStartuMax),
    unoszenie: null, // { czas, calosc } gdy unosi śnieżkę nad głowę (ładuje siłę)
    unik: null, // { za, sn } zaplanowany unik przed śnieżką sn za "za" sekund
    ocenioneDo: 0, // numer ostatniej ocenionej śnieżki (każdą ocenia tylko raz; nowe mają wyższe numery)
    stanowisko: null, // numer (id) stanowiska, do którego idzie albo przy którym stoi
    // Przeciwnik z typem w Arenie (podchodzenie do gracza):
    odlRzutu: null, // z jakiej odległości rzuci (losowana przy każdej decyzji o rzucie)
    najblizej: null, // najmniejsza odległość od gracza od ostatniego postępu (null = jeszcze nie liczona)
    bezPostepu: 0, // ile sekund nie podszedł bliżej (zasada awaryjna)
  };
}

// Stanowisko, do którego idzie albo przy którym stoi postać z (obiekt z stan.stanowiska), albo null
function stanowiskoAI(z) {
  return z.ai.stanowisko === null ? null : stan.stanowiska.find((st) => st.id === z.ai.stanowisko) || null;
}

// Przeciwnik odchodzi od stanowiska (koniec amunicji, ogłuszenie, nie da się dojść)
function zwolnijStanowisko(z) {
  const st = stanowiskoAI(z);
  if (st) st.zajety = null;
  z.ai.stanowisko = null;
}

function aktualizujPrzeciwnika(stan, z, dt) {
  if (z.wyeliminowany) return;
  const ai = z.ai;
  const param = parametryPrzeciwnika(stan, z); // z typu albo ze starej tabeli poziomy

  // Ogłuszony: stoi i nic nie robi (i odchodzi od stanowiska)
  if (z.ogluszenie > 0) {
    ai.unoszenie = null;
    ai.seria = null; // ogłuszenie przerywa serię z Miotacza
    ai.cel = null;
    zwolnijStanowisko(z);
    return;
  }
  // Stanowisko bez amunicji: odchodzi. W Wielkiej arenie odchodzi też, gdy cel jest od stanowiska
  // dalej niż odległość rzutu typu (wtedy znowu podchodzi krokami)
  if (ai.stanowisko !== null && !stanowiskoAI(z)) ai.stanowisko = null; // stanowisko zniknęło (zamieć)
  if (stanowiskoAI(z) && stanowiskoAI(z).amunicja <= 0) zwolnijStanowisko(z);
  if (stanowiskoAI(z) && !stanowiskoBlisko(stan, z, stanowiskoAI(z), param)) zwolnijStanowisko(z);

  zauwazSniezki(stan, z, param);

  // Zaplanowany unik: po czasie reakcji odskakuje w bok od toru śnieżki
  if (ai.unik) {
    ai.unik.za -= dt;
    if (ai.unik.za <= 0) {
      odskocz(z, ai.unik.tor);
      ai.unik = null;
    }
  }

  // Seria z Miotacza: stoi i strzela co odstepStrzalow, potem zwykła przerwa
  if (ai.seria) {
    ai.seria.doStrzalu -= dt;
    if (ai.seria.doStrzalu <= 0) {
      const typ = typBonusu("miotacz");
      ai.seria.doStrzalu = typ.odstepStrzalow;
      ai.seria.zostalo -= 1;
      const p = maEfekt(z, "miotacz") ? punktRzutuWGracza(stan, z, param) : null;
      if (p) wykonajRzut(stan, z, p.x, p.y, 0, typ.silaStrzalu, true);
      if (ai.seria.zostalo <= 0 || !maEfekt(z, "miotacz")) {
        ai.seria = null;
        ai.przerwa = przerwaPoRzucie(stan, z, param);
      }
    }
    return;
  }

  // Unoszenie śnieżki nad głowę (ładowanie siły). Wtedy stoi.
  if (ai.unoszenie) {
    ai.unoszenie.czas += dt;
    wybierzCelWZamachu(stan, z, param);
    if (ai.unoszenie.czas >= ai.unoszenie.calosc) {
      const b = stan.bonusy.find((x) => x.id === ai.unoszenie.bonus);
      if (b) {
        // w bonus: dokładnie, bez rozrzutu
        wykonajRzut(stan, z, b.x, b.y, ai.unoszenie.czas, ai.unoszenie.sila);
      } else {
        rzucWGracza(stan, z, param); // bonus zniknął albo celuje w gracza
      }
      ai.unoszenie = null;
      ai.odlRzutu = null; // przy następnej decyzji nowa odległość rzutu
      ai.przerwa = przerwaPoRzucie(stan, z, param);
    }
    return;
  }

  ai.przerwa -= dt;

  // Idzie do swojego stanowiska; w drodze nie rzuca
  if (stanowiskoAI(z) && !wStrefieStanowiska(z, stanowiskoAI(z))) {
    const st = stanowiskoAI(z);
    const celX = st.typ === "armatka" ? st.stoiX : st.x;
    const celY = (st.typ === "armatka" ? st.stoiY : st.y) - PROMIEN_POSTACI * 0.85; // stopy na miejscu
    const przedX = z.x;
    const przedY = z.y;
    idzDo(z, celX, celY, dt);
    const ruszyl = Math.hypot(z.x - przedX, z.y - przedY) > predkoscPostaci(z) * dt * 0.2;
    if (!ruszyl && !wStrefieStanowiska(z, st)) zwolnijStanowisko(z); // nie da się dojść
    return;
  }

  // Przeciwnik z typem w zwykłej Arenie: podchodzi krótkimi krokami i rzuca z odległości typu.
  // Przy stanowisku stoi i rzuca niezależnie od odległości (jak dawniej, kod niżej).
  if (z.typ && !bezPrzekatnej(stan) && ai.stanowisko === null) {
    podchodzenieWArenie(stan, z, param, dt);
    return;
  }
  // To samo w Wielkiej arenie (z daleka idzie bez postojów, rzuca tylko na ekranie gracza)
  if (z.typ && bezPrzekatnej(stan) && ai.stanowisko === null) {
    podchodzenieWielka(stan, z, param, dt);
    return;
  }

  // Czy pora zacząć rzut? (jest w kogo: celPrzeciwnika nie jest pusty)
  // W Wielkiej arenie rzuca tylko, gdy jest na ekranie gracza, w zasięgu i z czystą linią
  const wolnoRzucic = !bezPrzekatnej(stan) || mozeRzucicWielka(stan, z);
  if (ai.przerwa <= 0 && z.przeladowanie <= 0 && celPrzeciwnika(stan, z) && !ai.cel && wolnoRzucic) {
    zacznijZamach(stan, z, param);
    return;
  }

  // Przy stanowisku stoi w miejscu (nie chodzi losowo)
  if (ai.stanowisko !== null) return;

  // Losowe chodzenie: idzie do punktu, stoi chwilę, wybiera następny
  if (ai.cel) {
    const przedX = z.x;
    const przedY = z.y;
    const doszedl = idzDo(z, ai.cel.x, ai.cel.y, dt);
    // Prawie stoi w miejscu (np. opiera się o przeszkodę): odpuszcza ten cel
    const ruszyl = Math.hypot(z.x - przedX, z.y - przedY) > predkoscPostaci(z) * dt * 0.2;
    if (doszedl || !ruszyl) {
      ai.cel = null;
      ai.postoj = losuj(param.postojMin, param.postojMax);
    }
  } else {
    ai.postoj -= dt;
    if (ai.postoj <= 0 && bezPrzekatnej(stan)) {
      // Wielka arena: podchodzi do gracza na odległość rzutu i trzyma dystans
      const cel = celWielkiejAreny(stan, z);
      if (!stopyWPrzeszkodzie(cel.x, cel.y + PROMIEN_POSTACI * 0.85)) ai.cel = { x: cel.x, y: cel.y };
    } else if (ai.postoj <= 0) {
      const kat = los() * Math.PI * 2;
      const odl = j(CONFIG.wedrowka) * losuj(0.3, 1);
      const cel = { druzyna: z.druzyna, x: z.x + Math.cos(kat) * odl, y: z.y + Math.sin(kat) * odl };
      ograniczDoSwojejStrony(cel); // cel też musi być po jego stronie przekątnej
      // Punktu w przeszkodzie nie wybiera; spróbuje znowu w następnej klatce
      if (!stopyWPrzeszkodzie(cel.x, cel.y + PROMIEN_POSTACI * 0.85)) ai.cel = { x: cel.x, y: cel.y };
    }
  }
}

// Początek zamachu (ostrzeżenie przed rzutem). Przeciwnik losuje siłę z typu,
// a zamach trwa max(zamachMin, siła × MAX_CHARGE).
// Z Miotaczem zamiast zamachu zaczyna serię strzałów.
function zacznijZamach(stan, z, param) {
  if (maEfekt(z, "miotacz")) {
    z.ai.seria = { zostalo: typBonusu("miotacz").seriaAI, doStrzalu: 0 };
    return;
  }
  const g = celPrzeciwnika(stan, z);
  let silaTypu = losuj(param.silaMin, param.silaMax);
  if (CONFIG.zasiegZalezyOdSily) {
    // Gdy zasięg zależy od siły: co najmniej tyle siły, żeby dorzucić do gracza
    const d = odleglosc(z.x, z.y, g.x, g.y) / SZEROKOSC_POLA;
    const potrzebna = (d - CONFIG.zasiegMin) / (CONFIG.zasiegMax - CONFIG.zasiegMin);
    silaTypu = Math.min(Math.max(silaTypu, potrzebna), 1);
  }
  const calosc = Math.max(param.zamachMin, silaTypu * CONFIG.MAX_CHARGE);
  // Z szansą szansaBonusu celuje w bonus zamiast w gracza
  const wybrany = los() < param.szansaBonusu ? wybierzBonusDlaPrzeciwnika(stan, z) : null;
  const bonus = wybrany ? wybrany.id : null; // numer bonusu, w który celuje
  // Cel (punkt rzutu) wybiera celPrzedRzutem sekund przed rzutem (losowo od-do); dłuższy czas
  // niż cały zamach = wybór na początku. Gracz ma tyle czasu, żeby zejść z miejsca.
  const celZa = Math.max(0, calosc - losuj(param.celPrzedRzutem[0], param.celPrzedRzutem[1]));
  z.ai.unoszenie = { czas: 0, calosc, bonus, sila: silaTypu, punkt: null, celZa };
  wybierzCelWZamachu(stan, z, param);
}

// W chwili celZa zamachu zapamiętuje punkt rzutu (przy rzucie w bonus nie trzeba)
function wybierzCelWZamachu(stan, z, param) {
  const u = z.ai.unoszenie;
  if (u.punkt || u.bonus || u.czas < u.celZa) return;
  u.punkt = punktRzutuWGracza(stan, z, param);
}

// Przeciwnik z typem w zwykłej Arenie: krótkie kroki w stronę gracza (z losowym odchyleniem),
// po kroku postój. W odległości rzutu (lub bliżej) stoi i rzuca. Zasada awaryjna: gdy przez
// czasAwaryjny nie podszedł bliżej (np. przekątna nie pozwala), rzuca z miejsca, gdzie stoi.
function podchodzenieWArenie(stan, z, param, dt) {
  const ai = z.ai;
  const g = celPrzeciwnika(stan, z); // najbliższy z drużyny przeciwnej (albo jej wieżyczka)
  if (!g) return;
  if (ai.odlRzutu === null) ai.odlRzutu = j(losuj(param.odlegloscRzutuMin, param.odlegloscRzutuMax));
  const d = odleglosc(z.x, z.y, g.x, g.y);

  // Postęp: podszedł bliżej niż dotąd (o więcej niż 1 jednostkę, drobne drgania się nie liczą).
  // Gdy gracz odszedł o więcej niż długość kroku, liczymy od nowa.
  if (ai.najblizej === null || d < ai.najblizej - 1 || d > ai.najblizej + j(param.krokMax)) {
    ai.najblizej = d;
    ai.bezPostepu = 0;
  } else {
    ai.bezPostepu += dt;
  }
  const wZasiegu = d <= ai.odlRzutu;
  const awaryjnie = ai.bezPostepu >= param.czasAwaryjny;

  // Rzut: w zasięgu albo awaryjnie, po przerwie i przeładowaniu, nie w trakcie kroku
  if ((wZasiegu || awaryjnie) && ai.przerwa <= 0 && z.przeladowanie <= 0 && !ai.cel) {
    zacznijZamach(stan, z, param);
    return;
  }

  // Krok (albo odskok po uniku) w toku
  if (ai.cel) {
    const przedX = z.x;
    const przedY = z.y;
    const doszedl = idzDo(z, ai.cel.x, ai.cel.y, dt);
    const ruszyl = Math.hypot(z.x - przedX, z.y - przedY) > predkoscPostaci(z) * dt * 0.2;
    if (doszedl || !ruszyl) {
      ai.cel = null;
      ai.postoj = losuj(param.postojMin, param.postojMax);
    }
    return;
  }
  ai.postoj -= dt;
  // Typ z ucieka (Błękitny): cel za blisko, więc po postoju robi krok od niego.
  // Gdy nie ma dokąd (róg, przeszkoda), stoi i rzuca (rzut wyżej, bo jest w zasięgu).
  if (param.ucieka && d < param.progUcieczki * j(param.odlegloscRzutuMin)) {
    if (ai.postoj <= 0) krokOdCelu(z, g, param);
    return;
  }
  // W zasięgu stoi w miejscu; poza zasięgiem po postoju robi następny krok
  if (wZasiegu || ai.postoj > 0) return;
  const kat = Math.atan2(g.y - z.y, g.x - z.x) + (losuj(-1, 1) * param.odchylenieKroku * Math.PI) / 180;
  const dl = j(losuj(param.krokMin, param.krokMax));
  const cel = { druzyna: z.druzyna, x: z.x + Math.cos(kat) * dl, y: z.y + Math.sin(kat) * dl };
  ograniczDoSwojejStrony(cel); // przekątnej nie przekracza
  // Punktu w przeszkodzie nie wybiera; spróbuje znowu w następnej klatce
  if (!stopyWPrzeszkodzie(cel.x, cel.y + PROMIEN_POSTACI * 0.85)) ai.cel = { x: cel.x, y: cel.y };
}

// Krok od celu g (ucieczka) z losowym odchyleniem. Cel kroku ograniczony do swojej strony
// przekątnej; gdy po ograniczeniu krok jest bardzo krótki albo w przeszkodzie, nie idzie.
function krokOdCelu(z, g, param) {
  const kat = Math.atan2(z.y - g.y, z.x - g.x) + (losuj(-1, 1) * param.odchylenieKroku * Math.PI) / 180;
  const dl = j(losuj(param.krokMin, param.krokMax));
  const cel = { druzyna: z.druzyna, x: z.x + Math.cos(kat) * dl, y: z.y + Math.sin(kat) * dl };
  ograniczDoSwojejStrony(cel);
  const krok = Math.hypot(cel.x - z.x, cel.y - z.y);
  if (krok < j(param.krokMin) * 0.3 || stopyWPrzeszkodzie(cel.x, cel.y + PROMIEN_POSTACI * 0.85)) return;
  z.ai.cel = { x: cel.x, y: cel.y };
}

// Przeciwnik z typem w Wielkiej arenie. Daleko (poza ekranem albo dalej niż zaDaleko × odległość
// typu) idzie do celu bez postojów. Blisko: krótkie kroki z postojami jak w Arenie, za blisko
// (mniej niż zaBlisko × odległość typu) krok od celu. Rzuca z odległości typu albo bliżej, tylko na
// ekranie gracza i z czystą linią. Zasada awaryjna (gdy zasadaAwaryjna: true): po czasAwaryjny s bez
// podejścia bliżej rzuca z miejsca, jeśli jest na ekranie, ma czystą linię i cel jest w maxOdlegloscRzutuAI.
function podchodzenieWielka(stan, z, param, dt) {
  const ai = z.ai;
  const WAu = CONFIG.tryby.wielkaArena;
  const g = celPrzeciwnika(stan, z);
  if (!g) return;
  const idealna = idealnaOdlegloscWielka(z); // losowana z typu, trzymana do następnego rzutu
  const d = odleglosc(z.x, z.y, g.x, g.y);

  // Postęp jak w Arenie: podszedł bliżej; gdy cel odszedł dalej niż o długość kroku, od nowa
  if (ai.najblizej === null || d < ai.najblizej - 1 || d > ai.najblizej + j(param.krokMax)) {
    ai.najblizej = d;
    ai.bezPostepu = 0;
  } else {
    ai.bezPostepu += dt;
  }
  const stopy = PROMIEN_POSTACI * 0.85;
  const naEkr = naEkranie(z.x, z.y, j(WAu.marginesWidoku));
  const wZasiegu = d <= idealna;
  // Zasada awaryjna tylko, gdy włączona w config (domyślnie nie: w Wielkiej arenie zawsze może podejść)
  const awaryjnie = WAu.zasadaAwaryjna && ai.bezPostepu >= param.czasAwaryjny && d <= j(WAu.maxOdlegloscRzutuAI);

  // Rzut: w zasięgu typu albo awaryjnie, na ekranie, nie w trakcie kroku. Także gdy cel stoi za
  // przeszkodą (decyzja Jakuba 1.12): śnieżka trafi, jeśli cel akurat wychyla się do rzutu.
  if ((wZasiegu || awaryjnie) && naEkr && ai.przerwa <= 0 && z.przeladowanie <= 0 && !ai.cel) {
    zacznijZamach(stan, z, param);
    return;
  }

  // Krok (albo dłuższe przejście, albo odskok po uniku) w toku
  if (ai.cel) {
    const przedX = z.x;
    const przedY = z.y;
    const doszedl = idzDo(z, ai.cel.x, ai.cel.y, dt);
    const ruszyl = Math.hypot(z.x - przedX, z.y - przedY) > predkoscPostaci(z) * dt * 0.2;
    if (doszedl || !ruszyl) {
      ai.cel = null;
      ai.postoj = losuj(param.postojMin, param.postojMax);
    }
    return;
  }

  // Daleko: idzie w stronę celu bez postojów, odcinkami najwyżej przejscieDaleko
  // (po każdym odcinku na nowo celuje, bo gracz mógł się przesunąć)
  if (!naEkr || d > idealna * WAu.zaDaleko) {
    const dl = Math.min(d - idealna, j(WAu.przejscieDaleko));
    const kat = Math.atan2(g.y - z.y, g.x - z.x) + (losuj(-1, 1) * param.odchylenieKroku * Math.PI) / 180;
    const cel = { druzyna: z.druzyna, x: z.x + Math.cos(kat) * dl, y: z.y + Math.sin(kat) * dl };
    ograniczDoSwojejStrony(cel);
    if (!stopyWPrzeszkodzie(cel.x, cel.y + stopy)) ai.cel = { x: cel.x, y: cel.y };
    return;
  }

  // Blisko: po postoju krok od celu (za blisko) albo krótki krok do celu (poza zasięgiem)
  ai.postoj -= dt;
  if (ai.postoj > 0) return;
  if (d < idealna * WAu.zaBlisko) {
    krokOdCelu(z, g, param);
    return;
  }
  if (wZasiegu) return; // w zasięgu stoi i czeka na rzut
  const kat = Math.atan2(g.y - z.y, g.x - z.x) + (losuj(-1, 1) * param.odchylenieKroku * Math.PI) / 180;
  const dl = j(losuj(param.krokMin, param.krokMax));
  const cel = { druzyna: z.druzyna, x: z.x + Math.cos(kat) * dl, y: z.y + Math.sin(kat) * dl };
  ograniczDoSwojejStrony(cel);
  if (!stopyWPrzeszkodzie(cel.x, cel.y + stopy)) ai.cel = { x: cel.x, y: cel.y };
}

// Ocenia nowe śnieżki lecące w jego stronę: z pewną szansą planuje unik
function zauwazSniezki(stan, z, param) {
  const ai = z.ai;
  let najnowsza = ai.ocenioneDo;
  for (const sn of stan.sniezki) {
    if (sn.rzucajacyId === z.id || sn.id <= ai.ocenioneDo) continue;
    // Śnieżek własnej drużyny nie unika (nie trafiają go, chyba że rzucił upity)
    if (sn.druzyna === z.druzyna && !CONFIG.trafianieSwoich && !sn.upita) continue;
    najnowsza = Math.max(najnowsza, sn.id);
    // Czy tor śnieżki w ogóle przechodzi blisko niego?
    const koniecX = sn.startX + sn.kierX * sn.dlugosc;
    const koniecY = sn.startY + sn.kierY * sn.dlugosc;
    const blisko = odlegloscOdOdcinka(z.x, z.y, sn.startX, sn.startY, koniecX, koniecY);
    if (blisko > PROMIEN_POSTACI * 1.5) continue;
    // Przy stanowisku nie robi uników (inaczej od razu by je zostawił)
    if (ai.stanowisko === null && los() < param.szansaUniku) {
      // Tor śnieżki (kopia: start i kierunek się nie zmieniają)
      ai.unik = { za: param.czasReakcji, tor: { startX: sn.startX, startY: sn.startY, kierX: sn.kierX, kierY: sn.kierY } };
    }
  }
  ai.ocenioneDo = najnowsza;
}

// Odskok w bok, prostopadle do toru śnieżki, na stronę dalszą od toru
function odskocz(z, sn) {
  // Kierunek prostopadły do lotu
  let px = -sn.kierY;
  let py = sn.kierX;
  // Po której stronie toru stoi? Odskakuje dalej w tę samą stronę.
  const strona = (z.x - sn.startX) * px + (z.y - sn.startY) * py;
  if (strona < 0 || (strona === 0 && los() < 0.5)) {
    px = -px;
    py = -py;
  }
  const odl = j(CONFIG.odskok);
  const cel = { druzyna: z.druzyna, x: z.x + px * odl, y: z.y + py * odl };
  ograniczDoSwojejStrony(cel);
  z.ai.cel = { x: cel.x, y: cel.y };
  z.ai.unoszenie = null; // unik ważniejszy niż rzut
}

// Bonus, w który przeciwnik może rzucić: z czystą linią (bez przeszkody)
// i bliższy jemu niż graczowi; z takich najbliższy jemu. Brak takiego = null.
function wybierzBonusDlaPrzeciwnika(stan, z) {
  const g = celPrzeciwnika(stan, z);
  if (!g) return null;
  const stopy = PROMIEN_POSTACI * 0.85;
  let najlepszy = null;
  let najblizej = Infinity;
  for (const b of stan.bonusy) {
    const dz = odleglosc(z.x, z.y, b.x, b.y);
    if (dz >= odleglosc(g.x, g.y, b.x, b.y)) continue;
    if (przeszkodaNaOdcinku(z.x, z.y + stopy, b.x, b.y + stopy)) continue;
    if (dz < najblizej) {
      najblizej = dz;
      najlepszy = b;
    }
  }
  return najlepszy;
}

// Przerwa po rzucie. Przy stanowisku krótsza (jak przeładowanie gracza):
// stos mnoży przerwę, armatka zostawia tylko minOdstepStrzalow.
// Bez stanowiska: z szansą szansaStanowiska wybiera wolne stanowisko swojej drużyny.
// Kakao skraca przerwę tak samo (ze stosem: najmniejszy mnożnik, nie iloczyn),
// Spowolnienie przeciwników na końcu ją wydłuża.
function przerwaPoRzucie(stan, z, param) {
  return przerwaBezSpowolnienia(stan, z, param) * mnoznikSpowolnieniaPrzeladowania(z);
}

function przerwaBezSpowolnienia(stan, z, param) {
  const ai = z.ai;
  const bonus = mnoznikPrzeladowaniaBonusow(z);
  const zwykla = losuj(param.przerwaMin, param.przerwaMax);
  const st = stanowiskoAI(z);
  if (st && wStrefieStanowiska(z, st)) {
    if (st.typ === "armatka") return CONFIG.stanowiska.armatka.minOdstepStrzalow;
    return zwykla * Math.min(CONFIG.stanowiska.stos.mnoznikPrzeladowania, bonus);
  }
  if (!st && los() < param.szansaStanowiska) {
    const wolne = wolneStanowiska(stan, z).filter((st) => stanowiskoBlisko(stan, z, st, param));
    if (wolne.length) {
      const wybrane = wolne[Math.floor(los() * wolne.length)];
      wybrane.zajety = z.id; // numer postaci przy stanowisku
      ai.stanowisko = wybrane.id;
      ai.cel = null;
    }
  }
  return zwykla * bonus;
}

// Wielka arena: przeciwnik z typem używa stanowiska tylko, gdy jego cel jest od miejsca stania
// przy stanowisku najwyżej w odległości rzutu typu (odlegloscRzutuMax). W Arenie zawsze można.
function stanowiskoBlisko(stan, z, st, param) {
  if (!bezPrzekatnej(stan) || !z.typ) return true;
  const g = celPrzeciwnika(stan, z);
  if (!g) return false;
  const x = st.typ === "armatka" ? st.stoiX : st.x;
  const y = st.typ === "armatka" ? st.stoiY : st.y;
  return odleglosc(x, y, g.x, g.y) <= j(param.odlegloscRzutuMax);
}

// Cel postaci sterowanej przez komputer (przeciwnika albo sojusznika gracza): najbliższy żywy
// z drużyny przeciwnej albo wieżyczka tej drużyny. Niewidzialnego widzi tylko w zapamiętanym
// miejscu. Zwraca punkt { x, y, niewidzialny } albo null (nie ma w kogo rzucać).
function celPrzeciwnika(stan, z) {
  const cele = wszystkiePostacie(stan)
    .filter((c) => !c.wyeliminowany && c.druzyna !== z.druzyna && celWidoczny(stan, z, c))
    .map((c) => widocznyCel(stan, c));
  for (const w of stan.wiezyczki) if (w.druzyna !== z.druzyna) cele.push({ x: w.x, y: w.y, niewidzialny: false });
  if (!cele.length) return null;
  return cele.reduce((a, b) => (odleglosc(z.x, z.y, a.x, a.y) <= odleglosc(z.x, z.y, b.x, b.y) ? a : b));
}

// Czy z może obrać c za cel? W Wielkiej arenie przeciwnicy rzucają w sojusznika gracza tylko
// wtedy, gdy jest na ekranie (tak jak w gracza: rzucają tylko, gdy gracz to widzi).
function celWidoczny(stan, z, c) {
  if (bezPrzekatnej(stan) && c.sojusznik && c.druzyna === "czerwoni") {
    return naEkranie(c.x, c.y, j(CONFIG.tryby.wielkaArena.marginesWidoku));
  }
  return true;
}

// Punkt, w który przeciwnik rzuca w gracza: jego miejsce z losowym błędem (rozrzut).
// Niewidzialnego gracza nie widzi: losowy punkt koła promienPoszukiwania wokół zapamiętanego miejsca.
function punktRzutuWGracza(stan, z, param) {
  const g = celPrzeciwnika(stan, z);
  if (!g) return null;
  const promien = g.niewidzialny ? j(typBonusu("niewidzialnosc").promienPoszukiwania) : j(param.rozrzut);
  const kat = los() * Math.PI * 2;
  const blad = promien * Math.sqrt(los()); // losowy punkt w kole
  return { x: g.x + Math.cos(kat) * blad, y: g.y + Math.sin(kat) * blad };
}

// Rzut w gracza po zamachu
function rzucWGracza(stan, z, param) {
  const u = z.ai.unoszenie;
  const p = u.punkt || punktRzutuWGracza(stan, z, param); // punkt wybrany w trakcie zamachu albo teraz
  if (!p) return;
  wykonajRzut(stan, z, p.x, p.y, u.czas, u.sila);
}

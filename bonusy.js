// Bonusy: ozdoby choinkowe, które pojawiają się przy przekątnej.
// Kto trafi ozdobę śnieżką, dostaje bonus (zdobywa ten, kto rzucił).
// Bonus na planszy: { typ, x, y, zostalo } - x, y to środek kuli (jak środek postaci).
// Bonus postaci: { typ, pozostalo } w liście z.bonusy.

const B = () => CONFIG.bonusy; // skrót do ustawień bonusów

function typBonusu(id) {
  return B().typy.find((t) => t.id === id);
}

// Ile bonusów naraz może leżeć na planszy na tym poziomie
function maxBonusowNaraz(stan) {
  const lista = bezPrzekatnej(stan) ? CONFIG.tryby.wielkaArena.bonusyMaxNaraz : B().maxNaraz;
  return lista[Math.min(stan.poziom, lista.length) - 1];
}

// Na początku poziomu: pusta plansza, licznik do pierwszego bonusu
function zacznijBonusy(stan) {
  stan.bonusy = [];
  stan.wiezyczki = []; // wieżyczki z bonusu (nowy poziom je usuwa)
  stan.doBonusu = B().pierwszyPoSekundach;
}

// Wybór typu bonusu z listy typy według udziału ze źródła zrodlo ("plansza", "przeciwnik", "skrzynia";
// config.js → bonusy.typy[].udzial). losuj: funkcja 0..1 (los() w grze, Math.random w menu).
// Zwraca null, gdy żaden typ z listy nie ma udziału.
function typWedlugUdzialu(typy, zrodlo, losuj) {
  const udzial = (t) => (t.udzial && t.udzial[zrodlo]) || 0;
  const zUdzialem = typy.filter((t) => udzial(t) > 0);
  if (!zUdzialem.length) return null;
  const suma = zUdzialem.reduce((s, t) => s + udzial(t), 0);
  let r = losuj() * suma;
  for (const t of zUdzialem) {
    r -= udzial(t);
    if (r < 0) return t;
  }
  return zUdzialem[zUdzialem.length - 1];
}

// Losowanie typu bonusu w grze (zrodlo: "plansza" albo "przeciwnik"). Sojusznik nie losuje się,
// gdy gracz już ma żywego sojusznika. Zwraca null, gdy nie ma czego losować.
function losujTypBonusu(stan, zrodlo = "plansza") {
  if (B().wymusTyp) return typBonusu(B().wymusTyp); // tryb testowy: zawsze ten typ
  const typy = B().typy.filter((t) => t.id !== "sojusznik" || !maSojusznika(stan, "czerwoni"));
  return typWedlugUdzialu(typy, zrodlo, los);
}

// Czy w punkcie (x, y) można położyć bonus?
function dobreMiejsceBonusu(stan, x, y) {
  const r = j(B().promienTrafienia);
  const stopy = PROMIEN_POSTACI * 0.85; // bonus "stoi" jak postać: ziemia jest niżej niż środek
  // W polu gry z marginesem
  const m = j(B().marginesKrawedzi);
  const sw = stan.swiat;
  if (x < sw.x0 + m || x > sw.x1 - m || y < sw.y0 + m || y > sw.y1 - m) return false;
  // Nie w podstawie przeszkody (plus zapas)
  const zapas = j(B().zapasPrzeszkody) + r;
  for (const p of przeszkody()) {
    const dx = (x - p.x) / (p.rx + zapas);
    const dy = (y + stopy - p.y) / (p.ry + zapas);
    if (dx * dx + dy * dy < 1) return false;
  }
  // Nie w ścianie ani tuż przy niej
  if (stopyWScianie(x, y + stopy) || scianaNaOdcinku(x - r, y + stopy, x + r, y + stopy)) return false;
  // Nie na stanowisku (stos, armatka i miejsce stania)
  if (bliskoStanowiska(stan, x, y + stopy, r + j(B().zapasPrzeszkody))) return false;
  // Nie w strefie pada (pad liczony w jednostkach pola, dla obecnego ekranu)
  const pad = stan.widok.pad; // pad jest na ekranie (stan.widok z ekran.js), przeliczamy na świat
  const padSwiat = oknoNaSwiat(pad);
  if (odleglosc(x, y, padSwiat.x, padSwiat.y) < pad.r + r) return false;
  // Nie za blisko żadnej postaci
  for (const z of wszystkiePostacie(stan)) {
    if (odleglosc(x, y, z.x, z.y) < j(B().odstepOdPostaci)) return false;
  }
  // Gracz musi móc go trafić: odcinek od gracza nie przecina przeszkody
  const g = stan.gracz;
  if (przeszkodaNaOdcinku(g.x, g.y + stopy, x, y + stopy)) return false;
  // Nie na innym bonusie
  for (const b of stan.bonusy) {
    if (odleglosc(x, y, b.x, b.y) < r * 4) return false;
  }
  return true;
}

// Próbuje położyć nowy bonus w pasie wokół przekątnej. Zwraca true, gdy się udało.
function polozBonus(stan) {
  if (bezPrzekatnej(stan)) return polozBonusWielka(stan);
  const W = SZEROKOSC_POLA;
  const H = WYSOKOSC_POLA;
  const dl = Math.hypot(1 / W, 1 / H);
  const nx = 1 / W / dl; // kierunek prostopadły do przekątnej
  const ny = 1 / H / dl;
  const pol = j(B().pasPrzekatnej) / 2;
  for (let proba = 0; proba < 30; proba++) {
    const t = los(); // miejsce wzdłuż przekątnej
    const o = (los() * 2 - 1) * pol; // przesunięcie w poprzek
    const x = t * W + nx * o;
    const y = (1 - t) * H + ny * o;
    if (dobreMiejsceBonusu(stan, x, y)) {
      const typ = losujTypBonusu(stan, "plansza");
      if (!typ) return false;
      stan.bonusy.push({ id: noweId(stan), typ: typ.id, x, y, zostalo: B().czasZycia });
      return true;
    }
  }
  return false;
}

// Wielka arena: losowy punkt w całym aktualnym świecie (te same reguły miejsca)
function polozBonusWielka(stan) {
  const sw = stan.swiat;
  for (let proba = 0; proba < 30; proba++) {
    const x = losuj(sw.x0, sw.x1);
    const y = losuj(sw.y0, sw.y1);
    if (dobreMiejsceBonusu(stan, x, y)) {
      const typ = losujTypBonusu(stan, "plansza");
      if (!typ) return false;
      stan.bonusy.push({ id: noweId(stan), typ: typ.id, x, y, zostalo: B().czasZycia });
      return true;
    }
  }
  return false;
}

// Co klatkę (poza napisem "Level N" i końcem poziomu): pojawianie, znikanie,
// odliczanie aktywnych bonusów postaci
function aktualizujBonusy(stan, dt) {
  if (stan.czasPoziomu <= CONFIG.czasNapisuLevel) return;

  for (const b of stan.bonusy) b.zostalo -= dt;
  stan.bonusy = stan.bonusy.filter((b) => b.zostalo > 0);

  stan.doBonusu -= dt;
  if (stan.doBonusu <= 0 && stan.bonusy.length < maxBonusowNaraz(stan)) {
    if (polozBonus(stan)) {
      const wa = CONFIG.tryby.wielkaArena;
      stan.doBonusu = bezPrzekatnej(stan)
        ? losuj(wa.bonusyOdstepMin, wa.bonusyOdstepMax)
        : losuj(B().odstepMin, B().odstepMax);
    } else {
      stan.doBonusu = 1; // brak dobrego miejsca: spróbujemy za sekundę
    }
  }

  for (const z of wszystkiePostacie(stan)) {
    for (const ab of z.bonusy) {
      ab.pozostalo -= dt;
      if (ab.typ === "upicie") aktualizujUpicie(ab, dt);
    }
    z.bonusy = z.bonusy.filter((ab) => ab.pozostalo > 0);
  }
}

// Czy śnieżka może zebrać bonus? (w kroku B1 tylko śnieżki gracza)
function sniezkaZbieraBonusy(stan, sn) {
  if (sn.zWiezyczki) return false; // strzały wieżyczki przelatują przez bonusy
  return sn.odGracza || B().przeciwnicyZbierajaBonusy;
}

// Ile sekund trwa efekt danego typu (Upicie ma ustawienia we własnej sekcji)
function czasTrwaniaTypu(typ) {
  return typ.id === "upicie" ? B().upicie.czasTrwania : typ.czasTrwania;
}

// Daje postaci z efekt typu id albo odnawia jego czas (jeden danego typu naraz).
// mnoznik: dłuższy czas z ekwipunku tego, kto użył bonusu (szalik, ekwipunek.js)
function dodajEfekt(z, id, mnoznik = 1) {
  const typ = typBonusu(id);
  let ab = z.bonusy.find((x) => x.typ === id);
  if (!ab) {
    ab = { typ: id };
    z.bonusy.push(ab);
  }
  ab.pozostalo = czasTrwaniaTypu(typ) * mnoznik;
  ab.calosc = ab.pozostalo; // pełny czas (do rysowania odliczania)
  if (typ.rzuty) ab.rzuty = typ.rzuty; // Gwiazdka, Pełna siła: ile rzutów zostało
  return ab;
}

// Czy postać ma teraz efekt typu id?
function maEfekt(z, id) {
  return z.bonusy.some((ab) => ab.typ === id);
}

// Rzut postaci z zużywa jeden rzut efektu id (gdy rzuty się skończą, efekt znika)
function zuzyjRzutEfektu(z, id) {
  const ab = z.bonusy.find((x) => x.typ === id);
  if (!ab) return;
  ab.rzuty -= 1;
  if (ab.rzuty <= 0) z.bonusy = z.bonusy.filter((x) => x !== ab);
}

// Biały obłoczek śniegu w punkcie (x, y)
function chmurkaSniegu(stan, x, y) {
  stan.chmurki.push({
    x,
    y,
    czas: 0,
    obloczek: `assets/efekty/obloczek_sniegu_${1 + Math.floor(los() * 2)}.png`,
    rozbryzg: null,
  });
}

// Rzucający z zdobywa bonus b: bonus znika z chmurką. Gracz odkłada go do zapasu (krok K5,
// lupy.js; gdy zapas tego rodzaju jest pełny, bonus działa od razu), inni używają go od razu.
function zdobadzBonus(stan, z, b) {
  stan.bonusy = stan.bonusy.filter((x) => x !== b);
  const typ = typBonusu(b.typ);
  if (stan.samouczek && z.druzyna === stan.gracz.druzyna && typ.id !== "upicie") stan.samouczek.zbior = true; // samouczek.js

  // Upicia nikt nie zbiera: wybucha w miejscu bonusu i upija wszystkich żywych w kręgu
  // (wszystkie drużyny, także rzucającego, jeśli stoi w kręgu)
  if (typ.id === "upicie") {
    const promien = j(B().upicie.promien);
    stan.chmurki.push({ wybuch: true, x: b.x, y: b.y, promien, kolor: typ.kolor, czas: 0 });
    for (const p of wszystkiePostacie(stan)) {
      if (p.wyeliminowany || odleglosc(p.x, p.y, b.x, b.y) > promien) continue;
      const ab = dodajEfekt(p, "upicie");
      if (ab.kat === undefined) {
        ab.kat = 0; // obecny skręt ruchu (radiany)
        ab.katCel = 0; // skręt, do którego kąt płynnie dochodzi
        ab.doZmiany = 0; // za ile sekund nowy losowy skręt
      }
    }
    return;
  }

  if (z === stan.gracz && dodajDoZapasu(typ.id)) {
    policzZdobyty(stan, typ.id); // lupy.js
    chmurkaSniegu(stan, b.x, b.y);
    return;
  }
  uzyjBonusu(stan, z, typ.id, b.x, b.y);
}

// Postać z używa bonusu typu id (zebranego albo wziętego z zapasu); (x, y): miejsce bonusu
// (tam staje wieżyczka i pojawia się chmurka)
function uzyjBonusu(stan, z, id, x, y) {
  const typ = typBonusu(id);
  // Wieżyczka: nikt jej nie "nosi", staje w miejscu bonusu dla drużyny trafiającego
  if (typ.id === "wiezyczka") {
    chmurkaSniegu(stan, x, y);
    postawWiezyczke(stan, z.druzyna, x, y);
    return;
  }

  if (z.wyeliminowany) return; // rzucający odpadł, zanim śnieżka doleciała
  chmurkaSniegu(stan, x, y);

  // Sojusznik: nowy zawodnik drużyny zbierającego (gdy drużyna już ma żywego, nic się nie dzieje)
  if (typ.id === "sojusznik") {
    if (!maSojusznika(stan, z.druzyna)) dodajSojusznika(stan, z);
    return;
  }

  // Pierniczek działa od razu: dodaje jedno życie (bez limitu, także ponad pełne; wtedy
  // trafienia są ujemne, a nad głową widać "+N") i pokazuje serduszko
  if (typ.id === "pierniczek") {
    z.trafienia -= 1;
    stan.chmurki.push({ serce: z.id, czas: 0, trwa: B().czasSerduszka }); // numer postaci
    return;
  }

  // Spowolnienie przeciwników: efekt dostają wszyscy żywi z drużyny przeciwnej
  if (typ.id === "spowolnieniePrzeciwnikow") {
    for (const p of wszystkiePostacie(stan)) {
      if (!p.wyeliminowany && p.druzyna !== z.druzyna) dodajEfekt(p, typ.id, z.mnoznikBonusow || 1);
    }
    return;
  }

  const ab = dodajEfekt(z, typ.id, z.mnoznikBonusow || 1);
  if (typ.id === "kolegaCien") ustawCien(stan, z, ab);
  // Niewidzialność: przeciwnicy pamiętają tylko miejsce, gdzie postać była w chwili zebrania
  if (typ.id === "niewidzialnosc") {
    ab.widzianyX = z.x;
    ab.widzianyY = z.y;
  }
}

// Czy drużyna ma żywego sojusznika z bonusu?
function maSojusznika(stan, druzyna) {
  return wszystkiePostacie(stan).some((p) => p.sojusznik && p.druzyna === druzyna && !p.wyeliminowany);
}

// Obok postaci z pojawia się sojusznik jej drużyny: parametry losowego typu, życia z bonusu.
// Sojusznik gracza ma kurtkę w kolorze gracza i jest w stan.sojusznicy (nie liczy się do wygranej);
// sojusznik przeciwników to zwykły dodatkowy przeciwnik (trzeba go wyeliminować).
function dodajSojusznika(stan, z) {
  const ustawienia = typBonusu("sojusznik");
  const typy = Object.keys(CONFIG.typy).filter((t) => !CONFIG.typy[t].boss); // sojusznik nie bywa bossem
  const s = nowaPostac(z.druzyna, { x: 0, y: 0 });
  ustawTyp(s, typy[Math.floor(los() * typy.length)]);
  s.sojusznik = true;
  s.maxTrafien = ustawienia.zycia;
  if (z.druzyna === "czerwoni") s.kolor = CONFIG.kolorGracza;
  // Miejsce: obok zbierającego, w losową stronę
  const kat = los() * Math.PI * 2;
  s.x = z.x + Math.cos(kat) * j(ustawienia.odleglosc);
  s.y = z.y + Math.sin(kat) * j(ustawienia.odleglosc);
  ograniczDoSwojejStrony(s);
  wypchnijZPrzeszkod(s);
  s.ai = nowyStanAI(parametryPrzeciwnika(stan, s));
  s.ai.przerwa -= CONFIG.czasNapisuLevel; // napis "Level N" już minął
  chmurkaSniegu(stan, s.x, s.y);
  if (z.druzyna === "czerwoni") stan.sojusznicy.push(s);
  else stan.przeciwnicy.push(s);
}

// Gdzie przeciwnicy "widzą" gracza: zwykle tam, gdzie stoi; niewidzialnego tylko
// w zapamiętanym miejscu (z chwili zebrania Niewidzialności)
function widocznyCel(stan, g = stan.gracz) {
  const ab = g.bonusy.find((x) => x.typ === "niewidzialnosc");
  return ab ? { x: ab.widzianyX, y: ab.widzianyY, niewidzialny: true } : { x: g.x, y: g.y, niewidzialny: false };
}

// Upicie: skręt ruchu płynnie dochodzi do losowego kąta, nowy kąt co zmianaCo s
function aktualizujUpicie(ab, dt) {
  const u = B().upicie;
  ab.doZmiany -= dt;
  if (ab.doZmiany <= 0) {
    ab.katCel = (losuj(-u.maxSkret, u.maxSkret) * Math.PI) / 180;
    ab.doZmiany = losuj(u.zmianaCo[0], u.zmianaCo[1]);
  }
  // Tak, żeby kąt doszedł do celu dokładnie w chwili następnej zmiany
  ab.kat += (ab.katCel - ab.kat) * Math.min(1, dt / ab.doZmiany);
}

// Kierunek ruchu (dx, dy) obrócony o skręt upicia (bez upicia bez zmian)
function kierunekPoUpiciu(z, dx, dy) {
  const ab = z.bonusy.find((x) => x.typ === "upicie");
  if (!ab) return { dx, dy };
  const c = Math.cos(ab.kat);
  const s = Math.sin(ab.kat);
  return { dx: dx * c - dy * s, dy: dx * s + dy * c };
}

// Bombka (tarcza): przez czas działania zatrzymuje trafienia (jednorazowa: tylko pierwsze).
// Zwraca true, gdy zatrzymała trafienie.
// Z odbija: true śnieżka sn wraca do miejsca, gdzie teraz stoi rzucający (ta sama prędkość),
// a pierwotna znika. Śnieżka już raz odbita (np. przez bossa) rozbija się o Bombkę bez kolejnego
// odbicia (Bombka ma pierwszeństwo, decyzja Jakuba 9.12; bez ping-ponga w nieskończoność).
// Z odbija: false Bombka tylko pochłania trafienie (stare zachowanie).
function tarczaPochlania(stan, z, sn) {
  const tarcza = z.bonusy.find((ab) => ab.typ === "bombka");
  if (!tarcza) return false;
  const odbija = typBonusu("bombka").odbija;
  if (typBonusu("bombka").jednorazowa) z.bonusy = z.bonusy.filter((ab) => ab !== tarcza);
  // Śnieżka rozbija się o bańkę: chmurka śniegu na wysokości tułowia
  chmurkaSniegu(stan, z.x, stopyY(z) - rozmiarPostaci(z).wys * 0.45);
  if (odbija && !(sn && sn.odbita)) odbijSniezke(stan, z, sn);
  return true;
}

// Śnieżka sn wraca od postaci z do rzucającego (Bombka, odbicie bossa). Niewidzialny rzucający:
// śnieżka leci tam, gdzie go widziano (Niewidzialność działa też na odbite śnieżki, 9.12).
function odbijSniezke(stan, z, sn) {
  const rzucajacy = sn && obiektPoId(stan, sn.rzucajacyId);
  if (!rzucajacy || rzucajacy.wyeliminowany) return;
  const r = rzucajacy.bonusy ? widocznyCel(stan, rzucajacy) : rzucajacy;
  const d = odleglosc(z.x, z.y, r.x, r.y);
  if (d <= 0) return;
  stan.sniezki.push({
    ...nowaSniezka(stan, z), // odbijającego nie trafia; bonus po drodze dostaje odbijający
    startX: z.x,
    startY: z.y,
    kierX: (r.x - z.x) / d,
    kierY: (r.y - z.y) / d,
    dlugosc: d,
    predkosc: sn.predkosc,
    przebyte: 0,
    odbita: true,
    upita: maEfekt(z, "upicie"), // odbił upity: może trafić swoich
  });
}

// Typ z szansaOdbicia (boss): trafienie z tą szansą odbija śnieżkę (bez utraty życia).
// Odbitej śnieżki drugi raz nie odbija. Zwraca true, gdy odbił.
function odbicieTypu(stan, z, sn) {
  const typ = z.typ && CONFIG.typy[z.typ];
  if (!typ || !typ.szansaOdbicia || !sn || sn.odbita) return false;
  if (los() >= typ.szansaOdbicia) return false;
  chmurkaSniegu(stan, z.x, stopyY(z) - rozmiarPostaci(z).wys * 0.45);
  odbijSniezke(stan, z, sn);
  return true;
}

// Mnożnik prędkości śnieżki sn: Spowolnienie śnieżek u kogoś żywego z drużyny przeciwnej
// rzucającemu. Liczony co klatkę, więc działa też na śnieżki już w locie.
function mnoznikPredkosciSniezki(stan, sn) {
  const druzyna = sn.druzyna;
  const ktos = wszystkiePostacie(stan).some(
    (p) => !p.wyeliminowany && p.druzyna !== druzyna && maEfekt(p, "spowolnienieSniezek")
  );
  return ktos ? typBonusu("spowolnienieSniezek").mnoznikPredkosci : 1;
}

// Mnożnik przeładowania z Kakao (1 = bez zmian). Ze stanowiskiem bierzemy najmniejszy.
function mnoznikPrzeladowaniaBonusow(z) {
  return maEfekt(z, "kakao") ? typBonusu("kakao").mnoznikPrzeladowania : 1;
}

// Mnożnik spowolnienia przeładowania (Spowolnienie przeciwników); mnożymy przez niego na końcu
function mnoznikSpowolnieniaPrzeladowania(z) {
  return maEfekt(z, "spowolnieniePrzeciwnikow") ? typBonusu("spowolnieniePrzeciwnikow").mnoznikPrzeladowania : 1;
}

// --- Kolega-cień (krok 7b) ---
// Efekt "kolegaCien" postaci z: ab.x, ab.y to miejsce cienia (środek postaci), liczone co klatkę.

// Cień staje w odległości "odleglosc" od z, w stronę najbliższego żywego przeciwnika
// (bez przeciwnika: tam, gdzie stał, w tej samej odległości)
function ustawCien(stan, z, ab) {
  const d = j(typBonusu("kolegaCien").odleglosc);
  let cel = null;
  let najblizej = Infinity;
  for (const p of wszystkiePostacie(stan)) {
    if (p.wyeliminowany || p.druzyna === z.druzyna) continue;
    const o = odleglosc(z.x, z.y, p.x, p.y);
    if (o < najblizej) {
      najblizej = o;
      cel = p;
    }
  }
  if (cel && najblizej > 0) {
    ab.kierX = (cel.x - z.x) / najblizej;
    ab.kierY = (cel.y - z.y) / najblizej;
  } else if (ab.kierX === undefined) {
    ab.kierX = z.druzyna === "czerwoni" ? -1 : 1; // na start w stronę połowy przeciwników
    ab.kierY = 0;
  }
  ab.x = z.x + ab.kierX * d;
  ab.y = z.y + ab.kierY * d;
}

// Co klatkę: cienie idą za właścicielami, a śnieżki drużyny przeciwnej, które przeleciały
// przez cień, rozbijają się (jak zbijanie śnieżek)
function aktualizujCienie(stan) {
  const r = j(typBonusu("kolegaCien").promienZbijania);
  const cienie = [];
  for (const z of wszystkiePostacie(stan)) {
    if (z.wyeliminowany) continue;
    const ab = z.bonusy.find((x) => x.typ === "kolegaCien");
    if (!ab) continue;
    ustawCien(stan, z, ab);
    cienie.push({ druzyna: z.druzyna, x: ab.x, y: ab.y });
  }
  if (!cienie.length) return;
  stan.sniezki = stan.sniezki.filter((sn) => {
    const po = pozycjaSniezki(sn);
    const ax = sn.poprzX === undefined ? po.x : sn.poprzX;
    const ay = sn.poprzY === undefined ? po.y : sn.poprzY;
    const c = cienie.find((c) => c.druzyna !== sn.druzyna && odlegloscOdOdcinka(c.x, c.y, ax, ay, po.x, po.y) <= r);
    if (!c) return true;
    stan.chmurki.push({ x: po.x, y: po.y - po.wysokosc, czas: 0, obloczek: null, rozbryzg: `assets/efekty/rozbryzg_${1 + Math.floor(los() * 8)}.png` });
    return false;
  });
}

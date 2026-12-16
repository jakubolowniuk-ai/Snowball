// Łupy (krok K4): po eliminacji przeciwnika może zostać moneta albo bonus (szanse z config.js → lupy).
// Gracz (i sojusznik) zbiera ją, trafiając śnieżką. Monety zapisujemy w pamięci telefonu
// (zapis.js), licznik widać w menu i w grze. Po wygranej jest chwila na zebranie łupów.
// Logika bez rysowania (rysowanie łupów: draw.js).

// Monety i zapas bonusów są w zapisie gracza (zapis.js, obiekt ZAPIS)
function monety() {
  return ZAPIS.monety;
}

function dodajMonety(ile) {
  ZAPIS.monety += ile;
  zapiszZapis();
}

// --- Zapas bonusów (krok K5) ---
// Bonusy zebrane przez gracza czekają w zapasie (najwyżej lupy.maxZapasu sztuk rodzaju, więcej z kieszenią)
// i działają dopiero po dotknięciu ikony na pasku. Zapis w telefonie.
function zapas() {
  return ZAPIS.zapas;
}

function zapiszZapas(z) {
  ZAPIS.zapas = z;
  zapiszZapis();
  if (typeof odswiezPasekZapasu === "function") odswiezPasekZapasu(); // pasek w grze (tryby.js)
}

// Dodaje bonus do zapasu; false, gdy tego rodzaju jest już najwięcej
function dodajDoZapasu(id) {
  const z = zapas();
  if ((z[id] || 0) >= limitZapasu(id)) return false; // ekwipunek.js: kieszenie powiększają limit
  z[id] = (z[id] || 0) + 1;
  zapiszZapas(z);
  return true;
}

// Bonus zebrany na planszy trafia do slotu, także gdy nie był wybrany przed planszą (krok 7a)
function dodajDoSlotow(stan, id) {
  if (stan.sloty && !stan.sloty.includes(id)) stan.sloty.push(id);
  if (typeof odswiezPasekZapasu === "function") odswiezPasekZapasu();
}

// Bonus trafił do zapasu: liczymy go do ekranu wyniku (stan.zdobyte)
function policzZdobyty(stan, id) {
  dodajDoSlotow(stan, id);
  stan.zdobyte.bonusy[id] = (stan.zdobyte.bonusy[id] || 0) + 1;
}

// Gracz używa bonusu z zapasu (dotknięcie ikony)
function uzyjZZapasu(stan, id) {
  const z = zapas();
  if (!(z[id] > 0) || !graczMozeSterowac(stan)) return false;
  z[id] -= 1;
  if (!z[id]) delete z[id];
  zapiszZapas(z);
  uzyjBonusu(stan, stan.gracz, id, stan.gracz.x, stan.gracz.y);
  return true;
}

// Nowy poziom: bez łupów i bez czasu zbierania
function zacznijLupy(stan) {
  stan.lupy = [];
  stan.zbieranie = null;
}

// Przeciwnik z właśnie odpadł: z szansą zostawia monetę (wartość losowa, patrz niżej) albo bonus
// (losowy, bez Upicia, które wybucha w miejscu)
function zostawLup(stan, z) {
  if (z.druzyna === stan.gracz.druzyna) return;
  // Niesiona rzecz (cel "zbieranie") zawsze spada w miejscu przeciwnika
  if (z.niesieRzecz) {
    z.niesieRzecz = false;
    stan.lupy.push({ typ: "rzecz", x: z.x, y: z.y, wzor: z.id }); // wzor: który obrazek rzeczy
  }
  const traf = los(); // jedna liczba wybiera: moneta, bonus albo nic
  const L = CONFIG.lupy;
  const r = j(L.rozrzut);
  const x = z.x + (los() - 0.5) * 2 * r;
  const y = z.y + los() * r;
  // Spodnie z ekwipunku (stan.ekwipunek) zwiększają szansę na monetę i na bonus; razem najwyżej 1
  const e = stan.ekwipunek;
  const szansaMonety = Math.min(1, L.szansaMonety * (1 + (e ? e.dropMonet : 0)));
  const szansaBonusu = Math.min(1 - szansaMonety, L.szansaBonusu * (1 + (e ? e.dropBonusow : 0)));
  if (traf < szansaMonety) {
    // Wartość losowa od połowy (w górę) do (życia × wartoscMonety typu); kolejne kolory są cenniejsze
    // (brief 4.12, Jakub 14.12: nie od 1)
    const typ = CONFIG.typy[z.typ];
    const max = z.maxTrafien * ((typ && typ.wartoscMonety) || 1);
    const min = Math.ceil(max / 2);
    stan.lupy.push({ typ: "moneta", wartosc: min + Math.floor(los() * (max - min + 1)), x, y });
  }
  else if (traf < szansaMonety + szansaBonusu) {
    // Udział "przeciwnik" (config.js); Upicie nie wypada z przeciwnika (nie trafia do zapasu)
    const typ = losujTypBonusu(stan, "przeciwnik");
    if (typ && typ.id !== "upicie") stan.lupy.push({ typ: "bonus", bonus: typ.id, x, y });
  }
}

// Promień łupu (jednostki pola) według rodzaju; ten sam przy trafieniu śnieżką i przy wejściu
function promienLupu(l) {
  if (l.typ === "bonus") return j(CONFIG.bonusy.promienTrafienia);
  if (l.typ === "rzecz") return j(CONFIG.rzeczy.promien);
  if (l.typ === "przedmiot" || l.typ === "zdobycz" || l.typ === "kartka" || l.typ === "ubranie") return j(CONFIG.przedmiot.promien);
  if (l.typ === "skrzynia") return j(CONFIG.skrzyniaNaMapie.promien);
  return j(CONFIG.lupy.promien);
}

// Zbieranie wejściem (decyzje Jakuba 13.12): gracz zbiera łupy i bonusy z planszy, gdy na nie wejdzie;
// rzut śnieżką dalej działa. Sojusznik i Kolega-cień wejściem nie zbierają. Skrzynie z mapy tylko
// trafieniem, Upicie wybucha tylko po trafieniu śnieżką.
function zbierajWejsciem(stan) {
  if (!CONFIG.lupy.zbieranieWejsciem) return;
  for (const g of stan.gracze) {
    if (g.wyeliminowany) continue;
    for (const l of stan.lupy.slice()) {
      if (l.typ === "skrzynia") continue;
      if (odleglosc(g.x, g.y, l.x, l.y) <= PROMIEN_POSTACI + promienLupu(l)) zbierzLup(stan, l);
    }
    for (const b of stan.bonusy.slice()) {
      if (b.typ === "upicie") continue;
      if (odleglosc(g.x, g.y, b.x, b.y) <= PROMIEN_POSTACI + j(CONFIG.bonusy.promienTrafienia)) zdobadzBonus(stan, g, b);
    }
  }
}

// Śnieżka sn może zebrać łup? Tylko drużyna gracza (gracz, sojusznik)
function sniezkaZbieraLupy(stan, sn) {
  return sn.druzyna === stan.gracz.druzyna;
}

function zbierzLup(stan, l) {
  stan.lupy = stan.lupy.filter((x) => x !== l);
  if (l.typ === "przedmiot") {
    podniesPrzedmiot(stan); // cel "przedmiot" (cele.js)
    chmurkaSniegu(stan, l.x, l.y);
    return;
  }
  if (l.typ === "rzecz") {
    // Cel "zbieranie": licznik rzeczy (cele.js); każda zebrana rzecz trafia też do plecaka (zapis.js)
    stan.zebrane += 1;
    ZAPIS.plecak.rzecz = (ZAPIS.plecak.rzecz || 0) + 1;
    zapiszZapis();
    stan.chmurki.push({ napis: "+1", x: l.x, y: l.y, czas: 0, trwa: CONFIG.lupy.czasNapisu });
    return;
  }
  if (l.typ === "kartka") {
    // Kartka z treścią (pole kartki w zadaniu, krok 9d): czytamy ją w okienku dialogu (plansza stoi)
    stan.dialogKolejka.push([{ kto: "kartka", tekst: ZADANIA[stan.zadanie].kartki[l.i] }]);
    return;
  }
  if (l.typ === "zdobycz") {
    // Cel "zdobycz" (cele.js): zebrana = wygrana
    stan.zdobycz = "zebrana";
    stan.chmurki.push({ napis: celPlanszy(stan).nazwa || "Mam!", x: l.x, y: l.y, czas: 0, trwa: CONFIG.lupy.czasNapisu });
    return;
  }
  if (l.typ === "skrzynia") {
    rozbijSkrzynie(stan, l);
    return;
  }
  if (l.typ === "ubranie") {
    // Przedmiot ekwipunku ze skrzyni: do posiadanych (ekwipunek.js), widać go na ekranie wyniku
    if (dodajPrzedmiot(l.id)) stan.zdobyte.przedmioty.push(l.id);
    stan.chmurki.push({ napis: PRZEDMIOTY[l.id].nazwa, x: l.x, y: l.y, czas: 0, trwa: CONFIG.lupy.czasNapisu });
    return;
  }
  if (stan.samouczek) stan.samouczek.zbior = true; // moneta albo bonus zebrany (samouczek.js)
  if (l.typ === "bonus") {
    // Do zapasu; gdy pełny, bonus działa od razu (u gracza)
    if (dodajDoZapasu(l.bonus)) {
      policzZdobyty(stan, l.bonus);
      chmurkaSniegu(stan, l.x, l.y);
    }
    else uzyjBonusu(stan, stan.gracz, l.bonus, l.x, l.y);
    return;
  }
  dodajMonety(l.wartosc);
  stan.zdobyte.monety += l.wartosc;
  stan.chmurki.push({ napis: `+${l.wartosc}`, x: l.x, y: l.y, czas: 0, trwa: CONFIG.lupy.czasNapisu });
}

// Skrzynia z mapy (krok 8a) rozbita trafieniem: zawartość (sklep.js, losowana przez los()) wypada
// dookoła jako łupy do zebrania trafieniem: moneta, bonus, przedmiot ekwipunku (typ "ubranie").
// Rzeczy do zadania (l.rzeczy z mapy) wypadają tylko, gdy cel planszy to zbieranie.
function rozbijSkrzynie(stan, l) {
  // Przedmiotów, które już leżą na planszy, nie losujemy drugi raz
  const leza = stan.lupy.filter((x) => x.typ === "ubranie").map((x) => x.id);
  // Skrzynia po bossie: zawsze 1 nieposiadany przedmiot z listy poziomu zadania (krok C4, ekwipunek.js).
  // Ma znacznik poBossie, więc wygrana czeka, aż gracz go zbierze (cele.js).
  const zBossa = l.poBossie && stan.zadanie && !zadanieTestowe(stan.zadanie) ? przedmiotZBossa(stan.zadanie, los, leza) : null;
  if (zBossa) leza.push(zBossa);
  const lupy = wylosujZawartosc(l.rodzaj, los, leza).map((n) =>
    n.typ === "monety" ? { typ: "moneta", wartosc: n.ile } : n.typ === "bonus" ? { typ: "bonus", bonus: n.id } : { typ: "ubranie", id: n.id }
  );
  if (zBossa) lupy.push({ typ: "ubranie", id: zBossa, poBossie: true });
  if (celPlanszy(stan).typ === "zbieranie") for (let i = 0; i < (l.rzeczy || 0); i++) lupy.push({ typ: "rzecz", wzor: i });
  const [od, doIlu] = CONFIG.skrzyniaNaMapie.rozrzut;
  const s = stan.swiat;
  const m = PROMIEN_POSTACI;
  lupy.forEach((lup, i) => {
    // Równo dookoła (z losowym obrotem), odległość losowa; nie poza światem
    const kat = ((i + los()) / lupy.length) * Math.PI * 2;
    const d = j(od + los() * (doIlu - od));
    lup.x = Math.min(s.x1 - m, Math.max(s.x0 + m, l.x + Math.cos(kat) * d));
    lup.y = Math.min(s.y1 - m, Math.max(s.y0 + m, l.y + Math.sin(kat) * d));
    stan.lupy.push(lup);
  });
  chmurkaSniegu(stan, l.x, l.y);
}

// Co klatkę: odliczanie czasu na zbieranie po wygranej
function aktualizujLupy(stan, dt) {
  if (stan.zbieranie && !stan.koniec) stan.zbieranie.zostalo -= dt;
}

// Wygrana, ale leżą łupy: najpierw czas na zbieranie. Zwraca true, gdy jeszcze trwa.
function trwaZbieranie(stan) {
  if (!stan.lupy.length) return false;
  if (!stan.zbieranie) stan.zbieranie = { zostalo: CONFIG.lupy.czasZbierania };
  return stan.zbieranie.zostalo > 0;
}

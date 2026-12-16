// Kampania: poziomy (grupy 4–5 zadań) i zadania (brief 4.12, nazwy robocze). Edytor robi tylko mapy,
// a zadania są tutaj, więc jedna mapa może służyć kilku zadaniom.
// Zadanie:
// - nazwa, mapa (id z mapy/*.js); zadanie bez mapy jest jeszcze niegotowe (w menu "wkrótce"),
// - fabula: krótki napis na karcie przed zadaniem (gdy zadanie nie ma dialogu),
// - dialogPrzed, dialogPo: dialog z twarzami postaci przed zadaniem i po wygranej (dialog.js),
//   lista { kto: id z dane/postacie.js, tekst }; dialogPrzed zastępuje napis fabula,
// - cel: { typ } ("eliminacja": wyeliminuj wszystkich, "meta": dojdź do mety z mapy,
//   "zbieranie": zbierz cel.ile rzeczy z mapy; cel.zPrzeciwnikow przeciwników niesie po jednej,
//   "przedmiot": zdobądź przedmiot z mapy (trafieniem) i wróć z nim na start gracza
//   (cel.nazwa i cel.ikona: napis na górze ekranu, np. "czapkę", "🧢"; domyślnie plecak;
//   cel.grafika: plik grafiki przedmiotu na planszy, null = znak zastępczy),
//   "boss": pokonaj bossa; boss to wpis składu z typem bossa, np. { typ: "bartek", ile: 1, zycia: 12 },
//   skrzyniaPoBossie: "mala" | "duza" | "wielka" = w miejscu pokonanego bossa zostaje skrzynia (Jakub 10.12);
//   rozbij ją i zbierz łup, dopiero wtedy wygrana (zastępuje nagrodę skrzynią),
//   "przetrwaj": przeżyj cel.czas sekund (licznik na górze ekranu);
//   "pokonaj": pokonaj cel.ile przeciwników (licznik "⚔️ 12/30");
//   "zdobycz": pokonaj wszystkich; z ostatniego wypada zdobycz (cel.nazwa, cel.ikona, cel.grafika), zbierz ją trafieniem;
//   cel "meta": cel.grafika = grafika mety (np. szkoła), null = flaga;
//   cel "meta" z powrot: true = dojdź do mety i wróć na start (grupy z powrot ruszają po dotknięciu
//   mety; cel.dialogNaMecie: rozmowa w trakcie gry po dotknięciu mety)),
// - doplyw: nowi przeciwnicy co chwilę: { odstep: [min, max] sekund, typy: [...], zycia, ilu, zKazdejStrony }
//   (z losowego miejsca wejścia mapy; bez wejść z lewego górnego rogu świata; ilu: tylu naraz;
//   zKazdejStrony: true = zza różnych krawędzi ekranu gracza),
// - kartki: lista tekstów; każdy pokonany przeciwnik zostawia kolejną kartkę 📜, trafienie jej
//   pokazuje tekst w okienku dialogu (postać "kartka"); kartki nie są warunkiem wygranej,
// - modyfikatory: "zamiec" (zamieć jak w Wielkiej arenie; bez niego w zadaniu zamieci nie ma),
//   "gubienie" (trafiony gracz upuszcza przedmiot), "spowolnienie" (z przedmiotem wolniej),
// - sklad: przeciwnicy na start ({ typ, ile, zycia } jak skladPoziomow w config.js; może być pusty),
// - grupy: zasadzki (strefy.js): { strefa, wejscie (id z mapy), sklad, powrot (tylko z przedmiotem) },
// - nagrody: za pierwsze wykonanie, lista { typ: "monety", ile }, { typ: "bonus", ile } (bonus losowany
//   jak ze skrzyni, Jakub 14.12; z id: ten rodzaj, np. { typ: "bonus", id: "kakao", ile: 1 }) albo
//   { typ: "przedmiot", id } (ekwipunek, id z dane/przedmioty.js) albo { typ: "skrzynia", id }
//   (mala, duza, wielka z config.js → sklep; otwiera się od razu) albo
//   { typ: "skorka", element: "kurtka", kolor } (kolor z dane/skorki.js),
// - gwiazdki: najwięcej trafień gracza dla 3 i dla 2 gwiazdek (brak = CONFIG.gwiazdki).

const ZADANIA = {
  wygrac_z_ekipa: {
    nazwa: "Arena na podwórku",
    mapa: "p1_podworko",
    dialogPrzed: [
      { kto: "zosia", tekst: "Bartek i jego banda obrzucili mnie śnieżkami! Zabrali mi czapkę i rozrzucili wszystkie rzeczy!" },
      { kto: "bohater", tekst: "Spokojnie, Zosiu. Najpierw przegonię ich z naszego podwórka." },
    ],
    dialogPo: [
      { kto: "zosia", tekst: "Uciekli! Ale moje rzeczy leżą porozrzucane po całym osiedlu..." },
      { kto: "bohater", tekst: "Pozbieram je." },
    ],
    samouczek: true, // podpowiedzi: joystick i rzut (samouczek.js), tylko za pierwszym razem
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "zielony", ile: 2, zycia: 1 },
      { typ: "limonkowy", ile: 1, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [
      { typ: "monety", ile: 10 },
      { typ: "bonus", ile: 1 },
    ],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  dojsc_do_szkoly: {
    nazwa: "Przez park",
    mapa: "p1_park",
    dialogPrzed: [
      { kto: "bohater", tekst: "Kryjówka Bartka jest na boisku szkolnym. Najkrótsza droga prowadzi przez park." },
      { kto: "bohater", tekst: "Pewnie jego banda czeka między drzewami. Biegnę do szkoły." },
    ],
    dialogPo: [
      { kto: "bartek", tekst: "Kto śmie wchodzić na moje boisko?!" },
      { kto: "bohater", tekst: "Brat Zosi. Przyszedłem po rzeczy Marysi." },
    ],
    cel: { typ: "meta", grafika: "assets/cele/szkola.webp" },
    sklad: [{ typ: "zielony", ile: 1, zycia: 1 }],
    grupy: [
      { strefa: "S1", wejscie: "W1", sklad: [{ typ: "zielony", ile: 2, zycia: 1 }] },
      { strefa: "S2", wejscie: "W2", sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }] },
    ],
    modyfikatory: [],
    nagrody: [{ typ: "monety", ile: 15 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  zebrac_rzeczy: {
    nazwa: "Rzeczy Zosi",
    mapa: "p1_osiedle",
    dialogPrzed: [
      { kto: "zosia", tekst: "Zeszyty, piórnik, rękawiczka... Wszystko leży w śniegu, a dwie rzeczy mają chłopaki od Bartka!" },
      { kto: "bohater", tekst: "Trafię je śnieżką i zabiorę. Chłopakom też." },
    ],
    dialogPo: [
      { kto: "zosia", tekst: "Prawie wszystko! Brakuje tylko mojej czapki." },
      { kto: "bohater", tekst: "Wiesz, gdzie ją schowali?" },
      { kto: "zosia", tekst: "Na drugim końcu osiedla." },
    ],
    cel: { typ: "zbieranie", ile: 5, zPrzeciwnikow: 2 },
    sklad: [
      { typ: "zielony", ile: 3, zycia: 1 },
      { typ: "limonkowy", ile: 2, zycia: 2 },
    ],
    modyfikatory: [],
    nagrody: [
      { typ: "monety", ile: 20 },
      { typ: "bonus", ile: 1 },
    ],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  zdobyc_przedmiot: {
    nazwa: "Czapka Zosi",
    mapa: "p1_czapka",
    dialogPrzed: [
      { kto: "bohater", tekst: "Idę po czapkę Zosi. Trafię ją śnieżką, wezmę i wrócę." },
      { kto: "zosia", tekst: "Uważaj! Z czapką będziesz wolniejszy, a jak cię trafią, upuścisz ją." },
    ],
    dialogPo: [
      { kto: "zosia", tekst: "Moja czapka! Dziękuję!" },
      { kto: "zosia", tekst: "Ale Marysia, moja koleżanka z bloku obok, też płakała. Banda zabrała jej rzeczy i zaniosła do kryjówki Bartka." },
      { kto: "bohater", tekst: "Gdzie jest ta kryjówka?" },
      { kto: "zosia", tekst: "Na boisku szkolnym, za parkiem." },
    ],
    cel: { typ: "przedmiot", nazwa: "czapkę", ikona: "🧢", grafika: "assets/ekwipunek/czapka_1.webp" },
    sklad: [
      { typ: "zielony", ile: 2, zycia: 1 },
      { typ: "limonkowy", ile: 1, zycia: 1 },
    ],
    grupy: [
      { strefa: "S1", wejscie: "W1", sklad: [{ typ: "zielony", ile: 2, zycia: 1 }] },
      // Droga powrotna: inne strefy, mocniejsze składy
      { strefa: "S3", wejscie: "W2", sklad: [{ typ: "zielony", ile: 1, zycia: 1 }, { typ: "limonkowy", ile: 2, zycia: 1 }], powrot: true },
      { strefa: "S4", wejscie: "W4", sklad: [{ typ: "limonkowy", ile: 2, zycia: 2 }], powrot: true },
    ],
    modyfikatory: ["gubienie", "spowolnienie"],
    nagrody: [
      { typ: "monety", ile: 25 },
      { typ: "bonus", ile: 1 },
    ],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  huligan_bartek: {
    nazwa: "Wielki Bartek",
    mapa: "p1_boisko",
    dialogPrzed: [
      { kto: "bartek", tekst: "Ha! Braciszek przyszedł bronić siostry?" },
      { kto: "bohater", tekst: "Oddawaj rzeczy Marysi!" },
      { kto: "bartek", tekst: "Najpierw mnie pokonaj! Rzucam trzema naraz, a twoje śnieżki czasem odbijam!" },
    ],
    dialogPo: [
      { kto: "bartek", tekst: "Dobra, dobra, wystarczy! Poddaję się!" },
      { kto: "bohater", tekst: "Gdzie są rzeczy Marysi?" },
      { kto: "bartek", tekst: "Chłopaki już je stąd wynieśli. Nic więcej nie powiem!" },
      { kto: "bohater", tekst: "Znajdę je. Jutro." },
    ],
    cel: { typ: "boss" },
    skrzyniaPoBossie: "mala",
    sklad: [
      { typ: "bartek", ile: 1, zycia: 12 },
      { typ: "zielony", ile: 2, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [
      { typ: "monety", ile: 40 },
      { typ: "bonus", ile: 1 },
    ],
    gwiazdki: { trzyMaxTrafien: 1, dwieMaxTrafien: 3 },
  },
  // --- Poziom 2: Pomyłka Mikołaja (fabuła Jakuba 9.12) ---
  po_rzeczy_marysi: {
    nazwa: "Po rzeczy Marysi",
    mapa: "p2_koniec",
    dialogPrzed: [
      { kto: "bohater", tekst: "Bartek mówił, że chłopaki wynieśli rzeczy Marysi. Pójdę ich poszukać na końcu osiedla." },
    ],
    // Dojdź do flagi i wróć na start; na mecie dzwoni mama
    cel: {
      typ: "meta",
      powrot: true,
      dialogNaMecie: [
        { kto: "mama", tekst: "Halo? Gdzie ty jesteś? Obiad stygnie! Natychmiast wracaj do domu!" },
        { kto: "bohater", tekst: "Już idę, mamo..." },
      ],
    },
    sklad: [{ typ: "zielony", ile: 1, zycia: 1 }],
    grupy: [
      { strefa: "S2", wejscie: "W2", sklad: [{ typ: "zielony", ile: 2, zycia: 1 }, { typ: "zolty", ile: 1, zycia: 1 }] },
      // Droga powrotna: zasadzka (decyzja 9.12: powrót ma być walką, nie spacerem)
      { strefa: "S3", wejscie: "W1", sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }, { typ: "zolty", ile: 1, zycia: 2 }], powrot: true },
      { strefa: "S4", wejscie: "W4", sklad: [{ typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }], powrot: true },
    ],
    modyfikatory: [],
    dialogPo: [
      { kto: "mama", tekst: "Jesteś wreszcie! Słyszałeś? W wiadomościach mówili, że ktoś ukradł worek z prezentami." },
      { kto: "mama", tekst: "A w parku podobno trwa wielka bitwa na śnieżki. Kazik tam poszedł. Idź po niego, ale wracajcie przed zmrokiem!" },
    ],
    nagrody: [{ typ: "monety", ile: 30 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  bitwa_w_parku: {
    nazwa: "Bitwa w parku",
    mapa: "p2_bitwa",
    dialogPrzed: [
      { kto: "bohater", tekst: "Idę do parku po Kazika. Po drodze pełno ludzi Bartka, będzie gorąco." },
    ],
    cel: { typ: "meta" },
    sklad: [{ typ: "zielony", ile: 2, zycia: 1 }],
    grupy: [
      { strefa: "S1", wejscie: "W1", sklad: [{ typ: "zielony", ile: 2, zycia: 1 }, { typ: "zolty", ile: 1, zycia: 2 }] },
      { strefa: "S2", wejscie: "W2", sklad: [{ typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }] },
    ],
    modyfikatory: [],
    dialogPo: [
      { kto: "kazik", tekst: "Przyszedłeś! Ale tu się dzieje! Zanim pójdziemy dalej, potrenujesz ze mną?" },
    ],
    nagrody: [{ typ: "monety", ile: 30 }, { typ: "bonus", ile: 1 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  trening_z_kazikiem: {
    nazwa: "Trening z Kazikiem",
    mapa: "p2_polana",
    dialogPrzed: [
      { kto: "kazik", tekst: "Wytrzymaj 45 sekund. Chłopaki będą przychodzić bez przerwy!" },
      { kto: "bohater", tekst: "Dam radę." },
    ],
    cel: { typ: "przetrwaj", czas: 45 },
    sklad: [{ typ: "zielony", ile: 2, zycia: 1 }],
    doplyw: { odstep: [3, 4], typy: ["zielony", "limonkowy", "zolty"], zycia: 1 },
    modyfikatory: [],
    dialogPo: [
      { kto: "kazik", tekst: "Nieźle! Dobra, mama woła mnie na obiad." },
      { kto: "kazik", tekst: "Ale słuchaj: za parkiem widziałem kolegów Bartka z wielkim workiem." },
      { kto: "bohater", tekst: "Worek? Może są w nim rzeczy Marysi!" },
    ],
    nagrody: [{ typ: "monety", ile: 35 }],
    gwiazdki: { trzyMaxTrafien: 1, dwieMaxTrafien: 3 },
  },
  worek_marysi: {
    nazwa: "Worek z rzeczami Marysi",
    mapa: "p2_garaze",
    dialogPrzed: [
      { kto: "kolega", tekst: "Czego tu szukasz? Ten worek jest nasz!" },
      { kto: "bohater", tekst: "W środku są rzeczy Marysi. Oddawajcie!" },
    ],
    // Worek wypada z ostatniego pokonanego (Jakub 9.12) i trzeba go zebrać trafieniem
    cel: { typ: "zdobycz", nazwa: "worek", ikona: "💰", grafika: "assets/cele/worek.webp" },
    sklad: [
      { typ: "limonkowy", ile: 2, zycia: 2 },
      { typ: "zolty", ile: 2, zycia: 2 },
      { typ: "turkusowy", ile: 1, zycia: 2 },
    ],
    modyfikatory: [],
    dialogPo: [
      { kto: "bohater", tekst: "Mam worek! Zeszyty Marysi, jej szalik... i paczki z kokardami?" },
      { kto: "mikolaj", tekst: "HO, HO, STOP! Złodzieju! To mój worek z prezentami!" },
    ],
    nagrody: [{ typ: "monety", ile: 40 }, { typ: "bonus", ile: 1 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  pomylka_mikolaja: {
    nazwa: "Pomyłka Mikołaja",
    mapa: "p2_rynek",
    dialogPrzed: [
      { kto: "bohater", tekst: "To nie tak! To worek Marysi, ja nic nie ukradłem!" },
      { kto: "mikolaj", tekst: "Każdy złodziej tak mówi! Oddawaj prezenty albo zasypię cię śniegiem!" },
      { kto: "bohater", tekst: "Nie da się z nim gadać. Muszę go najpierw zatrzymać." },
    ],
    // Boss Mikołaj (config.js, typ "mikolaj"): wachlarz trzech bardzo wolnych śnieżek
    cel: { typ: "boss" },
    skrzyniaPoBossie: "duza",
    sklad: [{ typ: "mikolaj", ile: 1, zycia: 15 }],
    modyfikatory: [],
    dialogPo: [
      { kto: "mikolaj", tekst: "Uff... Dobrze, dobrze. Pokaż ten worek." },
      { kto: "mikolaj", tekst: "Zeszyty, szalik... To nie moje prezenty. Przepraszam cię, chłopcze. Pomyliłem worki." },
      { kto: "bohater", tekst: "To kto ukradł twój worek?" },
      { kto: "mikolaj", tekst: "Gerald. Elf, który uciekł z mojej pracowni. Ukrywa się na innym osiedlu i namówił tutejszych chłopaków, żeby popsuli święta." },
      { kto: "bohater", tekst: "Bartek i jego banda... To dlatego! Znajdę tego Geralda." },
    ],
    nagrody: [{ typ: "monety", ile: 60 }],
    gwiazdki: { trzyMaxTrafien: 1, dwieMaxTrafien: 3 },
  },
  // --- Poziom 3: Na tropie Geralda (fabuła Jakuba 9.12) ---
  dolina_stawow: {
    nazwa: "Dolina Stawów",
    mapa: "p3_stawy",
    dialogPrzed: [
      { kto: "bohater", tekst: "Gerald ukrywa się na innym osiedlu. Najkrótsza droga prowadzi przez Dolinę Stawów." },
      { kto: "bohater", tekst: "Stawy są zamarznięte. Na lodzie łatwo się poślizgnąć." },
    ],
    cel: { typ: "meta" },
    sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }],
    grupy: [
      { strefa: "S1", wejscie: "W1", sklad: [{ typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }] },
      { strefa: "S2", wejscie: "W2", sklad: [{ typ: "turkusowy", ile: 2, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }] },
    ],
    modyfikatory: [],
    dialogPo: [{ kto: "bohater", tekst: "Przeszedłem. Teraz tylko znaleźć, kto tu rządzi." }],
    nagrody: [{ typ: "monety", ile: 40 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  trop_jacka: {
    nazwa: "Na tropie",
    mapa: "p3_garaze",
    dialogPrzed: [
      { kto: "bohater", tekst: "Chłopaki z tego osiedla coś przy sobie noszą. Może dowiem się, kto im wydaje rozkazy." },
    ],
    cel: { typ: "meta" },
    sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }],
    grupy: [
      { strefa: "S1", wejscie: "W1", sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }] },
      { strefa: "S2", wejscie: "W2", sklad: [{ typ: "turkusowy", ile: 2, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 3 }] },
    ],
    // Z kolejnych pokonanych wypadają kartki (Jakub 9.12): na każdej instrukcja od Jacka
    kartki: [
      "Mamy robotę na święta! Zbiórka za garażami o szesnastej. Nikomu ani słowa. Jacek",
      "Zadanie pierwsze: zabrać worek Mikołajowi, zanim ruszy z prezentami. Jacek",
      "Zadanie drugie: popsuć lampki na wielkiej choince na rynku. Szczegóły dostaniecie ode mnie. Jacek",
      "Kto wygada coś dorosłym, nie dostanie swojej części. Szef wszystko widzi. Jacek",
    ],
    modyfikatory: [],
    dialogPo: [
      { kto: "bohater", tekst: "Jacek. To on rozkazuje chłopakom. A nad nim jest jakiś „szef”... Gerald!" },
    ],
    nagrody: [{ typ: "monety", ile: 45 }, { typ: "bonus", ile: 1 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  sam_na_wszystkich: {
    nazwa: "Sam na wszystkich",
    mapa: "p3_plac",
    dialogPrzed: [
      { kto: "bohater", tekst: "Otoczyli mnie! Wyskakują z każdej strony..." },
      { kto: "bohater", tekst: "Muszę pokonać trzydziestu, zanim się poddadzą." },
    ],
    // Pokonaj 30; co 4 s nowi z różnych stron ekranu (Jakub 9.12; ilu naraz roboczo)
    cel: { typ: "pokonaj", ile: 30 },
    sklad: [{ typ: "limonkowy", ile: 2, zycia: 1 }],
    doplyw: { odstep: [4, 4], typy: ["limonkowy", "turkusowy", "pomaranczowy"], zycia: 1, ilu: 2, zKazdejStrony: true },
    modyfikatory: [],
    dialogPo: [
      { kto: "jacek", tekst: "Dość! Kto ty w ogóle jesteś? Moi ludzie uciekają przed jednym dzieciakiem!" },
      { kto: "bohater", tekst: "Ty jesteś Jacek? Szukam ciebie." },
      { kto: "jacek", tekst: "To mnie znajdziesz. Na mojej arenie." },
    ],
    nagrody: [{ typ: "monety", ile: 55 }],
    gwiazdki: { trzyMaxTrafien: 2, dwieMaxTrafien: 4 },
  },
  arena_jacka: {
    nazwa: "Koledzy Jacka",
    mapa: "p3_arena",
    dialogPrzed: [{ kto: "jacek", tekst: "Najpierw pokonaj moich kolegów. Potem pogadamy." }],
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "turkusowy", ile: 2, zycia: 2 },
      { typ: "pomaranczowy", ile: 2, zycia: 2 },
      { typ: "blekitny", ile: 1, zycia: 3 },
      { typ: "limonkowy", ile: 1, zycia: 2 },
    ],
    modyfikatory: [],
    dialogPo: [{ kto: "jacek", tekst: "No dobra. Teraz ja się tobą zajmę." }],
    nagrody: [{ typ: "monety", ile: 50 }, { typ: "bonus", ile: 1 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  jacek_boss: {
    nazwa: "Jacek z kolegami",
    mapa: "p3_jacek",
    dialogPrzed: [
      { kto: "jacek", tekst: "Rzucam najmocniej na całym osiedlu. Jedna moja śnieżka i leżysz!" },
      { kto: "bohater", tekst: "Zobaczymy." },
    ],
    // Boss Jacek (config.js, typ "jacek"): bardzo mocne śnieżki, mało życia (Jakub 9.12: 7–8)
    cel: { typ: "boss" },
    skrzyniaPoBossie: "wielka",
    sklad: [
      { typ: "jacek", ile: 1, zycia: 8 },
      { typ: "turkusowy", ile: 1, zycia: 2 },
      { typ: "pomaranczowy", ile: 1, zycia: 2 },
    ],
    modyfikatory: [],
    dialogPo: [
      { kto: "jacek", tekst: "Ała... Dobra, wygrałeś." },
      { kto: "bohater", tekst: "Co ci wypadło z kieszeni? „Instrukcja: jak wyłączyć lampki na wielkiej choince”..." },
      { kto: "jacek", tekst: "To nie mój pomysł! To Gerald nam kazał. Obiecał, że w zamian dostaniemy wszystkie prezenty z worka." },
      { kto: "bohater", tekst: "Gdzie on jest?" },
      { kto: "jacek", tekst: "Ukrywa się w starej szklarni za ostatnim blokiem. Tylko nie mów, że to ja ci powiedziałem!" },
    ],
    nagrody: [{ typ: "monety", ile: 80 }],
    gwiazdki: { trzyMaxTrafien: 1, dwieMaxTrafien: 2 },
  },

  // --- Rozdział Testy ---
  test_lod: {
    nazwa: "Test: ściany lodowe",
    mapa: "test_lod",
    fabula: "Test ścian lodowych: pas na końcu planszy, ukosy X i zakręt V. Śnieżki rozbijają się o lód, zawodnicy nie przechodzą.",
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "zielony", ile: 3, zycia: 1 },
      { typ: "limonkowy", ile: 2, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [],
  },
  test_podloza: {
    nazwa: "Test: podłoża zimowe",
    mapa: "test_podloza",
    fabula: "Test podłoży (krok D): od lewej kamień, asfalt, trawa ze ścieżką błota, trawa w śniegu, błoto z trawą w śniegu. Na razie zwykłe tekstury, wygląd z paczki przyjdzie w kolejnych krokach.",
    cel: { typ: "eliminacja" },
    sklad: [{ typ: "zielony", ile: 2, zycia: 1 }],
    modyfikatory: [],
    nagrody: [],
  },
  test_las: {
    nazwa: "Test: las",
    mapa: "test_las",
    fabula: "Test lasu: 7 rodzajów (4 wysokie po lewej, 3 niskie po prawej), gęsty świerkowy pas dookoła. Las zatrzymuje zawodników i śnieżki, a stojącego za drzewami zasłania.",
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "zielony", ile: 3, zycia: 1 },
      { typ: "limonkowy", ile: 2, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [],
  },  test_oslony: {
    nazwa: "Test: osłony",
    mapa: "test_oslony",
    fabula: "Test osłon. Stań przy forcie, płocie, zaspie albo krzakach i rzucaj: śnieżka leci nad osłoną. Gdy stoisz i nie rzucasz, osłona cię chroni. Choinka, bałwan i murek zatrzymują każdą śnieżkę.",
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "zielony", ile: 3, zycia: 1 },
      { typ: "limonkowy", ile: 2, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [],
  },  test_boss: {
    nazwa: "Test: boss Bartek",
    mapa: "arena_1",
    fabula: "Test bossa: pasek życia u góry, wachlarz trzech śnieżek, czasem odbija twoją śnieżkę. Wygrywasz, gdy Bartek padnie (zielony może zostać).",
    cel: { typ: "boss" },
    sklad: [
      { typ: "bartek", ile: 1, zycia: 5 },
      { typ: "zielony", ile: 1, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [],
  },


};

// Rozdział Testy (decyzja Jakuba 7.12): zadania na mapach testowych agenta, do sprawdzania nowych
// rzeczy przed mapami Jakuba. W trybie testowym w okienku "Mapy testowe"; bez nagród i postępu.
const ZADANIA_TESTOWE = ["test_podloza", "test_lod", "test_las", "test_oslony", "test_boss", "test_powrot", "test_przetrwaj", "test_worek", "test_mikolaj", "test_kartki", "test_pokonaj", "test_jacek"];

// Testy kroku 9b: kopie zadań poziomu 2 (dojdź i wróć, przetrwaj), do sprawdzenia bez przechodzenia poziomu 1
ZADANIA.test_powrot = { ...ZADANIA.po_rzeczy_marysi, nazwa: "Test: dojdź i wróć", nagrody: [] };
ZADANIA.test_przetrwaj = { ...ZADANIA.trening_z_kazikiem, nazwa: "Test: przetrwaj 45 s", nagrody: [] };
// Testy kroku 9c: worek z ostatniego pokonanego, boss Mikołaj
ZADANIA.test_worek = { ...ZADANIA.worek_marysi, nazwa: "Test: worek z ostatniego", nagrody: [] };
ZADANIA.test_mikolaj = { ...ZADANIA.pomylka_mikolaja, nazwa: "Test: boss Mikołaj", nagrody: [] };
// Testy kroku 9d: kartki od pokonanych, pokonaj 30 z każdej strony, boss Jacek
ZADANIA.test_kartki = { ...ZADANIA.trop_jacka, nazwa: "Test: kartki od Jacka", nagrody: [] };
ZADANIA.test_pokonaj = { ...ZADANIA.sam_na_wszystkich, nazwa: "Test: sam na wszystkich", nagrody: [] };
ZADANIA.test_jacek = { ...ZADANIA.jacek_boss, nazwa: "Test: boss Jacek", nagrody: [] };

// Poziomy kampanii po kolei; zadania w poziomie też po kolei
// Mapa poziomu w menu (nowa szata 13.12): obrazek planszy i pola zadań w procentach obrazka
// (x od lewej, y od góry), w kolejności zadań poziomu.
const KAMPANIA = [
  {
    id: "poziom_1",
    nazwa: "Poziom 1: Za siostrę",
    // Kolejność według fabuły Jakuba (9.12); id zadań bez zmian, żeby zapisany postęp został
    zadania: ["wygrac_z_ekipa", "zebrac_rzeczy", "zdobyc_przedmiot", "dojsc_do_szkoly", "huligan_bartek"],
    mapa: { grafika: "assets/menu/mapa_poziom_1.webp", pola: [[14.6, 75.6], [32.2, 54.0], [48.8, 68.7], [67.4, 80.6], [90.8, 60.4]] },
  },
  {
    id: "poziom_2",
    nazwa: "Poziom 2: Pomyłka Mikołaja",
    zadania: ["po_rzeczy_marysi", "bitwa_w_parku", "trening_z_kazikiem", "worek_marysi", "pomylka_mikolaja"],
    mapa: { grafika: "assets/menu/mapa_poziom_2.webp", pola: [[8.8, 55.9], [27.3, 59.5], [48.8, 64.1], [68.4, 66.8], [85.9, 70.5]] },
  },
  {
    id: "poziom_3",
    nazwa: "Poziom 3: Na tropie Geralda",
    zadania: ["dolina_stawow", "trop_jacka", "sam_na_wszystkich", "arena_jacka", "jacek_boss"],
    mapa: { grafika: "assets/menu/mapa_poziom_3.webp", pola: [[14.6, 58.2], [33.2, 60.4], [51.8, 65.9], [70.3, 68.7], [89.8, 64.1]] },
  },
];

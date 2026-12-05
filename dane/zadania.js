// Kampania: poziomy (grupy 4–5 zadań) i zadania (brief 4.12, nazwy robocze). Edytor robi tylko mapy,
// a zadania są tutaj, więc jedna mapa może służyć kilku zadaniom.
// Zadanie:
// - nazwa, mapa (id z mapy/*.js); zadanie bez mapy jest jeszcze niegotowe (w menu "wkrótce"),
// - fabula: krótki napis na karcie przed zadaniem,
// - cel: { typ } ("eliminacja": wyeliminuj wszystkich, "meta": dojdź do mety z mapy; kolejne w 2c, 2d),
// - modyfikatory: np. "zamiec" (zamieć jak w Wielkiej arenie; bez niego w zadaniu zamieci nie ma),
// - sklad: przeciwnicy ({ typ, ile, zycia } jak skladPoziomow w config.js),
// - nagrody: za pierwsze wykonanie, lista { typ: "monety", ile } albo { typ: "bonus", id, ile },
// - gwiazdki: najwięcej trafień gracza dla 3 i dla 2 gwiazdek (brak = CONFIG.gwiazdki).

const ZADANIA = {
  wygrac_z_ekipa: {
    nazwa: "Wygrać z ekipą",
    mapa: "arena_1",
    fabula: "Ekipa z sąsiedniego bloku zajęła nasze podwórko. Pokaż im, czyje to boisko!",
    cel: { typ: "eliminacja" },
    sklad: [
      { typ: "zielony", ile: 2, zycia: 1 },
      { typ: "limonkowy", ile: 1, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [
      { typ: "monety", ile: 10 },
      { typ: "bonus", id: "kakao", ile: 1 },
    ],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  dojsc_do_szkoly: {
    nazwa: "Dojść do szkoły",
    mapa: "wielka_1",
    fabula: "Dzwonek za pięć minut! Przebiegnij przez osiedle do szkoły (złota flaga), zanim ekipa cię zatrzyma.",
    cel: { typ: "meta" },
    sklad: [
      { typ: "zielony", ile: 3, zycia: 1 },
      { typ: "limonkowy", ile: 2, zycia: 1 },
    ],
    modyfikatory: [],
    nagrody: [{ typ: "monety", ile: 15 }],
    gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  },
  zebrac_rzeczy: { nazwa: "Zebrać rzeczy" },
  zdobyc_przedmiot: { nazwa: "Zdobyć przedmiot" },
  huligan_bartek: { nazwa: "Osiedlowy huligan Bartek" },
};

// Poziomy kampanii po kolei; zadania w poziomie też po kolei
const KAMPANIA = [
  {
    id: "poziom_1",
    nazwa: "Poziom 1",
    zadania: ["wygrac_z_ekipa", "dojsc_do_szkoly", "zebrac_rzeczy", "zdobyc_przedmiot", "huligan_bartek"],
  },
];

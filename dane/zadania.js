// Kampania: poziomy (grupy 4–5 zadań) i zadania (brief 4.12, nazwy robocze).
// Zadanie: nazwa, mapa (id z mapy/*.js), skład przeciwników ({ typ, ile, zycia } jak w config.js).
// Zadanie bez mapy jest jeszcze niegotowe: w menu "wkrótce". Cele, nagrody i gwiazdki dojdą w kroku 2.

const ZADANIA = {
  wygrac_z_ekipa: {
    nazwa: "Wygrać z ekipą",
    mapa: "arena_1",
    sklad: [
      { typ: "zielony", ile: 2, zycia: 1 },
      { typ: "limonkowy", ile: 1, zycia: 1 },
    ],
  },
  dojsc_do_szkoly: { nazwa: "Dojść do szkoły" },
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

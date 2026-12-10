// Przedmioty ekwipunku (krok 7c, brief 4.12). Każdy przedmiot ma miejsce na ciele i efekty.
// Efekty z założonych przedmiotów się sumują, a suma ma limit (config.js → ekwipunek.limity).
// Statystyki (ułamki: 0.2 = 20%):
// - predkosc: szybszy bieg (+), ogluszenie: krótsze ogłuszenie (−), przeladowanie: krótsze przeładowanie (−),
// - czasBonusow: dłużej działające bonusy (+), poslizg: mniejszy poślizg na lodzie (−),
// - dropMonet: większa szansa na monetę po przeciwniku (+), dropBonusow: większa szansa na bonus (+),
// - zycia: dodatkowe życia (liczba), kieszen: o ile sztuk kieszeń powiększa limit zapasu rodzaju (liczba).
// Kieszenie (prawa, lewa) nie mają przedmiotów: wkłada się do nich rodzaj bonusu, działają tylko z kurtką.
// Ikona: emoji. Opcjonalne pole grafika: ścieżka do pliku (np. "assets/ekwipunek/czapka_welniana.webp");
// z nim gra i ekrany menu pokazują grafikę zamiast emoji.

const MIEJSCA_EKWIPUNKU = ["czapka", "rekawice", "szalik", "kurtka", "buty", "spodnie"];
const KIESZENIE = ["prawa", "lewa"];

const NAZWY_MIEJSC = {
  czapka: "Czapka",
  rekawice: "Rękawice",
  szalik: "Szalik",
  kurtka: "Kurtka",
  buty: "Buty",
  spodnie: "Spodnie",
  prawa: "Kieszeń prawa",
  lewa: "Kieszeń lewa",
};

const PRZEDMIOTY = {
  czapka_welniana: { nazwa: "Wełniana czapka", miejsce: "czapka", ikona: "🧢", efekty: { ogluszenie: 0.2 } },
  rekawice_cieple: { nazwa: "Ciepłe rękawice", miejsce: "rekawice", ikona: "🧤", efekty: { przeladowanie: 0.15 } },
  szalik_dlugi: { nazwa: "Długi szalik", miejsce: "szalik", ikona: "🧣", efekty: { czasBonusow: 0.3 } },
  kurtka_puchowa: { nazwa: "Puchowa kurtka", miejsce: "kurtka", ikona: "🧥", efekty: { kieszen: 2 } },
  buty_zimowe: { nazwa: "Zimowe buty", miejsce: "buty", ikona: "🥾", efekty: { predkosc: 0.1, poslizg: 0.4 } },
  spodnie_narciarskie: { nazwa: "Narciarskie spodnie", miejsce: "spodnie", ikona: "👖", efekty: { dropMonet: 0.2, dropBonusow: 0.3 } },
};

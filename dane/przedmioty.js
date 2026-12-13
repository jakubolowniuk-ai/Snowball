// Przedmioty ekwipunku (krok 7c, brief 4.12). Każdy przedmiot ma miejsce na ciele i efekty.
// Efekty z założonych przedmiotów się sumują, a suma ma limit (config.js → ekwipunek.limity).
// Statystyki (ułamki: 0.2 = 20%):
// - predkosc: szybszy bieg (+), ogluszenie: krótsze ogłuszenie (−), przeladowanie: krótsze przeładowanie (−),
// - czasBonusow: dłużej działające bonusy (+), poslizg: mniejszy poślizg na lodzie (−),
// - dropMonet: większa szansa na monetę po przeciwniku (+), dropBonusow: większa szansa na bonus (+),
// - zycia: dodatkowe życia (liczba), kieszen: o ile sztuk kieszeń powiększa limit zapasu rodzaju (liczba).
// Kieszenie (prawa, lewa) nie mają przedmiotów: wkłada się do nich rodzaj bonusu, działają tylko z kurtką.
// Ikona: emoji. Opcjonalne pole grafika: ścieżka do pliku (assets/ekwipunek/: 6 miejsc × 6 grafik,
// od zwykłej _1 do najlepszej _6; dziś używane _1);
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
  czapka_welniana: { nazwa: "Wełniana czapka", miejsce: "czapka", ikona: "🧢", efekty: { ogluszenie: 0.2 }, grafika: "assets/ekwipunek/czapka_1.webp" },
  rekawice_cieple: { nazwa: "Ciepłe rękawice", miejsce: "rekawice", ikona: "🧤", efekty: { przeladowanie: 0.15 }, grafika: "assets/ekwipunek/rekawice_1.webp" },
  szalik_dlugi: { nazwa: "Długi szalik", miejsce: "szalik", ikona: "🧣", efekty: { czasBonusow: 0.3 }, grafika: "assets/ekwipunek/szalik_1.webp" },
  kurtka_puchowa: { nazwa: "Puchowa kurtka", miejsce: "kurtka", ikona: "🧥", efekty: { kieszen: 2 }, grafika: "assets/ekwipunek/kurtka_1.webp" },
  buty_zimowe: { nazwa: "Zimowe buty", miejsce: "buty", ikona: "🥾", efekty: { predkosc: 0.1, poslizg: 0.4 }, grafika: "assets/ekwipunek/buty_1.webp" },
  spodnie_narciarskie: { nazwa: "Narciarskie spodnie", miejsce: "spodnie", ikona: "👖", efekty: { dropMonet: 0.2, dropBonusow: 0.3 }, grafika: "assets/ekwipunek/spodnie_1.webp" },
};

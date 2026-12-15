// Przedmioty ekwipunku (krok 7c, brief 4.12). Każdy przedmiot ma miejsce na ciele i efekty.
// Efekty z założonych przedmiotów się sumują, a suma ma limit (config.js → ekwipunek.limity).
// Statystyki (ułamki: 0.2 = 20%):
// - predkosc: szybszy bieg (+), ogluszenie: krótsze ogłuszenie (−), przeladowanie: krótsze przeładowanie (−),
// - czasBonusow: dłużej działające bonusy (+), poslizg: mniejszy poślizg na lodzie (−),
// - dropMonet: większa szansa na monetę po przeciwniku (+), dropBonusow: większa szansa na bonus (+),
// - zycia: dodatkowe życia (liczba), kieszen: o ile sztuk kieszeń powiększa limit zapasu rodzaju (liczba).
// Kieszenie (prawa, lewa) nie mają przedmiotów: wkłada się do nich rodzaj bonusu, działają tylko z kurtką.
// Ikona: emoji. Pole grafika: ścieżka do pliku (assets/ekwipunek/{miejsce}_{stopien}.webp);
// z nim gra i ekrany menu pokazują grafikę zamiast emoji.
// Krok C4 (Jakub 14.12): 36 przedmiotów, 6 miejsc × 6 stopni (stopien 1 = najsłabszy). Jeden główny efekt
// na miejsce, rośnie ze stopniem; od stopnia 4 drugi efekt. Nazwy i liczby robocze: Jakub je poprawia.
// Id przedmiotów stopnia 1 bez zmian (zapis graczy). Cena zależy od stopnia (config.js → sklep.cenyPrzedmiotow).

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
  // czapka: główny efekt ogluszenie, od stopnia 4 także czasBonusow
  czapka_welniana: { nazwa: "Wełniana czapka", miejsce: "czapka", stopien: 1, ikona: "🧢", efekty: { ogluszenie: 0.1 }, grafika: "assets/ekwipunek/czapka_1.webp" },
  czapka_uszatka: { nazwa: "Czapka-uszatka", miejsce: "czapka", stopien: 2, ikona: "🧢", efekty: { ogluszenie: 0.14 }, grafika: "assets/ekwipunek/czapka_2.webp" },
  czapka_renifer: { nazwa: "Czapka renifera", miejsce: "czapka", stopien: 3, ikona: "🧢", efekty: { ogluszenie: 0.18 }, grafika: "assets/ekwipunek/czapka_3.webp" },
  kask_narciarski: { nazwa: "Kask narciarski", miejsce: "czapka", stopien: 4, ikona: "🧢", efekty: { ogluszenie: 0.22, czasBonusow: 0.1 }, grafika: "assets/ekwipunek/czapka_4.webp" },
  czapka_mikolaja: { nazwa: "Czapka Mikołaja", miejsce: "czapka", stopien: 5, ikona: "🧢", efekty: { ogluszenie: 0.26, czasBonusow: 0.15 }, grafika: "assets/ekwipunek/czapka_5.webp" },
  korona_lodowa: { nazwa: "Lodowa korona", miejsce: "czapka", stopien: 6, ikona: "🧢", efekty: { ogluszenie: 0.3, czasBonusow: 0.2 }, grafika: "assets/ekwipunek/czapka_6.webp" },
  // rekawice: główny efekt przeladowanie, od stopnia 4 także dropBonusow
  rekawice_cieple: { nazwa: "Ciepłe rękawice", miejsce: "rekawice", stopien: 1, ikona: "🧤", efekty: { przeladowanie: 0.06 }, grafika: "assets/ekwipunek/rekawice_1.webp" },
  rekawice_skorzane: { nazwa: "Skórzane rękawice", miejsce: "rekawice", stopien: 2, ikona: "🧤", efekty: { przeladowanie: 0.09 }, grafika: "assets/ekwipunek/rekawice_2.webp" },
  rekawice_grzejace: { nazwa: "Grzejące rękawice", miejsce: "rekawice", stopien: 3, ikona: "🧤", efekty: { przeladowanie: 0.12 }, grafika: "assets/ekwipunek/rekawice_3.webp" },
  rekawice_snowboardowe: { nazwa: "Rękawice snowboardowe", miejsce: "rekawice", stopien: 4, ikona: "🧤", efekty: { przeladowanie: 0.15, dropBonusow: 0.15 }, grafika: "assets/ekwipunek/rekawice_4.webp" },
  lapki_misia: { nazwa: "Łapki misia polarnego", miejsce: "rekawice", stopien: 5, ikona: "🧤", efekty: { przeladowanie: 0.18, dropBonusow: 0.2 }, grafika: "assets/ekwipunek/rekawice_5.webp" },
  rekawice_lodowe: { nazwa: "Lodowe rękawice", miejsce: "rekawice", stopien: 6, ikona: "🧤", efekty: { przeladowanie: 0.22, dropBonusow: 0.3 }, grafika: "assets/ekwipunek/rekawice_6.webp" },
  // szalik: główny efekt czasBonusow, od stopnia 4 także ogluszenie
  szalik_dlugi: { nazwa: "Długi szalik", miejsce: "szalik", stopien: 1, ikona: "🧣", efekty: { czasBonusow: 0.15 }, grafika: "assets/ekwipunek/szalik_1.webp" },
  kolnierz_futrzany: { nazwa: "Futrzany kołnierz", miejsce: "szalik", stopien: 2, ikona: "🧣", efekty: { czasBonusow: 0.22 }, grafika: "assets/ekwipunek/szalik_2.webp" },
  szalik_teczowy: { nazwa: "Tęczowy szalik", miejsce: "szalik", stopien: 3, ikona: "🧣", efekty: { czasBonusow: 0.3 }, grafika: "assets/ekwipunek/szalik_3.webp" },
  komin_sniezynki: { nazwa: "Komin w śnieżynki", miejsce: "szalik", stopien: 4, ikona: "🧣", efekty: { czasBonusow: 0.38, ogluszenie: 0.05 }, grafika: "assets/ekwipunek/szalik_4.webp" },
  szalik_swiateczny: { nazwa: "Świąteczny szalik z lampkami", miejsce: "szalik", stopien: 5, ikona: "🧣", efekty: { czasBonusow: 0.46, ogluszenie: 0.08 }, grafika: "assets/ekwipunek/szalik_5.webp" },
  szal_zorzy: { nazwa: "Szal zorzy polarnej", miejsce: "szalik", stopien: 6, ikona: "🧣", efekty: { czasBonusow: 0.55, ogluszenie: 0.1 }, grafika: "assets/ekwipunek/szalik_6.webp" },
  // kurtka: główny efekt kieszen, od stopnia 4 także zycia
  kurtka_puchowa: { nazwa: "Puchowa kurtka", miejsce: "kurtka", stopien: 1, ikona: "🧥", efekty: { kieszen: 1 }, grafika: "assets/ekwipunek/kurtka_1.webp" },
  parka: { nazwa: "Parka z kapturem", miejsce: "kurtka", stopien: 2, ikona: "🧥", efekty: { kieszen: 1 }, grafika: "assets/ekwipunek/kurtka_2.webp" },
  sweter_renifer: { nazwa: "Sweter z reniferem", miejsce: "kurtka", stopien: 3, ikona: "🧥", efekty: { kieszen: 2 }, grafika: "assets/ekwipunek/kurtka_3.webp" },
  kurtka_ratownika: { nazwa: "Kurtka ratownika", miejsce: "kurtka", stopien: 4, ikona: "🧥", efekty: { kieszen: 2, zycia: 1 }, grafika: "assets/ekwipunek/kurtka_4.webp" },
  kozuch: { nazwa: "Kożuch", miejsce: "kurtka", stopien: 5, ikona: "🧥", efekty: { kieszen: 3, zycia: 1 }, grafika: "assets/ekwipunek/kurtka_5.webp" },
  pancerz_lodowy: { nazwa: "Lodowy pancerz", miejsce: "kurtka", stopien: 6, ikona: "🧥", efekty: { kieszen: 3, zycia: 1 }, grafika: "assets/ekwipunek/kurtka_6.webp" },
  // buty: główny efekt predkosc, od stopnia 4 także poslizg
  buty_zimowe: { nazwa: "Zimowe buty", miejsce: "buty", stopien: 1, ikona: "🥾", efekty: { predkosc: 0.04 }, grafika: "assets/ekwipunek/buty_1.webp" },
  walonki: { nazwa: "Walonki", miejsce: "buty", stopien: 2, ikona: "🥾", efekty: { predkosc: 0.06 }, grafika: "assets/ekwipunek/buty_2.webp" },
  buty_narciarskie: { nazwa: "Buty narciarskie", miejsce: "buty", stopien: 3, ikona: "🥾", efekty: { predkosc: 0.08 }, grafika: "assets/ekwipunek/buty_3.webp" },
  rakiety_sniezne: { nazwa: "Rakiety śnieżne", miejsce: "buty", stopien: 4, ikona: "🥾", efekty: { predkosc: 0.1, poslizg: 0.3 }, grafika: "assets/ekwipunek/buty_4.webp" },
  lyzwy: { nazwa: "Łyżwy", miejsce: "buty", stopien: 5, ikona: "🥾", efekty: { predkosc: 0.12, poslizg: 0.5 }, grafika: "assets/ekwipunek/buty_5.webp" },
  buty_z_rakami: { nazwa: "Buty z rakami", miejsce: "buty", stopien: 6, ikona: "🥾", efekty: { predkosc: 0.15, poslizg: 0.7 }, grafika: "assets/ekwipunek/buty_6.webp" },
  // spodnie: główny efekt dropMonet, od stopnia 4 także dropBonusow
  spodnie_narciarskie: { nazwa: "Narciarskie spodnie", miejsce: "spodnie", stopien: 1, ikona: "👖", efekty: { dropMonet: 0.1 }, grafika: "assets/ekwipunek/spodnie_1.webp" },
  spodnie_sniezynki: { nazwa: "Spodnie w śnieżynki", miejsce: "spodnie", stopien: 2, ikona: "👖", efekty: { dropMonet: 0.15 }, grafika: "assets/ekwipunek/spodnie_2.webp" },
  spodnie_robocze: { nazwa: "Spodnie robocze", miejsce: "spodnie", stopien: 3, ikona: "👖", efekty: { dropMonet: 0.2 }, grafika: "assets/ekwipunek/spodnie_3.webp" },
  spodnie_elfa: { nazwa: "Spodnie elfa", miejsce: "spodnie", stopien: 4, ikona: "👖", efekty: { dropMonet: 0.25, dropBonusow: 0.15 }, grafika: "assets/ekwipunek/spodnie_4.webp" },
  spodnie_moro: { nazwa: "Śnieżne moro", miejsce: "spodnie", stopien: 5, ikona: "👖", efekty: { dropMonet: 0.3, dropBonusow: 0.2 }, grafika: "assets/ekwipunek/spodnie_5.webp" },
  spodnie_lodowe: { nazwa: "Lodowe spodnie", miejsce: "spodnie", stopien: 6, ikona: "👖", efekty: { dropMonet: 0.35, dropBonusow: 0.3 }, grafika: "assets/ekwipunek/spodnie_6.webp" },
};

// Wypadanie (Jakub 14.12): każdy poziom kampanii ma listę nowych przedmiotów (po 3, coraz lepsze;
// 36 przedmiotów starcza na 12 poziomów). Boss poziomu zawsze daje 1 nieposiadany z listy swojego poziomu
// (w skrzyni po bossie), a skrzynie i sklep mają tylko przedmioty z list poziomów już odblokowanych.
const PRZEDMIOTY_POZIOMOW = {
  poziom_1: ["czapka_welniana", "rekawice_cieple", "buty_zimowe"],
  poziom_2: ["szalik_dlugi", "kurtka_puchowa", "spodnie_narciarskie"],
  poziom_3: ["czapka_uszatka", "rekawice_skorzane", "walonki"],
  poziom_4: ["kolnierz_futrzany", "parka", "spodnie_sniezynki"],
  poziom_5: ["czapka_renifer", "rekawice_grzejace", "buty_narciarskie"],
  poziom_6: ["szalik_teczowy", "sweter_renifer", "spodnie_robocze"],
  poziom_7: ["kask_narciarski", "rekawice_snowboardowe", "rakiety_sniezne"],
  poziom_8: ["komin_sniezynki", "kurtka_ratownika", "spodnie_elfa"],
  poziom_9: ["czapka_mikolaja", "lapki_misia", "lyzwy"],
  poziom_10: ["szalik_swiateczny", "kozuch", "spodnie_moro"],
  poziom_11: ["korona_lodowa", "rekawice_lodowe", "buty_z_rakami"],
  poziom_12: ["szal_zorzy", "pancerz_lodowy", "spodnie_lodowe"],
};

// Skórki (krok 7e, brief 4.12): wygląd gracza, osobno od ekwipunku. Dane od razu jako element → kolor,
// żeby później dojść mogły czapka, szalik, rękawice, buty i spodnie (atlasy warstwowe, późna faza).
// Dziś jest tylko kurtka: kolor = nazwa atlasu w assets/gracze/atlasy/ (16 kolorów).
// Cena odblokowania i kolory darmowe: config.js → skorki.
// poziom: kolor można kupić dopiero po przejściu tego poziomu kampanii (Jakub 14.12; 0 = od początku).

const ELEMENTY_SKORKI = ["kurtka"];

const KOLORY_SKOREK = [
  { id: "czerwony", nazwa: "Czerwony", poziom: 0 },
  { id: "bordowy", nazwa: "Bordowy", poziom: 6 },
  { id: "pomaranczowy", nazwa: "Pomarańczowy", poziom: 2 },
  { id: "zolty", nazwa: "Żółty", poziom: 2 },
  { id: "zloty", nazwa: "Złoty", poziom: 6 },
  { id: "limonkowy", nazwa: "Limonkowy", poziom: 1 },
  { id: "zielony", nazwa: "Zielony", poziom: 1 },
  { id: "turkusowy", nazwa: "Turkusowy", poziom: 3 },
  { id: "blekitny", nazwa: "Błękitny", poziom: 3 },
  { id: "niebieski", nazwa: "Niebieski", poziom: 7 },
  { id: "granatowy", nazwa: "Granatowy", poziom: 7 },
  { id: "fioletowy", nazwa: "Fioletowy", poziom: 4 },
  { id: "magenta", nazwa: "Magenta", poziom: 5 },
  { id: "rozowy", nazwa: "Różowy", poziom: 8 },
  { id: "brazowy", nazwa: "Brązowy", poziom: 5 },
  { id: "szary", nazwa: "Szary", poziom: 4 },
];

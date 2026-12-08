// Skórki (krok 7e, brief 4.12): wygląd gracza, osobno od ekwipunku. Dane od razu jako element → kolor,
// żeby później dojść mogły czapka, szalik, rękawice, buty i spodnie (atlasy warstwowe, późna faza).
// Dziś jest tylko kurtka: kolor = nazwa atlasu w assets/gracze/atlasy/ (16 kolorów).
// Cena odblokowania i kolory darmowe: config.js → skorki.

const ELEMENTY_SKORKI = ["kurtka"];

const KOLORY_SKOREK = [
  { id: "czerwony", nazwa: "Czerwony" },
  { id: "bordowy", nazwa: "Bordowy" },
  { id: "pomaranczowy", nazwa: "Pomarańczowy" },
  { id: "zolty", nazwa: "Żółty" },
  { id: "zloty", nazwa: "Złoty" },
  { id: "limonkowy", nazwa: "Limonkowy" },
  { id: "zielony", nazwa: "Zielony" },
  { id: "turkusowy", nazwa: "Turkusowy" },
  { id: "blekitny", nazwa: "Błękitny" },
  { id: "niebieski", nazwa: "Niebieski" },
  { id: "granatowy", nazwa: "Granatowy" },
  { id: "fioletowy", nazwa: "Fioletowy" },
  { id: "magenta", nazwa: "Magenta" },
  { id: "rozowy", nazwa: "Różowy" },
  { id: "brazowy", nazwa: "Brązowy" },
  { id: "szary", nazwa: "Szary" },
];

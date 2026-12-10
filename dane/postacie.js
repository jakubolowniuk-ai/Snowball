// Postacie z dialogów fabuły (dialog.js). Plik .js, a nie .json, bo przeglądarka nie wczyta JSON-a z dysku.
// Klucz = id postaci, którego używają dialogi w dane/zadania.js. Pola:
//   imie: napis nad dymkiem; kolor: kolor ramki twarzy i imienia;
//   twarz: grafika twarzy (kwadrat, np. 256 × 256 px, przezroczyste tło), np. "assets/twarze/zosia.png";
//     null = jeszcze nie ma (po wgraniu pliku wpisz tu ścieżkę);
//   zastepcza: emoji w kółku, dopóki twarz jest null.
// strona: po której stronie okienka stoi postać ("lewa" = bohater, "prawa" = rozmówca).
const POSTACIE = {
  bohater: { imie: "Ty", kolor: "#d93a3a", twarz: null, zastepcza: "🧒", strona: "lewa" },
  zosia: { imie: "Zosia", kolor: "#e070b0", twarz: null, zastepcza: "👧", strona: "prawa" },
  bartek: { imie: "Bartek", kolor: "#2a3a8a", twarz: null, zastepcza: "😠", strona: "prawa" },
  mama: { imie: "Mama", kolor: "#8a4ad0", twarz: null, zastepcza: "👩", strona: "prawa" },
  kazik: { imie: "Kazik", kolor: "#2a9a5a", twarz: null, zastepcza: "🧑", strona: "prawa" },
  mikolaj: { imie: "Mikołaj", kolor: "#c0282e", twarz: null, zastepcza: "🎅", strona: "prawa" },
  jacek: { imie: "Jacek", kolor: "#e07a1a", twarz: null, zastepcza: "😎", strona: "prawa" },
  kartka: { imie: "Kartka od Jacka", kolor: "#8a6a3a", twarz: null, zastepcza: "📜", strona: "prawa" },
  kolega: { imie: "Kolega Bartka", kolor: "#3a8a3a", twarz: null, zastepcza: "😏", strona: "prawa" },
};

// Wygląd ścian: pagórki ze śniegu (kroki W2–W4, docs/walls-renderer.md). Plik .js, a nie .json,
// bo przeglądarka nie wczyta JSON-a z dysku. Liczby w jednostkach pola (1 dawna kratka = 50);
// specyfikacja podaje piksele przy kratce 108 px, czyli 1 jednostka = ok. 2,16 px.
// Kolory [r, g, b], sila 0..1.
const WYGLAD_SCIAN = {
  wysokosc: 51, // wysokość frontu ściany (ok. 2/3 wzrostu postaci); do dostrojenia w grze
  // Sylwetka podstawy: jak brzeg terenu (rozmycie, miękkość, falowanie, próg, wielkość fal)
  ksztalt: { rozmycie: 5.5, miekkosc: 0.14, falowanie: 0.3, prog: 0.5, szumDuzy: 13, szumMaly: 4, szumMalyUdzial: 0.4 },
  front: { dol: [118, 158, 207], gora: [230, 241, 252] }, // front: niebieski u dołu, jasny u góry
  wierzch: [253, 254, 255],
  kontur: { kolor: [36, 56, 104], grubosc: 2 },
  cien: { x: 4.6, y: 5.5, rozmycie: 4.6, kolor: [105, 135, 185], sila: 0.38 }, // cień na podłożu
};

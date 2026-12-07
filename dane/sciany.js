// Wygląd ścian: pagórki ze śniegu (kroki W2–W4, docs/walls-renderer.md). Plik .js, a nie .json,
// bo przeglądarka nie wczyta JSON-a z dysku. Liczby w jednostkach pola (1 dawna kratka = 50);
// specyfikacja podaje piksele przy kratce 108 px, czyli 1 jednostka = ok. 2,16 px.
// Kolory [r, g, b], sila 0..1.
const WYGLAD_SCIAN = {
  wysokosc: 51, // wysokość frontu ściany (ok. 2/3 wzrostu postaci); do dostrojenia w grze
  wysokoscNiskiej: 6, // niska ściana (zaspa, znak "z", najmniejszy pędzel): prawie sam biały wierzch
  // Sylwetka podstawy: jak brzeg terenu (rozmycie, miękkość, falowanie, próg, wielkość fal)
  ksztalt: { rozmycie: 5.5, miekkosc: 0.14, falowanie: 0.3, prog: 0.5, szumDuzy: 13, szumMaly: 4, szumMalyUdzial: 0.4 },
  front: { dol: [118, 158, 207], gora: [230, 241, 252] }, // front: niebieski u dołu, jasny u góry
  // Cień tuż pod nawisem (górna krawędź frontu), żeby było widać, gdzie front przechodzi w wierzch
  nawis: { kolor: [150, 186, 228], sila: 0.75, szer: 7 },
  wierzch: [253, 254, 255],
  // Gdzie front przechodzi w wierzch (ułamki wysokości frontu): od "od" zaczyna się biel, od "do" jest pełna
  przejscie: { od: 0.85, do: 1.05 },
  // Granica front/wierzch nierówna (fale: wielkość i siła w jednostkach), żeby nie była prostą linią
  brzeg: { szumDuzy: 16, silaDuza: 7, szumMaly: 4.6, silaMala: 2.3 },
  wygladzenieFrontu: 3, // rozmycie stref frontu (mniej = ostrzejsze, ale pionowe smugi)
  // Pagórek (krok W3): wysokość rośnie od brzegu bryły (zasieg), z lekkim szumem; światło z lewej
  // u góry. stromosc = jak mocno nachylenie zmienia jasność, kontrast = siła cieniowania.
  pagorek: {
    zasieg: 12, szum: 0.06, szumSkala: 14, wygladzenie: 2.5, stromosc: 35,
    swiatlo: [-0.5, -0.6, 0.65], kontrast: 2.2,
    cien: [188, 212, 240], silaCienia: 0.75, silaSwiatla: 0.5, ziarnistosc: 0.025,
  },
  kontur: { kolor: [36, 56, 104], grubosc: 2 },
  // Ozdoby (krok W4). Miejsca z losowania zależnego tylko od pozycji na mapie i ziarna, więc
  // zmiana jednej ściany nie przestawia ozdób na innych. siatka = co ile jednostek próbujemy,
  // szansa = prawdopodobieństwo na próbę. Rozmiary w jednostkach.
  ozdoby: {
    kropki: { siatka: 14, szansa: 0.07, promien: [2.3, 3.2], kolor: [100, 150, 218], srodek: [170, 208, 246] },
    grudki: { siatka: 14, szansa: 0.05, szer: 12, wys: 6.5, cien: [168, 198, 236] },
    kamyki: { siatka: 9, szansa: 0.04, szer: 4, wys: 2.8, kolor: [150, 170, 200] }, // na froncie
    // Sopelki pod nawisem: miejsca co "odstep", kępy tam, gdzie szum o wielkości "kepy" jest wysoki
    sopelki: {
      odstep: 4, kepy: 16, progKepy: 0.15, pomin: 0.2, dlugosc: [6.5, 16], dluzszy: [9, 22], coKtory: 4,
      szer: [2.8, 5], pochylenie: 1.4, kolor: [206, 236, 253], ciemny: [150, 205, 240], kontur: [60, 104, 170],
      grudka: [190, 214, 240], smuga: 0.4,
    },
    // Kryształy lodu: kępy 2–4 przy podstawie ściany (najwyżej jedna kępa na "odstepPodstawy")
    // i na wierzchu; rysowane na końcu, żeby mogły wystawać poza ścianę
    krysztaly: {
      odstepPodstawy: 70, szansaPodstawy: 0.35, siatkaWierzchu: 14, szansaWierzchu: 0.018,
      wys: [10, 23], szer: [4.6, 8.3], pochylenie: 0.35,
      jasny: [198, 234, 253], ciemny: [128, 194, 236], kontur: [56, 100, 166],
    },
  },
  cien: { x: 4.6, y: 5.5, rozmycie: 4.6, kolor: [105, 135, 185], sila: 0.38 }, // cień na podłożu
};

// Ściana lodowa (znak "l" w mapa.sciany.wiersze): mur z bloków lodu pod czapą śniegu
// (docs/ice-wall-renderer.md). Ta sama bryła i wysokość co ściana śnieżna, inne wnętrze.
// Liczby w jednostkach (piksele specyfikacji / 2,16). Kolory [r, g, b].
const WYGLAD_LODU = {
  czapa: { udzial: 0.25, silaDuza: 8, szumDuzy: 16, silaMala: 3.5, szumMaly: 6 }, // grubość czapy: udział wysokości + fale
  blok: 26, // szerokość bloku lodu (rzędy cegieł, co drugi przesunięty o pół bloku)
  front: { dol: [36, 118, 214], gora: [120, 200, 252], rozrzut: 11 }, // gradient od dołu + jasność bloku ±rozrzut
  swiatlo: [205, 238, 255], ciemny: [20, 88, 185], szew: [22, 70, 160], polysk: [200, 236, 255],
  czapaKolor: [252, 254, 255], czapaCien: [188, 214, 242], podNawisem: [172, 205, 240], szerNawisu: 4.2, wglebienie: [205, 226, 248],
  pekniecia: { szansa: 0.3, babelki: 0.2, kolor: [195, 236, 255], cien: [35, 100, 200], odnoga: [185, 230, 255], babel: [210, 242, 255], babelKontur: [60, 140, 225], krycie: 0.65 },
  // Sople spod czapy: kępy 2–5 co "krok", przerwy przed i po kępie
  sople: {
    przerwa: [6.5, 18.5], szansaPrzerwy: 0.34, wKepie: [2, 5], krok: [3.2, 6], pomin: 0.25, poKepie: [9, 28],
    dlugosc: [4.6, 11], dluzszy: [6.5, 14], szansaDluzszego: 0.25, szer: [2.8, 4.6],
    kolor: [214, 240, 255], ciemny: [140, 200, 245], kontur: [40, 92, 170],
  },
  grudki: { co: 12, szansa: 0.25, polSzer: [4.2, 7.9], polWys: 2.8, kolor: [250, 253, 255], cien: [176, 208, 240] }, // śnieg u podstawy
  kontur: [30, 52, 110],
  krysztaly: {
    odstepPodstawy: 80, szansaPodstawy: 0.3, siatkaWierzchu: 14, szansaWierzchu: 0.011,
    wys: [10, 21], szer: [4.6, 7.9], pochylenie: 0.35,
    jasny: [198, 234, 253], ciemny: [128, 194, 236], kontur: [56, 100, 166],
  },
};

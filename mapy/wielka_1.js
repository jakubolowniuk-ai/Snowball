// Mapa "Wielka arena 1" (format: docs/PLAN_WDROZENIA.md, sekcja "Format mapy").
// Pozycje to ułamki szerokości pola gry. Dekoracje po id z dane/dekoracje.js.
MAPY.wielka_1 = {
  wersja: 2,
  nazwa: "Wielka arena 1",
  przekatna: false,
  swiat: {
    szerokosc: 2000,
    wysokosc: 1000
  },
  teren: {
    rozmiarPola: 50,
    domyslny: "tlo",
    wiersze: []
  },
  dekoracje: [
    {
      id: "choinka_1",
      x: 0.1,
      y: 0.12
    },
    {
      id: "fort_1",
      x: 0.45,
      y: 0.2
    },
    {
      id: "balwan_1",
      x: 0.85,
      y: 0.1
    },
    {
      id: "plot_1",
      x: 1.3,
      y: 0.15
    },
    {
      id: "choinka_2",
      x: 1.75,
      y: 0.12
    },
    {
      id: "balwan_2",
      x: 0.2,
      y: 0.45
    },
    {
      id: "plot_2",
      x: 0.7,
      y: 0.42
    },
    {
      id: "choinka_3",
      x: 1.05,
      y: 0.35
    },
    {
      id: "fort_2",
      x: 1.45,
      y: 0.45
    },
    {
      id: "balwan_3",
      x: 1.9,
      y: 0.4
    },
    {
      id: "fort_3",
      x: 0.35,
      y: 0.72
    },
    {
      id: "choinka_4",
      x: 0.8,
      y: 0.68
    },
    {
      id: "balwan_4",
      x: 1.15,
      y: 0.75
    },
    {
      id: "plot_3",
      x: 1.55,
      y: 0.65
    },
    {
      id: "choinka_1",
      x: 0.08,
      y: 0.92
    },
    {
      id: "plot_4",
      x: 0.6,
      y: 0.92
    },
    {
      id: "fort_4",
      x: 1.1,
      y: 0.93
    },
    {
      id: "choinka_2",
      x: 1.92,
      y: 0.88
    }
  ],
  stanowiska: {
    neutralne: {
      stos: {
        x: 1,
        y: 0.52
      },
      armatka: {
        x: 1.3,
        y: 0.3
      }
    }
  },
  // Rzeczy do zebrania (cel "zbieranie", krok 2c): ułamki szerokości pola; w Mapach testowych ich nie ma
  rzeczy: [
    { x: 0.55, y: 0.3 },
    { x: 1.0, y: 0.2 },
    { x: 1.7, y: 0.3 },
    { x: 0.2, y: 0.82 },
    { x: 1.35, y: 0.85 }
  ],
  // Strefy zasadzek i miejsca wejścia grup (krok 3b, wpisane ręcznie do czasu edytora w 3c):
  // ułamki szerokości pola, strefa od lewego górnego rogu. W grze niewidoczne.
  // S1, S2: droga tam (pasy przez całą wysokość), S3, S4: droga powrotna (tylko z przedmiotem).
  strefy: [
    { id: "S1", x: 1.1, y: 0, szer: 0.12, wys: 1 },
    { id: "S2", x: 0.6, y: 0, szer: 0.12, wys: 1 },
    { id: "S3", x: 0.85, y: 0, szer: 0.12, wys: 1 },
    { id: "S4", x: 1.3, y: 0, szer: 0.12, wys: 1 }
  ],
  wejscia: [
    { id: "W1", x: 0.9, y: 0.06 },
    { id: "W2", x: 0.45, y: 0.94 },
    { id: "W3", x: 1.0, y: 0.94 },
    { id: "W4", x: 1.75, y: 0.06 }
  ],
  // Przedmiot do zdobycia (cel "przedmiot", krok 2d); powrót na start gracza
  przedmiot: {
    x: 0.62,
    y: 0.14
  },
  // Meta (cel "dojdź do mety", krok 2b): ułamki szerokości pola jak start; w Mapach testowych niewidoczna
  meta: {
    x: 0.25,
    y: 0.2
  },
  start: {
    gracz: {
      x: 1.6,
      y: 0.82
    },
    przeciwnicy: {
      regula: "linia",
      wartosc: 0.55
    }
  }
};

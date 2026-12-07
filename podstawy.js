// Wspólne podstawy gry i edytora map: jednostki pola gry.
// Wewnątrz kodu pole gry ma 1000 jednostek szerokości.
// Funkcja j() zamienia ułamek szerokości z config.js (albo z mapy) na te jednostki.
const SZEROKOSC_POLA = 1000;
const WYSOKOSC_POLA = SZEROKOSC_POLA / CONFIG.ASPECT;
function j(ulamek) {
  return ulamek * SZEROKOSC_POLA;
}

const PROMIEN_POSTACI = j(CONFIG.rozmiarPostaci) / 2;

// Znaki ścian w mapa.sciany.wiersze (blokują ruch i śnieżki): "#" ściana śnieżna, "z" niska zaspa,
// "l" ściana lodowa, "1".."7" rodzaje lasu (las.js). Kropka = brak ściany.
const ZNAKI_SCIAN = "#zl1234567";

function czyZnakSciany(z) {
  return !!z && z !== "." && ZNAKI_SCIAN.includes(z);
}

// Czy w wierszu kratek jest jakaś ściana?
function liniaMaSciane(linia) {
  return pierwszaSciana(linia) >= 0;
}

// Numer pierwszej / ostatniej kratki ze ścianą w wierszu (albo -1)
function pierwszaSciana(linia) {
  for (let k = 0; k < linia.length; k++) if (czyZnakSciany(linia[k])) return k;
  return -1;
}

function ostatniaSciana(linia) {
  for (let k = linia.length - 1; k >= 0; k--) if (czyZnakSciany(linia[k])) return k;
  return -1;
}

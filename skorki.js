// Skórki (krok 7e): odblokowanie i wybór koloru kurtki gracza. Kolory darmowe (config.js → skorki)
// są odblokowane zawsze, resztę kupuje się za monety albo dostaje w nagrodę
// ({ typ: "skorka", element: "kurtka", kolor }). Dane: dane/skorki.js; ekran: skorkiEkran.js.

function skorkaOdblokowana(element, kolor) {
  return CONFIG.skorki.darmowe.includes(kolor) || (ZAPIS.skorki.odblokowane[element] || []).includes(kolor);
}

// Odblokowuje kolor elementu; false, gdy już był
function odblokujSkorke(element, kolor) {
  if (skorkaOdblokowana(element, kolor)) return false;
  const o = ZAPIS.skorki.odblokowane;
  o[element] = [...(o[element] || []), kolor];
  zapiszZapis();
  return true;
}

// Zakup koloru za monety (sklep.js: zaplac)
function kupSkorke(element, kolor) {
  if (skorkaOdblokowana(element, kolor) || !zaplac(CONFIG.skorki.cena)) return false;
  return odblokujSkorke(element, kolor);
}

// Wybór odblokowanego koloru; atlas doczytujemy od razu, żeby był gotowy na planszy
function wybierzSkorke(element, kolor) {
  if (!skorkaOdblokowana(element, kolor)) return false;
  ZAPIS.skorki.wybrane[element] = kolor;
  zapiszZapis();
  doczytajObraz(ZAWODNIK.atlas(kolor));
  return true;
}

// Obrazek spoza listy z początku gry (obrazy.js → OBRAZY), wczytany w tle
function doczytajObraz(sciezka) {
  if (OBRAZY[sciezka]) return;
  const img = new Image();
  img.onload = () => (OBRAZY[sciezka] = img);
  img.src = sciezka;
}

function nazwaKoloru(kolor) {
  const k = KOLORY_SKOREK.find((x) => x.id === kolor);
  return k ? k.nazwa : kolor;
}

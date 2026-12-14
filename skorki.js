// Skórki (krok 7e): odblokowanie i wybór koloru kurtki gracza. Kolory darmowe (config.js → skorki)
// są odblokowane zawsze, resztę kupuje się za monety (po przejściu poziomu kampanii z dane/skorki.js)
// albo dostaje w nagrodę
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

// Poziom kampanii, po którego przejściu kolor można kupić (dane/skorki.js, pole poziom; 0 = od początku)
function poziomSkorki(kolor) {
  const k = KOLORY_SKOREK.find((x) => x.id === kolor);
  return (k && k.poziom) || 0;
}

// Czy kolor jest już w sprzedaży: poziom kampanii z pola poziom przejdzony (wszystkie jego zadania
// wykonane, kampania.js). Poziomu, którego jeszcze nie ma w KAMPANIA, nie da się przejść.
function skorkaWSprzedazy(kolor) {
  const n = poziomSkorki(kolor);
  if (!n) return true;
  const poziom = KAMPANIA[n - 1];
  return !!poziom && poziom.zadania.every(zadanieWykonane);
}

// Zakup koloru za monety (sklep.js: zaplac); tylko kolor w sprzedaży
function kupSkorke(element, kolor) {
  if (skorkaOdblokowana(element, kolor) || !skorkaWSprzedazy(kolor) || !zaplac(CONFIG.skorki.cena)) return false;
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

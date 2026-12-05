// Postęp kampanii (bez rysowania i bez przycisków): bieżący poziom, wykonane zadania, następne zadanie.
// Dane zadań i poziomów: dane/zadania.js. Postęp zapisuje się w zapisie gracza (zapis.js, ZAPIS.kampania).

// Bieżący poziom kampanii (wpis z KAMPANIA); bez zapisu pierwszy
function biezacyPoziom() {
  return KAMPANIA.find((p) => p.id === ZAPIS.kampania.poziom) || KAMPANIA[0];
}

// Czy zadanie da się już zagrać (ma mapę)? Bez mapy: "wkrótce"
function zadanieGotowe(id) {
  return !!(ZADANIA[id] && ZADANIA[id].mapa);
}

function zadanieWykonane(id) {
  return ZAPIS.kampania.wykonane.includes(id);
}

// Następne zadanie bieżącego poziomu: pierwsze niewykonane (zadania idą po kolei), albo null
function nastepneZadanie() {
  return biezacyPoziom().zadania.find((id) => !zadanieWykonane(id)) || null;
}

// Czy zadanie można teraz zagrać: następne w kolejce albo już wykonane (powtórka), i gotowe.
// Limit powtórek (raz dziennie na zadanie) dojdzie w kroku 2.
function moznaZagrac(id) {
  return zadanieGotowe(id) && (zadanieWykonane(id) || id === nastepneZadanie());
}

// Zadanie wykonane (wygrana): zapis; gdy wszystkie zadania poziomu są wykonane, przejście na następny poziom
function zaliczZadanie(id) {
  if (!zadanieWykonane(id)) ZAPIS.kampania.wykonane.push(id);
  const poziom = biezacyPoziom();
  ZAPIS.kampania.poziom = poziom.id;
  const i = KAMPANIA.indexOf(poziom);
  if (poziom.zadania.every(zadanieWykonane) && KAMPANIA[i + 1]) ZAPIS.kampania.poziom = KAMPANIA[i + 1].id;
  zapiszZapis();
}

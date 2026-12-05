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

// Gwiazdki za wygraną planszę (tymczasowe kryterium: ile razy trafiono gracza, CONFIG.gwiazdki)
function gwiazdkiZaWynik(stan) {
  const t = stan.gracz.trafienia;
  if (t <= CONFIG.gwiazdki.trzyMaxTrafien) return 3;
  if (t <= CONFIG.gwiazdki.dwieMaxTrafien) return 2;
  return 1;
}

// Najlepszy wynik zadania w gwiazdkach (0 = jeszcze nie wygrane)
function gwiazdkiZadania(id) {
  return ZAPIS.kampania.gwiazdki[id] || 0;
}

// Zadanie wykonane (wygrana): zapis i najlepsze gwiazdki; gdy wszystkie zadania poziomu są wykonane,
// przejście na następny poziom
function zaliczZadanie(id, gwiazdki) {
  if (!zadanieWykonane(id)) ZAPIS.kampania.wykonane.push(id);
  ZAPIS.kampania.gwiazdki[id] = Math.max(gwiazdkiZadania(id), gwiazdki);
  const poziom = biezacyPoziom();
  ZAPIS.kampania.poziom = poziom.id;
  const i = KAMPANIA.indexOf(poziom);
  if (poziom.zadania.every(zadanieWykonane) && KAMPANIA[i + 1]) ZAPIS.kampania.poziom = KAMPANIA[i + 1].id;
  zapiszZapis();
}

// --- Zadanie w toku i statystyki (tryb testowy) ---

// Start zadania: zapamiętujemy je, żeby zamknięcie aplikacji w trakcie liczyło się jako przegrana
function zacznijZadanieWToku(id) {
  ZAPIS.kampania.wToku = id;
  zapiszZapis();
}

// Wynik zadania do statystyk; czas w sekundach (null: aplikację zamknięto w trakcie)
function zapiszStatystyke(id, wynik, czas) {
  const s = ZAPIS.statystyki[id] || (ZAPIS.statystyki[id] = { wygrane: 0, przegrane: 0, czasyPrzegranych: [] });
  if (wynik === "wygrana") {
    s.wygrane += 1;
  } else {
    s.przegrane += 1;
    s.czasyPrzegranych.push(czas === null ? null : Math.round(czas));
    s.czasyPrzegranych = s.czasyPrzegranych.slice(-CONFIG.statystykiCzasow);
  }
  ZAPIS.kampania.wToku = null;
  zapiszZapis();
}

// Przy starcie gry: zadanie, które było w toku, gdy zamknięto aplikację, to przegrana
function rozliczZadanieWToku() {
  const id = ZAPIS.kampania.wToku;
  if (id) zapiszStatystyke(id, "przegrana", null);
}

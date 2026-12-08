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

// Zadanie z rozdziału Testy (ZADANIA_TESTOWE w dane/zadania.js): zawsze dostępne w Mapach
// testowych, bez nagród i bez wpływu na postęp kampanii
function zadanieTestowe(id) {
  return ZADANIA_TESTOWE.includes(id);
}

function zadanieWykonane(id) {
  return ZAPIS.kampania.wykonane.includes(id);
}

// Następne zadanie bieżącego poziomu: pierwsze niewykonane (zadania idą po kolei), albo null
function nastepneZadanie() {
  return biezacyPoziom().zadania.find((id) => !zadanieWykonane(id)) || null;
}

// Dzisiejsza data w telefonie ("2026-12-05"); nowy dzień zaczyna się o północy
function dzisiaj() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Czy powtórka wykonanego zadania już była dziś? (tryb testowy: bez limitu)
function powtorkaZuzyta(id) {
  return !ZAPIS.ustawienia.test && ZAPIS.kampania.powtorki[id] === dzisiaj();
}

// Czy zadanie można teraz zagrać: następne w kolejce albo wykonane z niezużytą dzisiejszą powtórką
function moznaZagrac(id) {
  if (!zadanieGotowe(id)) return false;
  if (zadanieTestowe(id)) return true;
  if (zadanieWykonane(id)) return !powtorkaZuzyta(id);
  return id === nastepneZadanie();
}

// Start zadania: powtórka wykonanego zadania zużywa dzisiejszą próbę (także przegrana)
function zuzyjPowtorke(id) {
  if (zadanieWykonane(id) && !zadanieTestowe(id)) ZAPIS.kampania.powtorki[id] = dzisiaj();
}

// Gwiazdki za wygraną planszę: ile razy trafiono gracza (kryteria w zadaniu albo CONFIG.gwiazdki)
function gwiazdkiZaWynik(stan) {
  const t = stan.gracz.trafienia;
  const k = ZADANIA[stan.zadanie].gwiazdki || CONFIG.gwiazdki; // kryteria zadania albo domyślne
  if (t <= k.trzyMaxTrafien) return 3;
  if (t <= k.dwieMaxTrafien) return 2;
  return 1;
}

// Najlepszy wynik zadania w gwiazdkach (0 = jeszcze nie wygrane)
function gwiazdkiZadania(id) {
  return ZAPIS.kampania.gwiazdki[id] || 0;
}

// Zadanie wykonane (wygrana): zapis i najlepsze gwiazdki; gdy wszystkie zadania poziomu są wykonane,
// przejście na następny poziom. Za pierwsze wykonanie nagrody z listy zadania; zwraca przyznane nagrody.
function zaliczZadanie(id, gwiazdki) {
  if (zadanieTestowe(id)) return []; // rozdział Testy: bez nagród i postępu
  let nagrody = [];
  if (!zadanieWykonane(id)) {
    ZAPIS.kampania.wykonane.push(id);
    nagrody = przyznajNagrody(id);
  }
  ZAPIS.kampania.gwiazdki[id] = Math.max(gwiazdkiZadania(id), gwiazdki);
  const poziom = biezacyPoziom();
  ZAPIS.kampania.poziom = poziom.id;
  const i = KAMPANIA.indexOf(poziom);
  if (poziom.zadania.every(zadanieWykonane) && KAMPANIA[i + 1]) ZAPIS.kampania.poziom = KAMPANIA[i + 1].id;
  zapiszZapis();
  return nagrody;
}

// Nagrody z listy zadania: monety i bonusy do zapasu (ekwipunek, skrzynie i skórki w kroku 7).
// Bonus ponad limit zapasu (lupy.maxZapasu, z kieszenią więcej) przepada. Przedmiot do ekwipunku
// (ekwipunek.js); przedmiot, który gracz już ma, pomijamy.
// Zapas bonusu z nagrody jest pełny: zamiast niego losowy inny bonus, którego zapas nie jest pełny
// (decyzja Jakuba 6.12). Wkłada go do zapasu i zwraca jego id; null, gdy wszystkie są pełne.
function bonusZamiast(pelny) {
  const z = zapas(); // lupy.js
  // Upicie nie trafia do zapasu (wybucha od razu), więc go nie losujemy
  const wolne = CONFIG.bonusy.typy.filter((t) => t.id !== pelny && t.id !== "upicie" && (z[t.id] || 0) < limitZapasu(t.id));
  if (!wolne.length) return null;
  const id = wolne[Math.floor(los() * wolne.length)].id;
  dodajDoZapasu(id);
  return id;
}

function przyznajNagrody(id) {
  const przyznane = [];
  for (const n of ZADANIA[id].nagrody || []) {
    if (n.typ === "monety") {
      dodajMonety(n.ile);
      przyznane.push(n);
    } else if (n.typ === "bonus") {
      for (let k = 0; k < n.ile; k++) {
        const id = dodajDoZapasu(n.id) ? n.id : bonusZamiast(n.id);
        if (id) przyznane.push({ typ: "bonus", id, ile: 1 });
      }
    } else if (n.typ === "przedmiot") {
      if (dodajPrzedmiot(n.id)) przyznane.push(n); // ekwipunek.js
    } else if (n.typ === "skorka") {
      if (odblokujSkorke(n.element, n.kolor)) przyznane.push(n); // skorki.js
    } else if (n.typ === "skrzynia") {
      przyznane.push(...otworzSkrzynie(n.id)); // sklep.js: skrzynia od razu otwarta, zawartość na ekranie wyniku
    }
  }
  return przyznane;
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

// --- Przetrwanie i Szybka misja (krok 6) ---

// Ile ms trzeba jeszcze czekać na Przetrwanie (0 = można grać). Przejście na kolejny poziom
// kampanii zeruje czekanie; w trybie testowym bez czekania.
function czekanieNaPrzetrwanie() {
  const p = ZAPIS.przetrwanie;
  if (ZAPIS.ustawienia.test || !p.ostatnio || p.poziom !== biezacyPoziom().id) return 0;
  return Math.max(0, p.ostatnio + CONFIG.przetrwanie.odczekanieMinut * 60000 - Date.now());
}

// Typy przeciwników Przetrwania według bieżącego poziomu kampanii
function typyPrzetrwania() {
  const t = CONFIG.przetrwanie.typyPoziomow;
  return t[biezacyPoziom().id] || t.domyslne;
}

// Start Przetrwania: zapamiętujemy czas (zamknięcie aplikacji w trakcie nie omija czekania)
function zapiszStartPrzetrwania() {
  ZAPIS.przetrwanie.ostatnio = Date.now();
  ZAPIS.przetrwanie.poziom = biezacyPoziom().id;
  zapiszZapis();
}

// Koniec Przetrwania: nagroda w monetach i rekord; zwraca { monety, rekord (true = nowy) }
function zakonczPrzetrwanie(czas) {
  const monety = nagrodaPrzetrwania(czas); // przetrwanie.js
  if (monety) dodajMonety(monety);
  const rekord = czas > ZAPIS.przetrwanie.najlepszy;
  if (rekord) ZAPIS.przetrwanie.najlepszy = czas;
  zapiszZapis();
  return { monety, rekord };
}

// Zadania do Szybkiej misji: wykonane zadania bieżącego poziomu (z mapą)
function zadaniaSzybkiejMisji() {
  return biezacyPoziom().zadania.filter((id) => zadanieGotowe(id) && zadanieWykonane(id));
}

// Szybka misja raz dziennie (tryb testowy: bez limitu)
function szybkaMisjaDostepna() {
  if (!zadaniaSzybkiejMisji().length) return false;
  return ZAPIS.ustawienia.test || ZAPIS.szybkaMisja.dzien !== dzisiaj();
}

// Start Szybkiej misji zużywa dzisiejszą
function zuzyjSzybkaMisje() {
  ZAPIS.szybkaMisja.dzien = dzisiaj();
  zapiszZapis();
}

// Losowe zadanie Szybkiej misji
function wylosujSzybkaMisje() {
  const lista = zadaniaSzybkiejMisji();
  return lista[Math.floor(Math.random() * lista.length)]; // wybór w menu, poza logiką planszy
}

// Wygrana Szybka misja: monety z nagród zadania razy mnoznikNagrody (bonusy z nagród nie)
function nagrodaSzybkiejMisji(id) {
  const suma = (ZADANIA[id].nagrody || []).filter((n) => n.typ === "monety").reduce((a, n) => a + n.ile, 0);
  const monety = Math.round(suma * CONFIG.szybkaMisja.mnoznikNagrody);
  if (monety) dodajMonety(monety);
  return monety;
}

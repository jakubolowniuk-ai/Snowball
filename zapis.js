// Zapis w telefonie: jedno miejsce, przez które gra i edytor zapisują dane (dziś pamięć strony
// localStorage, później serwer z kontami). Postęp gracza to jeden obiekt ZAPIS z numerem wersji
// formatu, żeby po zmianie formatu dało się przeliczyć stary zapis (jak wersja mapy).
// Duże albo chwilowe dane (mapy z edytora) mają osobne klucze: czytajDane / zapiszDane.

// Przedrostek kluczy: wszystkie strony z adresu jakubolowniuk-ai.github.io dzielą jedną pamięć,
// więc klucze tej gry mają wspólny początek. Nazwa gry jest robocza: przedrostek zostaje.
const PREFIKS_ZAPISU = "snowball_";
const WERSJA_ZAPISU = 1; // najnowsza wersja formatu zapisu

// Pusty zapis nowego gracza
function nowyZapis() {
  return {
    wersja: WERSJA_ZAPISU,
    monety: 0,
    zapas: {}, // zapas bonusów: rodzaj → liczba sztuk
    ustawienia: { padLewy: false }, // joystick po lewej
  };
}

// Odczyt i zapis pod kluczem z przedrostkiem. Pamięć bywa zablokowana (tryb prywatny):
// wtedy gra działa dalej, tylko bez zapisu.
function czytajDane(nazwa, domyslne = null) {
  try {
    const tekst = localStorage.getItem(PREFIKS_ZAPISU + nazwa);
    return tekst === null ? domyslne : JSON.parse(tekst);
  } catch (e) {
    return domyslne;
  }
}

function zapiszDane(nazwa, wartosc) {
  try {
    localStorage.setItem(PREFIKS_ZAPISU + nazwa, JSON.stringify(wartosc));
    return true;
  } catch (e) {
    return false;
  }
}

// Stare klucze sprzed modułu zapisu (do 4.12): czytane raz, przy pierwszym uruchomieniu nowej wersji
function staryKlucz(klucz) {
  try {
    return localStorage.getItem(klucz);
  } catch (e) {
    return null;
  }
}

function przeniesStaryZapis() {
  const z = nowyZapis();
  z.monety = Number(staryKlucz("snowcraft_monety")) || 0;
  try {
    z.zapas = JSON.parse(staryKlucz("snowcraft_zapas")) || {};
  } catch (e) {
    z.zapas = {};
  }
  z.ustawienia.padLewy = staryKlucz("snowcraft_pad_lewy") === "1";
  return z;
}

// Zapis z pamięci telefonu; brak zapisu = przeniesienie starych kluczy albo pusty zapis.
// Brakujące pola (zapis ze starszej wersji) uzupełniamy wartościami z nowego zapisu.
let ZAPIS = null;
function wczytajZapis() {
  let z = czytajDane("zapis");
  if (!z) {
    z = przeniesStaryZapis();
    zapiszDane("zapis", z);
  }
  const pusty = nowyZapis();
  ZAPIS = { ...pusty, ...z, ustawienia: { ...pusty.ustawienia, ...z.ustawienia }, wersja: WERSJA_ZAPISU };
  return ZAPIS;
}

// Zapisuje obecny ZAPIS w telefonie
function zapiszZapis() {
  zapiszDane("zapis", ZAPIS);
}

// Mapy z edytora: wersje robocze (id → mapa) i mapa przekazana do gry („Zagraj tę mapę”).
// Wersje robocze sprzed modułu zapisu leżą pod starym kluczem: przenosimy je przy pierwszym odczycie.
function wczytajRobocze() {
  let robocze = czytajDane("edytor_robocze");
  if (robocze === null) {
    try {
      robocze = JSON.parse(staryKlucz("snowcraft_edytor_robocze")) || {};
    } catch (e) {
      robocze = {};
    }
    zapiszDane("edytor_robocze", robocze);
  }
  return robocze;
}

wczytajZapis();

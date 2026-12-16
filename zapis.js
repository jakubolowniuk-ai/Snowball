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
    sloty: [], // ostatni wybór rodzajów bonusów na planszę (krok 7a, sloty.js)
    // Ekwipunek (krok 7c, ekwipunek.js): posiadane przedmioty (id z dane/przedmioty.js), założone
    // (miejsce → id) i rodzaj bonusu w kieszeniach (prawa, lewa → id bonusu albo null). Na start pusty.
    ekwipunek: { posiadane: [], zalozone: {}, kieszenie: { prawa: null, lewa: null } },
    // Plecak (ekran Ekwipunku, decyzja Jakuba 8.12): zebrane rzeczy do zadań, rodzaj → liczba
    // (dziś jeden rodzaj: "rzecz", zeszyt z celu "zbieranie")
    plecak: {},
    // Skórki (krok 7e, skorki.js): wybrany kolor elementu (element → kolor) i odblokowane kolory
    // (element → lista; kolory darmowe z config.js są odblokowane zawsze)
    skorki: { wybrane: { kurtka: "czerwony" }, odblokowane: { kurtka: [] } },
    // Ustawienia: joystick po lewej, tryb testowy (?test=1), wibracja, jakość grafiki (niska, srednia, wysoka),
    // płatki śniegu na ekranie (platki.js)
    ustawienia: { padLewy: false, test: false, wibracja: true, jakosc: "wysoka", platki: true },
    // Kampania: id bieżącego poziomu (dane/zadania.js), lista id wykonanych zadań, najlepsze gwiazdki
    // (id → 1-3), zadanie w toku (zamknięcie aplikacji w trakcie = przegrana przy następnym starcie)
    // i dzień ostatniej powtórki wykonanego zadania (id → "2026-12-05", powtórka raz dziennie);
    // samouczek (dopisywany przez samouczek.js): true = przerobiony, false = do pokazania; brak = zapis
    // sprzed samouczka (kto wykonał jakieś zadanie, temu się nie pokazuje)
    kampania: { poziom: null, wykonane: [], gwiazdki: {}, wToku: null, powtorki: {} },
    // Przetrwanie: kiedy ostatnio zaczęte (ms od 1970, do odczekania), na którym poziomie kampanii,
    // najlepszy czas (s). Szybka misja: dzień ostatniej nagrody ("2026-12-07")
    przetrwanie: { ostatnio: null, poziom: null, najlepszy: 0 },
    szybkaMisja: { dzien: null },
    // Statystyki zadań do trybu testowego: id → { wygrane, przegrane, czasyPrzegranych (s, null = zamknięta) }
    statystyki: {},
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
  ZAPIS = {
    ...pusty,
    ...z,
    ustawienia: { ...pusty.ustawienia, ...z.ustawienia },
    kampania: { ...pusty.kampania, ...z.kampania },
    przetrwanie: { ...pusty.przetrwanie, ...z.przetrwanie },
    szybkaMisja: { ...pusty.szybkaMisja, ...z.szybkaMisja },
    ekwipunek: { ...pusty.ekwipunek, ...z.ekwipunek },
    skorki: { ...pusty.skorki, ...z.skorki },
    wersja: WERSJA_ZAPISU,
  };
  return ZAPIS;
}

// Zapisuje obecny ZAPIS w telefonie
function zapiszZapis() {
  zapiszDane("zapis", ZAPIS);
}

// --- Kod zapisu (Ustawienia): cały zapis gracza jako tekst do skopiowania i wklejenia ---
// np. przeniesienie postępów z Safari do zainstalowanej aplikacji albo na inny telefon.
const POCZATEK_KODU = "SB1:"; // znacznik kodu tej gry (1 = wersja kodu)

function kodZapisu() {
  // btoa koduje tylko znaki łacińskie: tekst najpierw zamieniamy na bajty UTF-8
  return POCZATEK_KODU + btoa(unescape(encodeURIComponent(JSON.stringify(ZAPIS))));
}

// Wczytuje kod; zwraca true, gdy kod był poprawny (zapis podmieniony i zapisany w telefonie)
function wczytajKodZapisu(kod) {
  try {
    kod = kod.trim();
    if (!kod.startsWith(POCZATEK_KODU)) return false;
    const z = JSON.parse(decodeURIComponent(escape(atob(kod.slice(POCZATEK_KODU.length)))));
    if (!z || typeof z !== "object" || typeof z.monety !== "number") return false;
    zapiszDane("zapis", z);
    wczytajZapis();
    return true;
  } catch (e) {
    return false;
  }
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

// Tryb testowy: ?test=1 włącza go na stałe w tym telefonie (także w zainstalowanej aplikacji,
// która startuje bez dopisków w adresie), ?test=0 wyłącza
{
  const t = new URLSearchParams(location.search).get("test");
  if (t === "1" || t === "0") {
    ZAPIS.ustawienia.test = t === "1";
    zapiszZapis();
  }
}

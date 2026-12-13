// Ekran: płótno gry, skalowanie pola do ekranu telefonu, widok i wibracja.
// Rdzeń gry (rdzen.js) tu nie zagląda: widok dostaje w stan.widok.

const canvas = document.getElementById("plansza");
const ctx = canvas.getContext("2d");

// Jednostki pola (SZEROKOSC_POLA, j(), PROMIEN_POSTACI) są w podstawy.js

// Czy gra działa jako zainstalowana aplikacja (PWA: pełny ekran albo osobne okno bez paska adresu)
function jestAplikacja() {
  const m = (tryb) => window.matchMedia && window.matchMedia(`(display-mode: ${tryb})`).matches;
  return m("fullscreen") || m("standalone") || navigator.standalone === true;
}

// --- Skalowanie pola gry do ekranu ---
let skala = 1;
let oddalenie = 1; // 1 w przeglądarce, skalaWidokuPWA w zainstalowanej aplikacji

// Rozmiar elementu sterowania (pad, ikona) w jednostkach pola, bez oddalenia: na ekranie zawsze taki sam
function jSterowania(ulamek) {
  return j(ulamek) / oddalenie;
}
let przesuniecieX = 0;
let przesuniecieY = 0;
// Widoczny fragment ekranu w jednostkach pola (razem z marginesami poza polem)
const widoczny = { x0: 0, y0: 0, x1: SZEROKOSC_POLA, y1: WYSOKOSC_POLA };

let gestoscEkranu = 1; // ile pikseli płótna na jeden piksel CSS (z limitem z config.js)

// Najwyższa gęstość płótna dla jakości grafiki z Ustawień (wysoka = maxGestoscEkranu)
function gestoscJakosci() {
  const jakosc = ZAPIS.ustawienia.jakosc;
  return (jakosc !== "wysoka" && CONFIG.gestoscJakosci[jakosc]) || CONFIG.maxGestoscEkranu;
}

// Widoczna wysokość ekranu w pikselach CSS (visualViewport: część strony, którą naprawdę widać)
function wysokoscEkranu() {
  const vv = window.visualViewport;
  return Math.floor(Math.min(window.innerHeight, vv ? vv.height : Infinity));
}
// Rozmiar ekranu jako napis, żeby co klatkę łatwo sprawdzić, czy się zmienił
function rozmiarEkranu() {
  return window.innerWidth + "x" + wysokoscEkranu();
}
let zmierzonyEkran = "";

// Co klatkę (game.js): gdy ekran zmienił rozmiar, a zdarzenie resize nie przyszło albo przyszło
// za wcześnie (obrót telefonu), dopasuj płótno jeszcze raz
function sprawdzRozmiarEkranu() {
  if (rozmiarEkranu() === zmierzonyEkran) return;
  dopasujDoEkranu();
  aktualizujWidok();
}

function dopasujDoEkranu() {
  // Gęstość ekranu (devicePixelRatio): ile pikseli ekranu na jeden piksel CSS. Ograniczona,
  // bo przy gęstości 3 płótno ma 2,25 razy więcej pikseli niż przy 2, a różnicę trudno zobaczyć.
  const dpr = Math.min(window.devicePixelRatio || 1, gestoscJakosci());
  gestoscEkranu = dpr;
  // Wysokość płótna = naprawdę widoczna część ekranu. Sam CSS (100dvh) na niektórych telefonach
  // po obrocie albo przy pasku systemu dawał płótno wyższe niż ekran i joystick chował się
  // pod dolną krawędzią (uwaga Jakuba 13.12).
  canvas.style.height = wysokoscEkranu() + "px";
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  zmierzonyEkran = rozmiarEkranu();
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  // Całe pole ma się zmieścić, wyśrodkowane; w zainstalowanej aplikacji trochę oddalone
  oddalenie = jestAplikacja() ? CONFIG.skalaWidokuPWA : 1;
  skala = Math.min(w / SZEROKOSC_POLA, h / WYSOKOSC_POLA) * oddalenie;
  przesuniecieX = (w - SZEROKOSC_POLA * skala) / 2;
  przesuniecieY = (h - WYSOKOSC_POLA * skala) / 2;

  widoczny.x0 = -przesuniecieX / skala;
  widoczny.y0 = -przesuniecieY / skala;
  widoczny.x1 = (w - przesuniecieX) / skala;
  widoczny.y1 = (h - przesuniecieY) / skala;

  // Od teraz rysujemy w jednostkach pola
  ctx.setTransform(dpr * skala, 0, 0, dpr * skala, dpr * przesuniecieX, dpr * przesuniecieY);
}

function ekranNaPlansze(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left - przesuniecieX) / skala,
    y: (clientY - r.top - przesuniecieY) / skala,
  };
}

// Widok ekranu w stanie gry: widoczny fragment okna (jednostki pola, bez kamery) i miejsce pada.
// Rdzeń czyta go np. przy rzucie przeciwnika w Wielkiej arenie (tylko na ekranie gracza)
// i przy kładzeniu bonusu (nie w strefie pada).
function aktualizujWidok() {
  const p = pozycjaPada();
  stan.widok = {
    x0: widoczny.x0,
    y0: widoczny.y0,
    x1: widoczny.x1,
    y1: widoczny.y1,
    pad: { x: p.x, y: p.y, r: jSterowania(CONFIG.promienPadu) + jSterowania(CONFIG.promienDotykuPadu) },
  };
}

// Krótka wibracja przy trafieniu (działa na Androidzie; iPhone tego nie obsługuje).
// Wyłączana w Ustawieniach.
function wibracja(ms) {
  if (navigator.vibrate && ZAPIS.ustawienia.wibracja) navigator.vibrate(ms);
}

window.addEventListener("resize", () => {
  dopasujDoEkranu();
  aktualizujWidok();
});

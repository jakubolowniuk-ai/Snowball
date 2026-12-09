// Pauza (krok 1): przycisk ⏸ w prawym górnym rogu, a także sama, gdy aplikacja idzie w tło
// (np. telefon dzwoni albo gracz przełącza aplikację). "Wróć" = ta sama plansza dalej,
// "Wyjdź" = plansza przegrana i powrót do menu.

const przyciskPauza = document.getElementById("przyciskPauza");
const okienkoPauzy = document.getElementById("okienkoPauzy");
let pauza = false;

// Czy plansza trwa (nie menu, nie koniec, nie ekran wyniku)?
function planszaTrwa(stan) {
  return !stan.wMenu && !stan.koniec && !wynikPokazany && !dialogOtwarty();
}

// Logika gry stoi w pauzie, na ekranie wyniku i w czasie dialogu (game.js, dialog.js)
function graWstrzymana() {
  return pauza || wynikPokazany || dialogOtwarty();
}

function wlaczPauze(stan) {
  if (pauza || !planszaTrwa(stan)) return;
  pauza = true;
  puscPad();
  stan.celowanie = null;
  okienkoPauzy.style.display = "flex";
}

function wylaczPauze() {
  pauza = false;
  okienkoPauzy.style.display = "none";
}

function aktualizujPrzyciskPauzy(stan) {
  przyciskPauza.style.display = !pauza && planszaTrwa(stan) ? "block" : "none";
}

przyciskPauza.addEventListener("click", () => wlaczPauze(stan));
document.getElementById("przyciskWroc").addEventListener("click", wylaczPauze);
document.getElementById("przyciskWyjdz").addEventListener("click", () => {
  wylaczPauze();
  // Przetrwanie: wyjście kończy grę jak upadek (nagroda za przetrwany czas, ekran wyniku)
  if (stan.przetrwanie) {
    stan.koniec = { wynik: "przegrana", czas: 0, zakonczona: true };
    return;
  }
  if (stan.zadanie) zapiszStatystyke(stan.zadanie, "przegrana", stan.czasPoziomu); // wyjście = przegrana
  pokazMenu(stan);
});
// Aplikacja w tle (inna karta, inna aplikacja, wygaszony ekran): pauza
document.addEventListener("visibilitychange", () => {
  if (document.hidden) wlaczPauze(stan);
});

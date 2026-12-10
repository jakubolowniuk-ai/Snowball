// Ekran wyniku po planszy (krok 1): gwiazdki, zebrane monety i bonusy, "Jeszcze raz" i "Menu",
// a po wygranej "Następny poziom" (Mapy testowe) albo "Następne zadanie" (kampania). Tutaj zadanie kampanii jest zaliczane
// i trafia do statystyk (kampania.js).

const ekranWyniku = document.getElementById("ekranWyniku");
let wynikPokazany = false; // gdy true, logika gry stoi (game.js)

// Czas planszy do końca (bez napisu "Wygrana!"/"Przegrana")
function czasDoKonca(stan) {
  return stan.czasPoziomu - (stan.koniec ? stan.koniec.czas : 0);
}

function pokazWynik(stan) {
  wynikPokazany = true;
  puscPad();
  stan.celowanie = null;
  const wygrana = stan.koniec.wynik === "wygrana";
  let gwiazdki = 0;
  let nagrody = [];
  let opis = null;
  if (stan.przetrwanie) {
    // Przetrwanie: nagroda za czas i rekord (kampania.js)
    const czas = czasDoKonca(stan);
    const w = zakonczPrzetrwanie(czas);
    if (w.monety) nagrody = [{ typ: "monety", ile: w.monety }];
    opis = `Przetrwanie: ${czasMinuty(czas)}` + (w.rekord ? " · nowy rekord!" : ` · rekord ${czasMinuty(ZAPIS.przetrwanie.najlepszy)}`);
  } else if (stan.szybkaMisja) {
    // Szybka misja: bez gwiazdek i postępu, monety z nagród zadania (kampania.js)
    if (wygrana) {
      const m = nagrodaSzybkiejMisji(stan.zadanie);
      if (m) nagrody = [{ typ: "monety", ile: m }];
    }
    zapiszStatystyke(stan.zadanie, stan.koniec.wynik, czasDoKonca(stan));
    opis = "Szybka misja: " + ZADANIA[stan.zadanie].nazwa;
  } else if (stan.zadanie) {
    if (wygrana) {
      gwiazdki = gwiazdkiZaWynik(stan);
      nagrody = zaliczZadanie(stan.zadanie, gwiazdki); // nagrody tylko za pierwsze wykonanie
    }
    zapiszStatystyke(stan.zadanie, stan.koniec.wynik, czasDoKonca(stan));
  }

  document.getElementById("tytulWyniku").textContent = stan.przetrwanie ? "Koniec" : wygrana ? "Wygrana!" : "Przegrana";
  document.getElementById("opisWyniku").textContent = opis
    ? opis
    : stan.zadanie
    ? ZADANIA[stan.zadanie].nazwa
    : `${stan.mapa.nazwa} · poziom ${stan.poziom}`;
  // Gwiazdki tylko za wygrane zadanie kampanii
  const g = document.getElementById("gwiazdkiWyniku");
  g.style.display = stan.zadanie && wygrana && !stan.szybkaMisja ? "" : "none";
  g.innerHTML = "";
  for (let i = 1; i <= 3; i++) {
    const s = document.createElement("span");
    s.textContent = "★";
    s.className = i <= gwiazdki ? "zdobyta" : "";
    g.appendChild(s);
  }
  // Zebrane na tej planszy: monety i bonusy, które trafiły do zapasu
  pokazZdobycze(document.getElementById("zdobyteWyniku"), stan.zdobyte.monety, stan.zdobyte.bonusy, true);
  // Przedmioty ze skrzyń na planszy (lupy.js)
  for (const id of stan.zdobyte.przedmioty || []) {
    const s = document.createElement("span");
    przedmiotZIkona(s, PRZEDMIOTY[id]); // ekwipunekEkran.js
    document.getElementById("zdobyteWyniku").appendChild(s);
  }
  // Nagroda za pierwsze wykonanie zadania
  const wierszNagrody = document.getElementById("nagrodaWyniku");
  wierszNagrody.style.display = nagrody.length ? "" : "none";
  const monetyNagrody = nagrody.filter((n) => n.typ === "monety").reduce((a, n) => a + n.ile, 0);
  const bonusyNagrody = {};
  for (const n of nagrody) if (n.typ === "bonus") bonusyNagrody[n.id] = (bonusyNagrody[n.id] || 0) + n.ile;
  pokazZdobycze(document.getElementById("listaNagrody"), monetyNagrody, bonusyNagrody, false);
  // Przedmioty ekwipunku (dane/przedmioty.js) i skórki z nagrody
  for (const n of nagrody) {
    const s = document.createElement("span");
    if (n.typ === "skorka") s.textContent = `🎨 Kurtka: ${nazwaKoloru(n.kolor)}`; // skorki.js
    else if (n.typ === "przedmiot" && PRZEDMIOTY[n.id]) przedmiotZIkona(s, PRZEDMIOTY[n.id]); // ekwipunekEkran.js
    else continue;
    document.getElementById("listaNagrody").appendChild(s);
  }

  // "Następny poziom" (Mapy testowe) albo "Następne zadanie" (kampania po wygranej, Jakub 10.12)
  const przyciskNastepny = document.getElementById("przyciskNastepny");
  const nastepne = kolejneZadanieKampanii(stan, wygrana);
  przyciskNastepny.textContent = stan.zadanie ? "Następne zadanie ▶" : "Następny poziom ▶";
  przyciskNastepny.style.display = (!stan.zadanie && !stan.przetrwanie && wygrana) || nastepne ? "" : "none";
  // Powtórka wykonanego zadania tylko raz dziennie (kampania.js); Przetrwanie po odczekaniu;
  // Szybka misja bez powtórki
  const jeszczeRaz = stan.przetrwanie
    ? czekanieNaPrzetrwanie() === 0
    : stan.szybkaMisja
      ? false
      : !stan.zadanie || moznaZagrac(stan.zadanie);
  document.getElementById("przyciskJeszczeRaz").style.display = jeszczeRaz ? "" : "none";
  ekranWyniku.style.display = "flex";
  // Dialog po wygranej zadania kampanii (dialog.js), nad ekranem wyniku; Szybka misja bez dialogu
  const z = stan.zadanie && ZADANIA[stan.zadanie];
  if (wygrana && z && z.dialogPo && !stan.szybkaMisja && !stan.przetrwanie) pokazDialog(z.dialogPo, { tytul: z.nazwa });
}

// Kampania po wygranej: id następnego zadania do zagrania od razu, albo null
// (bez Szybkiej misji, Przetrwania i rozdziału Testy; zadanie musi mieć mapę)
function kolejneZadanieKampanii(stan, wygrana) {
  if (!wygrana || !stan.zadanie || stan.szybkaMisja || stan.przetrwanie || zadanieTestowe(stan.zadanie)) return null;
  const id = nastepneZadanie(); // kampania.js: pierwsze niewykonane (także z następnego poziomu)
  return id && moznaZagrac(id) ? id : null;
}

// Monety i bonusy (rodzaj → liczba) jako ikony z liczbą; zawszeMonety: pokaż też "+0"
function pokazZdobycze(lista, monety, bonusy, zawszeMonety) {
  lista.innerHTML = "";
  if (monety || zawszeMonety) {
    const m = document.createElement("span");
    m.textContent = `🪙 +${monety}`;
    lista.appendChild(m);
  }
  for (const [id, ile] of Object.entries(bonusy)) {
    const t = CONFIG.bonusy.typy.find((b) => b.id === id);
    if (!t) continue;
    const s = document.createElement("span");
    s.className = "bonusWyniku";
    if (t.grafika) {
      const img = document.createElement("img");
      img.src = t.grafika;
      img.alt = t.nazwa;
      s.appendChild(img);
    }
    s.append(`${t.nazwa} ×${ile}`);
    lista.appendChild(s);
  }
}

function schowajWynik() {
  wynikPokazany = false;
  ekranWyniku.style.display = "none";
}

// Zadanie: od nowa (nowe losowanie). Mapy testowe: ten sam poziom.
// Ekran znika, ale wynikPokazany zostaje do startu nowej planszy (game.js): przy wyborze bonusów
// (sloty.js) poprzednia plansza jest jeszcze "po końcu" i bez tego wynik pokazałby się znowu.
document.getElementById("przyciskJeszczeRaz").addEventListener("click", () => {
  ekranWyniku.style.display = "none";
  if (stan.przetrwanie) zacznijPrzetrwanie(stan); // menu.js
  else if (stan.zadanie) zacznijZadanie(stan, stan.zadanie, true);
  else zacznijPoziom(stan, stan.poziom);
});
document.getElementById("przyciskNastepny").addEventListener("click", () => {
  const id = kolejneZadanieKampanii(stan, stan.koniec && stan.koniec.wynik === "wygrana");
  if (id) {
    // Dialog przed zadaniem (dialog.js) nad ekranem wyniku: "Wróć" wraca do wyniku, "Start" chowa
    // wynik i zaczyna zadanie. wynikPokazany gaśnie dopiero ze startem nowej planszy (game.js).
    const z = ZADANIA[id];
    const start = (bezFabuly) => {
      ekranWyniku.style.display = "none";
      zacznijZadanie(stan, id, bezFabuly); // menu.js
    };
    if (z.dialogPrzed) pokazDialog(z.dialogPrzed, { tytul: z.nazwa, koniec: "Start ▶", naKoniec: () => start(true), naWroc: () => {} });
    else start(false);
    return;
  }
  schowajWynik();
  zacznijPoziom(stan, stan.poziom + 1);
});
document.getElementById("przyciskWynikMenu").addEventListener("click", () => {
  schowajWynik();
  pokazMenu(stan);
});

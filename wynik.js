// Ekran wyniku po planszy (krok 1): gwiazdki, zebrane monety i bonusy, "Jeszcze raz" i "Menu",
// a w Mapach testowych po wygranej "Następny poziom". Tutaj zadanie kampanii jest zaliczane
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
  if (stan.zadanie) {
    if (wygrana) {
      gwiazdki = gwiazdkiZaWynik(stan);
      nagrody = zaliczZadanie(stan.zadanie, gwiazdki); // nagrody tylko za pierwsze wykonanie
    }
    zapiszStatystyke(stan.zadanie, stan.koniec.wynik, czasDoKonca(stan));
  }

  document.getElementById("tytulWyniku").textContent = wygrana ? "Wygrana!" : "Przegrana";
  document.getElementById("opisWyniku").textContent = stan.zadanie
    ? ZADANIA[stan.zadanie].nazwa
    : `${stan.mapa.nazwa} · poziom ${stan.poziom}`;
  // Gwiazdki tylko za wygrane zadanie kampanii
  const g = document.getElementById("gwiazdkiWyniku");
  g.style.display = stan.zadanie && wygrana ? "" : "none";
  g.innerHTML = "";
  for (let i = 1; i <= 3; i++) {
    const s = document.createElement("span");
    s.textContent = "★";
    s.className = i <= gwiazdki ? "zdobyta" : "";
    g.appendChild(s);
  }
  // Zebrane na tej planszy: monety i bonusy, które trafiły do zapasu
  pokazZdobycze(document.getElementById("zdobyteWyniku"), stan.zdobyte.monety, stan.zdobyte.bonusy, true);
  // Nagroda za pierwsze wykonanie zadania
  const wierszNagrody = document.getElementById("nagrodaWyniku");
  wierszNagrody.style.display = nagrody.length ? "" : "none";
  const monetyNagrody = nagrody.filter((n) => n.typ === "monety").reduce((a, n) => a + n.ile, 0);
  const bonusyNagrody = {};
  for (const n of nagrody) if (n.typ === "bonus") bonusyNagrody[n.id] = (bonusyNagrody[n.id] || 0) + n.ile;
  pokazZdobycze(document.getElementById("listaNagrody"), monetyNagrody, bonusyNagrody, false);

  document.getElementById("przyciskNastepny").style.display = !stan.zadanie && wygrana ? "" : "none";
  // Powtórka wykonanego zadania tylko raz dziennie (kampania.js)
  document.getElementById("przyciskJeszczeRaz").style.display = !stan.zadanie || moznaZagrac(stan.zadanie) ? "" : "none";
  ekranWyniku.style.display = "flex";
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
document.getElementById("przyciskJeszczeRaz").addEventListener("click", () => {
  schowajWynik();
  if (stan.zadanie) zacznijZadanie(stan, stan.zadanie, true);
  else zacznijPoziom(stan, stan.poziom);
});
document.getElementById("przyciskNastepny").addEventListener("click", () => {
  schowajWynik();
  zacznijPoziom(stan, stan.poziom + 1);
});
document.getElementById("przyciskWynikMenu").addEventListener("click", () => {
  schowajWynik();
  pokazMenu(stan);
});

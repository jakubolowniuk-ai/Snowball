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
  if (stan.zadanie) {
    if (wygrana) {
      gwiazdki = gwiazdkiZaWynik(stan);
      zaliczZadanie(stan.zadanie, gwiazdki);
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
  const lista = document.getElementById("zdobyteWyniku");
  lista.innerHTML = "";
  const m = document.createElement("span");
  m.textContent = `🪙 +${stan.zdobyte.monety}`;
  lista.appendChild(m);
  for (const [id, ile] of Object.entries(stan.zdobyte.bonusy)) {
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

  document.getElementById("przyciskNastepny").style.display = !stan.zadanie && wygrana ? "" : "none";
  ekranWyniku.style.display = "flex";
}

function schowajWynik() {
  wynikPokazany = false;
  ekranWyniku.style.display = "none";
}

// Zadanie: od nowa (nowe losowanie). Mapy testowe: ten sam poziom.
document.getElementById("przyciskJeszczeRaz").addEventListener("click", () => {
  schowajWynik();
  if (stan.zadanie) zacznijZadanie(stan, stan.zadanie);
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

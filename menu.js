// Menu główne (krok 1, nowa szata 13.12): na środku mapa poziomu kampanii z polami zadań
// (jak gra planszowa) i przyciskiem "Graj", po bokach opcje, strzałki zmieniają oglądany poziom.
// Tryb testowy (?test=1, zapis.js): Mapy testowe i Edytor (małe przyciski u góry).
// Okno Ustawień: wibracja, jakość grafiki, samouczek od nowa, kod zapisu.

// Skala sceny menu (844 x 390 jednostek, jak makieta) do ekranu telefonu: CSS --skala (style.css)
function dopasujMenu() {
  const skala = Math.min(window.innerWidth / 844, window.innerHeight / 390);
  document.documentElement.style.setProperty("--skala", skala.toFixed(4));
}
window.addEventListener("resize", dopasujMenu);
dopasujMenu();

// --- Mapa poziomu: pola zadań jak w grze planszowej, zawodnik stoi na polu następnego zadania ---
let poziomWidoku = null; // indeks oglądanego poziomu w KAMPANIA (strzałki); null = bieżący
let wybranePole = null; // id zadania wybranego na mapie (dymek nad polem, "Graj" startuje je)
let poziomZawodnika = null; // na którym poziomie zawodnik stał ostatnio (bez przejścia przy zmianie poziomu)

// Stan pola: "wykonane", "nastepne", "wkrotce" (zadanie bez mapy) albo "zamkniete"
function stanPola(id) {
  if (!zadanieGotowe(id)) return "wkrotce";
  if (zadanieWykonane(id)) return "wykonane";
  return id === nastepneZadanie() ? "nastepne" : "zamkniete";
}

// Pole, na którym stoi zawodnik: następne zadanie, a gdy poziom wykonany, ostatnie pole
function poleZawodnika(poziom) {
  return poziom.zadania.find((id) => !zadanieWykonane(id)) || poziom.zadania[poziom.zadania.length - 1];
}

// Położenie pola i (procent obrazka mapy); bez danych pola równo w poprzek mapy
function polozeniePola(poziom, i) {
  const p = poziom.mapa && poziom.mapa.pola[i];
  return p || [10 + (80 * i) / Math.max(1, poziom.zadania.length - 1), 60];
}

function odswiezMenu() {
  document.querySelector("#monetyMenu span").textContent = monety();
  for (const b of document.querySelectorAll("#menu .testowy")) b.style.display = ZAPIS.ustawienia.test ? "" : "none";
  const iBiezacy = KAMPANIA.indexOf(biezacyPoziom());
  if (poziomWidoku === null || poziomWidoku > iBiezacy) poziomWidoku = iBiezacy;
  const poziom = KAMPANIA[poziomWidoku];
  document.getElementById("nazwaPoziomu").textContent = poziom.nazwa;
  document.getElementById("poziomWstecz").disabled = poziomWidoku === 0;
  document.getElementById("poziomDalej").disabled = poziomWidoku >= iBiezacy;
  document.getElementById("tloMapy").style.backgroundImage = poziom.mapa ? `url(${poziom.mapa.grafika})` : "";
  const naPolu = poleZawodnika(poziom);
  if (!poziom.zadania.includes(wybranePole)) wybranePole = naPolu;

  const pola = document.getElementById("polaZadan");
  pola.querySelectorAll(".poleZadania, #dymekPola").forEach((el) => el.remove());
  poziom.zadania.forEach((id, i) => {
    const [x, y] = polozeniePola(poziom, i);
    const st = stanPola(id);
    const b = document.createElement("button");
    b.className = "poleZadania napis" + (st === "zamkniete" || st === "wkrotce" ? " zamkniete" : "") + (id === wybranePole ? " wybrane" : "") + (st === "wykonane" && powtorkaZuzyta(id) ? " jutro" : "");
    b.style.left = x + "%";
    b.style.top = y + "%";
    if (st === "wykonane" || st === "nastepne") b.innerHTML = `<span>${i + 1}</span>`;
    if (st === "wykonane") {
      const g = gwiazdkiZadania(id);
      const gw = document.createElement("div");
      gw.className = "gwiazdkiPola";
      for (let k = 1; k <= 3; k++) gw.insertAdjacentHTML("beforeend", `<img src="assets/menu/${k <= g ? "gwiazda" : "gwiazda_pusta"}.webp" alt="">`);
      b.appendChild(gw);
    }
    b.addEventListener("click", () => {
      wybranePole = id;
      odswiezMenu();
    });
    pola.appendChild(b);
    if (id === wybranePole) {
      const d = document.createElement("div");
      d.id = "dymekPola";
      d.className = "napis";
      const dopisek = { wkrotce: "wkrótce", zamkniete: "najpierw poprzednie zadania", wykonane: powtorkaZuzyta(id) ? "powtórka jutro" : "" }[st] || "";
      d.innerHTML = `${poziomWidoku + 1}.${i + 1} ${ZADANIA[id].nazwa}${dopisek ? `<br><small>${dopisek}</small>` : ""}`;
      d.style.left = x + "%";
      d.style.top = `calc(${y}% - ${id === naPolu ? 46 : 22}px)`;
      pola.appendChild(d);
    }
  });
  ustawZawodnika(poziom, naPolu);
  odswiezTrybyMenu();
  const graj = document.getElementById("przyciskGraj");
  const st = stanPola(wybranePole);
  graj.disabled = !moznaZagrac(wybranePole);
  graj.querySelector("span").textContent = !graj.disabled ? "Graj ▶" : st === "wkrotce" ? "Wkrótce" : st === "wykonane" ? "Jutro" : "Zablokowane";
}

// Zawodnik w wybranej skórce na polu; po wygranej przechodzi na następne pole (przejście CSS)
function ustawZawodnika(poziom, id) {
  let z = document.getElementById("zawodnikMapy");
  if (!z) {
    z = document.createElement("canvas");
    z.id = "zawodnikMapy";
  }
  if (z.dataset.kolor !== ZAPIS.skorki.wybrane.kurtka) rysujSkorke(z, ZAPIS.skorki.wybrane.kurtka); // skorkiEkran.js
  const [x, y] = polozeniePola(poziom, poziom.zadania.indexOf(id));
  if (poziomZawodnika !== poziom.id) z.style.transition = "none"; // inny poziom: bez przejścia
  z.style.left = x + "%";
  z.style.top = y + "%";
  document.getElementById("polaZadan").appendChild(z);
  z.getBoundingClientRect(); // przeglądarka ustawia położenie od razu
  z.style.transition = "";
  poziomZawodnika = poziom.id;
}

document.getElementById("poziomWstecz").addEventListener("click", () => {
  poziomWidoku = Math.max(0, poziomWidoku - 1);
  wybranePole = null;
  odswiezMenu();
});
document.getElementById("poziomDalej").addEventListener("click", () => {
  poziomWidoku++;
  wybranePole = null;
  odswiezMenu();
});

// --- Przetrwanie i Szybka misja (krok 6) ---
const przyciskPrzetrwanie = document.getElementById("przyciskPrzetrwanie");
const przyciskSzybka = document.getElementById("przyciskSzybka");

function odswiezTrybyMenu() {
  const czekaj = czekanieNaPrzetrwanie();
  przyciskPrzetrwanie.disabled = czekaj > 0;
  przyciskPrzetrwanie.querySelector(".dopisek").textContent = czekaj > 0 ? `za ${Math.ceil(czekaj / 60000)} min` : ZAPIS.przetrwanie.najlepszy ? `rekord ${czasMinuty(ZAPIS.przetrwanie.najlepszy)}` : "";
  const szybka = szybkaMisjaDostepna();
  przyciskSzybka.disabled = !szybka;
  przyciskSzybka.querySelector(".dopisek").textContent = szybka ? "" : zadaniaSzybkiejMisji().length ? "jutro" : "najpierw zadanie";
}

function zacznijPrzetrwanie(stan) {
  if (czekanieNaPrzetrwanie() > 0) return;
  // Odliczanie rusza dopiero po "Start" w wyborze bonusów ("Wróć" niczego nie zużywa)
  zacznijMape(stan, 1, null, { przetrwanie: trudnoscPrzetrwania(), naStart: zapiszStartPrzetrwania });
}

przyciskPrzetrwanie.addEventListener("click", () => zacznijPrzetrwanie(stan));
przyciskSzybka.addEventListener("click", () => {
  if (!szybkaMisjaDostepna()) return;
  const id = wylosujSzybkaMisje();
  zacznijMape(stan, 1, id, {
    szybkaMisja: true,
    naStart: () => {
      zuzyjSzybkaMisje();
      zacznijZadanieWToku(id);
    },
  });
});
// Czekanie na Przetrwanie odlicza się także, gdy menu jest otwarte
setInterval(() => stan.wMenu && odswiezTrybyMenu(), 30000);

// Start zadania kampanii: najpierw karta z napisem fabuły i "Start" (przy "Jeszcze raz" bez karty).
const kartaFabuly = document.getElementById("kartaFabuly");
let zadanieNaKarcie = null;

function zacznijZadanie(stan, id, bezFabuly = false) {
  if (!moznaZagrac(id)) return;
  // Dialog z twarzami postaci (dialog.js) zamiast samego napisu, gdy zadanie go ma
  if (!bezFabuly && ZADANIA[id].dialogPrzed) {
    pokazDialog(ZADANIA[id].dialogPrzed, {
      tytul: ZADANIA[id].nazwa,
      koniec: "Start ▶",
      naKoniec: () => zacznijZadanie(stan, id, true),
      naWroc: () => {},
    });
    return;
  }
  if (!bezFabuly && ZADANIA[id].fabula) {
    zadanieNaKarcie = id;
    document.getElementById("tytulFabuly").textContent = ZADANIA[id].nazwa;
    document.getElementById("tekstFabuly").textContent = ZADANIA[id].fabula;
    kartaFabuly.style.display = "flex";
    return;
  }
  zacznijMape(stan, 1, id, {
    naStart: () => {
      zuzyjPowtorke(id); // powtórka wykonanego zadania: raz dziennie (kampania.js)
      zacznijZadanieWToku(id);
    },
  });
}

document.getElementById("przyciskStartFabuly").addEventListener("click", () => {
  kartaFabuly.style.display = "none";
  zacznijZadanie(stan, zadanieNaKarcie, true);
});
document.getElementById("przyciskWrocFabuly").addEventListener("click", () => (kartaFabuly.style.display = "none"));

// Zadanie w toku przy poprzednim zamknięciu aplikacji liczy się jako przegrane (kampania.js)
rozliczZadanieWToku();

document.getElementById("przyciskGraj").addEventListener("click", () => {
  if (wybranePole && moznaZagrac(wybranePole)) zacznijZadanie(stan, wybranePole);
});

// --- Ustawienia ---
const okienkoUstawien = document.getElementById("okienkoUstawien");
const NAZWY_JAKOSCI = { niska: "Niska", srednia: "Średnia", wysoka: "Wysoka" };

function pokazUstawienia() {
  odswiezUstawienia();
  document.getElementById("poleKodu").value = "";
  document.getElementById("komunikatKodu").textContent = "";
  okienkoUstawien.style.display = "flex";
}

function odswiezUstawienia() {
  const u = ZAPIS.ustawienia;
  document.getElementById("przyciskWibracja").className = "przelacznik" + (u.wibracja ? " wlaczony" : "");
  document.getElementById("przyciskWibracja").title = u.wibracja ? "Włączona" : "Wyłączona";
  document.getElementById("przyciskPlatki").className = "przelacznik" + (u.platki !== false ? " wlaczony" : "");
  document.getElementById("przyciskPlatki").title = u.platki !== false ? "Włączone" : "Wyłączone";
  document.getElementById("przyciskSamouczek").textContent = ZAPIS.kampania.samouczek === false ? "Pokaże się" : "Pokaż od nowa";
  const jakosci = document.getElementById("wyborJakosci");
  jakosci.innerHTML = "";
  for (const [id, nazwa] of Object.entries(NAZWY_JAKOSCI)) {
    const b = document.createElement("button");
    b.textContent = nazwa;
    b.className = "zakladka" + (u.jakosc === id ? " wybrane" : "");
    b.addEventListener("click", () => {
      u.jakosc = id;
      zapiszZapis();
      dopasujDoEkranu(); // nowa gęstość płótna (ekran.js)
      aktualizujWidok();
      odswiezUstawienia();
    });
    jakosci.appendChild(b);
  }
}

document.getElementById("przyciskUstawienia").addEventListener("click", pokazUstawienia);
document.getElementById("zamknijUstawienia").addEventListener("click", () => (okienkoUstawien.style.display = "none"));
// Samouczek od nowa: pokaże się przy następnym starcie pierwszego zadania (samouczek.js)
document.getElementById("przyciskSamouczek").addEventListener("click", () => {
  ZAPIS.kampania.samouczek = false;
  zapiszZapis();
  odswiezUstawienia();
});
document.getElementById("przyciskWibracja").addEventListener("click", () => {
  ZAPIS.ustawienia.wibracja = !ZAPIS.ustawienia.wibracja;
  zapiszZapis();
  odswiezUstawienia();
});

// Płatki śniegu na ekranie (platki.js)
document.getElementById("przyciskPlatki").addEventListener("click", () => {
  ZAPIS.ustawienia.platki = ZAPIS.ustawienia.platki === false;
  zapiszZapis();
  odswiezUstawienia();
});

// Kod zapisu: "Pokaż mój kod" wpisuje kod do pola i próbuje go skopiować; "Wczytaj kod" bierze kod z pola
document.getElementById("przyciskPokazKod").addEventListener("click", async () => {
  const pole = document.getElementById("poleKodu");
  const komunikat = document.getElementById("komunikatKodu");
  pole.value = kodZapisu();
  pole.select();
  try {
    await navigator.clipboard.writeText(pole.value);
    komunikat.textContent = "Kod skopiowany. Wklej go w drugiej aplikacji albo na drugim telefonie.";
  } catch (e) {
    komunikat.textContent = "Zaznacz kod w polu i skopiuj go ręcznie.";
  }
});

document.getElementById("przyciskWczytajKod").addEventListener("click", () => {
  const kod = document.getElementById("poleKodu").value;
  const komunikat = document.getElementById("komunikatKodu");
  if (!kod.trim()) {
    komunikat.textContent = "Najpierw wklej kod do pola.";
    return;
  }
  if (!window.confirm("Wczytać kod? Obecne monety, zapas i postęp w tym telefonie zostaną zastąpione.")) return;
  if (!wczytajKodZapisu(kod)) {
    komunikat.textContent = "To nie jest poprawny kod zapisu.";
    return;
  }
  location.reload(); // wszystko od nowa z nowym zapisem (joystick, menu, jakość)
});

// --- Statystyki zadań (tryb testowy, okienko Map testowych): wygrane, przegrane i ich czasy ---
const okienkoStatystyk = document.getElementById("okienkoStatystyk");

function pokazStatystyki() {
  const tabela = document.getElementById("tabelaStatystyk");
  tabela.innerHTML = "<tr><th>Zadanie</th><th>Wygrane</th><th>Przegrane</th><th>Czasy przegranych (s)</th></tr>";
  for (const poziom of KAMPANIA) {
    for (const id of poziom.zadania) {
      const s = ZAPIS.statystyki[id];
      if (!s) continue;
      const w = document.createElement("tr");
      const czasy = s.czasyPrzegranych.map((c) => (c === null ? "zamknięta" : c)).join(", ");
      for (const tekst of [ZADANIA[id].nazwa, s.wygrane, s.przegrane, czasy || "-"]) {
        const k = document.createElement("td");
        k.textContent = tekst;
        w.appendChild(k);
      }
      tabela.appendChild(w);
    }
  }
  if (tabela.rows.length === 1) tabela.insertAdjacentHTML("beforeend", "<tr><td colspan='4'>Brak rozegranych zadań</td></tr>");
  okienkoStatystyk.style.display = "flex";
}

document.getElementById("przyciskStatystyki").addEventListener("click", pokazStatystyki);
document.getElementById("zamknijStatystyki").addEventListener("click", () => (okienkoStatystyk.style.display = "none"));

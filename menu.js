// Menu główne (krok 1): na środku bieżący poziom kampanii z listą zadań i przyciskiem "Graj",
// po bokach Ustawienia i opcje na później. Tryb testowy (?test=1, zapis.js): Mapy testowe i Edytor
// (na dole bocznych kolumn).
// Okno Ustawień: wibracja, jakość grafiki, samouczek od nowa, kod zapisu.

// Lista zadań i przycisk "Graj" według postępu (kampania.js)
function odswiezMenu() {
  document.getElementById("monetyMenu").textContent = `🪙 ${monety()}`;
  for (const b of document.querySelectorAll("#menu .testowy")) b.style.display = ZAPIS.ustawienia.test ? "" : "none";
  const poziom = biezacyPoziom();
  document.getElementById("nazwaPoziomu").textContent = poziom.nazwa;
  const lista = document.getElementById("listaZadan");
  lista.innerHTML = "";
  const nastepne = nastepneZadanie();
  for (const id of poziom.zadania) {
    const b = document.createElement("button");
    const wykonane = zadanieWykonane(id);
    b.className = wykonane ? "wykonane" : id === nastepne ? "nastepne" : "";
    const znak = wykonane ? "✓" : id === nastepne ? "▶" : "•";
    const gwiazdki = wykonane ? " " + "★".repeat(gwiazdkiZadania(id)) + "☆".repeat(3 - gwiazdkiZadania(id)) : "";
    const dopisek = !zadanieGotowe(id) ? " (wkrótce)" : wykonane && powtorkaZuzyta(id) ? " (jutro)" : "";
    b.textContent = `${znak} ${ZADANIA[id].nazwa}${gwiazdki}${dopisek}`;
    b.disabled = !moznaZagrac(id);
    b.addEventListener("click", () => zacznijZadanie(stan, id));
    lista.appendChild(b);
  }
  odswiezTrybyMenu();
  const graj = document.getElementById("przyciskGraj");
  graj.disabled = !nastepne || !zadanieGotowe(nastepne);
  graj.textContent = graj.disabled ? "Kolejne zadania wkrótce" : "Graj ▶";
}

// --- Przetrwanie i Szybka misja (krok 6) ---
const przyciskPrzetrwanie = document.getElementById("przyciskPrzetrwanie");
const przyciskSzybka = document.getElementById("przyciskSzybka");

function odswiezTrybyMenu() {
  const czekaj = czekanieNaPrzetrwanie();
  const rekord = ZAPIS.przetrwanie.najlepszy ? ` · rekord ${czasMinuty(ZAPIS.przetrwanie.najlepszy)}` : "";
  przyciskPrzetrwanie.disabled = czekaj > 0;
  przyciskPrzetrwanie.textContent = czekaj > 0 ? `⏱️ Przetrwanie (za ${Math.ceil(czekaj / 60000)} min)` : `⏱️ Przetrwanie${rekord}`;
  const szybka = szybkaMisjaDostepna();
  przyciskSzybka.disabled = !szybka;
  przyciskSzybka.textContent = szybka ? "⚡ Szybka misja" : zadaniaSzybkiejMisji().length ? "⚡ Szybka misja (jutro)" : "⚡ Szybka misja (najpierw zadanie)";
}

function zacznijPrzetrwanie(stan) {
  if (czekanieNaPrzetrwanie() > 0) return;
  // Odliczanie rusza dopiero po "Start" w wyborze bonusów ("Wróć" niczego nie zużywa)
  zacznijMape(stan, 1, null, { przetrwanie: typyPrzetrwania(), naStart: zapiszStartPrzetrwania });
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
  const id = nastepneZadanie();
  if (id) zacznijZadanie(stan, id);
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
  document.getElementById("przyciskWibracja").textContent = u.wibracja ? "Włączona" : "Wyłączona";
  document.getElementById("przyciskSamouczek").textContent = ZAPIS.kampania.samouczek === false ? "Pokaże się" : "Pokaż od nowa";
  const jakosci = document.getElementById("wyborJakosci");
  jakosci.innerHTML = "";
  for (const [id, nazwa] of Object.entries(NAZWY_JAKOSCI)) {
    const b = document.createElement("button");
    b.textContent = nazwa;
    b.className = u.jakosc === id ? "wybrane" : "";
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

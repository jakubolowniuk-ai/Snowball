// Menu główne (krok 1): na środku bieżący poziom kampanii z listą zadań i przyciskiem "Graj",
// po bokach Ustawienia i opcje na później. Tryb testowy (?test=1, zapis.js): Mapy testowe i Edytor
// (na dole bocznych kolumn).
// Okno Ustawień: wibracja, jakość grafiki, kod zapisu.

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
    b.textContent = `${znak} ${ZADANIA[id].nazwa}${zadanieGotowe(id) ? "" : " (wkrótce)"}`;
    b.disabled = !moznaZagrac(id);
    b.addEventListener("click", () => zacznijZadanie(stan, id));
    lista.appendChild(b);
  }
  const graj = document.getElementById("przyciskGraj");
  graj.disabled = !nastepne || !zadanieGotowe(nastepne);
  graj.textContent = graj.disabled ? "Kolejne zadania wkrótce" : "Graj ▶";
}

// Start zadania kampanii: tryb wynika z mapy zadania
function zacznijZadanie(stan, id) {
  if (!moznaZagrac(id)) return;
  zacznijTryb(stan, MAPY[ZADANIA[id].mapa].tryb, 1, id);
}

// Koniec planszy zadania (po napisie "Wygrana!"/"Przegrana"): wygrana = zadanie wykonane i powrót
// do menu, przegrana = to samo zadanie od nowa. W części 2 kroku 1 zastąpi to ekran wyniku.
function koniecZadania(stan) {
  if (stan.koniec.wynik === "wygrana") {
    zaliczZadanie(stan.zadanie);
    pokazMenu(stan);
  } else {
    zacznijPoziom(stan, stan.poziom);
  }
}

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

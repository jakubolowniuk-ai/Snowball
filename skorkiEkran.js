// Ekran skórek w menu (krok 7e, nowa szata 13.12): po lewej duży podgląd (przymierzanie), po prawej
// siatka 16 kolorów kurtki. Dotknięcie koloru go przymierza; przycisk pod podglądem kupuje
// zablokowany kolor albo zakłada odblokowany. Logika i zapis: skorki.js.

const okienkoSkorek = document.getElementById("okienkoSkorek");
let przymierzana = null; // kolor w podglądzie

function pokazSkorki() {
  document.getElementById("komunikatSkorek").textContent = "";
  przymierzana = ZAPIS.skorki.wybrane.kurtka;
  odswiezSkorki();
  okienkoSkorek.style.display = "block";
}

// Klatka "stanie" z przodu z atlasu koloru na płótnie c (podgląd skórki, zawodnik na mapie menu)
function rysujSkorke(c, kolor) {
  const k = ZAWODNIK.klatki.przod.stanie;
  c.width = k.aw;
  c.height = k.ah;
  c.dataset.kolor = kolor;
  const img = new Image();
  img.onload = () => {
    if (c.dataset.kolor !== kolor) return; // w międzyczasie inny kolor
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, k.aw, k.ah);
    ctx.drawImage(img, k.ax, k.ay, k.aw, k.ah, 0, 0, k.aw, k.ah);
  };
  img.src = ZAWODNIK.atlas(kolor);
}

function odswiezSkorki() {
  const element = "kurtka"; // dziś tylko kurtka (dane/skorki.js)
  okienkoSkorek.querySelector(".ileMonet").textContent = monety();
  const odblokowanych = KOLORY_SKOREK.filter(({ id }) => skorkaOdblokowana(element, id)).length;
  document.getElementById("ileSkorek").textContent = `${odblokowanych} / ${KOLORY_SKOREK.length} odblokowane`;
  // Podgląd przymierzanego koloru i przycisk: Kup / Załóż / Założona
  const duza = document.getElementById("duzaSkorka");
  if (duza.dataset.kolor !== przymierzana) rysujSkorke(duza, przymierzana);
  document.getElementById("nazwaSkorki").textContent = nazwaKoloru(przymierzana);
  const przycisk = document.getElementById("przyciskKupSkorke");
  const odblokowana = skorkaOdblokowana(element, przymierzana);
  const zalozona = ZAPIS.skorki.wybrane[element] === przymierzana;
  const wSprzedazy = skorkaWSprzedazy(przymierzana); // skorki.js: po przejściu poziomu kampanii
  przycisk.disabled = zalozona || (!odblokowana && !wSprzedazy);
  przycisk.querySelector("span").innerHTML = zalozona
    ? "Założona ✔"
    : odblokowana
      ? "Załóż"
      : wSprzedazy
        ? `Kup <img src="assets/menu/moneta.webp" alt="">${CONFIG.skorki.cena}`
        : `Przejdź poziom ${poziomSkorki(przymierzana)}`;
  // Siatka kolorów
  const lista = document.getElementById("listaSkorek");
  lista.innerHTML = "";
  for (const { id, nazwa } of KOLORY_SKOREK) {
    const otwarta = skorkaOdblokowana(element, id);
    const wSprzedazy = otwarta || skorkaWSprzedazy(id);
    const b = document.createElement("button");
    b.className = "skorka" + (id === przymierzana ? " wybrane" : "") + (otwarta ? "" : " zablokowana") + (wSprzedazy ? "" : " niedostepna");
    b.title = nazwa;
    const c = document.createElement("canvas");
    rysujSkorke(c, id);
    b.appendChild(c);
    if (!otwarta) b.insertAdjacentHTML("beforeend", '<img class="klodkaSkorki" src="assets/menu/klodka.webp" alt="">');
    if (!wSprzedazy) b.insertAdjacentHTML("beforeend", `<span class="poziomSkorki">Poz. ${poziomSkorki(id)}</span>`);
    else if (ZAPIS.skorki.wybrane[element] === id) b.insertAdjacentHTML("beforeend", '<span class="zalozona">✔</span>');
    b.addEventListener("click", () => {
      przymierzana = id;
      document.getElementById("komunikatSkorek").textContent = otwarta
        ? ""
        : wSprzedazy
          ? "Dotknij przycisku pod postacią, żeby kupić ten kolor."
          : `Ten kolor można kupić po przejściu poziomu ${poziomSkorki(id)}.`;
      odswiezSkorki();
    });
    lista.appendChild(b);
  }
}

document.getElementById("przyciskKupSkorke").addEventListener("click", () => {
  const element = "kurtka";
  const komunikat = document.getElementById("komunikatSkorek");
  if (skorkaOdblokowana(element, przymierzana)) wybierzSkorke(element, przymierzana);
  else if (kupSkorke(element, przymierzana)) {
    wybierzSkorke(element, przymierzana);
    komunikat.textContent = `Odblokowano: ${nazwaKoloru(przymierzana)}`;
  } else if (skorkaWSprzedazy(przymierzana)) komunikat.textContent = `Za mało monet (potrzeba ${CONFIG.skorki.cena})`;
  odswiezSkorki();
});
document.getElementById("przyciskSkorki").addEventListener("click", pokazSkorki);
document.getElementById("zamknijSkorki").addEventListener("click", () => {
  okienkoSkorek.style.display = "none";
  odswiezMenu(); // licznik monet i kolor zawodnika na mapie
  if (okienkoSklepu.style.display === "block") odswiezSklep(); // otwarte ze sklepu
});

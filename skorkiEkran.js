// Ekran skórek w menu (krok 7e): 16 kolorów kurtki z podglądem postaci. Odblokowane można wybrać,
// zablokowane są wygaszone z ceną; dotknięcie zablokowanego kupuje go (gdy starcza monet).

const okienkoSkorek = document.getElementById("okienkoSkorek");

function pokazSkorki() {
  document.getElementById("komunikatSkorek").textContent = "";
  odswiezSkorki();
  okienkoSkorek.style.display = "flex";
}

// Podgląd: klatka "stanie" z przodu z atlasu koloru, na małym płótnie
function podgladSkorki(kolor) {
  const k = ZAWODNIK.klatki.przod.stanie;
  const c = document.createElement("canvas");
  c.width = k.aw;
  c.height = k.ah;
  c.className = "podgladSkorki";
  const img = new Image();
  img.onload = () => c.getContext("2d").drawImage(img, k.ax, k.ay, k.aw, k.ah, 0, 0, k.aw, k.ah);
  img.src = ZAWODNIK.atlas(kolor);
  return c;
}

function odswiezSkorki() {
  const element = "kurtka"; // dziś tylko kurtka (dane/skorki.js)
  document.getElementById("monetySkorek").textContent = `🪙 ${monety()}`;
  const lista = document.getElementById("listaSkorek");
  lista.innerHTML = "";
  for (const { id, nazwa } of KOLORY_SKOREK) {
    const odblokowana = skorkaOdblokowana(element, id);
    const wybrana = ZAPIS.skorki.wybrane[element] === id;
    const b = document.createElement("button");
    b.className = "skorka" + (wybrana ? " wybrane" : "") + (odblokowana ? "" : " zablokowana");
    const podpis = document.createElement("small");
    podpis.textContent = wybrana ? "✓ założona" : odblokowana ? "załóż" : `🪙 ${CONFIG.skorki.cena}`;
    const n = document.createElement("b");
    n.textContent = nazwa;
    b.append(podgladSkorki(id), n, podpis);
    b.addEventListener("click", () => {
      const komunikat = document.getElementById("komunikatSkorek");
      if (odblokowana) wybierzSkorke(element, id);
      else if (kupSkorke(element, id)) {
        wybierzSkorke(element, id);
        komunikat.textContent = `Odblokowano: ${nazwa}`;
      } else komunikat.textContent = `Za mało monet (potrzeba ${CONFIG.skorki.cena})`;
      odswiezSkorki();
    });
    lista.appendChild(b);
  }
}

document.getElementById("przyciskSkorki").addEventListener("click", pokazSkorki);
document.getElementById("zamknijSkorki").addEventListener("click", () => {
  okienkoSkorek.style.display = "none";
  odswiezMenu(); // licznik monet w menu
  if (okienkoSklepu.style.display === "flex") odswiezSklep(); // otwarte ze sklepu
});

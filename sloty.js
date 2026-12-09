// Sloty bonusów (krok 7a, brief 4.12): przed planszą gracz wybiera najwyżej CONFIG.lupy.sloty rodzajów
// bonusów z zapasu. Na pasku w grze są tylko wybrane rodzaje i te zebrane na tej planszy (stan.sloty).
// Sztuk jest tyle, ile w zapasie; zużyta sztuka znika z zapasu, a niewykorzystane po prostu w nim
// zostają (także po przegranej). Ostatni wybór pamiętamy w zapisie (ZAPIS.sloty).

const okienkoSlotow = document.getElementById("okienkoSlotow");
let wybraneSloty = [];
let poWyborzeSlotow = null;

// Rodzaje bonusów, które gracz ma teraz w zapasie (kolejność jak w config.js)
function rodzajeWZapasie() {
  const z = zapas();
  return CONFIG.bonusy.typy.filter((t) => z[t.id] > 0).map((t) => t.id);
}

// Przed planszą: gdy rodzajów w zapasie jest więcej niż slotów, okienko wyboru, potem dalej(sloty);
// inaczej od razu dalej(wszystkie rodzaje z zapasu)
function wybierzSloty(dalej) {
  const rodzaje = rodzajeWZapasie();
  const ile = CONFIG.lupy.sloty;
  if (rodzaje.length <= ile) return dalej(rodzaje);
  // Na start ostatni wybór (z tego, co jeszcze jest w zapasie), dopełniony od początku listy
  wybraneSloty = (ZAPIS.sloty || []).filter((id) => rodzaje.includes(id)).slice(0, ile);
  for (const id of rodzaje) if (wybraneSloty.length < ile && !wybraneSloty.includes(id)) wybraneSloty.push(id);
  poWyborzeSlotow = dalej;
  odswiezWyborSlotow();
  okienkoSlotow.style.display = "flex";
}

function odswiezWyborSlotow() {
  const ile = CONFIG.lupy.sloty;
  document.getElementById("opisSlotow").textContent = `Wybierz najwyżej ${ile} rodzaje (${wybraneSloty.length}/${ile}). Zebrane na planszy też trafią na pasek.`;
  const lista = document.getElementById("listaSlotow");
  lista.innerHTML = "";
  const z = zapas();
  for (const id of rodzajeWZapasie()) {
    const t = CONFIG.bonusy.typy.find((b) => b.id === id);
    const b = document.createElement("button");
    b.className = wybraneSloty.includes(id) ? "wybrane" : "";
    if (t.grafika) {
      const img = document.createElement("img");
      img.src = t.grafika;
      img.alt = "";
      b.appendChild(img);
    }
    b.append(`${t.nazwa} ×${z[id]}`);
    b.addEventListener("click", () => {
      if (wybraneSloty.includes(id)) wybraneSloty = wybraneSloty.filter((x) => x !== id);
      else if (wybraneSloty.length < ile) wybraneSloty.push(id);
      odswiezWyborSlotow();
    });
    lista.appendChild(b);
  }
}

// "Wróć": bez startu planszy, do menu (z ekranu wyniku też do menu)
document.getElementById("przyciskWrocSlotow").addEventListener("click", () => {
  okienkoSlotow.style.display = "none";
  poWyborzeSlotow = null;
  schowajWynik(); // wynik.js: po "Jeszcze raz" poprzednia plansza już nie wraca na ekran wyniku
  if (!stan.wMenu) pokazMenu(stan);
});

document.getElementById("przyciskStartSlotow").addEventListener("click", () => {
  okienkoSlotow.style.display = "none";
  ZAPIS.sloty = wybraneSloty.slice();
  zapiszZapis();
  const dalej = poWyborzeSlotow;
  poWyborzeSlotow = null;
  if (dalej) dalej(wybraneSloty.slice());
});

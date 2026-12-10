// Ekran sklepu w menu (krok 7d): skrzynie, bonusy i przedmioty za monety. Logika: sklep.js.

const okienkoSklepu = document.getElementById("okienkoSklepu");

function pokazSklep() {
  document.getElementById("przyciskMonetyTest").style.display = ZAPIS.ustawienia.test ? "" : "none";
  document.getElementById("komunikatSklepu").textContent = "";
  odswiezSklep();
  okienkoSklepu.style.display = "flex";
}

// Nagrody (ze skrzyni) jako tekst: "🪙 +40, Bombka, 🧣 Długi szalik"
function opisNagrod(nagrody) {
  return nagrody
    .map((n) => {
      if (n.typ === "monety") return `🪙 +${n.ile}`;
      if (n.typ === "przedmiot") return `${PRZEDMIOTY[n.id].ikona} ${PRZEDMIOTY[n.id].nazwa}`;
      return CONFIG.bonusy.typy.find((t) => t.id === n.id).nazwa;
    })
    .join(", ");
}

// Przycisk towaru: ikona (emoji albo grafika), nazwa, opis pod spodem, cena
function towar(lista, { ikona, grafika, nazwa, opis, cena, mozna, akcja }) {
  const b = document.createElement("button");
  b.className = "towar";
  b.disabled = !mozna;
  const ik = document.createElement("span");
  ik.className = "ikonaTowaru";
  if (grafika) {
    const img = document.createElement("img");
    img.src = grafika;
    img.alt = "";
    ik.appendChild(img);
  } else ik.textContent = ikona;
  const n = document.createElement("b");
  n.textContent = nazwa;
  const o = document.createElement("small");
  o.textContent = opis;
  const c = document.createElement("span");
  c.className = "cenaTowaru";
  c.textContent = cena;
  b.append(ik, n, o, c);
  b.addEventListener("click", () => {
    akcja();
    odswiezSklep();
  });
  lista.appendChild(b);
}

function odswiezSklep() {
  const komunikat = document.getElementById("komunikatSklepu");
  document.getElementById("monetySklepu").textContent = `🪙 ${monety()}`;
  document.getElementById("cenaSkorkiSklep").textContent = CONFIG.skorki.cena;
  // Skrzynie: cena, liczba nagród i szanse
  const skrzynie = document.getElementById("towarySkrzynie");
  skrzynie.innerHTML = "";
  for (const [id, sk] of Object.entries(S().skrzynie)) {
    towar(skrzynie, {
      ikona: sk.ikona,
      grafika: sk.grafika,
      nazwa: sk.nazwa,
      opis: `${sk.losowania} ${sk.losowania === 1 ? "nagroda" : "nagrody"}: ${opisSzans(sk)}`,
      cena: `🪙 ${sk.cena}`,
      mozna: monety() >= sk.cena,
      akcja: () => {
        const nagrody = kupSkrzynie(id);
        if (nagrody) komunikat.textContent = `${sk.nazwa}: ${opisNagrod(nagrody)}`;
      },
    });
  }
  // Bonusy do zapasu: ile jest / limit (kieszenie z kurtką podnoszą limit)
  const bonusy = document.getElementById("towaryBonusy");
  bonusy.innerHTML = "";
  for (const id of bonusyDoZapasu()) {
    const t = CONFIG.bonusy.typy.find((b) => b.id === id);
    const ma = zapas()[id] || 0;
    const pelny = ma >= limitZapasu(id);
    towar(bonusy, {
      ikona: "⭐",
      grafika: t.grafika,
      nazwa: t.nazwa,
      opis: `masz ${ma}/${limitZapasu(id)}`,
      cena: pelny ? "pełny" : `🪙 ${S().cenaBonusu}`,
      mozna: !pelny && monety() >= S().cenaBonusu,
      akcja: () => kupBonus(id) && (komunikat.textContent = `Kupiono: ${t.nazwa}`),
    });
  }
  // Przedmioty ekwipunku (posiadanych nie da się kupić drugi raz)
  const przedmioty = document.getElementById("towaryPrzedmioty");
  przedmioty.innerHTML = "";
  for (const [id, p] of Object.entries(PRZEDMIOTY)) {
    const ma = ZAPIS.ekwipunek.posiadane.includes(id);
    towar(przedmioty, {
      ikona: p.ikona,
      grafika: p.grafika,
      nazwa: p.nazwa,
      opis: Object.entries(p.efekty).map(([n, ile]) => tekstStatystyki(n, ile)).join(", "), // ekwipunekEkran.js
      cena: ma ? "✓ masz" : `🪙 ${S().cenaPrzedmiotu}`,
      mozna: !ma && monety() >= S().cenaPrzedmiotu,
      akcja: () => kupPrzedmiot(id) && (komunikat.textContent = `Kupiono: ${p.nazwa} (załóż w Ekwipunku)`),
    });
  }
}

document.getElementById("przyciskSklep").addEventListener("click", pokazSklep);
// Skórki: osobny ekran wyboru i odblokowania kolorów (skorkiEkran.js), nad sklepem
document.getElementById("przyciskSkorkiSklep").addEventListener("click", () => pokazSkorki());
document.getElementById("zamknijSklep").addEventListener("click", () => {
  okienkoSklepu.style.display = "none";
  odswiezMenu(); // licznik monet w menu
});
// Tryb testowy: monety do sprawdzania sklepu
document.getElementById("przyciskMonetyTest").addEventListener("click", () => {
  dodajMonety(100);
  odswiezSklep();
});

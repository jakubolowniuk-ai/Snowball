// Ekran sklepu w menu (krok 7d, nowa szata 13.12): rozwijane kategorie (Skrzynie, Bonusy, Przedmioty,
// Skórki), otwarta jest jedna naraz. Towar to karta z obrazkiem, nazwą, opisem i ceną na złotym
// przycisku. Logika: sklep.js.

const okienkoSklepu = document.getElementById("okienkoSklepu");
let otwartaKategoria = "skrzynie";

const KATEGORIE_SKLEPU = [
  { id: "skrzynie", nazwa: "Skrzynie", grafika: "assets/sklep/ik_skrzynie.webp" },
  { id: "bonusy", nazwa: "Bonusy", grafika: "assets/sklep/ik_bonusy.webp" },
  { id: "przedmioty", nazwa: "Przedmioty", grafika: "assets/menu/ik_plecak.webp" },
  { id: "skorki", nazwa: "Skórki", grafika: "assets/menu/ik_kurtka.webp" },
];

function pokazSklep() {
  document.getElementById("przyciskMonetyTest").style.display = ZAPIS.ustawienia.test ? "" : "none";
  document.getElementById("komunikatSklepu").textContent = "";
  odswiezSklep();
  okienkoSklepu.style.display = "block";
}

// Nagrody (ze skrzyni) jako tekst: "🪙 +40, Bombka, 🧣 Długi szalik"
function opisNagrod(nagrody) {
  return nagrody
    .map((n) => {
      if (n.typ === "monety") return `🪙 +${n.ile}`;
      if (n.typ === "przedmiot") return PRZEDMIOTY[n.id].nazwa;
      return CONFIG.bonusy.typy.find((t) => t.id === n.id).nazwa;
    })
    .join(", ");
}

// Karta towaru: obrazek (grafika albo emoji), nazwa, opis, cena na przycisku (liczba = monety)
function towar(lista, { ikona, grafika, nazwa, opis, cena, mozna, akcja }) {
  const k = document.createElement("div");
  k.className = "towar";
  const obraz = document.createElement("div");
  obraz.className = "obrazTowaru";
  if (grafika) obraz.innerHTML = `<img src="${grafika}" alt="">`;
  else obraz.textContent = ikona;
  const n = document.createElement("div");
  n.className = "nazwaTowaru napis";
  n.textContent = nazwa;
  const o = document.createElement("div");
  o.className = "opisTowaru";
  o.textContent = opis;
  const b = document.createElement("button");
  b.className = "szeroki napis";
  b.disabled = !mozna;
  b.innerHTML = typeof cena === "number" ? `<span><img src="assets/menu/moneta.webp" alt="">${cena}</span>` : `<span>${cena}</span>`;
  b.addEventListener("click", () => {
    akcja();
    odswiezSklep();
  });
  k.append(obraz, n, o, b);
  lista.appendChild(k);
}

// Towary kategorii id w liście; zwraca liczbę towarów (do nagłówka)
function towaryKategorii(id, lista) {
  const komunikat = document.getElementById("komunikatSklepu");
  if (id === "skrzynie") {
    for (const [sid, sk] of Object.entries(S().skrzynie)) {
      towar(lista, {
        ikona: sk.ikona,
        grafika: sk.grafika,
        nazwa: sk.nazwa,
        opis: `${sk.losowania} ${sk.losowania === 1 ? "nagroda" : "nagrody"}: ${opisSzans(sk)}`,
        cena: sk.cena,
        mozna: monety() >= sk.cena,
        akcja: () => {
          const nagrody = kupSkrzynie(sid);
          if (nagrody) komunikat.textContent = `${sk.nazwa}: ${opisNagrod(nagrody)}`;
        },
      });
    }
  } else if (id === "bonusy") {
    // Bonusy do zapasu: ile jest / limit (kieszenie z kurtką podnoszą limit)
    for (const bid of bonusyDoZapasu()) {
      const t = CONFIG.bonusy.typy.find((b) => b.id === bid);
      const ma = zapas()[bid] || 0;
      const pelny = ma >= limitZapasu(bid);
      towar(lista, {
        ikona: "⭐",
        grafika: t.grafika,
        nazwa: t.nazwa,
        opis: `masz ${ma}/${limitZapasu(bid)}`,
        cena: pelny ? "pełny" : S().cenaBonusu,
        mozna: !pelny && monety() >= S().cenaBonusu,
        akcja: () => kupBonus(bid) && (komunikat.textContent = `Kupiono: ${t.nazwa}`),
      });
    }
  } else if (id === "przedmioty") {
    // Przedmioty ekwipunku z odblokowanych poziomów (posiadanych nie da się kupić drugi raz)
    for (const pid of przedmiotyOdblokowane()) {
      const p = PRZEDMIOTY[pid];
      const ma = ZAPIS.ekwipunek.posiadane.includes(pid);
      towar(lista, {
        ikona: p.ikona,
        grafika: p.grafika,
        nazwa: p.nazwa,
        opis: `stopień ${p.stopien} · ` + Object.entries(p.efekty).map(([n, ile]) => tekstStatystyki(n, ile)).join(", "), // ekwipunekEkran.js
        cena: ma ? "✓ masz" : cenaPrzedmiotu(pid),
        mozna: !ma && monety() >= cenaPrzedmiotu(pid),
        akcja: () => kupPrzedmiot(pid) && (komunikat.textContent = `Kupiono: ${p.nazwa} (załóż w Ekwipunku)`),
      });
    }
  } else if (id === "skorki") {
    towar(lista, {
      ikona: "🎨",
      grafika: "assets/menu/ik_kurtka.webp",
      nazwa: "Kolory kurtki",
      opis: "wybór i odblokowanie",
      cena: "Otwórz ▶",
      mozna: true,
      akcja: () => pokazSkorki(), // skorkiEkran.js
    });
  }
  return lista.children.length;
}

function odswiezSklep() {
  okienkoSklepu.querySelector(".ileMonet").textContent = monety();
  const miejsce = document.getElementById("kategorieSklepu");
  const przewiniecie = miejsce.querySelector(".towary") ? miejsce.querySelector(".towary").scrollLeft : 0;
  miejsce.innerHTML = "";
  for (const k of KATEGORIE_SKLEPU) {
    const lista = document.createElement("div");
    lista.className = "towary";
    const ile = towaryKategorii(k.id, lista);
    const naglowek = document.createElement("button");
    naglowek.className = "kategoria napis" + (k.id === otwartaKategoria ? " otwarta" : "");
    naglowek.innerHTML = `<img src="${k.grafika}" alt="">${k.nazwa}<span class="ileTowarow">${ile} ${ile === 1 ? "towar" : ile < 5 ? "towary" : "towarów"}</span><span class="rozwin"></span>`;
    naglowek.addEventListener("click", () => {
      otwartaKategoria = otwartaKategoria === k.id ? null : k.id;
      odswiezSklep();
    });
    miejsce.appendChild(naglowek);
    if (k.id === otwartaKategoria) {
      miejsce.appendChild(lista);
      lista.scrollLeft = przewiniecie;
    }
  }
}

document.getElementById("przyciskSklep").addEventListener("click", pokazSklep);
document.getElementById("zamknijSklep").addEventListener("click", () => {
  okienkoSklepu.style.display = "none";
  odswiezMenu(); // licznik monet w menu
});
// Tryb testowy: monety do sprawdzania sklepu
document.getElementById("przyciskMonetyTest").addEventListener("click", () => {
  dodajMonety(100);
  odswiezSklep();
});

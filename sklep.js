// Sklep i skrzynie (krok 7d, brief 4.12, decyzje Jakuba 8.12): za monety z gry gracz kupuje bonusy
// do zapasu, przedmioty ekwipunku i skrzynie (mała, duża, wielka). Skrzynię można też dostać
// w nagrodę za zadanie ({ typ: "skrzynia", id }). Ceny i szanse: config.js → sklep.
// Sklep to część menu, więc losuje przez Math.random (jak wybór Szybkiej misji); skrzynia rozbita
// na planszy (lupy.js) podaje losowanie gry los(), żeby logika została powtarzalna.
// Ekran sklepu: sklepEkran.js.

function S() {
  return CONFIG.sklep;
}

// Rodzaje bonusów, które można trzymać w zapasie (wszystkie poza Upiciem)
function bonusyDoZapasu() {
  return CONFIG.bonusy.typy.filter((t) => t.id !== "upicie").map((t) => t.id);
}

// Przedmioty, których gracz jeszcze nie ma
function brakujacePrzedmioty() {
  return Object.keys(PRZEDMIOTY).filter((id) => !ZAPIS.ekwipunek.posiadane.includes(id));
}

// Płaci ile monet; false, gdy nie starcza
function zaplac(ile) {
  if (monety() < ile) return false;
  dodajMonety(-ile); // lupy.js
  return true;
}

// Zakup bonusu do zapasu (gdy zapas tego rodzaju nie jest pełny)
function kupBonus(id) {
  if ((zapas()[id] || 0) >= limitZapasu(id) || !zaplac(S().cenaBonusu)) return false;
  dodajDoZapasu(id);
  return true;
}

function kupPrzedmiot(id) {
  if (ZAPIS.ekwipunek.posiadane.includes(id) || !zaplac(S().cenaPrzedmiotu)) return false;
  dodajPrzedmiot(id); // ekwipunek.js
  return true;
}

// Zakup skrzyni: od razu ją otwiera; zwraca listę nagród albo null, gdy brak monet
function kupSkrzynie(id) {
  if (!zaplac(S().skrzynie[id].cena)) return null;
  return otworzSkrzynie(id);
}

// Otwiera skrzynię id: nagrody od razu trafiają do gracza. Zwraca je jako listę
// { typ: "monety", ile } / { typ: "bonus", id, ile: 1 } / { typ: "przedmiot", id }.
// losuj: funkcja dająca liczbę 0..1 (Math.random w menu, los() na planszy)
function otworzSkrzynie(id, losuj = Math.random) {
  const sk = S().skrzynie[id];
  const nagrody = [];
  for (let i = 0; i < sk.losowania; i++) nagrody.push(losujZeSkrzyni(sk, losuj));
  return nagrody;
}

// Jedno losowanie. Gdy wylosowanego rodzaju nie da się dać (wszystkie przedmioty już są,
// zapas wszystkich bonusów pełny), losujemy jeszcze raz spośród pozostałych rodzajów; monety są zawsze.
function losujZeSkrzyni(sk, losuj) {
  let rodzaje = Object.keys(sk.szanse);
  while (rodzaje.length) {
    const suma = rodzaje.reduce((a, r) => a + sk.szanse[r], 0);
    let traf = losuj() * suma;
    let rodzaj = rodzaje[rodzaje.length - 1];
    for (const r of rodzaje) {
      traf -= sk.szanse[r];
      if (traf < 0) {
        rodzaj = r;
        break;
      }
    }
    const n = dajZeSkrzyni(rodzaj, sk, losuj);
    if (n) return n;
    rodzaje = rodzaje.filter((r) => r !== rodzaj);
  }
  return dajZeSkrzyni("monety", sk, losuj);
}

function dajZeSkrzyni(rodzaj, sk, losuj) {
  if (rodzaj === "monety") {
    const [od, doIlu] = sk.monety;
    const ile = od + Math.floor(losuj() * (doIlu - od + 1));
    dodajMonety(ile);
    return { typ: "monety", ile };
  }
  if (rodzaj === "przedmiot") {
    // Tylko przedmiot, którego gracz nie ma (decyzja Jakuba 8.12: losuj coś innego)
    const brak = brakujacePrzedmioty();
    if (!brak.length) return null;
    const id = brak[Math.floor(losuj() * brak.length)];
    dodajPrzedmiot(id);
    return { typ: "przedmiot", id };
  }
  // Bonus: tylko rodzaj, którego zapas nie jest pełny
  const wolne = bonusyDoZapasu().filter((id) => (zapas()[id] || 0) < limitZapasu(id));
  if (!wolne.length) return null;
  const id = wolne[Math.floor(losuj() * wolne.length)];
  dodajDoZapasu(id);
  return { typ: "bonus", id, ile: 1 };
}

// Szanse skrzyni jako tekst (skrzynie losowe muszą je ujawniać)
function opisSzans(sk) {
  const nazwy = { monety: "monety", bonus: "bonus", przedmiot: "przedmiot" };
  return Object.entries(sk.szanse).map(([r, p]) => `${nazwy[r]} ${Math.round(p * 100)}%`).join(" · ");
}

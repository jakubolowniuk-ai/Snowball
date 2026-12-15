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

// Przedmioty z odblokowanych poziomów (ekwipunek.js), których gracz jeszcze nie ma
function brakujacePrzedmioty() {
  return przedmiotyOdblokowane().filter((id) => !ZAPIS.ekwipunek.posiadane.includes(id));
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
  if (ZAPIS.ekwipunek.posiadane.includes(id) || !przedmiotyOdblokowane().includes(id) || !zaplac(cenaPrzedmiotu(id))) return false;
  dodajPrzedmiot(id); // ekwipunek.js
  return true;
}

// Zakup skrzyni: od razu ją otwiera; zwraca listę nagród albo null, gdy brak monet
function kupSkrzynie(id) {
  if (!zaplac(S().skrzynie[id].cena)) return null;
  return otworzSkrzynie(id);
}

// Otwiera skrzynię id: nagrody od razu trafiają do gracza (sklep, nagroda zadania). Zwraca je jako listę
// { typ: "monety", ile } / { typ: "bonus", id, ile: 1 } / { typ: "przedmiot", id }.
function otworzSkrzynie(id) {
  const nagrody = wylosujZawartosc(id, Math.random);
  for (const n of nagrody) dajNagrode(n);
  return nagrody;
}

// Losuje zawartość skrzyni id, niczego nie dając (skrzynia na planszy wysypuje ją jako łupy, lupy.js).
// losuj: funkcja dająca liczbę 0..1 (Math.random w menu, los() na planszy).
// pomin: przedmioty, których nie losujemy (np. już leżą na planszy).
function wylosujZawartosc(id, losuj, pomin = []) {
  const sk = S().skrzynie[id];
  const nagrody = [];
  const zajete = [...pomin];
  for (let i = 0; i < sk.losowania; i++) {
    const n = losujZeSkrzyni(sk, losuj, zajete);
    if (n.typ === "przedmiot") zajete.push(n.id);
    nagrody.push(n);
  }
  return nagrody;
}

function dajNagrode(n) {
  if (n.typ === "monety") dodajMonety(n.ile);
  else if (n.typ === "przedmiot") dodajPrzedmiot(n.id); // ekwipunek.js
  else dodajDoZapasu(n.id);
}

// Jedno losowanie. Gdy wylosowanego rodzaju nie da się dać (wszystkie przedmioty już są,
// zapas wszystkich bonusów pełny), losujemy jeszcze raz spośród pozostałych rodzajów; monety są zawsze.
function losujZeSkrzyni(sk, losuj, zajete) {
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
    const n = wybierzZeSkrzyni(rodzaj, sk, losuj, zajete);
    if (n) return n;
    rodzaje = rodzaje.filter((r) => r !== rodzaj);
  }
  return wybierzZeSkrzyni("monety", sk, losuj, zajete);
}

// Konkretna nagroda danego rodzaju albo null, gdy takiej nie da się dać
function wybierzZeSkrzyni(rodzaj, sk, losuj, zajete) {
  if (rodzaj === "monety") {
    const [od, doIlu] = sk.monety;
    return { typ: "monety", ile: od + Math.floor(losuj() * (doIlu - od + 1)) };
  }
  if (rodzaj === "przedmiot") {
    // Tylko przedmiot, którego gracz nie ma (decyzja Jakuba 8.12: losuj coś innego)
    const brak = brakujacePrzedmioty().filter((id) => !zajete.includes(id));
    if (!brak.length) return null;
    return { typ: "przedmiot", id: brak[Math.floor(losuj() * brak.length)] };
  }
  // Bonus: tylko rodzaj, którego zapas nie jest pełny
  const id = losujBonusZeSkrzyni(losuj);
  return id ? { typ: "bonus", id, ile: 1 } : null;
}

// Bonus jak ze skrzyni (udział "skrzynia" w config.js → bonusy.typy), tylko rodzaj, którego zapas
// nie jest pełny; pomin: rodzaj, którego nie losujemy. Zwraca id albo null, gdy wszystkie są pełne.
// Też bonusy w nagrodach zadań (kampania.js).
function losujBonusZeSkrzyni(losuj, pomin = null) {
  const wolne = CONFIG.bonusy.typy.filter((t) => t.id !== "upicie" && t.id !== pomin && (zapas()[t.id] || 0) < limitZapasu(t.id));
  const t = typWedlugUdzialu(wolne, "skrzynia", losuj); // bonusy.js
  return t ? t.id : null;
}

// Szanse skrzyni jako tekst (skrzynie losowe muszą je ujawniać)
function opisSzans(sk) {
  const nazwy = { monety: "monety", bonus: "bonus", przedmiot: "przedmiot" };
  return Object.entries(sk.szanse).map(([r, p]) => `${nazwy[r]} ${Math.round(p * 100)}%`).join(" · ");
}

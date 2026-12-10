// Ekran ekwipunku w menu (krok 7c): 8 miejsc (6 na ubranie, 2 kieszenie), wybór przedmiotu
// albo rodzaju bonusu do kieszeni, suma statystyk. Logika i zapis: ekwipunek.js.

const okienkoEkwipunku = document.getElementById("okienkoEkwipunku");
let wybraneMiejsce = null; // miejsce, dla którego pokazujemy listę do wyboru

// Przedmiot ekwipunku z ikoną: obrazek (gdy jest grafika, krok A) albo emoji, potem nazwa.
// Używają też sklep i ekran wyniku.
function przedmiotZIkona(el, p) {
  if (p.grafika) {
    const img = document.createElement("img");
    img.src = p.grafika;
    img.alt = "";
    img.className = "ikonaPrzedmiotu";
    el.append(img, ` ${p.nazwa}`);
  } else el.append(`${p.ikona} ${p.nazwa}`);
}

// Opis statystyk do sumy pod miejscami (ułamki jako procenty)
const OPISY_STATYSTYK = {
  predkosc: ["Bieg", "+", true],
  ogluszenie: ["Ogłuszenie", "−", true],
  przeladowanie: ["Przeładowanie", "−", true],
  czasBonusow: ["Czas bonusów", "+", true],
  poslizg: ["Poślizg na lodzie", "−", true],
  dropMonet: ["Szansa na monetę", "+", true],
  dropBonusow: ["Szansa na bonus", "+", true],
  zycia: ["Życia", "+", false],
  kieszen: ["Kieszeń: limit zapasu", "+", false],
};

function tekstStatystyki(nazwa, ile) {
  const [opis, znak, procent] = OPISY_STATYSTYK[nazwa];
  return `${opis} ${znak}${procent ? Math.round(ile * 100) + "%" : ile}`;
}

function typBonusuMenu(id) {
  return CONFIG.bonusy.typy.find((t) => t.id === id);
}

function pokazEkwipunek() {
  wybraneMiejsce = null;
  document.getElementById("przyciskWszystkiePrzedmioty").style.display = ZAPIS.ustawienia.test ? "" : "none";
  odswiezEkwipunek();
  okienkoEkwipunku.style.display = "flex";
}

function odswiezEkwipunek() {
  const ekw = ZAPIS.ekwipunek;
  const aktywne = kieszenieAktywne(ekw);
  const siatka = document.getElementById("miejscaEkwipunku");
  siatka.innerHTML = "";
  for (const miejsce of [...MIEJSCA_EKWIPUNKU, ...KIESZENIE]) {
    const kieszen = KIESZENIE.includes(miejsce);
    const b = document.createElement("button");
    b.className = "miejsceEkwipunku" + (miejsce === wybraneMiejsce ? " wybrane" : "");
    const ikona = document.createElement("span");
    ikona.className = "ikonaMiejsca";
    const podpis = document.createElement("small");
    if (kieszen) {
      const t = typBonusuMenu(ekw.kieszenie[miejsce]);
      b.disabled = !aktywne; // bez kurtki kieszenie są wygaszone
      if (t && t.grafika) {
        const img = document.createElement("img");
        img.src = t.grafika;
        img.alt = "";
        ikona.appendChild(img);
      } else ikona.textContent = "👝";
      podpis.textContent = !aktywne ? "potrzebna kurtka" : t ? t.nazwa : "pusta";
    } else {
      const p = PRZEDMIOTY[ekw.zalozone[miejsce]];
      if (p && p.grafika) {
        const img = document.createElement("img");
        img.src = p.grafika;
        img.alt = "";
        ikona.appendChild(img);
      } else ikona.textContent = p ? p.ikona : "＋";
      podpis.textContent = p ? p.nazwa : "puste";
    }
    const nazwa = document.createElement("b");
    nazwa.textContent = NAZWY_MIEJSC[miejsce];
    b.append(ikona, nazwa, podpis);
    b.addEventListener("click", () => {
      wybraneMiejsce = wybraneMiejsce === miejsce ? null : miejsce;
      odswiezEkwipunek();
    });
    siatka.appendChild(b);
  }
  odswiezWyborEkwipunku();
  // Suma statystyk (tylko niezerowe)
  const staty = statystykiEkwipunku(ekw);
  const opis = Object.keys(OPISY_STATYSTYK).filter((n) => staty[n]).map((n) => tekstStatystyki(n, staty[n]));
  document.getElementById("statystykiEkwipunku").textContent = opis.length ? opis.join(" · ") : ekw.posiadane.length ? "Nic nie masz na sobie: załóż coś z plecaka." : "Brak przedmiotów: zdobywasz je w zadaniach.";
  odswiezPlecak();
}

// Plecak: zawsze jest (to nie miejsce do założenia). Rzeczy zebrane w zadaniach i przedmioty
// ekwipunku, których gracz nie ma na sobie; dotknięcie przedmiotu go zakłada.
function odswiezPlecak() {
  const ekw = ZAPIS.ekwipunek;
  const plecak = document.getElementById("plecak");
  plecak.innerHTML = "";
  if (ZAPIS.plecak.rzecz) {
    const s = document.createElement("span");
    s.className = "rzeczWPlecaku";
    s.textContent = `📒 Rzeczy ×${ZAPIS.plecak.rzecz}`;
    plecak.appendChild(s);
  }
  const zalozone = Object.values(ekw.zalozone);
  for (const id of ekw.posiadane.filter((id) => PRZEDMIOTY[id] && !zalozone.includes(id))) {
    const p = PRZEDMIOTY[id];
    const b = document.createElement("button");
    przedmiotZIkona(b, p);
    b.title = "Załóż";
    b.addEventListener("click", () => {
      zalozPrzedmiot(p.miejsce, id);
      odswiezEkwipunek();
    });
    plecak.appendChild(b);
  }
  if (!plecak.children.length) plecak.textContent = "Pusty.";
}

// Lista pod miejscami: przedmioty na wybrane miejsce albo rodzaje bonusów do kieszeni
function odswiezWyborEkwipunku() {
  const ekw = ZAPIS.ekwipunek;
  const lista = document.getElementById("wyborEkwipunku");
  lista.innerHTML = "";
  if (!wybraneMiejsce) return;
  const dodaj = (tekst, wybrany, grafika, akcja) => {
    const b = document.createElement("button");
    b.className = wybrany ? "wybrane" : "";
    if (grafika) {
      const img = document.createElement("img");
      img.src = grafika;
      img.alt = "";
      b.appendChild(img);
    }
    b.append(tekst);
    b.addEventListener("click", () => {
      akcja();
      odswiezEkwipunek();
    });
    lista.appendChild(b);
  };
  const m = wybraneMiejsce;
  if (KIESZENIE.includes(m)) {
    // Rodzaje bonusów, które gracz ma w zapasie (i ten, który już jest w kieszeni)
    const rodzaje = rodzajeWZapasie(); // sloty.js
    if (ekw.kieszenie[m] && !rodzaje.includes(ekw.kieszenie[m])) rodzaje.push(ekw.kieszenie[m]);
    for (const id of rodzaje) {
      const t = typBonusuMenu(id);
      dodaj(t.nazwa, ekw.kieszenie[m] === id, t.grafika, () => wlozDoKieszeni(m, id));
    }
    if (!rodzaje.length) lista.append("Nie masz bonusów w zapasie.");
    if (ekw.kieszenie[m]) dodaj("Opróżnij", false, null, () => wlozDoKieszeni(m, null));
    return;
  }
  const przedmioty = ekw.posiadane.filter((id) => PRZEDMIOTY[id] && PRZEDMIOTY[id].miejsce === m);
  for (const id of przedmioty) {
    const p = PRZEDMIOTY[id];
    const efekty = Object.entries(p.efekty).map(([n, ile]) => tekstStatystyki(n, ile)).join(", ");
    dodaj(`${p.grafika ? "" : p.ikona + " "}${p.nazwa} (${efekty})`, ekw.zalozone[m] === id, p.grafika, () => zalozPrzedmiot(m, id));
  }
  if (!przedmioty.length) lista.append("Nie masz jeszcze nic na to miejsce.");
  if (ekw.zalozone[m]) dodaj("Zdejmij", false, null, () => zalozPrzedmiot(m, null));
}

document.getElementById("przyciskEkwipunek").addEventListener("click", pokazEkwipunek);
document.getElementById("zamknijEkwipunek").addEventListener("click", () => (okienkoEkwipunku.style.display = "none"));
// Tryb testowy: wszystkie przedmioty od razu (do sprawdzania efektów)
document.getElementById("przyciskWszystkiePrzedmioty").addEventListener("click", () => {
  for (const id of Object.keys(PRZEDMIOTY)) dodajPrzedmiot(id);
  odswiezEkwipunek();
});

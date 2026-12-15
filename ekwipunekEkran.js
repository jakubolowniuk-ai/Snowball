// Ekran ekwipunku w menu (krok 7c, nowa szata 13.12, układ jak w grach RPG): po lewej sylwetka
// z 6 miejscami na ubranie i 2 kieszeniami, po prawej plecak. Dotknięty przedmiot z plecaka
// pokazuje efekty i różnicę do założonego (zielone ▲ lepiej, czerwone ▼ gorzej), "Załóż" i "Sprzedaj".
// Logika i zapis: ekwipunek.js.

const okienkoEkwipunku = document.getElementById("okienkoEkwipunku");
let wybrane = null; // { miejsce } (pole sylwetki) albo { przedmiot: id } (z plecaka)
let sprzedazPotwierdz = null; // id przedmiotu po pierwszym dotknięciu "Sprzedaj"

// Pola na sylwetce (x, y w panelu 330 x 336) i punkt na ciele, do którego idzie kreska
const MIEJSCA_SYLWETKI = {
  czapka: { x: 52, y: 58, cel: [162, 41] },
  szalik: { x: 52, y: 128, cel: [170, 104] },
  rekawice: { x: 52, y: 198, cel: [137, 154] },
  kurtka: { x: 278, y: 58, cel: [214, 132] },
  spodnie: { x: 278, y: 128, cel: [211, 178] },
  buty: { x: 278, y: 198, cel: [225, 225] },
  lewa: { x: 120, y: 272 },
  prawa: { x: 210, y: 272 },
};
const PUSTE_MIEJSCA = { lewa: "kieszen_lewa", prawa: "kieszen_prawa" };

// Opis statystyk (sklep i suma): nazwa, znak, czy procent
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

// Opisy efektów przy porównaniu: zawsze "więcej = lepiej"
const NAZWY_EFEKTOW = {
  predkosc: "Szybszy bieg",
  ogluszenie: "Krótsze ogłuszenie",
  przeladowanie: "Szybsze przeładowanie",
  czasBonusow: "Dłuższe bonusy",
  poslizg: "Mniej poślizgu",
  dropMonet: "Więcej monet",
  dropBonusow: "Więcej bonusów",
  zycia: "Dodatkowe życia",
  kieszen: "Większa kieszeń",
};

function tekstStatystyki(nazwa, ile) {
  const [opis, znak, procent] = OPISY_STATYSTYK[nazwa];
  return `${opis} ${znak}${procent ? Math.round(ile * 100) + "%" : ile}`;
}

function wartoscEfektu(nazwa, ile) {
  return OPISY_STATYSTYK[nazwa][2] ? `${Math.round(ile * 100)}%` : `+${ile}`;
}

function typBonusuMenu(id) {
  return CONFIG.bonusy.typy.find((t) => t.id === id);
}

// Obrazek przedmiotu (grafika albo emoji)
function obrazekPrzedmiotu(p) {
  return p.grafika ? `<img src="${p.grafika}" alt="">` : `<span class="emoji">${p.ikona}</span>`;
}

// Różnica efektów przedmiotu id względem założonego na jego miejscu: [{ nazwa, nowa, stara }]
function porownanie(id) {
  const p = PRZEDMIOTY[id];
  const stary = PRZEDMIOTY[ZAPIS.ekwipunek.zalozone[p.miejsce]];
  const staryEf = stary && stary.miejsce === p.miejsce && ZAPIS.ekwipunek.zalozone[p.miejsce] !== id ? stary.efekty : {};
  const nazwy = [...new Set([...Object.keys(p.efekty), ...Object.keys(staryEf)])];
  return nazwy.map((n) => ({ nazwa: n, nowa: p.efekty[n] || 0, stara: staryEf[n] || 0 }));
}

// Czy przedmiot z plecaka daje w sumie więcej niż założony (zielona strzałka w komórce)
function lepszyOdZalozonego(id) {
  return porownanie(id).reduce((s, r) => s + (r.nowa - r.stara) * (OPISY_STATYSTYK[r.nazwa][2] ? 1 : 0.1), 0) > 0;
}

function pokazEkwipunek() {
  wybrane = null;
  sprzedazPotwierdz = null;
  document.getElementById("przyciskWszystkiePrzedmioty").style.display = ZAPIS.ustawienia.test ? "" : "none";
  odswiezEkwipunek();
  okienkoEkwipunku.style.display = "block";
}

function odswiezEkwipunek() {
  okienkoEkwipunku.querySelector(".ileMonet").textContent = monety();
  odswiezSylwetke();
  odswiezPlecak();
  odswiezSzczegoly();
}

// Sylwetka: kreski do części ciała, pola miejsc (założony przedmiot albo blada ikona pustego miejsca)
function odswiezSylwetke() {
  const ekw = ZAPIS.ekwipunek;
  const aktywne = kieszenieAktywne(ekw);
  document.getElementById("kreskiEkwipunku").innerHTML =
    '<g stroke="#b8862b" stroke-width="2" stroke-dasharray="3 3" fill="none" opacity=".8">' +
    MIEJSCA_EKWIPUNKU.map((m) => {
      const s = MIEJSCA_SYLWETKI[m];
      const x = s.x < 165 ? s.x + 28 : s.x - 28;
      return `<path d="M${x} ${s.y} L${s.cel[0]} ${s.cel[1]}"/>`;
    }).join("") +
    "</g>";
  const miejsca = document.getElementById("miejscaEkwipunku");
  miejsca.innerHTML = "";
  for (const m of [...MIEJSCA_EKWIPUNKU, ...KIESZENIE]) {
    const s = MIEJSCA_SYLWETKI[m];
    const kieszen = KIESZENIE.includes(m);
    const b = document.createElement("button");
    b.className = "miejsce" + (wybrane && wybrane.miejsce === m ? " wybrane" : "");
    b.style.left = s.x + "px";
    b.style.top = s.y + "px";
    const pusty = `<img class="puste" src="assets/ekwipunek/puste_${PUSTE_MIEJSCA[m] || m}.webp" alt="">`;
    if (kieszen) {
      const t = typBonusuMenu(ekw.kieszenie[m]);
      b.disabled = !aktywne; // bez kurtki kieszenie są wygaszone
      b.innerHTML = t && t.grafika ? `<img src="${t.grafika}" alt="">` : pusty;
    } else {
      const p = PRZEDMIOTY[ekw.zalozone[m]];
      b.innerHTML = p ? obrazekPrzedmiotu(p) : pusty;
    }
    b.addEventListener("click", () => {
      wybrane = wybrane && wybrane.miejsce === m ? null : { miejsce: m };
      sprzedazPotwierdz = null;
      odswiezEkwipunek();
    });
    miejsca.appendChild(b);
    const e = document.createElement("div");
    e.className = "etykietaMiejsca";
    e.style.left = s.x + "px";
    e.style.top = s.y + 29 + "px";
    e.textContent = kieszen && !aktywne ? "potrzebna kurtka" : NAZWY_MIEJSC[m];
    miejsca.appendChild(e);
  }
}

// Plecak: niezałożone przedmioty i rzeczy z zadań; puste komórki do pełnych rzędów (co najmniej 3)
function odswiezPlecak() {
  const ekw = ZAPIS.ekwipunek;
  const plecak = document.getElementById("plecak");
  plecak.innerHTML = "";
  const zalozone = Object.values(ekw.zalozone);
  const wPlecaku = ekw.posiadane.filter((id) => PRZEDMIOTY[id] && !zalozone.includes(id));
  for (const id of wPlecaku) {
    const p = PRZEDMIOTY[id];
    const b = document.createElement("button");
    const pasuje = wybrane && wybrane.miejsce === p.miejsce;
    b.className = "komorka" + ((wybrane && wybrane.przedmiot === id) || pasuje ? " wybrane" : "");
    b.title = p.nazwa;
    b.innerHTML = obrazekPrzedmiotu(p) + (lepszyOdZalozonego(id) ? '<span class="lepsze">▲</span>' : "");
    b.addEventListener("click", () => {
      wybrane = wybrane && wybrane.przedmiot === id ? null : { przedmiot: id };
      sprzedazPotwierdz = null;
      odswiezEkwipunek();
    });
    plecak.appendChild(b);
  }
  let zajete = wPlecaku.length;
  if (ZAPIS.plecak.rzecz) {
    const r = document.createElement("div");
    r.className = "komorka";
    r.title = "Rzeczy z zadań";
    r.innerHTML = `📒<span class="ile">×${ZAPIS.plecak.rzecz}</span>`;
    plecak.appendChild(r);
    zajete++;
  }
  const komorek = Math.max(21, Math.ceil(zajete / 7) * 7);
  for (let i = zajete; i < komorek; i++) plecak.insertAdjacentHTML("beforeend", '<div class="komorka"></div>');
  document.getElementById("ilePlecak").textContent = `${zajete} / ${komorek}`;
}

// Dolna część: szczegóły wybranego przedmiotu, wybór do kieszeni albo suma statystyk
function odswiezSzczegoly() {
  const el = document.getElementById("szczegolyEkwipunku");
  el.innerHTML = "";
  const ekw = ZAPIS.ekwipunek;
  if (wybrane && wybrane.przedmiot) return szczegolyPrzedmiotu(el, wybrane.przedmiot, false);
  if (wybrane && KIESZENIE.includes(wybrane.miejsce)) return wyborKieszeni(el, wybrane.miejsce);
  if (wybrane && ekw.zalozone[wybrane.miejsce]) return szczegolyPrzedmiotu(el, ekw.zalozone[wybrane.miejsce], true);
  if (wybrane) {
    el.innerHTML = `<div class="napis">${NAZWY_MIEJSC[wybrane.miejsce]}</div><div class="szaryNapis">Puste miejsce. Pasujące przedmioty w plecaku świecą.</div>`;
    return;
  }
  // Nic nie wybrano: suma statystyk
  const staty = statystykiEkwipunku(ekw);
  const nazwy = Object.keys(OPISY_STATYSTYK).filter((n) => staty[n]);
  el.innerHTML = `<div class="napis">Razem na sobie</div>`;
  if (!nazwy.length) el.insertAdjacentHTML("beforeend", `<div class="szaryNapis">${ekw.posiadane.length ? "Nic nie masz na sobie: dotknij przedmiotu w plecaku." : "Brak przedmiotów: zdobywasz je w zadaniach i skrzyniach."}</div>`);
  for (const n of nazwy) el.insertAdjacentHTML("beforeend", `<div class="efekt"><span>${NAZWY_EFEKTOW[n]}</span><span>${wartoscEfektu(n, staty[n])}</span></div>`);
}

// Przedmiot: obrazek, nazwa, efekty z różnicą do założonego, przyciski
function szczegolyPrzedmiotu(el, id, zalozony) {
  const p = PRZEDMIOTY[id];
  const stary = !zalozony && PRZEDMIOTY[ZAPIS.ekwipunek.zalozone[p.miejsce]];
  const wiersz = document.createElement("div");
  wiersz.className = "wierszSzczegolow";
  let efekty = "";
  for (const r of zalozony ? Object.entries(p.efekty).map(([n, v]) => ({ nazwa: n, nowa: v, stara: v })) : porownanie(id)) {
    const roznica = r.nowa - r.stara;
    let znacznik = "";
    if (!zalozony && stary) {
      if (!r.stara) znacznik = '<b class="lepiej">▲ nowe</b>';
      else if (!r.nowa) znacznik = '<b class="gorzej">▼ tracisz</b>';
      else if (roznica > 0) znacznik = `<b class="lepiej">▲ +${wartoscEfektu(r.nazwa, roznica).replace("+", "")}</b>`;
      else if (roznica < 0) znacznik = `<b class="gorzej">▼ −${wartoscEfektu(r.nazwa, -roznica).replace("+", "")}</b>`;
    }
    efekty += `<div class="efekt"><span>${NAZWY_EFEKTOW[r.nazwa]}</span><span>${r.nowa ? wartoscEfektu(r.nazwa, r.nowa) : "-"} ${znacznik}</span></div>`;
  }
  const dopisek = `stopień ${p.stopien} · ` + (zalozony ? "założony" : stary ? `zamiast: ${stary.nazwa}` : NAZWY_MIEJSC[p.miejsce]);
  wiersz.innerHTML = `<div class="komorka wybrane">${obrazekPrzedmiotu(p)}</div><div class="opisSzczegolow"><b class="napis">${p.nazwa}</b> <small>${dopisek}</small>${efekty}</div>`;
  el.appendChild(wiersz);
  const przyciski = document.createElement("div");
  przyciski.className = "przyciskiSzczegolow";
  const dodaj = (html, akcja) => {
    const b = document.createElement("button");
    b.className = "szeroki napis";
    b.innerHTML = `<span>${html}</span>`;
    b.addEventListener("click", akcja);
    przyciski.appendChild(b);
  };
  const cena = cenaSprzedazy(id); // ekwipunek.js
  dodaj(sprzedazPotwierdz === id ? `Na pewno? <img src="assets/menu/moneta.webp" alt="">${cena}` : `Sprzedaj <img src="assets/menu/moneta.webp" alt="">${cena}`, () => {
    if (sprzedazPotwierdz !== id) {
      sprzedazPotwierdz = id; // pierwsze dotknięcie tylko pyta
      return odswiezSzczegoly();
    }
    sprzedajPrzedmiot(id);
    wybrane = null;
    sprzedazPotwierdz = null;
    odswiezEkwipunek();
  });
  if (zalozony)
    dodaj("Zdejmij", () => {
      zalozPrzedmiot(p.miejsce, null);
      odswiezEkwipunek();
    });
  else
    dodaj("Załóż ▶", () => {
      zalozPrzedmiot(p.miejsce, id);
      wybrane = { miejsce: p.miejsce };
      odswiezEkwipunek();
    });
  el.appendChild(przyciski);
}

// Kieszeń: rodzaje bonusów z zapasu do wyboru (sztuka nie znika z zapasu) i "Opróżnij"
function wyborKieszeni(el, m) {
  const ekw = ZAPIS.ekwipunek;
  el.innerHTML = `<div class="napis">${NAZWY_MIEJSC[m]}</div>`;
  if (!kieszenieAktywne(ekw)) {
    el.insertAdjacentHTML("beforeend", '<div class="szaryNapis">Kieszenie działają tylko z założoną kurtką.</div>');
    return;
  }
  el.insertAdjacentHTML("beforeend", '<div class="szaryNapis">Bonus w kieszeni: więcej sztuk tego rodzaju w zapasie.</div>');
  const lista = document.createElement("div");
  lista.className = "listaKieszeni";
  const rodzaje = rodzajeWZapasie(); // sloty.js
  if (ekw.kieszenie[m] && !rodzaje.includes(ekw.kieszenie[m])) rodzaje.push(ekw.kieszenie[m]);
  for (const id of rodzaje) {
    const t = typBonusuMenu(id);
    const b = document.createElement("button");
    b.className = "komorka" + (ekw.kieszenie[m] === id ? " wybrane" : "");
    b.title = t.nazwa;
    b.innerHTML = t.grafika ? `<img src="${t.grafika}" alt="">` : "⭐";
    b.addEventListener("click", () => {
      wlozDoKieszeni(m, id);
      odswiezEkwipunek();
    });
    lista.appendChild(b);
  }
  if (!rodzaje.length) lista.innerHTML = '<span class="szaryNapis">Nie masz bonusów w zapasie.</span>';
  el.appendChild(lista);
  if (ekw.kieszenie[m]) {
    const p = document.createElement("div");
    p.className = "przyciskiSzczegolow";
    const b = document.createElement("button");
    b.className = "szeroki napis";
    b.innerHTML = "<span>Opróżnij</span>";
    b.addEventListener("click", () => {
      wlozDoKieszeni(m, null);
      odswiezEkwipunek();
    });
    p.appendChild(b);
    el.appendChild(p);
  }
}

document.getElementById("przyciskEkwipunek").addEventListener("click", pokazEkwipunek);
document.getElementById("zamknijEkwipunek").addEventListener("click", () => {
  okienkoEkwipunku.style.display = "none";
  odswiezMenu(); // monety po sprzedaży
});
// Tryb testowy: wszystkie przedmioty od razu (do sprawdzania efektów)
document.getElementById("przyciskWszystkiePrzedmioty").addEventListener("click", () => {
  for (const id of Object.keys(PRZEDMIOTY)) dodajPrzedmiot(id);
  odswiezEkwipunek();
});

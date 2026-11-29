// Edytor map: dekoracje (krok E5). Paleta obiektów z dane/dekoracje.js (pogrupowana według kategorii),
// stawianie, zaznaczanie i przesuwanie palcem, panel zaznaczonej dekoracji (usuń, duplikuj,
// następny wariant, przesuwanie o 1 jednostkę), przyciąganie do siatki, podgląd owali kolizji.
// Pozycje dekoracji w mapie to ułamki szerokości pola gry (jak w całej grze), zaokrąglane do 1 jednostki.

const NARZEDZIA_DEKORACJI = [
  { id: "postaw", ikona: "➕", nazwa: "Postaw: stuknij, żeby postawić wybraną dekorację" },
  { id: "zaznacz", ikona: "👆", nazwa: "Zaznacz: stuknij dekorację, przeciągnij, żeby przesunąć" },
];
const KOLEJNOSC_KATEGORII = ["budynek", "mur", "fort", "plot", "choinka", "balwan", "kamien", "drewno", "zaspa", "krzak", "roslina", "lod"];
const NAZWY_KATEGORII = {
  budynek: "Budynki", mur: "Mury", fort: "Forty", plot: "Płotki", choinka: "Choinki", balwan: "Bałwany",
  kamien: "Kamienie", drewno: "Drewno", zaspa: "Zaspy", krzak: "Krzaki", roslina: "Rośliny", lod: "Lód",
};

edytor.obiekt = null; // wybrany w palecie obiekt (np. "glaz"), stawiamy jego pierwszy wariant
edytor.zaznaczona = null; // indeks zaznaczonej dekoracji w mapa.dekoracje albo null
edytor.przyciaganie = true; // przyciąganie do siatki o połowie rozmiaru kratki
edytor.owale = false; // podgląd owali kolizji
edytor.przesuwanie = null; // trwające przeciąganie dekoracji

// Warianty obiektu (id dekoracji) w kolejności a, b, c...
function wariantyObiektu(obiekt) {
  return Object.keys(DEKORACJE)
    .filter((id) => DEKORACJE[id].obiekt === obiekt)
    .sort();
}

// --- Pozycja i trafianie palcem ---
function przyciagnij(x, y) {
  if (!edytor.przyciaganie) return { x: Math.round(x), y: Math.round(y) };
  const s = edytor.mapa.teren.rozmiarPola / 2;
  return { x: Math.round(x / s) * s, y: Math.round(y / s) * s };
}

function ustawPozycje(d, x, y) {
  const { w, h } = rozmiarSwiata(edytor.mapa);
  const p = przyciagnij(Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y)));
  d.x = Math.round(p.x) / SZEROKOSC_POLA; // ułamek szerokości pola (jednostka = 0,001)
  d.y = Math.round(p.y) / SZEROKOSC_POLA;
}

// Prostokąt grafiki dekoracji w jednostkach świata
function ramkaDekoracji(d) {
  const opis = DEKORACJE[d.id];
  const sz = opis.szer * CONFIG.skalaGrafik;
  const wy = opis.wys * CONFIG.skalaGrafik;
  const x = j(d.x) - opis.kotwicaX * sz;
  const y = j(d.y) - opis.kotwicaY * wy;
  return { x, y, sz, wy };
}

// Dekoracja pod palcem: ta narysowana najwyżej (najbliżej nas), ozdoby na ziemi na końcu
function dekoracjaWPunkcie(p) {
  const lista = edytor.mapa.dekoracje;
  let najlepsza = null;
  let najlepszeY = -Infinity;
  for (let i = 0; i < lista.length; i++) {
    const d = lista[i];
    if (!DEKORACJE[d.id]) continue;
    const r = ramkaDekoracji(d);
    if (p.x < r.x || p.x > r.x + r.sz || p.y < r.y || p.y > r.y + r.wy) continue;
    const y = DEKORACJE[d.id].warstwa === "ziemia" ? -1e9 : j(d.y);
    if (y >= najlepszeY) {
      najlepszeY = y;
      najlepsza = i;
    }
  }
  return najlepsza;
}

// --- Narzędzia ---
function zacznijDekoracje(p) {
  const przed = migawka();
  if (edytor.narzedzie === "postaw") {
    if (!edytor.obiekt) return;
    const d = { id: wariantyObiektu(edytor.obiekt)[0], x: 0, y: 0 };
    ustawPozycje(d, p.x, p.y);
    edytor.mapa.dekoracje.push(d);
    zaznaczDekoracje(edytor.mapa.dekoracje.length - 1);
    // Po postawieniu można od razu przesunąć palcem (bez puszczania)
    edytor.przesuwanie = { przed, dx: 0, dy: 0 };
  } else if (edytor.narzedzie === "zaznacz") {
    const i = dekoracjaWPunkcie(p);
    zaznaczDekoracje(i);
    if (i !== null) {
      const d = edytor.mapa.dekoracje[i];
      edytor.przesuwanie = { przed, dx: j(d.x) - p.x, dy: j(d.y) - p.y };
    }
  }
  pokazInfo();
  edytor.doNarysowania = true;
}

function ruchDekoracji(p) {
  const r = edytor.przesuwanie;
  if (!r || edytor.zaznaczona === null) return;
  ustawPozycje(edytor.mapa.dekoracje[edytor.zaznaczona], p.x + r.dx, p.y + r.dy);
  edytor.doNarysowania = true;
}

function zakonczDekoracje() {
  const r = edytor.przesuwanie;
  edytor.przesuwanie = null;
  if (r) zapiszKrok(r.przed);
}

// Drugi palec w trakcie przeciągania: cofamy rozpoczęty ruch (to był gest powiększania)
function przerwijDekoracje() {
  const r = edytor.przesuwanie;
  edytor.przesuwanie = null;
  if (r && !takieSame(r.przed, migawka())) przywroc(r.przed);
}

// --- Zaznaczona dekoracja: panel z przyciskami ---
function zaznaczDekoracje(i) {
  edytor.zaznaczona = i;
  const panel = document.getElementById("panelDekoracji");
  if (!panel) return;
  const widac = i !== null && edytor.tryb === "dekoracje";
  panel.style.display = widac ? "flex" : "none";
  document.getElementById("info").style.display = widac ? "none" : "";
  if (widac) {
    const d = edytor.mapa.dekoracje[i];
    const opis = DEKORACJE[d.id];
    document.getElementById("nazwaDekoracji").textContent = `${d.id}${opis.kolizja === "brak" ? " (ozdoba)" : ""}`;
  }
  edytor.doNarysowania = true;
}

// Zmiana zaznaczonej dekoracji jako jeden krok w historii cofania
function zmienZaznaczona(zmiana) {
  if (edytor.zaznaczona === null) return;
  const przed = migawka();
  zmiana(edytor.mapa.dekoracje[edytor.zaznaczona]);
  zapiszKrok(przed);
  zaznaczDekoracje(edytor.zaznaczona);
  pokazInfo();
}

function usunZaznaczona() {
  if (edytor.zaznaczona === null) return;
  const przed = migawka();
  edytor.mapa.dekoracje.splice(edytor.zaznaczona, 1);
  zapiszKrok(przed);
  zaznaczDekoracje(null);
  pokazInfo();
}

function duplikujZaznaczona() {
  if (edytor.zaznaczona === null) return;
  const przed = migawka();
  const d = edytor.mapa.dekoracje[edytor.zaznaczona];
  const kopia = { id: d.id, x: 0, y: 0 };
  const krok = Math.max(edytor.mapa.teren.rozmiarPola, 20); // obok oryginału, żeby było widać kopię
  ustawPozycje(kopia, j(d.x) + krok, j(d.y) + krok / 2);
  edytor.mapa.dekoracje.push(kopia);
  zapiszKrok(przed);
  zaznaczDekoracje(edytor.mapa.dekoracje.length - 1);
  pokazInfo();
}

function nastepnyWariant() {
  zmienZaznaczona((d) => {
    const warianty = wariantyObiektu(DEKORACJE[d.id].obiekt);
    d.id = warianty[(warianty.indexOf(d.id) + 1) % warianty.length];
  });
}

// Przesunięcie o 1 jednostkę (bez przyciągania: do precyzyjnego ustawiania)
function przesunO(dx, dy) {
  zmienZaznaczona((d) => {
    d.x = Math.round(j(d.x) + dx) / SZEROKOSC_POLA;
    d.y = Math.round(j(d.y) + dy) / SZEROKOSC_POLA;
  });
}

// --- Rysowanie: owale kolizji i ramka zaznaczenia ---
function rysujOwal(c, d, kolor, piksel, przerywany) {
  const opis = DEKORACJE[d.id];
  c.save();
  c.lineWidth = 2 * piksel;
  c.strokeStyle = kolor;
  if (przerywany) c.setLineDash([5 * piksel, 4 * piksel]);
  c.beginPath();
  c.ellipse(j(d.x), j(d.y), (opis.podstawa.szer / 2) * CONFIG.skalaGrafik, (opis.podstawa.wys / 2) * CONFIG.skalaGrafik, 0, 0, Math.PI * 2);
  if (!przerywany) {
    c.fillStyle = "rgba(217, 58, 58, 0.18)";
    c.fill();
  }
  c.stroke();
  c.restore();
}

function rysujOwaleKolizji(c, piksel) {
  if (!edytor.owale) return;
  for (const d of edytor.mapa.dekoracje) {
    const opis = DEKORACJE[d.id];
    if (!opis) continue;
    // Owal kolizji pełny (blokuje), ozdoba bez kolizji przerywana
    rysujOwal(c, d, opis.kolizja === "brak" ? "rgba(42, 74, 102, 0.6)" : "#d93a3a", piksel, opis.kolizja === "brak");
  }
}

function rysujZaznaczenieDekoracji(c, piksel) {
  if (edytor.zaznaczona === null || edytor.tryb !== "dekoracje") return;
  const d = edytor.mapa.dekoracje[edytor.zaznaczona];
  if (!d || !DEKORACJE[d.id]) return;
  const r = ramkaDekoracji(d);
  c.save();
  c.setLineDash([6 * piksel, 4 * piksel]);
  c.strokeStyle = "#2a6fd6";
  c.lineWidth = 2 * piksel;
  c.strokeRect(r.x, r.y, r.sz, r.wy);
  c.restore();
  rysujOwal(c, d, "#2a6fd6", piksel, false);
}

// --- Zakładki i paski ---
function wybierzTryb(tryb) {
  edytor.tryb = tryb;
  for (const b of document.querySelectorAll("#zakladki button")) b.classList.toggle("wlaczony", b.dataset.tryb === tryb);
  document.getElementById("paletaTeren").style.display = tryb === "teren" ? "" : "none";
  document.getElementById("paletaDekoracje").style.display = tryb === "dekoracje" ? "" : "none";
  for (const b of document.querySelectorAll("#narzedzia button")) {
    const t = b.dataset.tryb;
    b.style.display = t === "oba" || t === tryb ? "" : "none";
  }
  wybierzNarzedzie(tryb === "dekoracje" ? "zaznacz" : "raczka");
  zaznaczDekoracje(tryb === "dekoracje" ? edytor.zaznaczona : null);
  edytor.doNarysowania = true;
}

function wybierzObiekt(obiekt) {
  edytor.obiekt = obiekt;
  for (const b of document.querySelectorAll("#paletaDekoracje button")) b.classList.toggle("wlaczony", b.dataset.obiekt === obiekt);
  wybierzNarzedzie("postaw");
}

function przelacz(id, pole) {
  edytor[pole] = !edytor[pole];
  document.getElementById(id).classList.toggle("wlaczony", edytor[pole]);
  edytor.doNarysowania = true;
}

function przygotujPaskiDekoracji() {
  // Narzędzia dekoracji i przełączniki (przyciąganie, owale) w lewym pasku
  const narzedzia = document.getElementById("narzedzia");
  for (const n of NARZEDZIA_DEKORACJI) {
    const b = document.createElement("button");
    b.dataset.id = n.id;
    b.dataset.tryb = "dekoracje";
    b.textContent = n.ikona;
    b.title = n.nazwa;
    b.addEventListener("click", () => wybierzNarzedzie(n.id));
    narzedzia.appendChild(b);
  }
  for (const [id, ikona, nazwa, pole] of [
    ["przyciskPrzyciaganie", "🧲", "Przyciąganie do siatki (pół kratki)", "przyciaganie"],
    ["przyciskOwale", "⭕", "Podgląd owali kolizji", "owale"],
  ]) {
    const b = document.createElement("button");
    b.id = id;
    b.dataset.tryb = "dekoracje";
    b.className = "przelacznik" + (edytor[pole] ? " wlaczony" : "");
    b.textContent = ikona;
    b.title = nazwa;
    b.addEventListener("click", () => przelacz(id, pole));
    narzedzia.appendChild(b);
  }

  // Paleta: obiekty pogrupowane według kategorii, podgląd = pierwszy wariant
  const paleta = document.getElementById("paletaDekoracje");
  const obiekty = {};
  for (const opis of Object.values(DEKORACJE)) {
    (obiekty[opis.kategoria] = obiekty[opis.kategoria] || new Set()).add(opis.obiekt);
  }
  const kategorie = Object.keys(obiekty).sort((a, b) => KOLEJNOSC_KATEGORII.indexOf(a) - KOLEJNOSC_KATEGORII.indexOf(b));
  for (const kat of kategorie) {
    const naglowek = document.createElement("div");
    naglowek.className = "kategoria";
    naglowek.textContent = NAZWY_KATEGORII[kat] || kat;
    paleta.appendChild(naglowek);
    for (const obiekt of [...obiekty[kat]].sort()) {
      const pierwszy = DEKORACJE[wariantyObiektu(obiekt)[0]];
      const b = document.createElement("button");
      b.dataset.obiekt = obiekt;
      b.title = obiekt;
      const img = document.createElement("img");
      img.src = pierwszy.plik;
      img.alt = obiekt;
      const podpis = document.createElement("span");
      podpis.textContent = obiekt.replace(/_/g, " ");
      b.append(img, podpis);
      b.addEventListener("click", () => wybierzObiekt(obiekt));
      paleta.appendChild(b);
    }
  }

  // Zakładki Teren / Dekoracje nad paletą
  for (const b of document.querySelectorAll("#zakladki button")) b.addEventListener("click", () => wybierzTryb(b.dataset.tryb));

  // Panel zaznaczonej dekoracji
  document.getElementById("przyciskUsun").addEventListener("click", usunZaznaczona);
  document.getElementById("przyciskDuplikuj").addEventListener("click", duplikujZaznaczona);
  document.getElementById("przyciskWariant").addEventListener("click", nastepnyWariant);
  document.getElementById("strzalkaLewo").addEventListener("click", () => przesunO(-1, 0));
  document.getElementById("strzalkaPrawo").addEventListener("click", () => przesunO(1, 0));
  document.getElementById("strzalkaGora").addEventListener("click", () => przesunO(0, -1));
  document.getElementById("strzalkaDol").addEventListener("click", () => przesunO(0, 1));

  wybierzTryb("teren");
}

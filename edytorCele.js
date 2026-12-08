// Edytor map: zakładka Cele (krok 3c). Meta, przedmiot, rzeczy do zebrania, strefy zasadzek
// i miejsca wejścia grup (strefy.js w grze), skrzynie (krok 8a: mała, duża, wielka; w grze zawsze
// stoją na planszy i rozbija się je trafieniem; rodzaj i liczbę rzeczy do zadania w środku zmieniają
// przyciski przy zaznaczonej skrzyni; rzeczy wypadają tylko w zadaniu z celem zbieranie). W grze widać tylko metę, przedmiot i rzeczy, i to tylko
// w zadaniu z takim celem; strefy i wejścia są niewidoczne. Pozycje jak start gracza: ułamki
// szerokości pola. Przyciski w palecie dodają element na środku widoku, palec go przeciąga,
// kosz usuwa zaznaczony. Kto wychodzi ze strefy, jest w zadaniu (dane/zadania.js), nie w mapie.

const KOLORY_CELOW = { meta: "#f2b900", przedmiot: "#e8742a", rzecz: "#2a6fd6", strefa: "#c0392b", wejscie: "#8e44ad", skrzynia: "#8a5a2b" };
const RODZAJE_SKRZYN = Object.keys(CONFIG.sklep.skrzynie); // mala, duza, wielka (config.js)
const MAX_RZECZY_W_SKRZYNI = 5; // przycisk liczy 0, 1, ..., 5 i od nowa
const MIN_STREFA = 0.05; // najmniejszy bok strefy (ułamek szerokości pola)

edytor.cel = null; // zaznaczony element: { rodzaj, i } (i: numer na liście rzeczy, stref albo wejść)

// --- Elementy i uchwyty ---
// Uchwyty: { rodzaj, i, x, y, napis } w jednostkach świata. Strefa ma dwa: środek (przesuwa)
// i prawy dolny róg (rodzaj "rozmiar", zmienia wielkość).
function uchwytyCelow() {
  const m = edytor.mapa;
  const lista = [];
  if (m.meta) lista.push({ rodzaj: "meta", x: j(m.meta.x), y: j(m.meta.y), napis: "Meta" });
  if (m.przedmiot) lista.push({ rodzaj: "przedmiot", x: j(m.przedmiot.x), y: j(m.przedmiot.y), napis: "Przedmiot" });
  (m.rzeczy || []).forEach((r, i) => lista.push({ rodzaj: "rzecz", i, x: j(r.x), y: j(r.y), napis: `Rzecz ${i + 1}` }));
  (m.wejscia || []).forEach((w, i) => lista.push({ rodzaj: "wejscie", i, x: j(w.x), y: j(w.y), napis: w.id }));
  (m.skrzynie || []).forEach((s, i) => lista.push({ rodzaj: "skrzynia", i, x: j(s.x), y: j(s.y), napis: CONFIG.sklep.skrzynie[s.rodzaj].ikona + " " + CONFIG.sklep.skrzynie[s.rodzaj].nazwa + (s.rzeczy ? ` +${s.rzeczy}📒` : "") }));
  (m.strefy || []).forEach((s, i) => {
    lista.push({ rodzaj: "strefa", i, x: j(s.x + s.szer / 2), y: j(s.y + s.wys / 2), napis: s.id });
    lista.push({ rodzaj: "rozmiar", i, x: j(s.x + s.szer), y: j(s.y + s.wys) });
  });
  return lista;
}

function uchwytCeluWPunkcie(p) {
  let najlepszy = null;
  let najblizej = PROMIEN_UCHWYTU / edytor.widok.zoom; // edytorStart.js
  for (const u of uchwytyCelow()) {
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d <= najblizej) {
      najblizej = d;
      najlepszy = u;
    }
  }
  return najlepszy;
}

// Następny wolny numer id z przedrostkiem (S1, S2, ... albo W1, W2, ...)
function noweIdCelu(lista, przedrostek) {
  let n = 1;
  while (lista.some((x) => x.id === przedrostek + n)) n++;
  return przedrostek + n;
}

// Środek widoku w ułamkach szerokości pola (nowy element pojawia się tam, gdzie patrzymy)
function srodekWidoku() {
  const s = ekranNaSwiat(widokPlotno.clientWidth / 2, widokPlotno.clientHeight / 2);
  const { w, h } = rozmiarSwiata(edytor.mapa);
  const ulamek = (v) => Math.round(v) / SZEROKOSC_POLA;
  return { x: ulamek(Math.min(w, Math.max(0, s.x))), y: ulamek(Math.min(h, Math.max(0, s.y))) };
}

function dodajCel(rodzaj) {
  const m = edytor.mapa;
  const przed = migawka();
  const p = srodekWidoku();
  // Nie na innym uchwycie: przesuń trochę w prawo, aż miejsce będzie wolne
  const zajete = (q) => uchwytyCelow().some((u) => Math.hypot(u.x - j(q.x), u.y - j(q.y)) < 30);
  const { w } = rozmiarSwiata(m);
  for (let k = 0; k < 20 && zajete(rodzaj === "strefa" ? { x: p.x, y: p.y } : p); k++) p.x = Math.min(w / SZEROKOSC_POLA, Math.round((p.x + 0.05) * 1000) / 1000);
  if (rodzaj === "meta") m.meta = p;
  else if (rodzaj === "przedmiot") m.przedmiot = p;
  else if (rodzaj === "rzecz") (m.rzeczy = m.rzeczy || []).push(p);
  else if (rodzaj === "wejscie") (m.wejscia = m.wejscia || []).push({ id: noweIdCelu(m.wejscia, "W"), ...p });
  else if (rodzaj === "skrzynia") (m.skrzynie = m.skrzynie || []).push({ ...p, rodzaj: RODZAJE_SKRZYN[0] });
  else if (rodzaj === "strefa") {
    m.strefy = m.strefy || [];
    m.strefy.push({ id: noweIdCelu(m.strefy, "S"), x: Math.max(0, p.x - 0.1), y: Math.max(0, p.y - 0.1), szer: 0.2, wys: 0.2 });
  }
  const listy = { rzecz: m.rzeczy, wejscie: m.wejscia, strefa: m.strefy, skrzynia: m.skrzynie };
  const i = listy[rodzaj] ? listy[rodzaj].length - 1 : undefined;
  edytor.cel = { rodzaj, i };
  zapiszKrok(przed);
  odswiezCele();
}

// Zaznaczona skrzynia: następny rodzaj (mała → duża → wielka → mała)
function zmienRodzajSkrzyni() {
  const c = edytor.cel;
  if (!c || c.rodzaj !== "skrzynia") return;
  const przed = migawka();
  const s = edytor.mapa.skrzynie[c.i];
  s.rodzaj = RODZAJE_SKRZYN[(RODZAJE_SKRZYN.indexOf(s.rodzaj) + 1) % RODZAJE_SKRZYN.length];
  zapiszKrok(przed);
  odswiezCele();
}

// Zaznaczona skrzynia: ile rzeczy do zadania jest w środku (0..MAX_RZECZY_W_SKRZYNI, potem od zera)
function zmienRzeczySkrzyni() {
  const c = edytor.cel;
  if (!c || c.rodzaj !== "skrzynia") return;
  const przed = migawka();
  const s = edytor.mapa.skrzynie[c.i];
  s.rzeczy = ((s.rzeczy || 0) + 1) % (MAX_RZECZY_W_SKRZYNI + 1);
  if (!s.rzeczy) delete s.rzeczy;
  zapiszKrok(przed);
  odswiezCele();
}

function usunCel() {
  const c = edytor.cel;
  if (!c) return;
  const m = edytor.mapa;
  const przed = migawka();
  if (c.rodzaj === "meta") delete m.meta;
  else if (c.rodzaj === "przedmiot") delete m.przedmiot;
  else if (c.rodzaj === "rzecz") m.rzeczy.splice(c.i, 1);
  else if (c.rodzaj === "wejscie") m.wejscia.splice(c.i, 1);
  else if (c.rodzaj === "strefa") m.strefy.splice(c.i, 1);
  else if (c.rodzaj === "skrzynia") m.skrzynie.splice(c.i, 1);
  edytor.cel = null;
  zapiszKrok(przed);
  odswiezCele();
}

// --- Przeciąganie (jak zakładka Start: poza uchwytami palec przesuwa mapę) ---
function zacznijCele(p) {
  const u = uchwytCeluWPunkcie(p);
  if (u) edytor.cel = { rodzaj: u.rodzaj === "rozmiar" ? "strefa" : u.rodzaj, i: u.i };
  edytor.chwyt = u ? { uchwyt: u, przed: migawka(), dx: u.x - p.x, dy: u.y - p.y } : { przesun: { x: p.x, y: p.y }, start: { x: p.x, y: p.y } };
  odswiezCele();
}

function ruchCelow(p) {
  const c = edytor.chwyt;
  if (!c) return;
  if (c.przesun) {
    edytor.widok.x -= p.x - c.przesun.x;
    edytor.widok.y -= p.y - c.przesun.y;
    edytor.doNarysowania = true;
    return;
  }
  const { w, h } = rozmiarSwiata(edytor.mapa);
  const ulamek = (v) => Math.round(v) / SZEROKOSC_POLA;
  const x = ulamek(Math.min(w, Math.max(0, p.x + c.dx)));
  const y = ulamek(Math.min(h, Math.max(0, p.y + c.dy)));
  const u = c.uchwyt;
  const m = edytor.mapa;
  if (u.rodzaj === "meta") m.meta = { x, y };
  else if (u.rodzaj === "przedmiot") m.przedmiot = { x, y };
  else if (u.rodzaj === "rzecz") m.rzeczy[u.i] = { x, y };
  else if (u.rodzaj === "wejscie") Object.assign(m.wejscia[u.i], { x, y });
  else if (u.rodzaj === "skrzynia") Object.assign(m.skrzynie[u.i], { x, y });
  else if (u.rodzaj === "strefa") {
    const s = m.strefy[u.i];
    s.x = Math.max(0, Math.min(ulamek(w) - s.szer, x - s.szer / 2));
    s.y = Math.max(0, Math.min(ulamek(h) - s.wys, y - s.wys / 2));
  } else if (u.rodzaj === "rozmiar") {
    const s = m.strefy[u.i];
    s.szer = Math.max(MIN_STREFA, x - s.x);
    s.wys = Math.max(MIN_STREFA, y - s.y);
  }
  for (const s of m.strefy || []) for (const k of ["x", "y", "szer", "wys"]) s[k] = Math.round(s[k] * 1000) / 1000;
  edytor.doNarysowania = true;
}

function zakonczCele() {
  const c = edytor.chwyt;
  edytor.chwyt = null;
  if (c && c.przed) zapiszKrok(c.przed);
  // Dotknięcie pustego miejsca (bez przesuwania) odznacza
  if (c && c.przesun && Math.hypot(c.przesun.x - c.start.x, c.przesun.y - c.start.y) < 1) edytor.cel = null;
  odswiezCele();
}

function przerwijCele() {
  const c = edytor.chwyt;
  edytor.chwyt = null;
  if (c && c.przed && !takieSame(c.przed, migawka())) przywroc(c.przed);
}

// --- Rysowanie (zawsze; w zakładce Cele także uchwyty) ---
function rysujCele(c, piksel) {
  const m = edytor.mapa;
  const wCelach = edytor.tryb === "cele";
  const zaznaczony = (rodzaj, i) => wCelach && edytor.cel && edytor.cel.rodzaj === rodzaj && edytor.cel.i === i;
  // Strefy: półprzezroczyste prostokąty z przerywaną ramką
  (m.strefy || []).forEach((s, i) => {
    c.save();
    c.fillStyle = "rgba(192, 57, 43, 0.12)";
    c.fillRect(j(s.x), j(s.y), j(s.szer), j(s.wys));
    c.setLineDash([8 * piksel, 5 * piksel]);
    c.lineWidth = (zaznaczony("strefa", i) ? 4 : 2) * piksel;
    c.strokeStyle = KOLORY_CELOW.strefa;
    c.strokeRect(j(s.x), j(s.y), j(s.szer), j(s.wys));
    c.restore();
  });
  for (const u of uchwytyCelow()) {
    if (u.rodzaj === "rozmiar" && !wCelach) continue;
    const kolor = KOLORY_CELOW[u.rodzaj === "rozmiar" ? "strefa" : u.rodzaj];
    const r = (u.rodzaj === "rozmiar" ? 7 : zaznaczony(u.rodzaj, u.i) ? 14 : 10) * piksel;
    c.beginPath();
    if (u.rodzaj === "rzecz" || u.rodzaj === "rozmiar" || u.rodzaj === "skrzynia") c.rect(u.x - r, u.y - r, r * 2, r * 2);
    else c.arc(u.x, u.y, r, 0, Math.PI * 2);
    c.fillStyle = u.rodzaj === "strefa" ? "rgba(255, 255, 255, 0.8)" : kolor;
    c.fill();
    c.lineWidth = 2.5 * piksel;
    c.strokeStyle = u.rodzaj === "strefa" ? kolor : "#ffffff";
    c.stroke();
    if (u.napis) podpis(u.napis, u.x, u.y + r + 10 * piksel, kolor, piksel); // edytor.js
  }
}

// --- Paleta ---
function odswiezCele() {
  const c = edytor.cel;
  const m = edytor.mapa;
  document.getElementById("dodajMete").disabled = !!m.meta;
  document.getElementById("dodajPrzedmiot").disabled = !!m.przedmiot;
  document.getElementById("usunCel").disabled = !c;
  const skrzynia = c && c.rodzaj === "skrzynia" ? m.skrzynie[c.i] : null;
  document.getElementById("rodzajSkrzyni").style.display = skrzynia ? "" : "none";
  const rzeczy = document.getElementById("rzeczySkrzyni");
  rzeczy.style.display = skrzynia ? "" : "none";
  if (skrzynia) rzeczy.textContent = `📒 Rzeczy: ${skrzynia.rzeczy || 0}`;
  const opisy = { meta: "Meta", przedmiot: "Przedmiot", rzecz: "Rzecz", strefa: "Strefa", wejscie: "Wejście" };
  let tekst = "nic";
  if (skrzynia) tekst = CONFIG.sklep.skrzynie[skrzynia.rodzaj].nazwa;
  else if (c) tekst = c.rodzaj === "strefa" ? m.strefy[c.i].id : c.rodzaj === "wejscie" ? m.wejscia[c.i].id : opisy[c.rodzaj] + (c.rodzaj === "rzecz" ? ` ${c.i + 1}` : "");
  document.getElementById("zaznaczonyCel").textContent = tekst;
  edytor.doNarysowania = true;
}

function przygotujPaskiCelow() {
  const przyciski = { dodajMete: "meta", dodajPrzedmiot: "przedmiot", dodajRzecz: "rzecz", dodajStrefe: "strefa", dodajWejscie: "wejscie", dodajSkrzynie: "skrzynia" };
  for (const [id, rodzaj] of Object.entries(przyciski)) document.getElementById(id).addEventListener("click", () => dodajCel(rodzaj));
  document.getElementById("rodzajSkrzyni").addEventListener("click", zmienRodzajSkrzyni);
  document.getElementById("rzeczySkrzyni").addEventListener("click", zmienRzeczySkrzyni);
  document.getElementById("usunCel").addEventListener("click", usunCel);
}

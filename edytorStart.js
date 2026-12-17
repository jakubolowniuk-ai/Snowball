// Edytor map: zakładka Start (krok E6). Przeciąganie palcem stanowisk (stos i armatka każdej drużyny),
// startu gracza i linii startu przeciwników; rozmiar świata (Wielka arena); ostrzeżenia, gdy coś
// stoi w przeszkodzie, poza światem, po złej stronie przekątnej albo start gracza jest za blisko wrogów.
// Palec poza uchwytami przesuwa mapę (jak rączka).

const PROMIEN_UCHWYTU = 26; // pikseli ekranu: jak daleko od uchwytu można go złapać palcem
const MIN_ODLEGLOSC_STARTU = 0.2; // ułamek szerokości pola: start gracza bliżej linii wrogów = ostrzeżenie
const SWIAT_MIN = 1;
const SWIAT_MAX = 8; // największa powierzchnia świata w polach gry (szerokość × wysokość)
const KROK_SWIATA = 0.25; // zmiana rozmiaru o ćwierć pola
const NAZWY_DRUZYN = { czerwoni: "czerwonych", zieloni: "zielonych", neutralne: "wspólna" };

edytor.chwyt = null; // trwające przeciąganie uchwytu albo przesuwanie mapy

// --- Uchwyty: wszystko, co można przeciągnąć w tej zakładce ---
function uchwytyMapy() {
  const m = edytor.mapa;
  const lista = [];
  for (const [druzyna, para] of Object.entries(m.stanowiska)) {
    for (const typ of Object.keys(para)) lista.push({ rodzaj: "stanowisko", druzyna, typ, ...punktStanowiska(druzyna, typ) });
  }
  lista.push({ rodzaj: "gracz", x: j(m.start.gracz.x), y: j(m.start.gracz.y) });
  const l = liniaPrzeciwnikow();
  lista.push({ rodzaj: "linia", x: (l.p1.x + l.p2.x) / 2, y: (l.p1.y + l.p2.y) / 2 });
  return lista;
}

function punktStanowiska(druzyna, typ) {
  const poz = edytor.mapa.stanowiska[druzyna][typ];
  return { x: j(poz.x), y: j(poz.y) };
}

// Linia startu przeciwników (reguła "linia", jak w grze): od lewej krawędzi do górnej
function liniaPrzeciwnikow() {
  const m = edytor.mapa;
  const a = m.start.przeciwnicy.wartosc;
  if (m.przekatna) return { p1: { x: 0, y: j(a / CONFIG.ASPECT) }, p2: { x: j(a), y: 0 } };
  const W = polaSzer(m);
  const H = polaWys(m) / CONFIG.ASPECT;
  return { p1: { x: 0, y: j(a * H) }, p2: { x: j(a * W), y: 0 } };
}

// Wartość linii przechodzącej przez punkt (ułamki): Arena a = x + y·ASPECT, Wielka arena a = x/W + y/H
function wartoscLinii(x, y) {
  const m = edytor.mapa;
  const px = x / SZEROKOSC_POLA;
  const py = y / SZEROKOSC_POLA;
  const a = m.przekatna ? px + py * CONFIG.ASPECT : px / polaSzer(m) + py / (polaWys(m) / CONFIG.ASPECT);
  return Math.round(Math.min(0.95, Math.max(0.1, a)) * 1000) / 1000;
}

function uchwytWPunkcie(p) {
  const zasieg = PROMIEN_UCHWYTU / edytor.widok.zoom;
  let najlepszy = null;
  let najblizej = zasieg;
  for (const u of uchwytyMapy()) {
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d <= najblizej) {
      najblizej = d;
      najlepszy = u;
    }
  }
  return najlepszy;
}

// --- Przeciąganie ---
function zacznijStart(p) {
  const u = uchwytWPunkcie(p);
  edytor.chwyt = u ? { uchwyt: u, przed: migawka(), dx: u.x - p.x, dy: u.y - p.y } : { przesun: { x: p.x, y: p.y } };
  edytor.doNarysowania = true;
}

function ruchStartu(p) {
  const c = edytor.chwyt;
  if (!c) return;
  if (c.przesun) {
    // Przesuwanie mapy: punkt świata złapany palcem zostaje pod palcem
    edytor.widok.x -= p.x - c.przesun.x;
    edytor.widok.y -= p.y - c.przesun.y;
    edytor.doNarysowania = true;
    return;
  }
  const { w, h } = rozmiarSwiata(edytor.mapa);
  const x = Math.min(w, Math.max(0, p.x + c.dx));
  const y = Math.min(h, Math.max(0, p.y + c.dy));
  const u = c.uchwyt;
  const m = edytor.mapa;
  const ulamek = (v) => Math.round(v) / SZEROKOSC_POLA; // pozycja w mapie: ułamek szerokości pola
  if (u.rodzaj === "stanowisko") m.stanowiska[u.druzyna][u.typ] = { x: ulamek(x), y: ulamek(y) };
  else if (u.rodzaj === "gracz") m.start.gracz = { x: ulamek(x), y: ulamek(y) };
  else if (u.rodzaj === "linia") m.start.przeciwnicy.wartosc = wartoscLinii(x, y);
  pokazInfo();
  edytor.doNarysowania = true;
}

function zakonczStart() {
  const c = edytor.chwyt;
  edytor.chwyt = null;
  if (c && c.przed) zapiszKrok(c.przed);
}

function przerwijStart() {
  const c = edytor.chwyt;
  edytor.chwyt = null;
  if (c && c.przed && !takieSame(c.przed, migawka())) przywroc(c.przed);
}

// --- Ostrzeżenia ---
// Czy punkt (jednostki) stoi w podstawie dekoracji z kolizją (z zapasem na stopy postaci)
function wPrzeszkodzie(x, y) {
  for (const d of edytor.mapa.dekoracje) {
    const opis = DEKORACJE[d.id];
    if (!opis || opis.kolizja === "brak") continue;
    const rx = (opis.podstawa.szer / 2) * CONFIG.skalaGrafik + PROMIEN_POSTACI * 0.5;
    const ry = (opis.podstawa.wys / 2) * CONFIG.skalaGrafik + PROMIEN_POSTACI * 0.25;
    const dx = (x - j(d.x)) / rx;
    const dy = (y - j(d.y)) / ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

// Czy punkt (x, y) z zapasem na stopy postaci leży na ścianie albo zaspie z warstwy ścian?
function naScianie(x, y) {
  const sc = edytor.mapa.sciany;
  if (!sc || !sc.wiersze.length) return false;
  const r = edytor.mapa.teren.rozmiarPola;
  const rx = PROMIEN_POSTACI * 0.5;
  const ry = PROMIEN_POSTACI * 0.25;
  for (let w = Math.floor((y - ry) / r); w <= Math.floor((y + ry) / r); w++) {
    const linia = sc.wiersze[w];
    if (!linia) continue;
    for (let k = Math.floor((x - rx) / r); k <= Math.floor((x + rx) / r); k++) if (czyZnakSciany(linia[k])) return true;
  }
  return false;
}

// Strona przekątnej Areny: dodatnia = strona czerwonych (prawy dolny trójkąt)
function stronaPrzekatnej(x, y) {
  return x / SZEROKOSC_POLA + y / WYSOKOSC_POLA - 1;
}

function odlegloscOdOdcinka2(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
}

// Lista ostrzeżeń: { tekst, x, y } (x, y = gdzie postawić znak na mapie)
function ostrzezeniaMapy() {
  const m = edytor.mapa;
  if (!m) return [];
  const { w, h } = rozmiarSwiata(m);
  const wynik = [];
  const sprawdz = (nazwa, x, y, druzyna) => {
    if (x < 0 || y < 0 || x > w || y > h) wynik.push({ tekst: `${nazwa}: poza światem`, x, y });
    else if (wPrzeszkodzie(x, y)) wynik.push({ tekst: `${nazwa}: w przeszkodzie`, x, y });
    else if (naScianie(x, y)) wynik.push({ tekst: `${nazwa}: na ścianie`, x, y });
    if (m.przekatna && druzyna) {
      const strona = stronaPrzekatnej(x, y);
      if ((druzyna === "czerwoni" && strona < 0) || (druzyna === "zieloni" && strona > 0)) {
        wynik.push({ tekst: `${nazwa}: po złej stronie przekątnej`, x, y });
      }
    }
  };
  const g = m.start.gracz;
  sprawdz("start gracza", j(g.x), j(g.y), "czerwoni");
  for (const [druzyna, para] of Object.entries(m.stanowiska)) {
    for (const typ of Object.keys(para)) {
      const p = punktStanowiska(druzyna, typ);
      const nazwa = druzyna === "neutralne" ? `${typ} (wspólne)` : `${typ} ${NAZWY_DRUZYN[druzyna]}`;
      sprawdz(nazwa, p.x, p.y, druzyna === "neutralne" ? null : druzyna);
    }
  }
  // Dekoracje poza światem (np. po zmniejszeniu świata): w grze byłyby niewidoczne i bez znaczenia
  const poza = m.dekoracje.filter((d) => j(d.x) > w || j(d.y) > h);
  if (poza.length) wynik.push({ tekst: `${poza.length} dekoracji poza światem`, x: Math.min(w, j(poza[0].x)), y: Math.min(h, j(poza[0].y)) });
  for (const o of cienkiLas()) wynik.push(o);
  const w4 = uwagaWypieku();
  if (w4) wynik.push(w4);
  const l = liniaPrzeciwnikow();
  if (odlegloscOdOdcinka2(j(g.x), j(g.y), l.p1, l.p2) < j(MIN_ODLEGLOSC_STARTU)) {
    wynik.push({ tekst: "start gracza za blisko przeciwników", x: j(g.x), y: j(g.y) });
  }
  return wynik;
}

// Mapa wypieczona (wypiekanie.js), a teren, las albo rozmiar świata zmienione: stare obrazki do niej nie
// pasują, gra zbuduje ją sama (wolniej, jak przed wypiekaniem). Dekoracje i cele nie wymagają wypieczenia.
// Bez pozycji na mapie: ostrzeżenie tylko w pasku informacji (i przed grą lub eksportem).
function uwagaWypieku() {
  const w = typeof WYPIECZONE !== "undefined" && WYPIECZONE.mapy[edytor.idMapy];
  if (!w || liczPodpisMapy(edytor.mapa) === w.podpis) return null;
  return { tekst: "teren zmieniony po wypieczeniu: po eksporcie poproś o nowe wypieczenie" };
}

// Wysoki las w pasie cieńszym niż MIN_KRATEK_LASU kratek: wysokie drzewa się w nim nie pojawią (same
// krzaki, docs/forest-renderer.md). Grubość kratki: krótszy z odcinków tego samego znaku w poziomie i w
// pionie. Jedno ostrzeżenie na rodzaj. Liczone od nowa tylko po zmianie ścian (wynik w pamięci).
const MIN_KRATEK_LASU = 5;
let _cienkiLas = { klucz: null, wynik: [] };

function cienkiLas() {
  const sc = edytor.mapa.sciany;
  const klucz = sc.wiersze.join("\n");
  if (klucz === _cienkiLas.klucz) return _cienkiLas.wynik;
  const r = edytor.mapa.teren.rozmiarPola;
  const wynik = [];
  const zgloszone = new Set();
  const W = sc.wiersze;
  for (let w = 0; w < W.length; w++) {
    for (let k = 0; k < W[w].length; k++) {
      const z = W[w][k];
      if (!czyLasWysoki(z) || zgloszone.has(z)) continue;
      let a = k, b = k, g = w, d = w;
      while (W[w][a - 1] === z) a--;
      while (W[w][b + 1] === z) b++;
      while (W[g - 1] && W[g - 1][k] === z) g--;
      while (W[d + 1] && W[d + 1][k] === z) d++;
      if (Math.min(b - a + 1, d - g + 1) >= MIN_KRATEK_LASU) continue;
      zgloszone.add(z);
      wynik.push({ tekst: `las „${rodzajLasu(z).name}”: pas za cienki na wysokie drzewa (min. ${MIN_KRATEK_LASU} kratek)`, x: (k + 0.5) * r, y: (w + 0.5) * r });
    }
  }
  _cienkiLas = { klucz, wynik };
  return wynik;
}

// --- Rysowanie: uchwyty (w zakładce Start) i znaki ostrzeżeń (zawsze) ---
function rysujUchwytyStartu(c, piksel) {
  if (edytor.tryb === "start") {
    for (const u of uchwytyMapy()) {
      const zlapany = edytor.chwyt && edytor.chwyt.uchwyt && edytor.chwyt.uchwyt.rodzaj === u.rodzaj && edytor.chwyt.uchwyt.druzyna === u.druzyna && edytor.chwyt.uchwyt.typ === u.typ;
      c.beginPath();
      c.arc(u.x, u.y, (zlapany ? 16 : 12) * piksel, 0, Math.PI * 2);
      c.fillStyle = "rgba(255, 255, 255, 0.75)";
      c.fill();
      c.lineWidth = 3 * piksel;
      c.strokeStyle = "#2a6fd6";
      c.stroke();
    }
  }
  for (const o of ostrzezeniaMapy()) {
    if (o.x === undefined) continue; // ostrzeżenie bez miejsca na mapie
    c.font = `${20 * piksel}px sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("⚠️", o.x + 18 * piksel, o.y - 18 * piksel);
  }
}

// --- Rozmiar świata ---
function zmienSwiat(os, zmiana) {
  const m = edytor.mapa;
  if (m.przekatna) return; // mapa z przekątną ma zawsze jedno pole (przekątna dzieli je na dwie drużyny)
  // Rozmiar w jednostkach, zmiana o ćwierć pola; powierzchnia najwyżej SWIAT_MAX pól
  const pole = os === "szer" ? "szerokosc" : "wysokosc";
  const jednoPole = os === "szer" ? SZEROKOSC_POLA : WYSOKOSC_POLA;
  const nowy = Math.round((m.swiat[pole] / jednoPole) / KROK_SWIATA) * KROK_SWIATA + zmiana * KROK_SWIATA;
  const drugi = os === "szer" ? polaWys(m) : polaSzer(m);
  if (nowy < SWIAT_MIN || nowy * drugi > SWIAT_MAX + 1e-9) {
    const el = document.getElementById("info");
    el.textContent = nowy < SWIAT_MIN ? "Świat ma co najmniej 1 pole w każdą stronę" : `Świat może mieć najwyżej ${SWIAT_MAX} pól (szerokość × wysokość)`;
    el.className = "uwaga";
    return;
  }
  const przed = migawka();
  m.swiat[pole] = Math.round(nowy * jednoPole);
  przytnijCele(m);
  uzupelnijSiatke(); // nowe kratki terenu dostają materiał domyślny, nadmiarowe znikają
  zbudujBuforEdytora();
  zapiszKrok(przed);
  odswiezSwiat();
  pokazInfo();
  edytor.doNarysowania = true;
}

// --- Przytnij do śniegu (krok 8c) ---
// Świat zmniejszony do prostokąta, w którym coś narysowano: teren inny niż śnieg, ściany, las,
// dekoracje, stanowiska, start gracza i cele. Brzegi co ćwierć pola, bez zapasu (brief 4.12).
// Gdy z lewej albo z góry jest pusto, cała mapa przesuwa się do rogu (0, 0).
function obszarNarysowany(m) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const dodaj = (ax, ay, bx = ax, by = ay) => {
    x0 = Math.min(x0, ax); y0 = Math.min(y0, ay); x1 = Math.max(x1, bx); y1 = Math.max(y1, by);
  };
  const r = m.teren.rozmiarPola;
  // Kratki terenu i ścian: "." to zwykły śnieg (nic nie narysowano)
  for (const wiersze of [m.teren.wiersze || [], m.sciany.wiersze || []]) {
    wiersze.forEach((linia, w) => {
      for (let k = 0; k < linia.length; k++) if (linia[k] !== ".") dodaj(k * r, w * r, (k + 1) * r, (w + 1) * r);
    });
  }
  // Dekoracje: cały obrazek (kotwica to punkt obrazka na pozycji dekoracji)
  for (const d of m.dekoracje || []) {
    const o = DEKORACJE[d.id];
    const x = j(d.x), y = j(d.y);
    if (!o) { dodaj(x, y); continue; }
    const lewo = x - o.szer * o.kotwicaX, gora = y - o.wys * o.kotwicaY;
    dodaj(lewo, gora, lewo + o.szer, gora + o.wys);
  }
  // Punkty: stanowiska, start gracza, cele (ułamki szerokości pola)
  const punkty = [m.start.gracz, m.meta, m.przedmiot, ...(m.rzeczy || []), ...(m.wejscia || []), ...(m.skrzynie || [])];
  for (const para of Object.values(m.stanowiska)) punkty.push(...Object.values(para));
  for (const p of punkty) if (p) dodaj(j(p.x), j(p.y));
  for (const s of m.strefy || []) dodaj(j(s.x), j(s.y), j(s.x + s.szer), j(s.y + s.wys));
  if (x0 === Infinity) return null;
  // Do ćwierci pola na zewnątrz, ale nie poza obecny świat
  const kx = SZEROKOSC_POLA * KROK_SWIATA, ky = WYSOKOSC_POLA * KROK_SWIATA;
  const { w: W, h: H } = rozmiarSwiata(m);
  const obszar = {
    x0: Math.max(0, Math.floor(x0 / kx) * kx), y0: Math.max(0, Math.floor(y0 / ky) * ky),
    x1: Math.min(W, Math.ceil(x1 / kx) * kx), y1: Math.min(H, Math.ceil(y1 / ky) * ky),
  };
  // Co najmniej 1 pole w każdą stronę: brakujące dokładamy w prawo (w dół), a przy brzegu świata w lewo (w górę)
  const rozszerz = (a, b, min, max) => {
    if (b - a >= min) return [a, b];
    b = Math.min(max, a + min);
    return [Math.max(0, b - min), b];
  };
  [obszar.x0, obszar.x1] = rozszerz(obszar.x0, obszar.x1, SZEROKOSC_POLA * SWIAT_MIN, W);
  [obszar.y0, obszar.y1] = rozszerz(obszar.y0, obszar.y1, WYSOKOSC_POLA * SWIAT_MIN, H);
  return obszar;
}

function przytnijDoSniegu() {
  const m = edytor.mapa;
  const info = document.getElementById("info");
  if (m.przekatna) return;
  const o = obszarNarysowany(m);
  const { w: W, h: H } = rozmiarSwiata(m);
  if (!o) {
    info.textContent = "Nic nie narysowano: nie ma do czego przyciąć";
    info.className = "uwaga";
    return;
  }
  if (o.x0 === 0 && o.y0 === 0 && o.x1 === W && o.y1 === H) {
    info.textContent = "Świat już kończy się na narysowanym śniegu";
    info.className = "";
    return;
  }
  const szer = (o.x1 - o.x0) / SZEROKOSC_POLA, wys = (o.y1 - o.y0) / WYSOKOSC_POLA;
  if (!confirm(`Przyciąć świat do ${+szer.toFixed(2)} × ${+wys.toFixed(2)} pola? Pusty śnieg dookoła zniknie.`)) return;
  const przed = migawka();
  // Siatki terenu i ścian: wycinamy kratki z obszaru (ćwierć pola to całe kratki)
  const r = m.teren.rozmiarPola;
  const k0 = Math.round(o.x0 / r), k1 = Math.round(o.x1 / r);
  const w0 = Math.round(o.y0 / r), w1 = Math.round(o.y1 / r);
  const wytnij = (wiersze) => wiersze.slice(w0, w1).map((linia) => linia.slice(k0, k1));
  if (m.teren.wiersze && m.teren.wiersze.length) m.teren.wiersze = wytnij(m.teren.wiersze);
  m.sciany.wiersze = wytnij(m.sciany.wiersze);
  if (m.teren.snieg && m.teren.snieg.length) m.teren.snieg = wytnij(m.teren.snieg);
  // Wszystko inne przesuwamy o lewy górny róg obszaru (ułamki szerokości pola)
  const dx = o.x0 / SZEROKOSC_POLA, dy = o.y0 / SZEROKOSC_POLA;
  const przesun = (p) => {
    p.x = Math.round((p.x - dx) * 1000) / 1000;
    p.y = Math.round((p.y - dy) * 1000) / 1000;
  };
  const punkty = [m.start.gracz, m.meta, m.przedmiot, ...(m.dekoracje || []), ...(m.rzeczy || []),
    ...(m.wejscia || []), ...(m.skrzynie || []), ...(m.strefy || [])];
  for (const para of Object.values(m.stanowiska)) punkty.push(...Object.values(para));
  for (const p of punkty) if (p) przesun(p);
  m.swiat = { szerokosc: Math.round(o.x1 - o.x0), wysokosc: Math.round(o.y1 - o.y0) };
  przytnijCele(m);
  uzupelnijSiatke();
  zbudujBuforEdytora();
  zapiszKrok(przed);
  odswiezSwiat();
  pokazInfo();
  edytor.doNarysowania = true;
}

// Przekątna (arena 1 pole, czerwoni kontra zieloni) albo mapa bez przekątnej (dowolny świat,
// wspólny stos i armatka). Włączenie zmniejsza świat do 1 pola; elementy poza nim trafiają na jego brzeg.
function przelaczPrzekatna() {
  const m = edytor.mapa;
  const przed = migawka();
  if (!m.przekatna) {
    const duzy = m.swiat.szerokosc > SZEROKOSC_POLA || m.swiat.wysokosc > WYSOKOSC_POLA;
    if (duzy && !confirm("Mapa z przekątną ma 1 pole. Zmniejszyć świat? Teren poza polem zniknie.")) return;
    m.przekatna = true;
    m.swiat = { szerokosc: SZEROKOSC_POLA, wysokosc: WYSOKOSC_POLA };
    // Stanowiska czerwonych z dawnych wspólnych, zielonych lustrzanie (obrót o pół pola)
    // Co było poza polem, dostaje pozycję domyślną na stronie czerwonych (jak arena_1)
    const n = m.stanowiska.neutralne || m.stanowiska.czerwoni;
    const wPolu = (p, domyslna) => (p.x > 0 && p.x < 1 && p.y > 0 && p.y < 0.5 ? { ...p } : domyslna);
    const lustro = (p) => ({ x: Math.round((1 - p.x) * 1000) / 1000, y: Math.round((0.5 - p.y) * 1000) / 1000 });
    const czerwoni = { stos: wPolu(n.stos, { x: 0.54, y: 0.4 }), armatka: wPolu(n.armatka, { x: 0.3, y: 0.42 }) };
    m.stanowiska = { czerwoni, zieloni: { stos: lustro(czerwoni.stos), armatka: lustro(czerwoni.armatka) } };
    m.start.gracz = wPolu(m.start.gracz, { x: 0.62, y: 0.42 });
    przytnijCele(m);
  } else {
    m.przekatna = false;
    const c = m.stanowiska.czerwoni;
    m.stanowiska = { neutralne: { stos: { ...c.stos }, armatka: { ...c.armatka } } };
  }
  uzupelnijSiatke();
  zbudujBuforEdytora();
  zapiszKrok(przed);
  odswiezSwiat();
  pokazInfo();
  edytor.doNarysowania = true;
}

// Cele (edytorCele.js) z powrotem w świecie po jego zmniejszeniu
function przytnijCele(m) {
  const W = polaSzer(m);
  const H = polaWys(m) * WYSOKOSC_POLA / SZEROKOSC_POLA;
  const wSwiecie = (p) => Object.assign(p, { x: Math.min(W, p.x), y: Math.min(H, p.y) });
  if (m.meta) wSwiecie(m.meta);
  if (m.przedmiot) wSwiecie(m.przedmiot);
  for (const r of m.rzeczy || []) wSwiecie(r);
  for (const w of m.wejscia || []) wSwiecie(w);
  for (const s of m.skrzynie || []) wSwiecie(s);
  for (const s of m.strefy || []) {
    s.x = Math.max(0, Math.min(s.x, W - s.szer));
    s.y = Math.max(0, Math.min(s.y, H - s.wys));
    s.szer = Math.min(s.szer, W);
    s.wys = Math.min(s.wys, H);
  }
}

function odswiezSwiat() {
  const m = edytor.mapa;
  if (!m) return;
  const arena = m.przekatna;
  const przycisk = document.getElementById("przyciskPrzekatna");
  przycisk.classList.toggle("wlaczony", !!arena);
  przycisk.textContent = arena ? "Przekątna: tak" : "Przekątna: nie";
  document.getElementById("opisSwiata").textContent = arena ? "Z przekątną: zawsze 1 pole" : "Świat (pól gry)";
  for (const id of ["swiatSzer", "swiatWys", "przyciskPrzytnij"]) document.getElementById(id).style.display = arena ? "none" : "";
  document.getElementById("wartoscSzer").textContent = +polaSzer(m).toFixed(2);
  document.getElementById("wartoscWys").textContent = +polaWys(m).toFixed(2);
}

function przygotujPaskiStartu() {
  document.getElementById("szerMniej").addEventListener("click", () => zmienSwiat("szer", -1));
  document.getElementById("szerWiecej").addEventListener("click", () => zmienSwiat("szer", 1));
  document.getElementById("wysMniej").addEventListener("click", () => zmienSwiat("wys", -1));
  document.getElementById("wysWiecej").addEventListener("click", () => zmienSwiat("wys", 1));
  document.getElementById("przyciskPrzekatna").addEventListener("click", przelaczPrzekatna);
  document.getElementById("przyciskPrzytnij").addEventListener("click", przytnijDoSniegu);
}

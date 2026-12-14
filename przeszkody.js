// Przeszkody: dekoracje z mapy (stan.mapa), opisane w dane/dekoracje.js.
// Dekoracja z kolizją "owal" ma "podstawę", czyli owal na ziemi: w podstawie zatrzymują się
// śnieżki i nie mogą w nią wejść zawodnicy (stopy zawodnika zostają poza owalem).
// Dekoracja z kolizją "brak" to sama ozdoba (rysujemy ją, ale nic nie blokuje).
// Ściany (mapa.sciany, krok W5): kratki "#" (ściana), "l" (lód) i "z" (niska zaspa) blokują ruch i śnieżki
// tak jak podstawy dekoracji. Kolizja liczona z kratek mapy, nie z grafiki.
// Niskie osłony (krok L4): dekoracje z "niska: true" oraz kratki "z" i niskiego lasu ("5".."7").
// Kto przy nich stoi, rzuca nad nimi; trafić go można tylko, gdy jest wychylony (rdzen.js).

// Na początku poziomu: dekoracje i ściany mapy od nowa (zamieć i rozbijanie zasp mogły je usunąć).
// Są w stanie gry (stan.dekoracje, stan.sciany), bo zmieniają się w trakcie poziomu.
function zacznijPrzeszkody(stan) {
  // Lista dekoracji mapy w jednostkach pola; id: numer dekoracji (śnieżka pamięta numery osłon)
  stan.dekoracje = stan.mapa.dekoracje
    .filter((d) => DEKORACJE[d.id])
    .map((d, i) => {
      const opis = DEKORACJE[d.id];
      return {
        id: i + 1,
        sciezka: opis.plik,
        x: j(d.x),
        y: j(d.y), // środek podstawy (tu stoi dekoracja)
        rx: (opis.podstawa.szer / 2) * CONFIG.skalaGrafik, // połowa szerokości owalu
        ry: (opis.podstawa.wys / 2) * CONFIG.skalaGrafik, // połowa głębokości owalu
        kolizja: opis.kolizja !== "brak",
        naZiemi: opis.warstwa === "ziemia", // rysowana zawsze pod postaciami
        kruche: !!opis.kruche, // zaspa do rozbicia (krok K2)
        niska: !!opis.niska, // niska osłona: można zza niej rzucać
        trafienia: 0,
        drzenie: 0, // ile sekund jeszcze drży po trafieniu
      };
    });
  // Ściany: kopia kratek na poziom (zamieć usuwa kratki poza granicą)
  const m = stan.mapa;
  const wiersze = m.sciany && m.sciany.wiersze.some(liniaMaSciane) ? m.sciany.wiersze.slice() : [];
  stan.sciany = { wiersze, r: m.teren ? m.teren.rozmiarPola : 12.5, granica: null };
}

// Lista dekoracji obecnego poziomu
function wszystkieDekoracje() {
  return stan.dekoracje;
}

// Tylko dekoracje, które blokują ruch i śnieżki
function przeszkody() {
  return wszystkieDekoracje().filter((p) => p.kolizja);
}

// --- Ściany z kratek mapy (znaki ZNAKI_SCIAN w podstawy.js) ---

// Ściany obecnego poziomu: { wiersze, r (rozmiar kratki), granica }
function scianyPoziomu() {
  return stan.sciany;
}

// Zamieć: kratki ścian, których środek jest poza granicą, znikają (co kilka z chmurką). Sprawdzamy
// tylko po ruchu granicy. Wygląd: warstwa ścian jest przycinana do granicy (sciany.js).
function usunScianyPoza(stan) {
  const s = scianyPoziomu();
  if (!s.wiersze.length) return;
  const g = stan.swiat;
  const klucz = [g.x0, g.y0, g.x1, g.y1].map(Math.round).join(",");
  if (klucz === s.granica) return;
  s.granica = klucz;
  let ile = 0;
  s.wiersze = s.wiersze.map((linia, w) => {
    if (!liniaMaSciane(linia)) return linia;
    let nowa = "";
    for (let k = 0; k < linia.length; k++) {
      const z = linia[k];
      const x = (k + 0.5) * s.r;
      const y = (w + 0.5) * s.r;
      if (czyZnakSciany(z) && pozaGranica(stan, x, y, 0)) {
        if (ile++ % 4 === 0) chmurkaZamieci(stan, x, y - 20);
        nowa += ".";
      } else nowa += z;
    }
    return nowa;
  });
}

// Znak ściany w kratce (k, w) albo null
function scianaWKratce(k, w) {
  const s = scianyPoziomu();
  const linia = s.wiersze[w];
  const z = linia && linia[k];
  return czyZnakSciany(z) ? z : null;
}


// Czy znak kratki to niska osłona: niska zaspa "z" albo niski las (krzaki)
function czyNiskaSciana(z) {
  return z === "z" || (!!rodzajLasu(z) && !czyLasWysoki(z));
}

// Klucze "k,w" niskich kratek przy stopach (x, y): osłona postaci w warstwie ścian.
// Zaczynamy od kratek, które zachodzą na prostokąt stóp powiększony o oslona.zasieg, i idziemy
// po sąsiednich niskich kratkach do odległości oslona.glebokosc od stóp (gruby pas krzaków też).
function kratkiOslonyStop(x, y) {
  const s = scianyPoziomu();
  const wynik = [];
  if (!s.wiersze.length) return wynik;
  const zapas = j(CONFIG.oslona.zasieg);
  const glebokosc = j(CONFIG.oslona.glebokosc);
  const { rx, ry } = _stopyProstokat();
  const niska = (k, w) => {
    const z = scianaWKratce(k, w);
    return !!z && czyNiskaSciana(z);
  };
  const widziane = new Set();
  const dodaj = (k, w) => {
    const kl = k + "," + w;
    if (widziane.has(kl)) return;
    widziane.add(kl);
    wynik.push(kl);
  };
  for (let w = Math.floor((y - ry - zapas) / s.r); w <= Math.floor((y + ry + zapas) / s.r); w++) {
    for (let k = Math.floor((x - rx - zapas) / s.r); k <= Math.floor((x + rx + zapas) / s.r); k++) if (niska(k, w)) dodaj(k, w);
  }
  // Rozlewanie po sąsiadach (wynik rośnie w trakcie pętli)
  for (let i = 0; i < wynik.length; i++) {
    const [k, w] = wynik[i].split(",").map(Number);
    for (const [dk, dw] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = k + dk, nw = w + dw;
      if (!niska(nk, nw)) continue;
      if (Math.hypot((nk + 0.5) * s.r - x, (nw + 0.5) * s.r - y) > glebokosc) continue;
      dodaj(nk, nw);
    }
  }
  return wynik;
}

// Pierwszy punkt odcinka w ścianie (idąc od początku) albo null. Krok 1/3 kratki, żeby nie przeskoczyć.
// pominKratke (opcjonalnie): funkcja (k, w), która zwraca true, gdy śnieżka ma nad kratką przelecieć
function scianaNaOdcinku(ax, ay, bx, by, pominKratke) {
  const s = scianyPoziomu();
  if (!s.wiersze.length) return null;
  const d = Math.hypot(bx - ax, by - ay);
  const ile = Math.max(1, Math.ceil(d / (s.r / 3)));
  for (let i = 0; i <= ile; i++) {
    const x = ax + ((bx - ax) * i) / ile;
    const y = ay + ((by - ay) * i) / ile;
    const k = Math.floor(x / s.r);
    const w = Math.floor(y / s.r);
    const z = scianaWKratce(k, w);
    if (z && !(pominKratke && pominKratke(k, w))) {
      // Udaje przeszkodę: miejsce trafienia i wysokość (do rozbryzgu śnieżki)
      const wys = z === "z" ? WYGLAD_SCIAN.wysokoscNiskiej : rodzajLasu(z) ? wysokoscLasu(z) : WYGLAD_SCIAN.wysokosc;
      return { x, y, sciana: true, wysokosc: wys };
    }
  }
  return null;
}

// Prostokąt stóp (pół szerokości, pół głębokości), taki sam jak owal stóp przy dekoracjach
function _stopyProstokat() {
  return { rx: PROMIEN_POSTACI * 0.5, ry: PROMIEN_POSTACI * 0.25 };
}

// Czy prostokąt stóp ze środkiem (x, y) zachodzi na którąś kratkę ściany?
function stopyWScianie(x, y) {
  const s = scianyPoziomu();
  if (!s.wiersze.length) return false;
  const { rx, ry } = _stopyProstokat();
  for (let w = Math.floor((y - ry) / s.r); w <= Math.floor((y + ry) / s.r); w++) {
    for (let k = Math.floor((x - rx) / s.r); k <= Math.floor((x + rx) / s.r); k++) if (scianaWKratce(k, w)) return true;
  }
  return false;
}

// Wypycha stopy (punkt x, y) ze ścian najkrótszą drogą (w poziomie albo w pionie), kilka razy,
// żeby przy narożnikach też wyszło. Zwraca nowe { x, y }.
// g: dozwolone miejsca stóp { x0, x1, y0, y1 } (w świecie); kierunku, który wypchnąłby poza nie,
// nie wybieramy (C2, 14.12: ściana przy krawędzi świata wypychała gracza poza świat i ten się zacinał).
function wypchnijStopyZeScian(x, y, g = null) {
  const s = scianyPoziomu();
  if (!s.wiersze.length) return { x, y };
  const { rx, ry } = _stopyProstokat();
  const wGranicach = (nx, ny) => !g || (nx >= g.x0 && nx <= g.x1 && ny >= g.y0 && ny <= g.y1);
  for (let proba = 0; proba < 4; proba++) {
    let ruszone = false;
    for (let w = Math.floor((y - ry) / s.r); w <= Math.floor((y + ry) / s.r) && !ruszone; w++) {
      for (let k = Math.floor((x - rx) / s.r); k <= Math.floor((x + rx) / s.r) && !ruszone; k++) {
        if (!scianaWKratce(k, w)) continue;
        // Nakładanie się prostokąta stóp i kratki w obu osiach
        let lewo = x + rx - k * s.r; // o tyle trzeba w lewo
        let prawo = (k + 1) * s.r - (x - rx); // o tyle w prawo
        let gora = y + ry - w * s.r;
        let dol = (w + 1) * s.r - (y - ry);
        if (Math.min(lewo, prawo, gora, dol) <= 0) continue;
        // Kierunki poza świat odpadają (chyba że żaden nie zostaje)
        const zle = [!wGranicach(x - lewo - 0.01, y), !wGranicach(x + prawo + 0.01, y), !wGranicach(x, y - gora - 0.01), !wGranicach(x, y + dol + 0.01)];
        if (!zle.every(Boolean)) {
          if (zle[0]) lewo = Infinity;
          if (zle[1]) prawo = Infinity;
          if (zle[2]) gora = Infinity;
          if (zle[3]) dol = Infinity;
        }
        const m = Math.min(lewo, prawo, gora, dol);
        if (m === lewo) x -= lewo + 0.01;
        else if (m === prawo) x += prawo + 0.01;
        else if (m === gora) y -= gora + 0.01;
        else y += dol + 0.01;
        ruszone = true;
      }
    }
    if (!ruszone) break;
  }
  if (!stopyWScianie(x, y)) return { x, y };
  // Dalej w ścianie (np. głęboko w ukośnej ścianie): najbliższe wolne miejsce dookoła
  for (let d = s.r / 4; d <= s.r * 16; d += s.r / 4) {
    for (let n = 0; n < 16; n++) {
      const kat = (n * Math.PI) / 8;
      const nx = x + Math.cos(kat) * d;
      const ny = y + Math.sin(kat) * d;
      if (!stopyWScianie(nx, ny) && wGranicach(nx, ny)) return { x: nx, y: ny };
    }
  }
  return { x, y };
}

// Zamieć: przeszkody poza granicą świata znikają z chmurką
function usunPrzeszkodyPoza(stan) {
  usunScianyPoza(stan);
  const lista = wszystkieDekoracje();
  for (let i = lista.length - 1; i >= 0; i--) {
    const p = lista[i];
    if (pozaGranica(stan, p.x, p.y, 0)) {
      chmurkaZamieci(stan, p.x, p.y - 20);
      lista.splice(i, 1);
    }
  }
}

// Śnieżka drużyny gracza (druzyna: drużyna rzucającego) trafiła kruchą zaspę: liczymy trafienie, po ostatnim zaspa znika
// z chmurką śniegu. Przeciwnicy zasp nie rozbijają (decyzja Jakuba 2.12). Zwraca true, gdy zniknęła.
function trafKrucha(stan, p, druzyna) {
  if (!p.kruche || druzyna !== stan.gracz.druzyna) return false;
  const K = CONFIG.krucheZaspy;
  p.trafienia += 1;
  p.drzenie = K.czasDrzenia;
  if (p.trafienia < K.zycia) return false;
  const lista = wszystkieDekoracje();
  lista.splice(lista.indexOf(p), 1);
  chmurkaZamieci(stan, p.x, p.y - p.ry);
  return true;
}

// Czy odcinek (ax, ay)-(bx, by) przecina podstawę przeszkody p?
// Liczymy w "spłaszczonych" współrzędnych, w których owal staje się kołem o promieniu 1.
function odcinekPrzecinaPodstawe(p, ax, ay, bx, by) {
  const d = odlegloscOdOdcinka(0, 0, (ax - p.x) / p.rx, (ay - p.y) / p.ry, (bx - p.x) / p.rx, (by - p.y) / p.ry);
  return d <= 1;
}

// Pierwsza przeszkoda, w którą wjeżdża odcinek (najbliżej jego początku), albo null
// pomin (opcjonalnie): funkcja, która dla dekoracji zwraca true, gdy śnieżka ma nad nią przelecieć
// pominKratke (opcjonalnie): to samo dla kratki ściany (k, w)
function przeszkodaNaOdcinku(ax, ay, bx, by, pomin, pominKratke) {
  const sciana = scianaNaOdcinku(ax, ay, bx, by, pominKratke);
  let pierwsza = sciana;
  let najblizej = sciana ? Math.hypot(sciana.x - ax, sciana.y - ay) : Infinity;
  for (const p of przeszkody()) {
    if (pomin && pomin(p)) continue;
    if (!odcinekPrzecinaPodstawe(p, ax, ay, bx, by)) continue;
    const d = Math.hypot(p.x - ax, p.y - ay);
    if (d < najblizej) {
      najblizej = d;
      pierwsza = p;
    }
  }
  return pierwsza;
}

// Niskie dekoracje, przy których stoją stopy (x, y): osłony postaci (rzucanie zza przeszkód)
function oslonyStop(x, y) {
  const zapas = j(CONFIG.oslona.zasieg);
  return przeszkody().filter((p) => {
    if (!p.niska) return false;
    const o = owalDlaStop(p);
    const dx = (x - p.x) / (o.rx + zapas);
    const dy = (y - p.y) / (o.ry + zapas);
    return dx * dx + dy * dy < 1;
  });
}

// Owal, w który nie mogą wejść stopy zawodnika: podstawa powiększona o "grubość" stóp
function owalDlaStop(p) {
  return { rx: p.rx + PROMIEN_POSTACI * 0.5, ry: p.ry + PROMIEN_POSTACI * 0.25 };
}

// Czy punkt stóp (x, y) jest w którejś przeszkodzie?
function stopyWPrzeszkodzie(x, y) {
  if (stopyWScianie(x, y)) return true;
  return przeszkody().some((p) => {
    const o = owalDlaStop(p);
    const dx = (x - p.x) / o.rx;
    const dy = (y - p.y) / o.ry;
    return dx * dx + dy * dy < 1;
  });
}

// Wypycha zawodnika z przeszkód na brzeg owalu (dzięki temu "ślizga się" po przeszkodzie)
function wypchnijZPrzeszkod(z) {
  const przesuniecieStop = PROMIEN_POSTACI * 0.85; // stopy są niżej niż środek zawodnika
  // Dozwolone miejsca środka postaci: świat bez promienia postaci (jak ograniczDoSwojejStrony w rdzen.js)
  const sw = stan.swiat;
  const r = PROMIEN_POSTACI;
  const g = sw ? { x0: sw.x0 + r, x1: sw.x1 - r, y0: sw.y0 + r, y1: sw.y1 - r } : null;
  for (const p of przeszkody()) {
    const o = owalDlaStop(p);
    let dx = (z.x - p.x) / o.rx;
    let dy = (z.y + przesuniecieStop - p.y) / o.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 >= 1) continue;
    if (d2 === 0) dy = -1; // dokładnie w środku: wypychamy do góry
    const k = 1 / Math.sqrt(dx * dx + dy * dy);
    let nx = p.x + dx * k * o.rx;
    let ny = p.y + dy * k * o.ry - przesuniecieStop;
    // Wypchnięcie poza świat: zostajemy przy krawędzi i wychodzimy z owalu wzdłuż niej (C2, 14.12)
    if (g && (nx < g.x0 || nx > g.x1)) {
      nx = Math.min(Math.max(nx, g.x0), g.x1);
      const ex = (nx - p.x) / o.rx;
      ny = p.y + (dy < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - ex * ex)) * o.ry - przesuniecieStop;
    }
    if (g && (ny < g.y0 || ny > g.y1)) {
      ny = Math.min(Math.max(ny, g.y0), g.y1);
      const ey = (ny + przesuniecieStop - p.y) / o.ry;
      nx = p.x + (dx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - ey * ey)) * o.rx;
    }
    z.x = nx;
    z.y = ny;
  }
  // Ściany: wypychamy stopy z kratek (zawodnik "ślizga się" wzdłuż ściany), nie poza świat
  const gs = g && { x0: g.x0, x1: g.x1, y0: g.y0 + przesuniecieStop, y1: g.y1 + przesuniecieStop };
  const st = wypchnijStopyZeScian(z.x, z.y + przesuniecieStop, gs);
  z.x = st.x;
  z.y = st.y - przesuniecieStop;
}

// --- Omijanie ścian (krok P2): trasa A* po siatce ---
// A* (A-gwiazdka) szuka najkrótszej drogi po kratkach, omijając zajęte. Liczymy ją tylko wtedy,
// gdy prosta droga przecina ścianę. Punkty trasy to miejsca stóp; zwracamy środki postaci.

// Kopiec: zbiór, z którego zawsze zdejmujemy element z najmniejszym priorytetem (szybko)
class _Kopiec {
  constructor() {
    this.el = [];
  }
  rozmiar() {
    return this.el.length;
  }
  dodaj(wartosc, priorytet) {
    const a = this.el;
    a.push([priorytet, wartosc]);
    let i = a.length - 1;
    while (i > 0) {
      const r = (i - 1) >> 1;
      if (a[r][0] <= a[i][0]) break;
      [a[r], a[i]] = [a[i], a[r]];
      i = r;
    }
  }
  zdejmij() {
    const a = this.el;
    const wierzch = a[0][1];
    const ost = a.pop();
    if (a.length) {
      a[0] = ost;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const p = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (p < a.length && a[p][0] < a[m][0]) m = p;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return wierzch;
  }
}

// Czy pas szerokości stóp od (ax, ay) do (bx, by) (miejsca stóp) jest wolny od ścian?
function pasWolnyOdScian(ax, ay, bx, by) {
  const { rx } = _stopyProstokat();
  const d = Math.hypot(bx - ax, by - ay) || 1;
  const px = (-(by - ay) / d) * rx; // przesunięcie w bok o pół szerokości stóp
  const py = ((bx - ax) / d) * rx;
  return !scianaNaOdcinku(ax, ay, bx, by) && !scianaNaOdcinku(ax + px, ay + py, bx + px, by + py) && !scianaNaOdcinku(ax - px, ay - py, bx - px, by - py);
}

// Trasa dla postaci z do punktu (celX, celY) (środek postaci): lista punktów (środków) albo
// null, gdy prosta droga jest wolna albo trasy nie ma (wtedy postać idzie prosto jak dawniej)
function trasaWokolScian(z, celX, celY) {
  const s = scianyPoziomu();
  if (!s.wiersze.length) return null;
  const st = PROMIEN_POSTACI * 0.85;
  const ax = z.x, ay = z.y + st, bx = celX, by = celY + st;
  if (pasWolnyOdScian(ax, ay, bx, by)) return null;
  const krok = s.r * CONFIG.omijanie.kratki; // bok kratki trasy (jednostki pola)
  const sw = stan.swiat;
  const kol = Math.ceil((sw.x1 - sw.x0) / krok);
  const wie = Math.ceil((sw.y1 - sw.y0) / krok);
  const punkt = (i) => ({ x: sw.x0 + ((i % kol) + 0.5) * krok, y: sw.y0 + (Math.floor(i / kol) + 0.5) * krok });
  const indeks = (x, y) => {
    const k = Math.floor((x - sw.x0) / krok);
    const w = Math.floor((y - sw.y0) / krok);
    return k < 0 || w < 0 || k >= kol || w >= wie ? -1 : w * kol + k;
  };
  const znak = z.druzyna === "czerwoni" ? 1 : -1;
  const wolne = new Map(); // czy kratka przejezdna (liczone tylko dla odwiedzanych)
  const przejezdna = (i) => {
    if (wolne.has(i)) return wolne.get(i);
    const p = punkt(i);
    let ok = !stopyWScianie(p.x, p.y);
    if (ok && !bezPrzekatnej(stan)) ok = odlegloscOdPrzekatnej(p.x, p.y - st) * znak >= PROMIEN_POSTACI;
    wolne.set(i, ok);
    return ok;
  };
  const start = indeks(ax, ay);
  const meta = indeks(bx, by);
  if (start < 0 || meta < 0) return null;
  // A*: koszt dotąd (g), szacunek do mety (prosto po skosie), otwarte kratki w kopcu (najlepsza na wierzchu)
  const g = new Map([[start, 0]]);
  const skad = new Map();
  const otwarte = new _Kopiec();
  const szac = (i) => {
    const p = punkt(i), q = punkt(meta);
    const dx = Math.abs(p.x - q.x), dy = Math.abs(p.y - q.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  otwarte.dodaj(start, szac(start));
  const zamkniete = new Set();
  let znaleziona = false;
  for (let n = 0; otwarte.rozmiar() && n < CONFIG.omijanie.maxKratek; n++) {
    const obecna = otwarte.zdejmij();
    if (zamkniete.has(obecna)) continue; // stary wpis (kratka miała potem lepszy koszt)
    zamkniete.add(obecna);
    if (obecna === meta) {
      znaleziona = true;
      break;
    }
    const k = obecna % kol, w = Math.floor(obecna / kol);
    for (let dw = -1; dw <= 1; dw++) {
      for (let dk = -1; dk <= 1; dk++) {
        if (!dk && !dw) continue;
        const nk = k + dk, nw = w + dw;
        if (nk < 0 || nw < 0 || nk >= kol || nw >= wie) continue;
        const sasiad = nw * kol + nk;
        if (sasiad !== meta && !przejezdna(sasiad)) continue;
        // Po skosie tylko, gdy obie kratki obok są wolne (bez ścinania narożników ściany)
        if (dk && dw && (!przejezdna(w * kol + nk) || !przejezdna(nw * kol + k))) continue;
        const nowy = g.get(obecna) + (dk && dw ? Math.SQRT2 : 1) * krok;
        if (g.has(sasiad) && g.get(sasiad) <= nowy) continue;
        g.set(sasiad, nowy);
        skad.set(sasiad, obecna);
        otwarte.dodaj(sasiad, nowy + szac(sasiad));
      }
    }
  }
  if (!znaleziona) return null;
  // Od mety do startu, potem wygładzenie: pomijamy punkty, do których da się dojść prosto
  const kratki = [];
  for (let i = meta; i !== start; i = skad.get(i)) kratki.unshift(i);
  const punkty = [...kratki.slice(0, -1).map(punkt), { x: bx, y: by }];
  const trasa = [];
  let od = { x: ax, y: ay };
  let i = 0;
  while (i < punkty.length) {
    let dalej = i;
    while (dalej + 1 < punkty.length && pasWolnyOdScian(od.x, od.y, punkty[dalej + 1].x, punkty[dalej + 1].y)) dalej++;
    trasa.push(punkty[dalej]);
    od = punkty[dalej];
    i = dalej + 1;
  }
  return trasa.map((p) => ({ x: p.x, y: p.y - st }));
}

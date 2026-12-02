// Łupy (krok K4): po eliminacji przeciwnika może zostać moneta albo bonus (szanse z config.js → lupy).
// Gracz (i sojusznik) zbiera ją, trafiając śnieżką. Monety zapisujemy w pamięci telefonu
// (localStorage), licznik widać w menu i w grze. Po wygranej jest chwila na zebranie łupów.
// Logika bez rysowania (rysowanie łupów: draw.js).

const KLUCZ_MONET = "snowcraft_monety";

function monety() {
  try {
    return Number(localStorage.getItem(KLUCZ_MONET)) || 0;
  } catch (e) {
    return 0; // pamięć zablokowana (tryb prywatny): licznik od zera
  }
}

function dodajMonety(ile) {
  try {
    localStorage.setItem(KLUCZ_MONET, String(monety() + ile));
  } catch (e) {
    // bez zapisu: monety tylko w tej grze nie zostaną zapamiętane
  }
}

// --- Zapas bonusów (krok K5) ---
// Bonusy zebrane przez gracza czekają w zapasie (najwyżej lupy.maxZapasu sztuk rodzaju)
// i działają dopiero po dotknięciu ikony na pasku. Zapis w telefonie.
const KLUCZ_ZAPASU = "snowcraft_zapas";

function zapas() {
  try {
    return JSON.parse(localStorage.getItem(KLUCZ_ZAPASU)) || {};
  } catch (e) {
    return {};
  }
}

function zapiszZapas(z) {
  try {
    localStorage.setItem(KLUCZ_ZAPASU, JSON.stringify(z));
  } catch (e) {
    // bez zapisu w pamięci telefonu
  }
  if (typeof odswiezPasekZapasu === "function") odswiezPasekZapasu(); // pasek w grze (tryby.js)
}

// Dodaje bonus do zapasu; false, gdy tego rodzaju jest już najwięcej
function dodajDoZapasu(id) {
  const z = zapas();
  if ((z[id] || 0) >= CONFIG.lupy.maxZapasu) return false;
  z[id] = (z[id] || 0) + 1;
  zapiszZapas(z);
  return true;
}

// Gracz używa bonusu z zapasu (dotknięcie ikony)
function uzyjZZapasu(stan, id) {
  const z = zapas();
  if (!(z[id] > 0) || !graczMozeSterowac(stan)) return false;
  z[id] -= 1;
  if (!z[id]) delete z[id];
  zapiszZapas(z);
  uzyjBonusu(stan, stan.gracz, id, stan.gracz.x, stan.gracz.y);
  return true;
}

// Nowy poziom: bez łupów i bez czasu zbierania
function zacznijLupy(stan) {
  stan.lupy = [];
  stan.zbieranie = null;
}

// Przeciwnik z właśnie odpadł: z szansą zostawia monetę (wartą tyle, ile miał żyć) albo bonus
// (losowy, bez Upicia, które wybucha w miejscu)
function zostawLup(stan, z) {
  if (z.druzyna === stan.gracz.druzyna) return;
  const los = Math.random();
  const L = CONFIG.lupy;
  const r = j(L.rozrzut);
  const x = z.x + (Math.random() - 0.5) * 2 * r;
  const y = z.y + Math.random() * r;
  if (los < L.szansaMonety) stan.lupy.push({ typ: "moneta", wartosc: z.maxTrafien, x, y });
  else if (los < L.szansaMonety + L.szansaBonusu) {
    let typ = losujTypBonusu(stan);
    for (let i = 0; i < 10 && typ.id === "upicie"; i++) typ = losujTypBonusu(stan);
    if (typ.id !== "upicie") stan.lupy.push({ typ: "bonus", bonus: typ.id, x, y });
  }
}

// Śnieżka sn może zebrać łup? Tylko drużyna gracza (gracz, sojusznik)
function sniezkaZbieraLupy(stan, sn) {
  return sn.rzucajacy && sn.rzucajacy.druzyna === stan.gracz.druzyna;
}

function zbierzLup(stan, l) {
  stan.lupy = stan.lupy.filter((x) => x !== l);
  if (l.typ === "bonus") {
    // Do zapasu; gdy pełny, bonus działa od razu (u gracza)
    if (dodajDoZapasu(l.bonus)) chmurkaSniegu(stan, l.x, l.y);
    else uzyjBonusu(stan, stan.gracz, l.bonus, l.x, l.y);
    return;
  }
  dodajMonety(l.wartosc);
  stan.chmurki.push({ napis: `+${l.wartosc}`, x: l.x, y: l.y, czas: 0, trwa: CONFIG.lupy.czasNapisu });
}

// Co klatkę: odliczanie czasu na zbieranie po wygranej
function aktualizujLupy(stan, dt) {
  if (stan.zbieranie && !stan.koniec) stan.zbieranie.zostalo -= dt;
}

// Wygrana, ale leżą łupy: najpierw czas na zbieranie. Zwraca true, gdy jeszcze trwa.
function trwaZbieranie(stan) {
  if (!stan.lupy.length) return false;
  if (!stan.zbieranie) stan.zbieranie = { zostalo: CONFIG.lupy.czasZbierania };
  return stan.zbieranie.zostalo > 0;
}

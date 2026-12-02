// Łupy (krok K4): po eliminacji przeciwnika może zostać moneta (szansa z config.js → lupy).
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

// Nowy poziom: bez łupów i bez czasu zbierania
function zacznijLupy(stan) {
  stan.lupy = [];
  stan.zbieranie = null;
}

// Przeciwnik z właśnie odpadł: z szansą zostawia monetę wartą tyle, ile miał żyć
function zostawLup(stan, z) {
  if (z.druzyna === stan.gracz.druzyna) return;
  if (Math.random() >= CONFIG.lupy.szansaMonety) return;
  const r = j(CONFIG.lupy.rozrzut);
  stan.lupy.push({ typ: "moneta", wartosc: z.maxTrafien, x: z.x + (Math.random() - 0.5) * 2 * r, y: z.y + Math.random() * r });
}

// Śnieżka sn może zebrać łup? Tylko drużyna gracza (gracz, sojusznik)
function sniezkaZbieraLupy(stan, sn) {
  return sn.rzucajacy && sn.rzucajacy.druzyna === stan.gracz.druzyna;
}

function zbierzLup(stan, l) {
  stan.lupy = stan.lupy.filter((x) => x !== l);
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

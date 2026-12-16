// Cele zadań (krok 2, 9b): kiedy plansza jest wygrana. Cel jest w danych zadania (dane/zadania.js),
// plansza spoza kampanii (Mapy testowe) ma cel "eliminacja". Logika bez rysowania.

// Czy postać to boss (typ z "boss: true" w config.js)
function czyBoss(z) {
  const typ = z.typ && CONFIG.typy[z.typ];
  return !!(typ && typ.boss);
}

function celPlanszy(stan) {
  if (stan.przetrwanie) return { typ: "przetrwanie" }; // bez wygranej: gra do upadku gracza
  return (stan.zadanie && ZADANIA[stan.zadanie].cel) || { typ: "eliminacja" };
}

// Czy zadanie ma modyfikator (np. "gubienie", "spowolnienie", "zamiec")?
function maModyfikator(stan, id) {
  return !!stan.zadanie && (ZADANIA[stan.zadanie].modyfikatory || []).includes(id);
}

// Droga powrotna: gracz niesie przedmiot (cel "przedmiot") albo był już na mecie (cel "meta" z powrot).
// Wtedy meta jest na starcie gracza i ruszają grupy z powrot: true (strefy.js).
function drogaPowrotna(stan) {
  return !!stan.gracz.niesiePrzedmiot || !!stan.powrot;
}

// Meta w jednostkach świata (albo null). Cel "meta": meta z mapy, a z cel.powrot po jej dotknięciu
// start gracza. Cel "przedmiot": start gracza, ale tylko gdy gracz niesie przedmiot (napis "Start").
function metaPlanszy(stan) {
  const cel = celPlanszy(stan);
  const typ = cel.typ;
  if (typ === "meta" && cel.powrot && stan.powrot) {
    return { x: j(stan.mapa.start.gracz.x), y: j(stan.mapa.start.gracz.y), napis: "Start" };
  }
  if (typ === "meta" && stan.mapa.meta) return { x: j(stan.mapa.meta.x), y: j(stan.mapa.meta.y), napis: "Meta" };
  if (typ === "przedmiot" && stan.gracz.niesiePrzedmiot) {
    return { x: j(stan.mapa.start.gracz.x), y: j(stan.mapa.start.gracz.y), napis: "Start" };
  }
  return null;
}

// --- Przedmiot (cel "przedmiot") ---

// Gracz podniósł przedmiot (trafienie śnieżką, lupy.js); z modyfikatorem "spowolnienie" biega wolniej
function podniesPrzedmiot(stan) {
  const g = stan.gracz;
  g.niesiePrzedmiot = true;
  g.mnoznikNiesienia = maModyfikator(stan, "spowolnienie") ? CONFIG.przedmiot.mnoznikPredkosci : 1;
}

// Gracz trafiony (rdzen.js): z modyfikatorem "gubienie" (albo przy eliminacji) przedmiot spada obok
function poTrafieniuGracza(stan, z) {
  if (!z.niesiePrzedmiot || (!maModyfikator(stan, "gubienie") && !z.wyeliminowany)) return;
  z.niesiePrzedmiot = false;
  z.mnoznikNiesienia = 1;
  const kat = los() * Math.PI * 2;
  const d = j(CONFIG.przedmiot.odrzut);
  const s = stan.swiat;
  const x = Math.min(Math.max(z.x + Math.cos(kat) * d, s.x0), s.x1);
  const y = Math.min(Math.max(z.y + Math.sin(kat) * d, s.y0), s.y1);
  stan.lupy.push({ typ: "przedmiot", x, y });
}

// Start planszy: przygotowanie celu. "zbieranie": rzeczy z mapy leżą na ziemi jako łupy typu "rzecz",
// a pierwszych cel.zPrzeciwnikow przeciwników (wszyscy, także z kolejki) niesie po jednej rzeczy.
function zacznijCel(stan, wszyscy) {
  stan.zebrane = 0;
  stan.powrot = false; // cel "meta" z powrot: gracz był już na mecie
  stan.zdobycz = null; // cel "zdobycz": null, "lezy" (wypadła z ostatniego) albo "zebrana"
  stan.dialogKolejka = []; // rozmowy do pokazania w trakcie gry (dialog.js): listy linii { kto, tekst }
  stan.pokonani = 0; // ilu przeciwników wyeliminowano (cel "pokonaj")
  stan.kartkiWypadly = 0; // ile kartek z zadania już wypadło (pole kartki w zadaniu)
  stan.skrzyniaPoBossie = false; // cel "boss": czy skrzynia już wypadła z pokonanego bossa
  zacznijStrefy(stan); // strefy zasadzek (strefy.js)
  // Skrzynie z mapy (krok 8a) w każdym trybie i przy każdym rozegraniu: łupy rozbijane trafieniem
  for (const s of stan.mapa.skrzynie || []) stan.lupy.push({ typ: "skrzynia", rodzaj: s.rodzaj, rzeczy: s.rzeczy || 0, x: j(s.x), y: j(s.y) });
  const cel = celPlanszy(stan);
  if (cel.typ === "przedmiot" && stan.mapa.przedmiot) {
    stan.lupy.push({ typ: "przedmiot", x: j(stan.mapa.przedmiot.x), y: j(stan.mapa.przedmiot.y) });
  }
  if (cel.typ !== "zbieranie") return;
  (stan.mapa.rzeczy || []).forEach((r, i) => stan.lupy.push({ typ: "rzecz", x: j(r.x), y: j(r.y), wzor: i }));
  wszyscy.slice(0, cel.zPrzeciwnikow || 0).forEach((p) => (p.niesieRzecz = true));
}

// Gracz na mecie (żywy, bliżej niż meta.promien)?
function graczNaMecie(stan, m) {
  return !!m && stan.gracze.some((g) => !g.wyeliminowany && odleglosc(g.x, g.y, m.x, m.y) <= j(CONFIG.meta.promien));
}

// Co krok (rdzen.js): cel "meta" z powrot: dotknięcie mety zaczyna drogę powrotną na start
function aktualizujCel(stan) {
  const cel = celPlanszy(stan);
  if (cel.typ === "meta" && cel.powrot && !stan.powrot && graczNaMecie(stan, metaPlanszy(stan))) {
    stan.powrot = true;
    if (cel.dialogNaMecie) stan.dialogKolejka.push(cel.dialogNaMecie); // np. telefon od mamy
  }
}

// Cel "przetrwaj": sekundy od końca napisu na początku planszy (wtedy przeciwnicy ruszają)
function czasCelu(stan) {
  return Math.max(0, stan.czasPoziomu - CONFIG.czasNapisuLevel);
}

// Ktoś wyeliminowany (rdzen.js). Cel "zdobycz" (krok 9c): gdy padł ostatni przeciwnik (nikogo żywego
// na planszy ani w kolejce), w jego miejscu wypada zdobycz (np. worek), którą trzeba zebrać trafieniem.
// Każdy pokonany przeciwnik: licznik (cel "pokonaj") i kolejna kartka z zadania (krok 9d), jeśli są.
function poEliminacji(stan, z) {
  if (z.druzyna === stan.gracz.druzyna) return;
  stan.pokonani += 1;
  const kartki = (stan.zadanie && ZADANIA[stan.zadanie].kartki) || [];
  if (stan.kartkiWypadly < kartki.length) stan.lupy.push({ typ: "kartka", i: stan.kartkiWypadly++, x: z.x, y: z.y });
  skrzyniaZBossa(stan, z);
  if (celPlanszy(stan).typ !== "zdobycz" || stan.zdobycz) return;
  if (!stan.przeciwnicy.every((p) => p.wyeliminowany) || stan.kolejka.length) return;
  stan.zdobycz = "lezy";
  stan.lupy.push({ typ: "zdobycz", x: z.x, y: z.y });
}

// Cel "boss" z polem skrzyniaPoBossie w zadaniu (Jakub 10.12): gdy padł ostatni boss, w jego miejscu
// pojawia się skrzynia tego rodzaju. Plansza trwa, aż gracz ją rozbije i zbierze zawartość (rdzen.js).
function skrzyniaZBossa(stan, z) {
  const rodzaj = stan.zadanie && ZADANIA[stan.zadanie].skrzyniaPoBossie;
  if (!rodzaj || !czyBoss(z) || stan.skrzyniaPoBossie || celPlanszy(stan).typ !== "boss") return;
  if (![...stan.przeciwnicy, ...stan.kolejka].filter(czyBoss).every((p) => p.wyeliminowany)) return;
  stan.skrzyniaPoBossie = true;
  stan.lupy.push({ typ: "skrzynia", rodzaj, rzeczy: 0, x: z.x, y: z.y, poBossie: true });
}

// Skrzynia po bossie jeszcze stoi albo leży jej zawartość: wygrana czeka (lupy.js: czas na zbieranie)
function czekaSkrzyniaPoBossie(stan) {
  if (!stan.skrzyniaPoBossie) return false;
  if (stan.lupy.some((l) => l.poBossie)) return true;
  return trwaZbieranie(stan);
}

// Czy cel planszy jest spełniony?
function celSpelniony(stan) {
  const cel = celPlanszy(stan);
  if (cel.typ === "eliminacja") return stan.przeciwnicy.every((p) => p.wyeliminowany) && !stan.kolejka.length;
  if (cel.typ === "zbieranie") return stan.zebrane >= cel.ile;
  if (cel.typ === "boss") {
    // Pokonaj bossa: wszyscy bossowie (na planszy i w kolejce) wyeliminowani, reszta może zostać
    const bossowie = [...stan.przeciwnicy, ...stan.kolejka].filter(czyBoss);
    return bossowie.length > 0 && bossowie.every((p) => p.wyeliminowany);
  }
  if (cel.typ === "meta" || cel.typ === "przedmiot") {
    // Dojdź do mety (albo z przedmiotem na start): wystarczy, że jeden z graczy (żywy) stanie na mecie.
    // Meta z powrot: dopiero na starcie, po dotknięciu mety
    if (cel.typ === "meta" && cel.powrot && !stan.powrot) return false;
    return graczNaMecie(stan, metaPlanszy(stan));
  }
  if (cel.typ === "przetrwaj") return czasCelu(stan) >= cel.czas; // przeżyj cel.czas sekund
  if (cel.typ === "zdobycz") return stan.zdobycz === "zebrana"; // pokonaj wszystkich i zbierz zdobycz
  if (cel.typ === "pokonaj") return stan.pokonani >= cel.ile; // pokonaj cel.ile przeciwników
  return false;
}

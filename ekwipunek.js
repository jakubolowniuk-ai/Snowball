// Ekwipunek (krok 7c, brief 4.12, decyzje Jakuba 7–8.12): 6 miejsc na ubranie i 2 kieszenie.
// Efekty założonych przedmiotów (dane/przedmioty.js) się sumują, suma ma limit (config.js → ekwipunek).
// Kieszeń trzyma rodzaj bonusu (tylko wybór, sztuka nie znika z zapasu) i działa tylko z kurtką:
// powiększa limit zapasu tego rodzaju o statystykę "kieszen" kurtki.
// Zapis: ZAPIS.ekwipunek = { posiadane: [id], zalozone: { miejsce: id }, kieszenie: { prawa, lewa } }.
// Logika gry nie czyta zapisu: na start planszy statystyki trafiają do stanu (stan.ekwipunek).

// Suma efektów założonych przedmiotów, każda statystyka obcięta do limitu z config.js
function statystykiEkwipunku(ekw) {
  const limity = CONFIG.ekwipunek.limity;
  const suma = {};
  for (const nazwa of Object.keys(limity)) suma[nazwa] = 0;
  for (const miejsce of MIEJSCA_EKWIPUNKU) {
    const p = PRZEDMIOTY[ekw.zalozone[miejsce]];
    if (!p) continue;
    for (const [nazwa, ile] of Object.entries(p.efekty)) if (nazwa in suma) suma[nazwa] += ile;
  }
  for (const nazwa of Object.keys(suma)) suma[nazwa] = Math.min(suma[nazwa], limity[nazwa]);
  return suma;
}

// Czy kieszenie działają (założona kurtka)?
function kieszenieAktywne(ekw) {
  return !!PRZEDMIOTY[ekw.zalozone.kurtka];
}

// Najwięcej sztuk rodzaju id w zapasie: lupy.maxZapasu, plus kurtka za każdą kieszeń z tym rodzajem
function limitZapasu(id) {
  const ekw = ZAPIS.ekwipunek;
  let limit = CONFIG.lupy.maxZapasu;
  if (!kieszenieAktywne(ekw)) return limit;
  const kieszen = statystykiEkwipunku(ekw).kieszen;
  for (const k of KIESZENIE) if (ekw.kieszenie[k] === id) limit += kieszen;
  return limit;
}

// Gracz na starcie planszy: statystyki ekwipunku (stan.ekwipunek) zmieniają jego ustawienia
function ubierzGracza(stan, z) {
  const e = stan.ekwipunek;
  if (!e) return;
  z.mnoznikPredkosci *= 1 + e.predkosc;
  z.czasOgluszenia *= 1 - e.ogluszenie;
  z.mnoznikPrzeladowania *= 1 - e.przeladowanie;
  z.mnoznikBonusow = 1 + e.czasBonusow; // bonusy.js (dodajEfekt)
  z.mnoznikPoslizgu = 1 - e.poslizg; // rdzen.js (ruszPostac, poslizgi)
  z.maxTrafien += e.zycia;
}

// --- Zapis ekwipunku (wywołuje ekran ekwipunku i nagrody) ---

// Gracz dostaje przedmiot id (nagroda, sklep); false, gdy już go ma
function dodajPrzedmiot(id) {
  const ekw = ZAPIS.ekwipunek;
  if (!PRZEDMIOTY[id] || ekw.posiadane.includes(id)) return false;
  ekw.posiadane.push(id);
  zapiszZapis();
  return true;
}

// Zakłada przedmiot id na jego miejsce (null jako id w miejscu = zdejmuje)
function zalozPrzedmiot(miejsce, id) {
  const ekw = ZAPIS.ekwipunek;
  if (id && (!ekw.posiadane.includes(id) || PRZEDMIOTY[id].miejsce !== miejsce)) return;
  if (id) ekw.zalozone[miejsce] = id;
  else delete ekw.zalozone[miejsce];
  zapiszZapis();
}

// Sprzedaje przedmiot id (zdejmuje go, gdy założony) za część ceny (config.js → sklep.sprzedaz);
// zwraca liczbę monet albo 0, gdy gracz go nie ma
function sprzedajPrzedmiot(id) {
  const ekw = ZAPIS.ekwipunek;
  if (!ekw.posiadane.includes(id)) return 0;
  const cena = cenaSprzedazy(id);
  ekw.posiadane = ekw.posiadane.filter((x) => x !== id);
  for (const m of MIEJSCA_EKWIPUNKU) if (ekw.zalozone[m] === id) delete ekw.zalozone[m];
  dodajMonety(cena); // lupy.js, zapisuje
  zapiszZapis();
  return cena;
}

// Cena przedmiotu w sklepie: według stopnia (config.js → sklep.cenyPrzedmiotow)
function cenaPrzedmiotu(id) {
  const ceny = CONFIG.sklep.cenyPrzedmiotow;
  return ceny[Math.min((PRZEDMIOTY[id].stopien || 1), ceny.length) - 1];
}

function cenaSprzedazy(id) {
  return Math.round(cenaPrzedmiotu(id) * CONFIG.sklep.sprzedaz);
}

// Przedmioty z list poziomów już odblokowanych (dane/przedmioty.js → PRZEDMIOTY_POZIOMOW):
// od pierwszego poziomu kampanii do bieżącego (kampania.js). Tylko te są w skrzyniach i w sklepie.
function przedmiotyOdblokowane() {
  const ile = KAMPANIA.indexOf(biezacyPoziom()) + 1;
  return KAMPANIA.slice(0, ile).flatMap((p) => PRZEDMIOTY_POZIOMOW[p.id] || []);
}

// Przedmiot z bossa: nieposiadany z listy poziomu, do którego należy zadanie (pomin: już leżą na planszy).
// losuj: funkcja 0..1. Zwraca id albo null (zadanie spoza kampanii, cała lista już zdobyta).
function przedmiotZBossa(zadanie, losuj, pomin = []) {
  const poziom = KAMPANIA.find((p) => p.zadania.includes(zadanie));
  const lista = ((poziom && PRZEDMIOTY_POZIOMOW[poziom.id]) || []).filter((id) => !ZAPIS.ekwipunek.posiadane.includes(id) && !pomin.includes(id));
  return lista.length ? lista[Math.floor(losuj() * lista.length)] : null;
}

// Wkłada rodzaj bonusu do kieszeni (null = pusta); bez kurtki nie można
function wlozDoKieszeni(kieszen, idBonusu) {
  const ekw = ZAPIS.ekwipunek;
  if (idBonusu && !kieszenieAktywne(ekw)) return;
  ekw.kieszenie[kieszen] = idBonusu || null;
  zapiszZapis();
}

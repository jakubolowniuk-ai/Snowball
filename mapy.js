// Mapy: układ planszy (świat, teren, dekoracje, stanowiska, starty) w osobnych plikach mapy/*.js.
// Każdy plik mapy dopisuje się do MAPY, np. MAPY.arena_1 = { ... } (plik .js, a nie .json,
// bo przeglądarka nie wczyta JSON-a z dysku). Format: docs/PLAN_WDROZENIA.md, "Format mapy".
// Liczby rozgrywki zostają w config.js, w mapie jest tylko układ.

const MAPY = {};
const WERSJA_MAPY = 2; // najnowsza wersja formatu mapy

// Wersja 2 (krok 3a): bez trybów Arena / Wielka arena. Świat ma rozmiar w jednostkach
// (swiat.szerokosc, swiat.wysokosc), a mapa własność przekatna (true: granica drużyn jak w Arenie,
// stała kamera i stanowiska drużyn; false: kamera za graczem, stanowiska neutralne, zamieć w Mapach
// testowych). Mapę wersji 1 przeliczamy w miejscu: Arena = przekątna, Wielka arena = bez niej.
function naWersje2(mapa) {
  if (!mapa || mapa.wersja >= 2) return mapa;
  if (mapa.swiat && mapa.swiat.szerokoscPol !== undefined) {
    mapa.swiat = { szerokosc: mapa.swiat.szerokoscPol * SZEROKOSC_POLA, wysokosc: mapa.swiat.wysokoscPol * WYSOKOSC_POLA };
  }
  mapa.przekatna = mapa.tryb === "arena";
  delete mapa.tryb;
  mapa.wersja = 2;
  return mapa;
}

// Rozmiar świata w polach gry (np. 2 × 2); może być ułamkiem
function polaSzer(mapa) {
  return mapa.swiat.szerokosc / SZEROKOSC_POLA;
}
function polaWys(mapa) {
  return mapa.swiat.wysokosc / WYSOKOSC_POLA;
}

// Teren mapy na stałą drobną siatkę (CONFIG.rozmiarKratkiTerenu), śnieg = tło. Starsze mapy
// (inna kratka, materiał "snieg", znak "s") przeliczamy przy wczytaniu: każda nowa kratka bierze
// materiał starej kratki, w którą wypada jej środek. Zmienia mapę w miejscu i ją zwraca.
function przygotujMape(mapa) {
  naWersje2(mapa);
  // Ściany (od kroku W1): osobna warstwa w tej samej siatce co teren, "#" = ściana, "." = brak
  if (mapa && !mapa.sciany) mapa.sciany = { wiersze: [] };
  const t = mapa && mapa.teren;
  if (!t) return mapa;
  // Ziarno: liczba, od której zależą fale brzegu, połyski i plamy wariantów tekstur (krok T6).
  // Starsze mapy go nie mają (a zepsute ma złe): 0 daje ten sam wygląd co przed T6.
  if (!Number.isInteger(t.ziarno)) t.ziarno = 0;
  // Zaśnieżenie (krok D2): lista wierszy cyfr 0–9 w siatce terenu; zepsute albo brak = bez zaśnieżenia
  if (t.snieg !== undefined && !(Array.isArray(t.snieg) && t.snieg.every((l) => typeof l === "string"))) delete t.snieg;
  const r = CONFIG.rozmiarKratkiTerenu;
  const znakDomyslny = MATERIALY[t.domyslny] ? MATERIALY[t.domyslny].znak : ".";
  const gotowa = t.rozmiarPola === r && t.domyslny === "tlo" && !t.wiersze.some((l) => l.includes("s"));
  if (gotowa) return mapa;
  const w = mapa.swiat.szerokosc;
  const h = mapa.swiat.wysokosc;
  const nowe = [];
  for (let wiersz = 0; wiersz < Math.ceil(h / r); wiersz++) {
    let linia = "";
    for (let k = 0; k < Math.ceil(w / r); k++) {
      const stary = t.wiersze[Math.floor(((wiersz + 0.5) * r) / t.rozmiarPola)];
      const znak = stary !== undefined && stary[Math.floor(((k + 0.5) * r) / t.rozmiarPola)];
      const z = znak === undefined || znak === false ? znakDomyslny : znak;
      linia += z === "s" ? "." : z;
    }
    nowe.push(linia);
  }
  t.rozmiarPola = r;
  t.domyslny = "tlo";
  t.wiersze = nowe.every((l) => !/[^.]/.test(l)) ? [] : nowe; // sam śnieg: puste wiersze (mniejszy plik)
  return mapa;
}

// Mapa wybrana w menu "Mapy testowe" (obiekt mapy) albo null
let wybranaMapa = null;

// Mapa planszy spoza kampanii: wybrana w "Mapach testowych", z adresu ?mapa=nazwa
// (np. index.html?mapa=p1_park) albo domyślna (CONFIG.mapaDomyslna, tło pod menu)
function mapaTestowa() {
  if (wybranaMapa) return przygotujMape(wybranaMapa);
  const zAdresu = MAPY[new URLSearchParams(location.search).get("mapa")];
  if (zAdresu) return przygotujMape(zAdresu);
  const mapa = MAPY[CONFIG.mapaDomyslna];
  if (!mapa) throw new Error(`Brak mapy "${CONFIG.mapaDomyslna}" (czy plik mapy/${CONFIG.mapaDomyslna}.js jest w index.html?)`);
  return przygotujMape(mapa);
}

// Sprawdza mapę. Zwraca listę błędów po polsku (pusta = mapa poprawna).
function bledyMapy(mapa) {
  const bledy = [];
  if (!mapa || typeof mapa !== "object") return ["mapa jest pusta"];
  if (mapa.wersja !== WERSJA_MAPY) bledy.push(`nieznana wersja mapy: ${mapa.wersja} (gra zna ${WERSJA_MAPY})`);
  if (!mapa.swiat || !(mapa.swiat.szerokosc > 0) || !(mapa.swiat.wysokosc > 0)) bledy.push("zły rozmiar świata");
  for (const d of mapa.dekoracje || []) {
    if (!DEKORACJE[d.id]) bledy.push(`nieznana dekoracja "${d.id}"`);
  }
  const st = mapa.stanowiska || {};
  if (mapa.przekatna && !(st.czerwoni && st.zieloni)) bledy.push("mapa z przekątną potrzebuje stanowisk obu drużyn");
  if (!mapa.przekatna && !st.neutralne) bledy.push("mapa bez przekątnej potrzebuje stanowisk neutralnych");
  if (!mapa.start || !mapa.start.gracz || !mapa.start.przeciwnicy) bledy.push("brak miejsc startu");
  const t = mapa.teren;
  if (!t || !(t.rozmiarPola > 0)) bledy.push("zły rozmiar pola terenu");
  else if (t.domyslny !== "tlo" && !MATERIALY[t.domyslny]) bledy.push(`nieznany materiał domyślny "${t.domyslny}"`);
  return bledy;
}

// Lista do menu "Mapy testowe": mapy z plików (mapy/*.js) i wersje robocze z edytora
// (zapisane w pamięci tego telefonu, oznaczone ✱). Mapy z błędami pomijamy.
function mapyTestowe() {
  const lista = [];
  for (const [id, m] of Object.entries(MAPY)) {
    if (id !== "robocza") lista.push({ id, nazwa: m.nazwa || id, mapa: przygotujMape(m), robocza: false });
  }
  for (const [id, m] of Object.entries(wczytajRobocze())) { // zapis.js
    const mapa = przygotujMape(JSON.parse(JSON.stringify(m)));
    if (bledyMapy(mapa).length) continue;
    lista.push({ id, nazwa: mapa.nazwa || id, mapa, robocza: true });
  }
  return lista;
}

// Wszystkie dekoracje użyte w mapach (do wczytania grafik), także w mapach z edytora (Mapy testowe)
function dekoracjeUzyteWMapach() {
  const id = new Set();
  const mapy = [...Object.values(MAPY), ...mapyTestowe().map((m) => m.mapa)];
  for (const mapa of mapy) for (const d of mapa.dekoracje || []) id.add(d.id);
  return [...id].filter((k) => DEKORACJE[k]);
}

// Rozmiary i kotwice dekoracji trafiają do SPRITY, z których korzysta rysowanie
for (const d of Object.values(DEKORACJE)) {
  SPRITY[d.plik] = { szer: d.szer, wys: d.wys, kotwicaX: d.kotwicaX, kotwicaY: d.kotwicaY };
}

// Mapa z edytora ("Zagraj tę mapę"): edytor zapisuje ją w pamięci strony (zapis.js, klucz
// "mapa_do_gry"), a gra wczytuje ją jako mapę "robocza", gdy adres ma ?mapa=robocza.
// Uszkodzona mapa = komunikat w konsoli.
if (new URLSearchParams(location.search).get("mapa") === "robocza") {
  try {
    const m = przygotujMape(czytajDane("mapa_do_gry"));
    const bledy = bledyMapy(m);
    if (bledy.length) console.error("Mapa z edytora ma błędy: " + bledy.join("; "));
    else MAPY.robocza = m;
  } catch (e) {
    console.error("Nie udało się wczytać mapy z edytora: " + e.message);
  }
}

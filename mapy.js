// Mapy: układ planszy (świat, teren, dekoracje, stanowiska, starty) w osobnych plikach mapy/*.js.
// Każdy plik mapy dopisuje się do MAPY, np. MAPY.arena_1 = { ... } (plik .js, a nie .json,
// bo przeglądarka nie wczyta JSON-a z dysku). Format: docs/PLAN_WDROZENIA.md, "Format mapy".
// Liczby rozgrywki zostają w config.js, w mapie jest tylko układ.

const MAPY = {};
const WERSJA_MAPY = 1; // najnowsza wersja formatu mapy

// Teren mapy na stałą drobną siatkę (CONFIG.rozmiarKratkiTerenu), śnieg = tło. Starsze mapy
// (inna kratka, materiał "snieg", znak "s") przeliczamy przy wczytaniu: każda nowa kratka bierze
// materiał starej kratki, w którą wypada jej środek. Zmienia mapę w miejscu i ją zwraca.
function przygotujMape(mapa) {
  // Ściany (od kroku W1): osobna warstwa w tej samej siatce co teren, "#" = ściana, "." = brak
  if (mapa && !mapa.sciany) mapa.sciany = { wiersze: [] };
  const t = mapa && mapa.teren;
  if (!t) return mapa;
  // Ziarno: liczba, od której zależą fale brzegu, połyski i plamy wariantów tekstur (krok T6).
  // Starsze mapy go nie mają (a zepsute ma złe): 0 daje ten sam wygląd co przed T6.
  if (!Number.isInteger(t.ziarno)) t.ziarno = 0;
  const r = CONFIG.rozmiarKratkiTerenu;
  const znakDomyslny = MATERIALY[t.domyslny] ? MATERIALY[t.domyslny].znak : ".";
  const gotowa = t.rozmiarPola === r && t.domyslny === "tlo" && !t.wiersze.some((l) => l.includes("s"));
  if (gotowa) return mapa;
  const w = mapa.swiat.szerokoscPol * SZEROKOSC_POLA;
  const h = mapa.swiat.wysokoscPol * WYSOKOSC_POLA;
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

// Mapa dla trybu (każdy poziom dostanie swoją mapę w etapie 4; na razie jedna na tryb)
// Do testów: adres z ?mapa=nazwa (np. index.html?mapa=arena_2) wybiera inną mapę tego trybu.
function mapaDlaTrybu(tryb) {
  if (wybranaMapa && wybranaMapa.tryb === tryb) return przygotujMape(wybranaMapa);
  const zAdresu = new URLSearchParams(location.search).get("mapa");
  if (zAdresu && MAPY[zAdresu] && MAPY[zAdresu].tryb === tryb) return przygotujMape(MAPY[zAdresu]);
  const id = CONFIG.tryby.mapy[tryb];
  const mapa = MAPY[id];
  if (!mapa) throw new Error(`Brak mapy "${id}" dla trybu "${tryb}" (czy plik mapy/${id}.js jest w index.html?)`);
  return przygotujMape(mapa);
}

// Sprawdza mapę. Zwraca listę błędów po polsku (pusta = mapa poprawna).
function bledyMapy(mapa) {
  const bledy = [];
  if (!mapa || typeof mapa !== "object") return ["mapa jest pusta"];
  if (mapa.wersja !== WERSJA_MAPY) bledy.push(`nieznana wersja mapy: ${mapa.wersja} (gra zna ${WERSJA_MAPY})`);
  if (!mapa.swiat || !(mapa.swiat.szerokoscPol > 0) || !(mapa.swiat.wysokoscPol > 0)) bledy.push("zły rozmiar świata");
  for (const d of mapa.dekoracje || []) {
    if (!DEKORACJE[d.id]) bledy.push(`nieznana dekoracja "${d.id}"`);
  }
  const st = mapa.stanowiska || {};
  if (mapa.tryb === "arena" && !(st.czerwoni && st.zieloni)) bledy.push("Arena potrzebuje stanowisk obu drużyn");
  if (mapa.tryb === "wielkaArena" && !st.neutralne) bledy.push("Wielka arena potrzebuje stanowisk neutralnych");
  if (!mapa.start || !mapa.start.gracz || !mapa.start.przeciwnicy) bledy.push("brak miejsc startu");
  const t = mapa.teren;
  if (!t || !(t.rozmiarPola > 0)) bledy.push("zły rozmiar pola terenu");
  else if (t.domyslny !== "tlo" && !MATERIALY[t.domyslny]) bledy.push(`nieznany materiał domyślny "${t.domyslny}"`);
  return bledy;
}

// Lista do menu "Mapy testowe": mapy z plików (mapy/*.js) i wersje robocze z edytora
// (zapisane w pamięci tego telefonu, oznaczone ✱). Mapy z błędami pomijamy.
const KLUCZ_ROBOCZYCH_EDYTORA = "snowcraft_edytor_robocze"; // ten sam klucz zapisuje edytorPlik.js

function mapyTestowe() {
  const lista = [];
  for (const [id, m] of Object.entries(MAPY)) {
    if (id !== "robocza") lista.push({ id, nazwa: m.nazwa || id, tryb: m.tryb, mapa: m, robocza: false });
  }
  let robocze = {};
  try {
    robocze = JSON.parse(localStorage.getItem(KLUCZ_ROBOCZYCH_EDYTORA)) || {};
  } catch (e) {
    robocze = {};
  }
  for (const [id, m] of Object.entries(robocze)) {
    const mapa = przygotujMape(JSON.parse(JSON.stringify(m)));
    if (bledyMapy(mapa).length) continue;
    lista.push({ id, nazwa: mapa.nazwa || id, tryb: mapa.tryb, mapa, robocza: true });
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

// Mapa z edytora ("Zagraj tę mapę"): edytor zapisuje ją w pamięci strony (localStorage), a gra
// wczytuje ją jako mapę "robocza", gdy adres ma ?mapa=robocza. Uszkodzona mapa = komunikat w konsoli.
const KLUCZ_MAPY_Z_EDYTORA = "snowcraft_mapa_do_gry";
if (new URLSearchParams(location.search).get("mapa") === "robocza") {
  try {
    const m = przygotujMape(JSON.parse(localStorage.getItem(KLUCZ_MAPY_Z_EDYTORA)));
    const bledy = bledyMapy(m);
    if (bledy.length) console.error("Mapa z edytora ma błędy: " + bledy.join("; "));
    else MAPY.robocza = m;
  } catch (e) {
    console.error("Nie udało się wczytać mapy z edytora: " + e.message);
  }
}

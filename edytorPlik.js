// Edytor map: zapis i wymiana map (krok E7).
// - Zapis roboczy: każda zmiana trafia do pamięci strony w telefonie (localStorage), więc po
//   zamknięciu i ponownym otwarciu edytora mapa wraca w naszej wersji (na liście z gwiazdką).
// - Zagraj tę mapę: mapa idzie do pamięci strony, a gra (index.html?mapa=robocza) ją wczytuje.
// - Eksport: plik mapy .js (na telefonie przez "Udostępnij", na komputerze pobieranie), kopiowanie
//   tekstu mapy; import pliku z eksportu. Pliki map do repozytorium wgrywa Claude Code.

const KLUCZ_ROBOCZYCH = "snowcraft_edytor_robocze"; // { id: mapa } wersje robocze
const MAPY_Z_PLIKOW = new Set(Object.keys(MAPY)); // mapy z repozytorium (mapy/*.js)

// localStorage może nie działać (tryb prywatny, zablokowana pamięć): wtedy edytor działa bez zapisu
function wczytajRobocze() {
  try {
    return JSON.parse(localStorage.getItem(KLUCZ_ROBOCZYCH)) || {};
  } catch (e) {
    return {};
  }
}

function zapiszRobocze(robocze) {
  try {
    localStorage.setItem(KLUCZ_ROBOCZYCH, JSON.stringify(robocze));
    return true;
  } catch (e) {
    console.error("Nie udało się zapisać wersji roboczej: " + e.message);
    return false;
  }
}

function robocza(id) {
  return wczytajRobocze()[id] || null;
}

// Po każdej zmianie: zapis roboczy obecnej mapy
function zapiszRobocza() {
  if (!edytor.mapa) return;
  const r = wczytajRobocze();
  r[edytor.idMapy] = edytor.mapa;
  zapiszRobocze(r);
  odswiezListeMap();
}

function usunRobocza(id) {
  const r = wczytajRobocze();
  delete r[id];
  zapiszRobocze(r);
}

// Lista map: z plików i z wersji roboczych (zaimportowane), roboczo zmienione z gwiazdką
function odswiezListeMap() {
  const r = wczytajRobocze();
  for (const [id, m] of Object.entries(r)) if (!MAPY[id]) MAPY[id] = m;
  const wybor = document.getElementById("wyborMapy");
  wybor.innerHTML = "";
  for (const [id, m] of Object.entries(MAPY)) {
    const opcja = document.createElement("option");
    opcja.value = id;
    const nazwa = (r[id] && r[id].nazwa) || m.nazwa;
    opcja.textContent = (r[id] ? "✱ " : "") + nazwa;
    wybor.appendChild(opcja);
  }
  if (edytor.idMapy) wybor.value = edytor.idMapy;
}

// --- Sprawdzanie przed grą i eksportem ---
// Błędy blokują, ostrzeżenia pytają. Zwraca true, gdy można iść dalej.
function sprawdzPrzed(czynnosc) {
  const bledy = bledyMapy(edytor.mapa);
  if (bledy.length) {
    window.alert(`Nie można ${czynnosc}, mapa ma błędy:\n- ${bledy.join("\n- ")}`);
    return false;
  }
  const uwagi = ostrzezeniaMapy().map((o) => o.tekst);
  if (uwagi.length) return window.confirm(`Mapa ma ostrzeżenia:\n- ${uwagi.join("\n- ")}\n\nKontynuować?`);
  return true;
}

// --- Zagraj ---
const KLUCZ_DO_GRY = "snowcraft_mapa_do_gry"; // ten sam klucz czyta mapy.js w grze

function zagraj() {
  if (!sprawdzPrzed("zagrać")) return;
  try {
    localStorage.setItem(KLUCZ_DO_GRY, JSON.stringify(edytor.mapa));
  } catch (e) {
    window.alert("Nie udało się przekazać mapy do gry (pamięć przeglądarki jest zablokowana).");
    return;
  }
  window.location.href = "index.html?mapa=robocza";
}

// --- Eksport ---
// Nazwa pliku i id mapy z nazwy: bez polskich znaków, małe litery, podkreślenia
function idZNazwy(nazwa) {
  const bez = nazwa
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L");
  return bez.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "mapa";
}

function tekstMapy(id) {
  const dzis = new Date().toISOString().slice(0, 10);
  return (
    `// Mapa "${edytor.mapa.nazwa}" z edytora map (${dzis}). Plik do folderu mapy/ (wgrywa Claude Code).\n` +
    `MAPY.${id} = ${JSON.stringify(edytor.mapa, null, 2)};\n`
  );
}

// Pyta o nazwę mapy; zwraca id albo null (anulowano)
function zapytajONazwe() {
  const nazwa = window.prompt("Nazwa mapy:", edytor.mapa.nazwa);
  if (nazwa === null || !nazwa.trim()) return null;
  edytor.mapa.nazwa = nazwa.trim();
  zapiszRobocza();
  return idZNazwy(edytor.mapa.nazwa);
}

async function eksportuj() {
  if (!sprawdzPrzed("eksportować")) return;
  const id = zapytajONazwe();
  if (!id) return;
  const tekst = tekstMapy(id);
  const plik = new File([tekst], `${id}.js`, { type: "text/plain" });
  // Telefon: okno "Udostępnij" (zapis w Plikach, wysłanie w czacie); gdy go brak, zwykłe pobieranie
  if (navigator.canShare && navigator.canShare({ files: [plik] })) {
    try {
      await navigator.share({ files: [plik], title: edytor.mapa.nazwa });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // użytkownik zamknął okno udostępniania
    }
  }
  const adres = URL.createObjectURL(plik);
  const a = document.createElement("a");
  a.href = adres;
  a.download = plik.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
}

async function kopiujTekst() {
  if (!sprawdzPrzed("skopiować")) return;
  const id = zapytajONazwe();
  if (!id) return;
  try {
    await navigator.clipboard.writeText(tekstMapy(id));
    window.alert("Tekst mapy skopiowany. Możesz go wkleić w czacie.");
  } catch (e) {
    window.alert("Nie udało się skopiować (przeglądarka nie pozwala). Użyj eksportu pliku.");
  }
}

// --- Import ---
// Plik z eksportu: "MAPY.id = { ... };" (dane w formacie JSON). Kod nie jest uruchamiany, tylko czytany.
function importujTekst(tekst) {
  const poczatek = tekst.indexOf("{");
  const koniec = tekst.lastIndexOf("}");
  let mapa;
  try {
    mapa = JSON.parse(tekst.slice(poczatek, koniec + 1));
  } catch (e) {
    window.alert("To nie jest plik mapy z edytora (nie da się go odczytać).");
    return;
  }
  przygotujMape(mapa);
  const bledy = bledyMapy(mapa);
  if (bledy.length) {
    window.alert(`Mapa ma błędy i nie została wczytana:\n- ${bledy.join("\n- ")}`);
    return;
  }
  const zNazwy = /MAPY\.(\w+)\s*=/.exec(tekst);
  const id = zNazwy ? zNazwy[1] : idZNazwy(mapa.nazwa || "mapa");
  const r = wczytajRobocze();
  r[id] = mapa;
  zapiszRobocze(r);
  if (!MAPY[id]) MAPY[id] = mapa;
  odswiezListeMap();
  wczytajMape(id);
}

function wybierzPlikDoImportu() {
  const pole = document.getElementById("plikImportu");
  pole.value = "";
  pole.click();
}

// --- Przywróć oryginał ---
function przywrocOryginal() {
  const id = edytor.idMapy;
  const zPliku = MAPY_Z_PLIKOW.has(id);
  const pytanie = zPliku
    ? "Usunąć zmiany i wrócić do mapy z pliku?"
    : "To mapa zaimportowana (nie ma jej w plikach gry). Usunąć ją z edytora?";
  if (!window.confirm(pytanie)) return;
  usunRobocza(id);
  if (!zPliku) delete MAPY[id];
  odswiezListeMap();
  wczytajMape(zPliku ? id : Object.keys(MAPY)[0]);
}

// --- Inny wygląd brzegów ---
// Nowe ziarno terenu: te same kratki, ale inne fale brzegu, połyski i plamy tekstur (krok T6)
function losujWygladTerenu() {
  const przed = migawka();
  let nowe;
  do nowe = 1 + Math.floor(Math.random() * 99999);
  while (nowe === edytor.mapa.teren.ziarno);
  edytor.mapa.teren.ziarno = nowe;
  zbudujBuforEdytora();
  zapiszKrok(przed); // da się cofnąć
  edytor.doNarysowania = true;
}

// --- Panel "Plik" ---
function przelaczPanelPliku(pokaz) {
  const panel = document.getElementById("panelPliku");
  const widac = pokaz !== undefined ? pokaz : panel.style.display !== "flex";
  panel.style.display = widac ? "flex" : "none";
  if (widac) document.getElementById("przyciskOryginal").textContent = MAPY_Z_PLIKOW.has(edytor.idMapy) ? "↺ Przywróć oryginał" : "🗑️ Usuń mapę z edytora";
}

function przygotujPlik() {
  document.getElementById("przyciskPlik").addEventListener("click", () => przelaczPanelPliku());
  const akcje = { przyciskZagraj: zagraj, przyciskEksport: eksportuj, przyciskKopiuj: kopiujTekst, przyciskImport: wybierzPlikDoImportu, przyciskLosujWyglad: losujWygladTerenu, przyciskOryginal: przywrocOryginal };
  for (const [id, f] of Object.entries(akcje)) {
    document.getElementById(id).addEventListener("click", () => {
      przelaczPanelPliku(false);
      f();
    });
  }
  document.getElementById("plikImportu").addEventListener("change", (e) => {
    const plik = e.target.files[0];
    if (!plik) return;
    plik.text().then(importujTekst);
  });
  odswiezListeMap();
}

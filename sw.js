// Service worker: skrypt, który przeglądarka uruchamia w tle. Zapisuje pliki gry i edytora
// w pamięci telefonu, żeby aplikacja działała bez internetu (PWA, etap 7).
// - Kod (HTML, JS, CSS, dane, mapy): najpierw z internetu, a gdy go nie ma (albo długo nie
//   odpowiada), z pamięci. Dzięki temu po scaleniu zmian telefon od razu ma nową wersję.
// - Grafiki i inne pliki: najpierw z pamięci (są duże i rzadko się zmieniają).
// Gdy zmienią się grafiki (ten sam plik, nowa zawartość), podbij WERSJA_GRAFIK.

const WERSJA_KODU = "kod-2";
const WERSJA_GRAFIK = "grafiki-1";
const CZEKAJ_NA_SIEC = 4000; // ms: dłużej czekamy na internet, potem bierzemy z pamięci

// Przy instalacji: strony gry i edytora oraz wszystkie skrypty i style, które wczytują
self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const kod = await caches.open(WERSJA_KODU);
      const strony = ["./", "./index.html", "./editor.html", "./manifest.webmanifest"];
      const pliki = new Set(strony);
      for (const strona of ["./index.html", "./editor.html"]) {
        try {
          const tekst = await (await fetch(strona, { cache: "no-cache" })).text();
          for (const m of tekst.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css)(?:\?[^"]*)?)"/g)) pliki.add("./" + m[1]);
        } catch (blad) {
          // bez internetu przy instalacji: pliki zapiszą się przy pierwszym użyciu
        }
      }
      await Promise.all([...pliki].map((p) => kod.add(new Request(p, { cache: "no-cache" })).catch(() => {})));
      await self.skipWaiting(); // nowa wersja service workera działa od razu
    })()
  );
});

// Stare pamięci (inne wersje) usuwamy
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const nazwa of await caches.keys()) if (nazwa !== WERSJA_KODU && nazwa !== WERSJA_GRAFIK) await caches.delete(nazwa);
      await self.clients.claim();
    })()
  );
});

// Strona przysyła listę plików, które już wczytała (pierwsza wizyta): zapisujemy brakujące
self.addEventListener("message", (e) => {
  const lista = e.data && e.data.zapisz;
  if (!Array.isArray(lista)) return;
  e.waitUntil(
    (async () => {
      const kod = await caches.open(WERSJA_KODU);
      const grafiki = await caches.open(WERSJA_GRAFIK);
      for (const adres of lista) {
        const url = new URL(adres);
        if (url.origin !== location.origin) continue;
        const pamiec = toKod(url) ? kod : grafiki;
        if (await pamiec.match(adres)) continue;
        try {
          const odp = await fetch(adres);
          if (odp.ok) await pamiec.put(adres, odp);
        } catch (blad) {
          // bez internetu: spróbujemy przy następnym uruchomieniu
        }
      }
    })()
  );
});

function toKod(url) {
  return url.pathname.endsWith("/") || /\.(html|js|css|webmanifest)$/.test(url.pathname);
}

// Najpierw internet; bez odpowiedzi w CZEKAJ_NA_SIEC ms albo bez internetu: pamięć
async function najpierwSiec(zadanie) {
  const kod = await caches.open(WERSJA_KODU);
  // cache: "no-cache" = zawsze pytamy serwer, czy plik się zmienił (zwykła pamięć przeglądarki
  // trzymała stronę do 10 minut, więc telefon pokazywał starą wersję po wdrożeniu)
  const zSieci = fetch(zadanie.url, { cache: "no-cache", credentials: "same-origin" }).then((odp) => {
    if (odp.ok) kod.put(zadanie, odp.clone());
    return odp;
  });
  const limit = new Promise((ok) => setTimeout(ok, CZEKAJ_NA_SIEC));
  try {
    const odp = await Promise.race([zSieci, limit.then(() => null)]);
    if (odp) return odp;
  } catch (blad) {
    // brak internetu: niżej pamięć
  }
  const zPamieci = (await kod.match(zadanie)) || (await kod.match(zadanie, { ignoreSearch: true }));
  return zPamieci || zSieci;
}

// Najpierw pamięć; czego nie ma, pobieramy i zapisujemy
async function najpierwPamiec(zadanie) {
  const grafiki = await caches.open(WERSJA_GRAFIK);
  const zPamieci = await grafiki.match(zadanie);
  if (zPamieci) return zPamieci;
  const odp = await fetch(zadanie);
  if (odp.ok) grafiki.put(zadanie, odp.clone());
  return odp;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // obce adresy bez zmian
  e.respondWith(toKod(url) ? najpierwSiec(e.request) : najpierwPamiec(e.request));
});

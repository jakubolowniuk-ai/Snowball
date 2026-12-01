// PWA (etap 7): rejestracja service workera (sw.js), czyli skryptu, który zapisuje pliki gry
// w telefonie, żeby działała bez internetu. Działa tylko przez https (GitHub Pages) albo na
// lokalnym serwerze; plik otwarty z dysku działa jak zwykła strona, bez trybu offline.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker nie działa: " + e.message));
    // Przy pierwszej wizycie pliki wczytały się, zanim service worker zaczął działać: przekazujemy
    // mu listę wczytanych plików (grafiki, skrypty), żeby je zapisał i gra działała bez internetu
    navigator.serviceWorker.ready.then((r) => {
      const pliki = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(location.origin));
      if (r.active) r.active.postMessage({ zapisz: pliki });
    });
  });
}

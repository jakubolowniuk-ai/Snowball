// Wypiekanie map (krok W2, wypiekanie.js): otwiera grę w przeglądarce bez okna, buduje całą mapę
// (teren i ściany z lasem) tak jak gra i zapisuje każdy kawałek jako obrazek w assets/mapy/<mapa>/<podpis>/,
// a spis w dane/wypieczone.js. Uruchamia agent (Node.js z Playwright), nie gra.
// Użycie: node narzedzia/wypiecz.js przetrwanie_1 [p1_park ...]   albo   node narzedzia/wypiecz.js --wszystkie
// Pliki: t_<k>_<w>.webp (teren), s_<k>_<w>.webp (ściany), g_<k>_<w>.png (głębia ścian, bez strat).
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright");

const KATALOG = path.resolve(__dirname, "..");
const JAKOSC_TERENU = 0.9; // jakość WebP (0..1): mniejsze pliki kosztem drobnych szczegółów
const JAKOSC_SCIAN = 0.9;

// Mały serwer plików gry (obrazki z file:// blokują odczyt pikseli)
function serwer() {
  const typy = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".webmanifest": "application/manifest+json" };
  const s = http.createServer((zad, odp) => {
    const p = path.join(KATALOG, decodeURIComponent(zad.url.split("?")[0]));
    if (!p.startsWith(KATALOG) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      odp.writeHead(404);
      return odp.end();
    }
    odp.writeHead(200, { "Content-Type": typy[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(odp);
  });
  return new Promise((ok) => s.listen(0, () => ok(s)));
}

function wczytajSpis() {
  const tekst = fs.readFileSync(path.join(KATALOG, "dane/wypieczone.js"), "utf8");
  return JSON.parse(tekst.slice(tekst.indexOf("{", tekst.indexOf("WYPIECZONE")), tekst.lastIndexOf("}") + 1).replace(/(\w+):/g, '"$1":'));
}

function zapiszSpis(spis) {
  const tekst = fs.readFileSync(path.join(KATALOG, "dane/wypieczone.js"), "utf8");
  const naglowek = tekst.slice(0, tekst.indexOf("const WYPIECZONE"));
  const mapy = Object.keys(spis.mapy)
    .sort()
    .map((n) => `    ${n}: { podpis: "${spis.mapy[n].podpis}", sciany: ${JSON.stringify(spis.mapy[n].sciany)} },`)
    .join("\n");
  fs.writeFileSync(path.join(KATALOG, "dane/wypieczone.js"), `${naglowek}const WYPIECZONE = {\n  wersja: ${spis.wersja},\n  mapy: {\n${mapy}\n  },\n};\n`);
}

async function wypieczMape(przegladarka, port, nazwa) {
  const s = await przegladarka.newPage({ viewport: { width: 900, height: 450 } });
  const bledy = [];
  s.on("pageerror", (e) => bledy.push(String(e)));
  await s.goto(`http://localhost:${port}/index.html?mapa=${nazwa}&bezWypieku=1`);
  await s.waitForFunction(() => typeof stan !== "undefined" && typeof obrazyGotowe !== "undefined" && obrazyGotowe, null, { timeout: 120000 });
  await s.evaluate(() => {
    if (ZAPIS.ustawienia) ZAPIS.ustawienia.jakosc = "wysoka"; // pełna liczba dekoracji podłoża (tylko w tej kopii)
    zacznijMape(stan, 1);
  });
  await s.waitForTimeout(300);
  await s.waitForFunction(() => !ladowanieMapy && !stan.wMenu, null, { timeout: 120000 });
  const wynik = await s.evaluate(
    ([jt, js]) => {
      const caly = { x0: -1e6, y0: -1e6, x1: 1e6, y1: 1e6 };
      const teren = buforTerenu();
      const sc = warstwaScian();
      // Cała mapa naraz, w jednym kroku (pętla gry nie wyrzuci kawałków w trakcie)
      if (teren) przygotujKawalki(teren, caly, caly, 0, 0, Infinity);
      if (sc) przygotujKawalki(sc.pamiec, caly, caly, 0, 0, Infinity);
      const pliki = [];
      const kw = SZEROKOSC_POLA * CONFIG.kawalekMapy, kh = WYSOKOSC_POLA * CONFIG.kawalekMapy;
      if (teren) for (const k of teren.kawalki.values()) if (k) pliki.push({ nazwa: `t_${Math.round(k.x / kw)}_${Math.round(k.y / kh)}.webp`, dane: k.plotno.toDataURL("image/webp", jt) });
      const sciany = [];
      if (sc) {
        const g = sc.glebia;
        for (const k of sc.pamiec.kawalki.values()) {
          if (!k) continue;
          const kol = Math.round(k.x / SZEROKOSC_POLA), w = Math.round(k.y / WYSOKOSC_POLA);
          sciany.push(kol + "," + w);
          pliki.push({ nazwa: `s_${kol}_${w}.webp`, dane: k.plotno.toDataURL("image/webp", js) });
          // Głębia kawałka: 1 piksel = 1 jednostka, (y + 1) * 2 w czerwonym (starszy bajt) i zielonym
          const x0 = Math.round(k.x), y0 = Math.round(k.y);
          const W = Math.min(Math.round(k.w), g.w - x0), H = Math.min(Math.round(k.h), g.h - y0);
          const obraz = new ImageData(W, H);
          for (let j = 0; j < H; j++) {
            for (let i = 0; i < W; i++) {
              const v = Math.max(0, Math.min(65535, Math.round((g.dane[(y0 + j) * g.w + x0 + i] + 1) * 2)));
              const o = (j * W + i) * 4;
              obraz.data[o] = v >> 8;
              obraz.data[o + 1] = v & 255;
              obraz.data[o + 3] = 255;
            }
          }
          const p = document.createElement("canvas");
          p.width = W;
          p.height = H;
          p.getContext("2d").putImageData(obraz, 0, 0);
          pliki.push({ nazwa: `g_${kol}_${w}.png`, dane: p.toDataURL("image/png") });
        }
      }
      return { podpis: podpisMapy(stan.mapa), pliki, sciany };
    },
    [JAKOSC_TERENU, JAKOSC_SCIAN]
  );
  await s.close();
  if (bledy.length) throw new Error(`${nazwa}: błędy na stronie: ${bledy.join("; ")}`);
  // Stare wypieki tej mapy precz, nowe pliki w katalogu podpisu
  const katalogMapy = path.join(KATALOG, "assets/mapy", nazwa);
  fs.rmSync(katalogMapy, { recursive: true, force: true });
  const kat = path.join(katalogMapy, wynik.podpis);
  fs.mkdirSync(kat, { recursive: true });
  let bajty = 0;
  for (const p of wynik.pliki) {
    const b = Buffer.from(p.dane.split(",")[1], "base64");
    bajty += b.length;
    fs.writeFileSync(path.join(kat, p.nazwa), b);
  }
  console.log(`${nazwa}: podpis ${wynik.podpis}, ${wynik.pliki.length} plików, ${(bajty / 1024 / 1024).toFixed(2)} MB`);
  return { podpis: wynik.podpis, sciany: wynik.sciany.sort() };
}

(async () => {
  const arg = process.argv.slice(2);
  if (!arg.length) {
    console.log("Użycie: node narzedzia/wypiecz.js <mapa> [...]  albo  --wszystkie");
    process.exit(1);
  }
  let mapy = arg;
  if (arg[0] === "--wszystkie") mapy = fs.readdirSync(path.join(KATALOG, "mapy")).filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3));
  const s = await serwer();
  const przegladarka = await chromium.launch();
  const spis = wczytajSpis();
  try {
    for (const nazwa of mapy) {
      spis.mapy[nazwa] = await wypieczMape(przegladarka, s.address().port, nazwa);
      zapiszSpis(spis);
    }
  } finally {
    await przegladarka.close();
    s.close();
  }
})();

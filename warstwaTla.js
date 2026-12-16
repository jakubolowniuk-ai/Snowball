// Warstwa tła: osobne płótno POD płótnem gry. Tło (śnieg, teren, przyciemnienie brzegów) rysujemy
// na nim tylko wtedy, gdy coś się zmieni (inna mapa, obrót telefonu), a nie w każdej klatce.
// Rysowanie tła co klatkę zabierało ok. 80% czasu klatki. Na mapie bez przekątnej warstwa obejmuje
// ekran z zapasem (CONFIG.zapasTla), a za kamerą przesuwamy ją przez CSS (przesuwa ją karta
// graficzna, bez malowania). Gdy kamera dojedzie do brzegu warstwy, rysujemy ją od nowa w nowym
// miejscu (krok 3d: dawniej warstwa obejmowała cały świat, za dużo pikseli przy długiej mapie).

const tloPlotno = document.getElementById("tlo");
const tloCtx = tloPlotno.getContext("2d");
let _kluczTla = ""; // opis tego, co jest teraz narysowane (zmiana = rysujemy od nowa)
let _obszarTla = null; // fragment świata na warstwie (jednostki pola)
let _pozycjaTla = ""; // ostatnie przesunięcie CSS warstwy

// Największy fragment świata, jaki kamera może pokazać: cały świat plus marginesy ekranu
function obszarPelny() {
  const sw = stan.swiatPelny || stan.swiat || { x0: 0, y0: 0, x1: SZEROKOSC_POLA, y1: WYSOKOSC_POLA };
  return {
    x0: sw.x0 + widoczny.x0,
    y0: sw.y0 + widoczny.y0,
    x1: sw.x1 + (widoczny.x1 - SZEROKOSC_POLA),
    y1: sw.y1 + (widoczny.y1 - WYSOKOSC_POLA),
  };
}

// Fragment ekranu widziany teraz przez kamerę (jednostki świata)
function obszarKamery() {
  const k = stan.kamera || { x: 0, y: 0 };
  return { x0: widoczny.x0 + k.x, y0: widoczny.y0 + k.y, x1: widoczny.x1 + k.x, y1: widoczny.y1 + k.y };
}

// Zapas wokół ekranu: ułamek jego szerokości i wysokości
function zapasTla() {
  return { x: (widoczny.x1 - widoczny.x0) * CONFIG.zapasTla, y: (widoczny.y1 - widoczny.y0) * CONFIG.zapasTla };
}

// Fragment świata do narysowania: ekran z zapasem, przycięty do obszaru pełnego. Ten sam co
// ostatnio, dopóki ekran się w nim mieści (wtedy nie trzeba rysować od nowa).
function obszarTla() {
  const pelny = obszarPelny();
  const v = obszarKamery();
  const s = _obszarTla;
  const przytnij = (o) => ({
    x0: Math.max(pelny.x0, o.x0),
    y0: Math.max(pelny.y0, o.y0),
    x1: Math.min(pelny.x1, o.x1),
    y1: Math.min(pelny.y1, o.y1),
  });
  const v2 = przytnij(v); // ekran w obrębie obszaru pełnego
  if (s && s.pelny === JSON.stringify(pelny) && v2.x0 >= s.x0 && v2.y0 >= s.y0 && v2.x1 <= s.x1 && v2.y1 <= s.y1) return s;
  const z = zapasTla();
  return { ...przytnij(poszerzObszar(v, z.x, z.y)), pelny: JSON.stringify(pelny) }; // kawalki.js
}

// Teren i ściany: kawałki na zapas wokół warstwy tła (zanim kamera tam dojedzie), najbliższe kamery
// najpierw, dalsze wyrzucamy. Budujemy tylko do chwili doKiedy (limit czasu na klatkę, kawalki.js).
// Kawałek ścian ma wielkość pola gry (krok L3b; mniejszy zmieniałby wygląd ozdób przy szwach).
function przygotujKawalkiMapy(o, doKiedy) {
  const z = zapasTla();
  const naZapas = poszerzObszar(o, z.x, z.y);
  const trzymaj = poszerzObszar(naZapas, z.x / 2, z.y / 2); // trochę dalej: kamera wraca, kawałek zostaje
  const v = obszarKamery();
  const sx = (v.x0 + v.x1) / 2, sy = (v.y0 + v.y1) / 2;
  const teren = buforTerenu(); // teren.js
  const sciany = warstwaScian(); // sciany.js
  // Najpierw to, co widać na ekranie (teren i ściany), potem zapas
  if (teren) przygotujKawalki(teren, v, trzymaj, sx, sy, doKiedy);
  if (sciany) przygotujKawalki(sciany.pamiec, v, poszerzObszar(trzymaj, SZEROKOSC_POLA / 4, WYSOKOSC_POLA / 4), sx, sy, doKiedy);
  if (teren) przygotujKawalki(teren, naZapas, trzymaj, sx, sy, doKiedy);
  if (sciany) przygotujKawalki(sciany.pamiec, naZapas, poszerzObszar(trzymaj, SZEROKOSC_POLA / 4, WYSOKOSC_POLA / 4), sx, sy, doKiedy);
  if (teren) dorysujNoweKawalki(teren);
}

// Nowo zbudowane kawałki terenu dorysowujemy na warstwie tła w ich prostokącie (bez rysowania całej
// warstwy od nowa): tło, kawałek i przyciemnienie brzegów tylko tam
function dorysujNoweKawalki(teren) {
  const o = _obszarTla;
  const px = tloCtx.getTransform().a; // pikseli warstwy na jednostkę
  // Na całe piksele warstwy (inaczej na styku dorysowanych kawałków widać cienkie linie)
  const doPiksela = (v, o0) => o0 + Math.round((v - o0) * px) / px;
  for (const k of teren.nowe) {
    const e = { x0: doPiksela(Math.max(o.x0, k.x), o.x0), y0: doPiksela(Math.max(o.y0, k.y), o.y0), x1: doPiksela(Math.min(o.x1, k.x + k.w), o.x0), y1: doPiksela(Math.min(o.y1, k.y + k.h), o.y0) };
    if (e.x1 <= e.x0 || e.y1 <= e.y0) continue;
    tloCtx.save();
    tloCtx.beginPath();
    tloCtx.rect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
    tloCtx.clip();
    tloCtx.clearRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0); // jak przy rysowaniu całej warstwy: od pustego
    rysujTlo(tloCtx, e);
    tloCtx.restore();
  }
  teren.nowe = [];
}

// Czy wszystko, co widać na ekranie (teren i ściany), jest już zbudowane. Gdy nie: gra czeka
// z napisem "Ładowanie..." (game.js), zamiast zacinać się na budowie wielu kawałków naraz.
// zZapasem: teren także w całej warstwie tła (ekran z zapasem), żeby po starcie gra nie musiała
// go dobudowywać (ładowanie trwa do tej chwili).
function widokGotowy(zZapasem = false) {
  if (!stan.mapa) return true;
  if (!obrazyGotowe) return false; // grafiki planszy jeszcze się wczytują (obrazy.js)
  const v = obszarKamery();
  const teren = buforTerenu();
  if (mapaMaTeren(stan.mapa) && !teren) return false; // grafiki terenu jeszcze się wczytują
  if (teren && brakujeKawalkow(teren, zZapasem && _obszarTla ? _obszarTla : v)) return false;
  const sciany = warstwaScian();
  if (sciany && brakujeKawalkow(sciany.pamiec, v)) return false;
  return true;
}

// Co klatkę: rysuje tło od nowa tylko po zmianie, potem ustawia warstwę pod kamerą
function aktualizujWarstweTla(doKiedy = performance.now() + CONFIG.budowaKawalkow.wGrze) {
  if (stan.wMenu) return; // menu zasłania planszę: nic nie budujemy ani nie rysujemy
  const o = obszarTla();
  const klucz = [
    stan.mapa && stan.mapa.nazwa,
    stan.mapa && stan.mapa.przekatna,
    canvas.width,
    canvas.height,
    o.x0, o.y0, o.x1, o.y1,
    sniegGotowy(),
    !!buforTerenu(),
  ].join("|");
  if (klucz !== _kluczTla) {
    _kluczTla = klucz;
    _obszarTla = o;
    let pxNaJednostke = gestoscEkranu * skala;
    const szer = o.x1 - o.x0;
    const wys = o.y1 - o.y0;
    // Telefony nie obsłużą bardzo dużych płócien (iPhone: ok. 16 mln pikseli): wtedy mniej ostro
    const limit = CONFIG.maxPikseliTla;
    if (szer * wys * pxNaJednostke * pxNaJednostke > limit) pxNaJednostke = Math.sqrt(limit / (szer * wys));
    tloPlotno.width = Math.ceil(szer * pxNaJednostke);
    tloPlotno.height = Math.ceil(wys * pxNaJednostke);
    tloPlotno.style.width = szer * skala + "px";
    tloPlotno.style.height = wys * skala + "px";
    tloCtx.setTransform(pxNaJednostke, 0, 0, pxNaJednostke, -o.x0 * pxNaJednostke, -o.y0 * pxNaJednostke);
    rysujTlo(tloCtx, o);
    _pozycjaTla = "";
    const teren = buforTerenu();
    if (teren) teren.nowe = []; // gotowe kawałki są już na warstwie
  }
  if (stan.mapa) przygotujKawalkiMapy(_obszarTla, doKiedy);
  // Warstwa leży tam, gdzie kamera pokazuje świat
  const x = przesuniecieX + (_obszarTla.x0 - stan.kamera.x) * skala;
  const y = przesuniecieY + (_obszarTla.y0 - stan.kamera.y) * skala;
  const pozycja = `translate3d(${x}px, ${y}px, 0)`;
  if (pozycja !== _pozycjaTla) {
    tloPlotno.style.transform = pozycja;
    _pozycjaTla = pozycja;
  }
}

// Czyści płótno gry (jest przezroczyste, pod nim widać warstwę tła)
function wyczyscPlansze() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

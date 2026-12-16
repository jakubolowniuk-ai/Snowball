// Rysowanie tła, zawodników, śnieżek, joysticka i napisów.
// Rysujemy w jednostkach pola (szerokość 1000), skalowanie robi game.js.

const TLO = "assets/tlo/tlo_plansza.png";

// Wzór śniegu do kafelkowania dużego świata: fragment tła z samym polem gry
let _wzorSniegu = null;
let _wycinekSniegu = null; // wycięty fragment tła (wycinanie przy każdym kawałku terenu było wolne)
function wzorSniegu(ctx, nowy = false) {
  if (_wzorSniegu && !nowy) return _wzorSniegu;
  const obraz = OBRAZY[TLO];
  if (!obraz) return null;
  const s = SPRITY[TLO];
  const px = obraz.width / s.szer; // pikseli obrazka na jednostkę
  if (!_wycinekSniegu) {
    const wycinek = document.createElement("canvas");
    wycinek.width = Math.round(SZEROKOSC_POLA * px);
    wycinek.height = Math.round(WYSOKOSC_POLA * px);
    wycinek
      .getContext("2d")
      .drawImage(obraz, s.poleX * px, s.poleY * px, wycinek.width, wycinek.height, 0, 0, wycinek.width, wycinek.height);
    _wycinekSniegu = wycinek;
  }
  const wzor = ctx.createPattern(_wycinekSniegu, "repeat");
  wzor.setTransform(new DOMMatrix().scale(1 / px)); // piksele obrazka -> jednostki pola
  if (!nowy) _wzorSniegu = wzor;
  return wzor;
}

// Tło: śnieg na całym ekranie, przyciemnienie poza światem i przy jego brzegach.
// Rysowane we współrzędnych świata, na warstwie tła (warstwaTla.js), w obszarze "e" (jednostki pola).
function rysujTlo(ctx, e) {
  // Przyciemnienie przy brzegach pełnego świata (zwężanie pokazuje zamieć, nie tło)
  const sw = stan.swiatPelny || stan.swiat || { x0: 0, y0: 0, x1: SZEROKOSC_POLA, y1: WYSOKOSC_POLA };
  const X0 = sw.x0;
  const Y0 = sw.y0;
  const W = sw.x1 - sw.x0;
  const H = sw.y1 - sw.y0;
  const g = j(CONFIG.glebokoscBrzegu);
  const ekranX = e.x0;
  const ekranY = e.y0;
  const ekranW = e.x1 - e.x0;
  const ekranH = e.y1 - e.y0;

  // Pod spodem: w arenie powtarzany śnieg z tła (widać go poza obrazkiem tła, np. przy oddalonym
  // obrazie w aplikacji). Mapa bez przekątnej: poza światem jednolity kolor, bez dodatkowego śniegu
  // (decyzja Jakuba 5.12: gra pokazuje dokładnie to, co narysowano w edytorze).
  const arena = !bezPrzekatnej(stan);
  ctx.fillStyle = (arena && wzorSniegu(ctx)) || CONFIG.kolorBrzegu;
  ctx.fillRect(ekranX, ekranY, ekranW, ekranH);

  const obraz = OBRAZY[TLO];
  // Mapa z terenem: tło w obrębie świata jest już w buforze terenu, więc tu rysujemy je tylko
  // poza światem (przycięcie: prostokąt ekranu minus prostokąt świata), bez malowania dwa razy
  const zTerenem = !!buforTerenu();
  if (zTerenem) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ekranX, ekranY, ekranW, ekranH);
    ctx.rect(X0, Y0, W, H);
    ctx.clip("evenodd");
  }
  if (obraz && arena) {
    // Arena: obrazek tła tak, żeby pole gry leżało dokładnie w miejscu z sprites.json
    const s = SPRITY[TLO];
    ctx.drawImage(obraz, -s.poleX, -s.poleY, s.szer, s.wys);
  } else if (obraz) {
    // Bez przekątnej i bez terenu: śnieg z tła powtórzony jak kafelki, tylko w świecie
    if (!zTerenem) {
      ctx.fillStyle = wzorSniegu(ctx);
      ctx.fillRect(X0, Y0, W, H);
    }
  } else {
    ctx.fillStyle = CONFIG.kolorSniegu;
    ctx.fillRect(X0, Y0, W, H);
  }
  if (zTerenem) ctx.restore();

  rysujTeren(ctx, e); // podłoże mapy (materiały z dane/teren.js), pod przyciemnieniem brzegów

  // Przyciemnienie: poza światem półprzezroczysty niebieskawy kolor,
  // a przy jego brzegach płynne przejście do przezroczystości
  ctx.save();
  ctx.globalAlpha = CONFIG.silaPrzyciemnienia;
  ctx.fillStyle = CONFIG.kolorBrzegu;
  ctx.fillRect(ekranX, ekranY, ekranW, Y0 - ekranY); // nad światem
  ctx.fillRect(ekranX, Y0 + H, ekranW, ekranY + ekranH - Y0 - H); // pod światem
  ctx.fillRect(ekranX, Y0, X0 - ekranX, H); // na lewo
  ctx.fillRect(X0 + W, Y0, ekranX + ekranW - X0 - W, H); // na prawo
  const brzegi = [
    [X0, Y0, X0, Y0 + g, X0, Y0, W, g], // góra
    [X0, Y0 + H, X0, Y0 + H - g, X0, Y0 + H - g, W, g], // dół
    [X0, Y0, X0 + g, Y0, X0, Y0, g, H], // lewo
    [X0 + W, Y0, X0 + W - g, Y0, X0 + W - g, Y0, g, H], // prawo
  ];
  for (const [x1, y1, x2, y2, rx, ry, rw, rh] of brzegi) {
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, CONFIG.kolorBrzegu);
    gradient.addColorStop(1, "rgba(185, 208, 230, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(rx, ry, rw, rh);
  }
  ctx.restore();
}

function kolorDruzyny(z) {
  return z.druzyna === "czerwoni" ? CONFIG.kolorCzerwony : CONFIG.kolorZielony;
}

// --- Zawodnik z atlasu animacji ---

// Atlas (obrazek z klatkami) w kolorze drużyny
function atlasPostaci(z) {
  return ZAWODNIK.atlas(z.kolor); // kolor postaci (gracz: kolorGracza, przeciwnik: z typu)
}

// Widok postaci ("przod" albo "tyl"), ustawia go animacje.js wg kierunku ruchu i celowania
function widokPostaci(z) {
  if (z.anim) return z.anim.widok;
  return z.druzyna === "czerwoni" ? "tyl" : "przod";
}

// Obecna klatka postaci: { dane, odbicie } (klatkę wybiera animacje.js)
function klatkaPostaci(z) {
  // Eliminacja jest zawsze z klatek przodu; czerwony leży głową w lewo (jak w grafice),
  // zielony odbity (głową w prawo)
  if (z.anim && z.anim.akcja && z.anim.akcja.typ === "eliminacja") {
    return { dane: ZAWODNIK.klatki.przod[nazwaKlatki(z)], odbicie: z.druzyna !== "czerwoni" };
  }
  const klatki = ZAWODNIK.klatki[widokPostaci(z)];
  return { dane: klatki[nazwaKlatki(z)] || klatki.stanie, odbicie: !!(z.anim && z.anim.odbicie) };
}

// Rozmiar postaci w jednostkach pola (z mnożnikiem skali z config.js).
// Bierzemy klatkę "stanie", żeby kropki nad głową i bańka nie skakały przy każdej klatce.
function rozmiarPostaci(z) {
  const k = ZAWODNIK.klatki[widokPostaci(z)].stanie;
  return { szer: k.szer * CONFIG.skalaGrafik, wys: k.wys * CONFIG.skalaGrafik };
}

// Rysuje klatkę z atlasu tak, żeby jej kotwica wypadła w (x, y). Odbicie: lustro w poziomie
// (wtedy kotwica x zamienia się na 1 - x). Zwraca false, gdy atlas się nie wczytał.
function rysujKlatke(ctx, atlas, k, x, y, odbicie) {
  const obraz = OBRAZY[atlas];
  if (!obraz) return false;
  const szer = k.szer * CONFIG.skalaGrafik;
  const wys = k.wys * CONFIG.skalaGrafik;
  const kx = odbicie ? 1 - k.kotwicaX : k.kotwicaX;
  ctx.save();
  ctx.translate(x - kx * szer, y - k.kotwicaY * wys);
  if (odbicie) {
    ctx.translate(szer, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(obraz, k.ax, k.ay, k.aw, k.ah, 0, 0, szer, wys);
  ctx.restore();
  return true;
}

// Punkt dłoni klatki (środek trzymanej śnieżki) w świecie, albo null, gdy klatka go nie ma
function punktReki(k, x, y, odbicie) {
  if (!k.reka) return null;
  const szer = k.szer * CONFIG.skalaGrafik;
  const wys = k.wys * CONFIG.skalaGrafik;
  const kx = odbicie ? 1 - k.kotwicaX : k.kotwicaX;
  const rx = odbicie ? 1 - k.reka.x : k.reka.x;
  return { x: x + (rx - kx) * szer, y: y - (k.kotwicaY - k.reka.y) * wys, promien: k.reka.promien * CONFIG.skalaGrafik };
}

// Postać: klatka z atlasu plus śnieżka w dłoni rysowana kodem (grafiki jej nie mają)
// Upity kołysze się na boki (obrót wokół stóp)
function katKolysania(z) {
  if (!z.bonusy.some((ab) => ab.typ === "upicie")) return 0;
  const b = CONFIG.bonusy;
  return (Math.sin(stan.czasPoziomu * b.szybkoscKolysaniaUpicia + z.x) * b.kolysanieUpicia * Math.PI) / 180;
}

function rysujPostac(ctx, z, x0, y) {
  const kat = katKolysania(z);
  if (kat) {
    ctx.save();
    ctx.translate(x0, y);
    ctx.rotate(kat);
    ctx.translate(-x0, -y);
  }
  const wynik = rysujPostacProsto(ctx, z, x0, y);
  if (kat) ctx.restore();
  return wynik;
}

function rysujPostacProsto(ctx, z, x0, y) {
  const { dane, odbicie } = klatkaPostaci(z);
  const x = x0 + drzenieTrafienia(z); // z tyłu trafiony drży
  if (!rysujKlatke(ctx, atlasPostaci(z), dane, x, y, odbicie)) return false;
  // Spowolniona postać ma niebieskawy odcień
  if (z.bonusy.some((ab) => ab.typ === "spowolnieniePrzeciwnikow")) {
    rysujBlysk(ctx, z, dane, x, y, odbicie, CONFIG.bonusy.silaOdcieniaSpowolnienia, CONFIG.bonusy.odcienSpowolnienia);
  }
  rysujBlysk(ctx, z, dane, x, y, odbicie, silaBlysku(z));
  // Po wstawaniu: poprzednia klatka znika płynnie na wierzchu nowej
  const p = z.anim && z.anim.przenikanie;
  const stara = p && ZAWODNIK.klatki[widokPostaci(z)][p.klatka];
  if (stara) {
    ctx.save();
    ctx.globalAlpha *= 1 - p.czas / CONFIG.animacje.czasPrzenikania;
    rysujKlatke(ctx, atlasPostaci(z), stara, x, y, odbicie);
    ctx.restore();
  }
  // Z tyłu schylony zawodnik nie ma widocznych dłoni: lepiona śnieżka rośnie przy stopach
  if (widokPostaci(z) === "tyl" && przeladowanieTeraz(z)) {
    const postep = 1 - z.przeladowanie / z.przeladowanieCalosc;
    const a = CONFIG.animacje;
    const promien = a.lepionaSniezkaPromien * (a.lepionaSniezkaOd + (1 - a.lepionaSniezkaOd) * postep);
    const { szer } = rozmiarPostaci(z);
    rysujSniezkeOPromieniu(ctx, x + szer * a.lepionaSniezkaX, y - promien, promien);
  }
  // Śnieżka w dłoni: tylko w klatkach z dłonią i dopiero po przeładowaniu (po rzucie ręka pusta)
  const r = punktReki(dane, x, y, odbicie);
  if (r && !(z.przeladowanie > 0)) rysujSniezkeOPromieniu(ctx, r.x, r.y, r.promien);
  return true;
}

// Rozmiar grafiki w jednostkach pola (z mnożnikiem skali z config.js)
function rozmiarGrafiki(sciezka) {
  const s = SPRITY[sciezka];
  return { szer: s.szer * CONFIG.skalaGrafik, wys: s.wys * CONFIG.skalaGrafik };
}

// Rysuje obrazek tak, żeby jego kotwica (z sprites.json) wypadła w punkcie (x, y).
// Zwraca false, gdy obrazek się nie wczytał (wtedy rysujemy kształt zastępczy).
function rysujSprite(ctx, sciezka, x, y) {
  const obraz = OBRAZY[sciezka];
  if (!obraz) return false;
  const s = SPRITY[sciezka];
  const { szer, wys } = rozmiarGrafiki(sciezka);
  ctx.drawImage(obraz, x - s.kotwicaX * szer, y - s.kotwicaY * wys, szer, wys);
  return true;
}

// Dekoracja; krucha zaspa po trafieniach jest mniejsza (od kotwicy, czyli od ziemi) i chwilę drży
function rysujDekoracje(ctx, p) {
  if (!p.kruche || (!p.trafienia && !(p.drzenie > 0))) {
    rysujSprite(ctx, p.sciezka, p.x, p.y);
    return;
  }
  const K = CONFIG.krucheZaspy;
  const skala = 1 - K.zmniejszenie * p.trafienia;
  const drgniecie = p.drzenie > 0 ? Math.sin(p.drzenie * 90) * 2 : 0;
  ctx.save();
  ctx.translate(p.x + drgniecie, p.y);
  ctx.scale(skala, skala);
  rysujSprite(ctx, p.sciezka, 0, 0);
  ctx.restore();
}

// Wysokość "stóp" postaci: tu stoją podeszwy, cień i pierścień
function stopyY(z) {
  return z.y + PROMIEN_POSTACI * 0.85;
}

// Wyeliminowany leży na ziemi: grafika postaci obrócona o 90 stopni
// i lekko spłaszczona (widok skośnie z góry). Docelowo dojdzie osobna grafika.
function rysujLezacego(ctx, z) {
  const y = stopyY(z);
  ctx.save();
  skalujPostac(ctx, z, y);
  const { dane, odbicie } = klatkaPostaci(z);
  // Cień pod leżącym (szerszy, gdy już leży)
  const szer = dane.szer * CONFIG.skalaGrafik;
  ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
  ctx.beginPath();
  ctx.ellipse(z.x, y, szer * 0.5, szer * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  rysujKlatke(ctx, atlasPostaci(z), dane, z.x, y, odbicie);
  ctx.restore();
}

function skalujPostac(ctx, z, y) {
  const s = skalaPostaci(z);
  if (s === 1) return;
  ctx.translate(z.x, y);
  ctx.scale(s, s);
  ctx.translate(-z.x, -y);
}

// Z tyłu nie ma klatek trafienia: drżenie w poziomie (przesunięcie) i czerwony błysk
function drzenieTrafienia(z) {
  const a = z.anim;
  if (!a || !a.akcja || a.akcja.typ !== "trafiony" || a.widok !== "tyl") return 0;
  const zanik = Math.max(0, 1 - a.akcja.czas / CONFIG.animacje.czasDrzenia);
  return Math.sin(a.akcja.czas * 60) * j(CONFIG.animacje.drzenie) * zanik;
}

function silaBlysku(z) {
  const a = z.anim;
  if (!a || !a.akcja || a.akcja.typ !== "trafiony" || a.widok !== "tyl") return 0;
  return Math.max(0, 1 - a.akcja.czas / CONFIG.animacje.czasBlysku) * CONFIG.animacje.silaBlysku;
}

// Klatka zabarwiona na czerwono (błysk): rysujemy ją na osobnym małym canvasie,
// barwimy tylko jej piksele i kładziemy na planszę
const _blysk = document.createElement("canvas");
function rysujBlysk(ctx, z, k, x, y, odbicie, sila, kolor = "230, 40, 40") {
  const obraz = OBRAZY[atlasPostaci(z)];
  if (!obraz || sila <= 0) return;
  _blysk.width = k.aw;
  _blysk.height = k.ah;
  const c = _blysk.getContext("2d");
  c.clearRect(0, 0, k.aw, k.ah);
  c.drawImage(obraz, k.ax, k.ay, k.aw, k.ah, 0, 0, k.aw, k.ah);
  c.globalCompositeOperation = "source-atop"; // farba tylko tam, gdzie jest postać
  c.fillStyle = `rgba(${kolor}, ${sila})`;
  c.fillRect(0, 0, k.aw, k.ah);
  c.globalCompositeOperation = "source-over";
  const szer = k.szer * CONFIG.skalaGrafik;
  const wys = k.wys * CONFIG.skalaGrafik;
  const kx = odbicie ? 1 - k.kotwicaX : k.kotwicaX;
  ctx.save();
  ctx.translate(x - kx * szer, y - k.kotwicaY * wys);
  if (odbicie) {
    ctx.translate(szer, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(_blysk, 0, 0, szer, wys);
  ctx.restore();
}

// --- Stanowiska ---

// Delikatny okrąg strefy na ziemi, gdy w strefie stoi postać tej drużyny
function rysujStrefeStanowiska(ctx, stan, st) {
  if (st.amunicja <= 0) return;
  const ktos = wszystkiePostacie(stan).some(
    (z) => stanowiskoDlaDruzyny(st, z) && !z.wyeliminowany && wStrefieStanowiska(z, st)
  );
  if (!ktos) return;
  const armatka = st.typ === "armatka";
  const r = j(armatka ? CONFIG.stanowiska.armatka.promienStania : CONFIG.stanowiska.stos.promien);
  ctx.save();
  ctx.strokeStyle = "rgba(42, 111, 214, 0.45)";
  ctx.fillStyle = "rgba(42, 111, 214, 0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(armatka ? st.stoiX : st.x, armatka ? st.stoiY : st.y, r, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Stos gałek: im mniej amunicji, tym mniejszy (6, 3 albo 1 kula)
function rysujStos(ctx, st) {
  const czesc = st.amunicja / st.amunicjaStart;
  const cfg = CONFIG.stanowiska.stos;
  const obraz = cfg.grafika && OBRAZY[cfg.grafika];
  const rb = 9; // promień jednej kuli (jednostki pola)
  // Cień
  ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
  ctx.beginPath();
  ctx.ellipse(st.x, st.y, rb * 3.4, rb * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (obraz) {
    const rozmiar = j(cfg.promien) * 1.6 * (0.5 + 0.5 * czesc);
    ctx.drawImage(obraz, st.x - rozmiar / 2, st.y - rozmiar * 0.9, rozmiar, rozmiar);
    return;
  }
  // Kule w piramidzie: dolny rząd, środkowy, górny
  let kule;
  if (czesc > 0.66) kule = [[-2, 0], [0, 0], [2, 0], [-1, -1.6], [1, -1.6], [0, -3.2]];
  else if (czesc > 0.33) kule = [[-1, 0], [1, 0], [0, -1.6]];
  else kule = [[0, 0]];
  for (const [kx, ky] of kule) {
    const x = st.x + kx * rb;
    const y = st.y - rb + ky * rb;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(60, 90, 130, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, rb, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// Armatka: szary korpus z kołami i lufą skierowaną w stronę przeciwnika; nad nią licznik
function rysujArmatke(ctx, st) {
  const cfg = CONFIG.stanowiska.armatka;
  const obraz = cfg.grafika && OBRAZY[cfg.grafika];
  ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
  ctx.beginPath();
  ctx.ellipse(st.x, st.y, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (obraz) {
    const rozmiar = 56;
    ctx.save();
    ctx.translate(st.x, st.y);
    if (st.druzyna === "zieloni") ctx.scale(-1, 1); // lufa w stronę czerwonych
    ctx.drawImage(obraz, -rozmiar / 2, -rozmiar * 0.9, rozmiar, rozmiar);
    ctx.restore();
  } else {
    // Lufa: w lewo-górę u czerwonych, w prawo-dół u zielonych
    // (neutralna armatka w Wielkiej arenie celuje w lewo-górę, jak armatka gracza)
    const kierunek = st.druzyna === "zieloni" ? 1 : -1;
    const dx = 0.85 * kierunek;
    const dy = 0.5 * kierunek;
    const sx = st.x;
    const sy = st.y - 14;
    ctx.strokeStyle = "#5b6470";
    ctx.lineCap = "round";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dx * 30, sy + dy * 30);
    ctx.stroke();
    ctx.lineCap = "butt";
    // Korpus i koła
    ctx.fillStyle = "#7d8792";
    ctx.beginPath();
    ctx.ellipse(sx, sy, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3f4650";
    for (const kx of [-11, 11]) {
      ctx.beginPath();
      ctx.arc(sx + kx, st.y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Licznik amunicji
  if (st.amunicja > 0) {
    ctx.fillStyle = "#2a4a66";
    ctx.font = `bold 15px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(st.amunicja), st.x, st.y - (obraz ? 58 : 42)); // nad grafiką, żeby nie zasłaniać lufy
  }
}

function rysujStanowisko(ctx, st) {
  if (st.typ === "stos") rysujStos(ctx, st);
  else rysujArmatke(ctx, st);
}

// --- Bonusy ---

// Ikona bonusu (środek w (x, y), bok kwadratu "rozmiar"); bez ikony kolorowa kula o promieniu r
function rysujKuleBonusu(ctx, typ, x, y, r, rozmiar) {
  const obraz = typ.grafika && OBRAZY[typ.grafika];
  if (obraz) {
    ctx.drawImage(obraz, x - rozmiar / 2, y - rozmiar / 2, rozmiar, rozmiar);
    return;
  }
  // Kształt zastępczy: kolorowa kula z białym obrysem i jasnym odblaskiem
  ctx.fillStyle = typ.kolor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = r * 0.2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

// Bonus na planszy: miękki cień na ziemi i ikona lekko unosząca się w górę i w dół
// (cień i unoszenie rysuje kod, grafiki ich nie mają). Okrąg trafienia bez zmian.
// W ostatnich sekundach życia miga.
function rysujBonusNaPlanszy(ctx, stan, b) {
  if (b.zostalo < CONFIG.bonusy.miganieOstatnie && Math.floor(b.zostalo * 6) % 2 === 0) return;
  const r = j(CONFIG.bonusy.promienTrafienia);
  const ziemia = b.y + PROMIEN_POSTACI * 0.85;
  const unoszenie = Math.sin(stan.czasPoziomu * 3 + b.x) * r * 0.3;
  ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
  ctx.beginPath();
  ctx.ellipse(b.x, ziemia, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  rysujKuleBonusu(ctx, typBonusu(b.typ), b.x, b.y + unoszenie, r, j(CONFIG.bonusy.rozmiarIkony));
}

// Bańka wokół postaci z Bombką (tarczą)
function rysujBanke(ctx, z) {
  if (!z.bonusy.some((ab) => ab.typ === "bombka")) return;
  const { wys } = rozmiarPostaci(z);
  const x = z.x;
  const y = stopyY(z) - wys * 0.48;
  const r = wys * 0.62;
  ctx.save();
  ctx.fillStyle = "rgba(180, 220, 255, 0.22)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Odblask
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

// Ikony aktywnych bonusów nad kropkami trafień, z kołowym odliczaniem czasu
// i liczbą pozostałych rzutów (Gwiazdka, Pełna siła)
function rysujIkonyBonusow(ctx, z, yKropek) {
  if (!z.bonusy.length) return;
  const ri = j(CONFIG.promienKropekZycia) * 1.4;
  const y = yKropek - ri * 2.6;
  z.bonusy.forEach((ab, i) => {
    const typ = typBonusu(ab.typ);
    const odstep = Math.max(ri * 2.8, j(CONFIG.bonusy.rozmiarIkonyAktywnej) * 1.35); // miejsce na liczbę rzutów
    const x = z.x + (i - (z.bonusy.length - 1) / 2) * odstep;
    rysujKuleBonusu(ctx, typ, x, y, ri, j(CONFIG.bonusy.rozmiarIkonyAktywnej));
    if (ab.rzuty !== undefined) {
      // Liczba pozostałych rzutów w prawym dolnym rogu ikony
      ctx.save();
      ctx.font = `bold ${ri * 1.2}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = ri * 0.35;
      ctx.strokeStyle = "rgba(20, 30, 60, 0.9)";
      ctx.fillStyle = "#ffffff";
      ctx.strokeText(ab.rzuty, x + ri * 0.95, y + ri * 0.85);
      ctx.fillText(ab.rzuty, x + ri * 0.95, y + ri * 0.85);
      ctx.restore();
    }
    // Odliczanie: biały łuk znika zgodnie z ruchem wskazówek zegara
    const czesc = ab.pozostalo / (ab.calosc || czasTrwaniaTypu(typ));
    ctx.strokeStyle = "rgba(40, 60, 90, 0.8)";
    ctx.lineWidth = ri * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, ri * 1.45, -Math.PI / 2, -Math.PI / 2 + czesc * Math.PI * 2);
    ctx.stroke();
  });
}

// Trzy małe kropki nad głową: pełne = trafienia, które zostały. Życia ponad limit (Pierniczek)
// jako napis "+N" obok kropek.
function rysujZycia(ctx, z) {
  if (czyBoss(z)) return; // boss ma pasek życia u góry ekranu (rysujPasekBossa)
  const ile = z.maxTrafien; // liczba żyć tej postaci
  const zostalo = ile - z.trafienia;
  const ponad = zostalo - ile;
  const rk = j(CONFIG.promienKropekZycia);
  const odstep = rk * 3;
  const { wys } = rozmiarPostaci(z);
  // Nad głową, ale nie wyżej niż górna krawędź ekranu (z miejscem na ikony bonusów nad kropkami)
  const ri = rk * 1.4;
  const zapasIkon = z.bonusy.length ? ri * 2.6 + Math.max(ri * 1.45, j(CONFIG.bonusy.rozmiarIkonyAktywnej) / 2) : 0;
  const y = Math.max(stopyY(z) - wys - rk * 2, widokSwiata().y0 + rk * 1.5 + zapasIkon);
  for (let i = 0; i < ile; i++) {
    const x = z.x + (i - (ile - 1) / 2) * odstep;
    ctx.beginPath();
    ctx.arc(x, y, rk, 0, Math.PI * 2);
    if (i < zostalo) {
      ctx.fillStyle = kolorDruzyny(z);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = rk * 0.35;
    ctx.stroke();
  }
  if (ponad > 0) {
    const x = z.x + ((ile - 1) / 2) * odstep + rk * 1.6;
    ctx.font = `bold ${rk * 3}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineWidth = rk * 0.6;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.strokeText(`+${ponad}`, x, y);
    ctx.fillStyle = kolorDruzyny(z);
    ctx.fillText(`+${ponad}`, x, y);
  }
  rysujIkonyBonusow(ctx, z, y);
}

// Kolega-cień: postać właściciela w miejscu cienia, ciemna i półprzezroczysta
function rysujKolegeCien(ctx, z, ab) {
  const kopia = { ...z, x: ab.x, y: ab.y, bonusy: [] };
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.filter = "brightness(0.25)"; // starsze przeglądarki bez filtra: sama przezroczystość
  rysujPostac(ctx, kopia, ab.x, stopyY(kopia));
  ctx.restore();
}

function rysujZawodnika(ctx, z, toGracz) {
  if (z.wyeliminowany) {
    rysujLezacego(ctx, z);
    return;
  }
  const r = PROMIEN_POSTACI;
  const y = stopyY(z);

  ctx.save();
  skalujPostac(ctx, z, y); // boss większy

  // Cień: spłaszczony owal pod postacią
  ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
  ctx.beginPath();
  ctx.ellipse(z.x, y, r * 0.9, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Niebieski owalny pierścień pod stopami gracza.
  // W trakcie przeładowania jest szary, a niebieski łuk dorysowuje się jak wskazówka zegara.
  if (toGracz) {
    const rx = r * 1.15;
    const ry = r * 0.42;
    ctx.lineWidth = j(CONFIG.gruboscPierscienia);
    let postep = 1;
    if (z.przeladowanie > 0) {
      postep = 1 - z.przeladowanie / z.przeladowanieCalosc;
      ctx.strokeStyle = CONFIG.kolorPrzeladowania;
      ctx.beginPath();
      ctx.ellipse(z.x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (postep > 0) {
      // Zaczyna się z przodu (na dole), żeby postać nie zasłaniała początku łuku
      const start = Math.PI / 2;
      ctx.strokeStyle = CONFIG.kolorPierscienia;
      ctx.beginPath();
      ctx.ellipse(z.x, y, rx, ry, 0, start, start + postep * Math.PI * 2);
      ctx.stroke();
    }
  }

  // Postać z grafiki (podeszwy w punkcie stóp); gdy grafiki brak, kółko jak dawniej
  // Niesiony wiatrem zamieci podskakuje (cień zostaje na ziemi)
  const podskok = z.wiatr ? Math.abs(Math.sin(stan.czasPoziomu * 12)) * j(CONFIG.tryby.wielkaArena.wysokoscPodskoku) : 0;
  // Niewidzialny: półprzezroczysty (widać go, także samego siebie, ale słabo)
  const alfa = z.bonusy.some((ab) => ab.typ === "niewidzialnosc") ? typBonusu("niewidzialnosc").alfa : 1;
  ctx.globalAlpha *= alfa;
  if (!rysujPostac(ctx, z, z.x, y - podskok)) {
    ctx.fillStyle = kolorDruzyny(z);
    ctx.beginPath();
    ctx.arc(z.x, z.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  skalujPostac(ctx, z, y);
  ctx.globalAlpha *= alfa;
  rysujBanke(ctx, z);
  ctx.restore();
}


// Po trafieniu: obłoczek śniegu i rozbryzg. Rosną i znikają w czasie czasChmurki.
// Serduszko po Pierniczku: unosi się nad głową postaci i znika
function rysujSerduszko(ctx, ch) {
  const z = obiektPoId(stan, ch.serce); // ch.serce: numer postaci
  if (!z) return;
  const t = ch.czas / ch.trwa; // od 0 do 1
  const { wys } = rozmiarPostaci(z);
  const r = j(CONFIG.promienKropekZycia) * 1.6;
  const x = z.x;
  const y = stopyY(z) - wys - r * 6 - t * r * 4;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = "#e0304a";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = r * 0.3;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.2);
  ctx.bezierCurveTo(x - r * 2, y, x - r * 1.2, y - r * 1.4, x, y - r * 0.5);
  ctx.bezierCurveTo(x + r * 1.2, y - r * 1.4, x + r * 2, y, x, y + r * 1.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Wybuch Upicia: fioletowy krąg rośnie do promienia wybuchu i znika (przez czasChmurki)
function rysujWybuchUpicia(ctx, ch) {
  const t = ch.czas / CONFIG.czasChmurki; // od 0 do 1
  const r = ch.promien * Math.min(1, t * 2); // w pierwszej połowie rośnie do pełnego promienia
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = ch.kolor;
  ctx.globalAlpha *= 0.3;
  ctx.beginPath();
  ctx.arc(ch.x, ch.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha /= 0.3;
  ctx.strokeStyle = ch.kolor;
  ctx.lineWidth = j(CONFIG.gruboscPierscienia);
  ctx.stroke();
  ctx.restore();
}

// Grafika Jakuba zamiast znaku zastępczego (krok A): obrazek o szerokości szer, środkiem w (x, y).
// Zwraca false, gdy grafiki nie ma (ścieżka null) albo się nie wczytała: wtedy rysujemy znak zastępczy.
function rysujGrafike(ctx, sciezka, x, y, szer) {
  const obraz = sciezka && OBRAZY[sciezka];
  if (!obraz) return false;
  const wys = (szer * obraz.height) / obraz.width;
  ctx.drawImage(obraz, x - szer / 2, y - wys / 2, szer, wys);
  return true;
}

// Grafika przedmiotu z celu "przedmiot": własna zadania (cel.grafika) albo wspólna (plecak)
function grafikaPrzedmiotu(stan) {
  return celPlanszy(stan).grafika || CONFIG.przedmiot.grafika;
}

// Moneta (łup, krok K4): grafika CONFIG.lupy.grafika (bez niej złote kółko ze śnieżynką
// rysowane kodem), lekko podskakuje; cień na ziemi.
function rysujLup(ctx, stan, l) {
  if (l.typ === "przedmiot") {
    const r = j(CONFIG.przedmiot.promien);
    const ziemia = l.y + PROMIEN_POSTACI * 0.85;
    ctx.fillStyle = "rgba(60, 80, 120, 0.25)";
    ctx.beginPath();
    ctx.ellipse(l.x, ziemia, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    rysujPrzedmiot(ctx, l.x, ziemia - r * 1.4 - Math.abs(Math.sin(stan.czasPoziomu * 3 + l.x)) * r * 0.4, r, grafikaPrzedmiotu(stan));
    return;
  }
  if (l.typ === "rzecz") {
    const r = j(CONFIG.rzeczy.promien);
    const ziemia = l.y + PROMIEN_POSTACI * 0.85;
    ctx.fillStyle = "rgba(60, 80, 120, 0.25)";
    ctx.beginPath();
    ctx.ellipse(l.x, ziemia, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    rysujRzecz(ctx, l.x, ziemia - r * 1.8 - Math.abs(Math.sin(stan.czasPoziomu * 3 + l.x)) * r * 0.5, r, l.wzor);
    return;
  }
  if (l.typ === "skrzynia" || l.typ === "ubranie" || l.typ === "zdobycz" || l.typ === "kartka") {
    // Skrzynia z mapy (krok 8a), przedmiot ekwipunku z niej i zdobycz z ostatniego pokonanego (krok 9c):
    // ikona (emoji albo grafika, gdy jest), kołysze się
    const r = j(l.typ === "skrzynia" ? CONFIG.skrzyniaNaMapie.promien : CONFIG.przedmiot.promien);
    const ziemia = l.y + PROMIEN_POSTACI * 0.85;
    ctx.fillStyle = "rgba(60, 80, 120, 0.25)";
    ctx.beginPath();
    ctx.ellipse(l.x, ziemia, r * 1.2, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(l.x, ziemia - r);
    ctx.rotate(Math.sin(stan.czasPoziomu * 2.5 + l.x) * 0.08);
    const grafika =
      l.typ === "skrzynia" ? CONFIG.sklep.skrzynie[l.rodzaj].grafika : l.typ === "zdobycz" ? celPlanszy(stan).grafika : l.typ === "kartka" ? CONFIG.kartka.grafika : PRZEDMIOTY[l.id].grafika;
    if (rysujGrafike(ctx, grafika, 0, 0, r * 2.4)) {
      ctx.restore();
      return;
    }
    ctx.font = `${r * 2.2}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000000"; // pełne krycie (bez tego emoji przejmuje półprzezroczysty kolor cienia)
    const ikona = l.typ === "skrzynia" ? CONFIG.sklep.skrzynie[l.rodzaj].ikona : l.typ === "zdobycz" ? celPlanszy(stan).ikona || "🎁" : l.typ === "kartka" ? "📜" : PRZEDMIOTY[l.id].ikona;
    ctx.fillText(ikona, 0, 0);
    ctx.restore();
    return;
  }
  if (l.typ === "bonus") {
    // Bonus jako łup: jak bonus na planszy, tylko bez znikania
    const rb = j(CONFIG.bonusy.promienTrafienia);
    const ziemia = l.y + PROMIEN_POSTACI * 0.85;
    ctx.fillStyle = "rgba(60, 90, 130, 0.25)";
    ctx.beginPath();
    ctx.ellipse(l.x, ziemia, rb * 1.1, rb * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    rysujKuleBonusu(ctx, typBonusu(l.bonus), l.x, l.y + Math.sin(stan.czasPoziomu * 3 + l.x) * rb * 0.3, rb, j(CONFIG.bonusy.rozmiarIkony));
    return;
  }
  const r = j(CONFIG.lupy.promien);
  const ziemia = l.y + PROMIEN_POSTACI * 0.85;
  const y = ziemia - r * 1.6 - Math.abs(Math.sin(stan.czasPoziomu * 3 + l.x)) * r * 0.5;
  ctx.fillStyle = "rgba(60, 80, 120, 0.25)";
  ctx.beginPath();
  ctx.ellipse(l.x, ziemia, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  if (rysujGrafike(ctx, CONFIG.lupy.grafika, l.x, y, r * 2.2)) return;
  ctx.fillStyle = "#f2c230";
  ctx.strokeStyle = "#8a5a10";
  ctx.lineWidth = r * 0.18;
  ctx.beginPath();
  ctx.arc(l.x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#fff2b0";
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(l.x, y, r * 0.68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#b07a18"; // śnieżynka
  ctx.lineWidth = r * 0.14;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.moveTo(l.x - Math.cos(a) * r * 0.45, y - Math.sin(a) * r * 0.45);
    ctx.lineTo(l.x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
  }
  ctx.stroke();
}

// "+N" po zebraniu monety: unosi się i znika
function rysujNapisLupu(ctx, ch) {
  const t = ch.czas / ch.trwa;
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  ctx.font = `bold ${j(0.028)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = j(0.005);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fillStyle = "#c48a10";
  const y = ch.y - j(0.03) - t * j(0.04);
  ctx.strokeText(ch.napis, ch.x, y);
  ctx.fillText(ch.napis, ch.x, y);
  ctx.restore();
}

function rysujChmurki(ctx, stan) {
  for (const ch of stan.chmurki) {
    if (ch.napis) {
      rysujNapisLupu(ctx, ch);
      continue;
    }
    if (ch.serce) {
      rysujSerduszko(ctx, ch);
      continue;
    }
    if (ch.wybuch) {
      rysujWybuchUpicia(ctx, ch);
      continue;
    }
    const t = ch.czas / CONFIG.czasChmurki; // od 0 do 1
    ctx.save();
    ctx.globalAlpha = 1 - t * t; // na początku wyraźne, pod koniec szybko znikają
    for (const [sciezka, skala] of [
      [ch.obloczek, 0.8 + 0.5 * t],
      [ch.rozbryzg, 0.6 + 0.6 * t],
    ]) {
      const obraz = sciezka && OBRAZY[sciezka];
      if (!obraz) continue;
      const { szer, wys } = rozmiarGrafiki(sciezka);
      ctx.drawImage(obraz, ch.x - (szer * skala) / 2, ch.y - (wys * skala) / 2, szer * skala, wys * skala);
    }
    ctx.restore();
  }
}

// Obrazek sterowania (config.js, grafikiSterowania) środkiem w (x, y), kwadrat o połowie boku r;
// false, gdy grafiki nie ma albo się nie wczytała (wtedy rysujemy kodem)
function rysujGrafikeSterowania(ctx, sciezka, x, y, r) {
  const obraz = sciezka && OBRAZY[sciezka];
  if (!obraz) return false;
  ctx.drawImage(obraz, x - r, y - r, 2 * r, 2 * r);
  return true;
}

// Joystick: półprzezroczysta podstawa i gałka przesunięta o wychylenie
function rysujPad(ctx) {
  const s = pozycjaPada();
  const R = jSterowania(CONFIG.promienPadu);
  const rg = jSterowania(CONFIG.promienGalki);
  const gx = s.x + pad.wychylX * R;
  const gy = s.y + pad.wychylY * R;
  ctx.save();
  ctx.globalAlpha = pad.dotykany ? CONFIG.przezroczystoscPaduAktywnego : CONFIG.przezroczystoscPadu;
  // Grafiki (11.12): śnieżny krążek, śnieżka z czerwonym paskiem, ikona ze strzałkami; gałka i ikona
  // mniej przezroczyste niż podstawa, żeby było je widać na śniegu
  const G = CONFIG.grafikiSterowania || {};
  if (rysujGrafikeSterowania(ctx, G.podstawa, s.x, s.y, R)) {
    ctx.globalAlpha = Math.min(1, ctx.globalAlpha + 0.3);
    rysujGrafikeSterowania(ctx, G.galka, gx, gy, rg);
    const ik = pozycjaIkonyPada();
    ctx.globalAlpha = CONFIG.przezroczystoscPaduAktywnego + 0.2;
    rysujGrafikeSterowania(ctx, G.ikona, ik.x, ik.y, jSterowania(CONFIG.promienIkonyPadu) * 1.3);
    ctx.restore();
    return;
  }
  // Podstawa: pierścień z lekko wypełnionym środkiem
  ctx.fillStyle = CONFIG.kolorPadu;
  ctx.globalAlpha *= 0.35;
  ctx.beginPath();
  ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha /= 0.35;
  ctx.strokeStyle = CONFIG.kolorPadu;
  ctx.lineWidth = R * 0.06;
  ctx.stroke();
  // Gałka
  ctx.beginPath();
  ctx.arc(gx, gy, rg, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = rg * 0.15;
  ctx.stroke();
  // Ikona w drugim rogu: białe kółko z niebieską kropką (mały joystick); dotknięcie przenosi pad
  const ik = pozycjaIkonyPada();
  const ri = jSterowania(CONFIG.promienIkonyPadu);
  ctx.globalAlpha = CONFIG.przezroczystoscPaduAktywnego;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ik.x, ik.y, ri, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONFIG.kolorPadu;
  ctx.lineWidth = ri * 0.18;
  ctx.stroke();
  ctx.fillStyle = CONFIG.kolorPadu;
  ctx.beginPath();
  ctx.arc(ik.x, ik.y, ri * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Napis na środku pola (cienka jasnoniebieska czcionka)
function rysujNapis(ctx, tekst) {
  const rozmiar = j(CONFIG.rozmiarNapisuLevel);
  ctx.fillStyle = CONFIG.kolorNapisu;
  ctx.font = `300 ${rozmiar}px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tekst, SZEROKOSC_POLA / 2, WYSOKOSC_POLA / 2);
}

// "Level N" na początku poziomu, "Wygrana!"/"Przegrana" na końcu
function rysujNapisy(ctx, stan) {
  rysujLicznikMonet(ctx);
  rysujLicznikRzeczy(ctx, stan);
  rysujPasekBossa(ctx, stan);
  if (stan.koniec) {
    rysujNapis(ctx, stan.przetrwanie ? "Koniec" : stan.koniec.wynik === "wygrana" ? "Wygrana!" : "Przegrana");
  } else if (stan.zbieranie) {
    rysujNapis(ctx, `Zbierz łupy: ${Math.max(0, Math.ceil(stan.zbieranie.zostalo))}`);
  } else if (stan.czasPoziomu <= CONFIG.czasNapisuLevel) {
    // Zadanie kampanii: jego nazwa; Przetrwanie: "Przetrwanie"
    rysujNapis(ctx, stan.zadanie ? ZADANIA[stan.zadanie].nazwa : stan.przetrwanie ? "Przetrwanie" : `Level ${stan.poziom}`);
  } else if (ostrzezenieZamieci(stan)) {
    rysujNapis(ctx, "Zamieć się zbliża!");
  }
}

// Cel "zbieranie": licznik "📒 2/5" na górze ekranu, na środku
// Cel "przedmiot": podpowiedź "🎒 Zdobądź plecak" albo "🎒 Wróć na start!"; Przetrwanie: czas "⏱️ 1:05"
// Cel "meta" z powrotem: "🏠 Wróć na start!" po dotknięciu mety; cel "przetrwaj": ile sekund zostało;
// cel "boss": "📦 Rozbij skrzynię!", gdy z pokonanego bossa wypadła skrzynia
function rysujLicznikRzeczy(ctx, stan) {
  const cel = celPlanszy(stan);
  let tekst;
  if (cel.typ === "zbieranie") tekst = `📒 ${stan.zebrane}/${cel.ile}`;
  else if (cel.typ === "przedmiot") {
    // Nazwa i ikona przedmiotu z celu zadania (np. czapka Zosi), domyślnie plecak
    const ikona = cel.ikona || "🎒";
    tekst = stan.gracz.niesiePrzedmiot ? `${ikona} Wróć na start!` : `${ikona} Zdobądź ${cel.nazwa || "plecak"}`;
  }
  else if (cel.typ === "meta" && cel.powrot && stan.powrot) tekst = `${cel.ikonaPowrotu || "🏠"} Wróć na start!`;
  else if (cel.typ === "zdobycz" && stan.zdobycz === "lezy") tekst = `${cel.ikona || "🎁"} Zbierz ${cel.nazwa || "zdobycz"}!`;
  else if (cel.typ === "boss" && stan.lupy.some((l) => l.poBossie)) tekst = "📦 Rozbij skrzynię!";
  else if (cel.typ === "pokonaj") tekst = `⚔️ ${Math.min(stan.pokonani, cel.ile)}/${cel.ile}`;
  else if (cel.typ === "przetrwaj") tekst = `⏱️ ${czasMinuty(Math.max(0, Math.ceil(cel.czas - czasCelu(stan))))}`;
  else if (cel.typ === "przetrwanie") tekst = `⏱️ ${czasMinuty(stan.czasPoziomu - (stan.koniec ? stan.koniec.czas : 0))}`;
  else return;
  const rozmiar = j(0.03);
  ctx.save();
  ctx.font = `600 ${rozmiar}px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.lineWidth = rozmiar * 0.2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillStyle = "#1c4fa0";
  const x = (widoczny.x0 + widoczny.x1) / 2;
  const y = widoczny.y0 + j(0.015);
  ctx.strokeText(tekst, x, y);
  ctx.fillText(tekst, x, y);
  ctx.restore();
}

// Pasek życia bossa u góry ekranu, na środku: imię i pasek (zostało żyć / wszystkie)
function rysujPasekBossa(ctx, stan) {
  // Boss, w którego ostatnio trafiono (przy kopii bossa są dwa), inaczej pierwszy żywy
  const zywi = stan.przeciwnicy.filter((p) => czyBoss(p) && !p.wyeliminowany);
  const b = zywi.find((p) => p.id === stan.ostatniBossId) || zywi[0];
  if (!b) return;
  const czesc = Math.max(0, b.maxTrafien - b.trafienia) / b.maxTrafien;
  const szer = j(0.34);
  const wys = j(0.018);
  const x = (widoczny.x0 + widoczny.x1) / 2 - szer / 2;
  const rozmiar = j(0.024);
  const y = widoczny.y0 + j(0.012) + rozmiar * 1.15;
  ctx.save();
  ctx.font = `600 ${rozmiar}px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.lineWidth = rozmiar * 0.2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillStyle = "#1c2f5a";
  const nazwa = CONFIG.typy[b.typ].nazwa.replace(/ \(boss\)$/, "");
  ctx.strokeText(nazwa, x + szer / 2, y - wys * 0.2);
  ctx.fillText(nazwa, x + szer / 2, y - wys * 0.2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.fillRect(x, y, szer, wys);
  ctx.fillStyle = CONFIG.kolorZielony;
  ctx.fillRect(x, y, szer * czesc, wys);
  ctx.strokeStyle = "#1c2f5a";
  ctx.lineWidth = wys * 0.15;
  ctx.strokeRect(x, y, szer, wys);
  ctx.restore();
}

// Licznik monet w lewym górnym rogu widocznego ekranu
function rysujLicznikMonet(ctx) {
  const rozmiar = j(0.026);
  ctx.save();
  ctx.font = `600 ${rozmiar}px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.lineWidth = rozmiar * 0.2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillStyle = "#b07a18";
  const x = widoczny.x0 + j(0.02);
  const y = widoczny.y0 + j(0.015);
  ctx.strokeText(`🪙 ${monety()}`, x, y);
  ctx.fillText(`🪙 ${monety()}`, x, y);
  ctx.restore();
}

// Linia od zawodnika do palca, pierścień celu i pierścień zasięgu
function rysujCelowanie(ctx, stan) {
  const c = stan.celowanie;
  if (!c) return;
  const g = stan.gracz;
  const d = odleglosc(g.x, g.y, c.x, c.y);
  const rCelu = j(CONFIG.promienCelu);

  // Cienka linia
  ctx.strokeStyle = "rgba(42, 111, 214, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(g.x, g.y);
  ctx.lineTo(c.x, c.y);
  ctx.stroke();

  // Pierścień celu dokładnie pod palcem (grafika ze śnieżynkami albo kodem)
  const G = CONFIG.grafikiSterowania || {};
  const pc = G.celPierscien;
  if (!pc || !rysujGrafikeSterowania(ctx, pc.plik, c.x, c.y, rCelu / pc.promien)) {
    ctx.strokeStyle = CONFIG.kolorCelu;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, rCelu, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Siła na pierścieniu celu (gdy zasięg nie zależy od siły): blady okrąg
  // i łuk od góry, który wypełnia się proporcjonalnie do siły
  if (!CONFIG.zasiegZalezyOdSily) {
    const s = sila(c.czas);
    const rLuku = rCelu * 1.35;
    ctx.lineWidth = 4;
    // Tło łuku: blady pierścień z grafiki albo kodem
    const ps = G.celSila;
    if (!ps || !rysujGrafikeSterowania(ctx, ps.plik, c.x, c.y, rLuku / ps.promien)) {
      ctx.strokeStyle = "rgba(120, 140, 160, 0.35)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, rLuku, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (s > 0) {
      ctx.strokeStyle = s >= 1 ? CONFIG.kolorZasieguDoleci : CONFIG.kolorZasiegu;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rLuku, -Math.PI / 2, -Math.PI / 2 + s * Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  // Pierścień zasięgu na linii: rośnie z siłą, zatrzymuje się na celu
  if (d > 0) {
    const z = zasieg(sila(c.czas));
    const doleci = z >= d;
    const odl = Math.min(z, d);
    ctx.strokeStyle = doleci ? CONFIG.kolorZasieguDoleci : CONFIG.kolorZasiegu;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.x + ((c.x - g.x) / d) * odl, g.y + ((c.y - g.y) / d) * odl, rCelu * 1.35, 0, Math.PI * 2);
    ctx.stroke();
  }
}

const GRAFIKA_SNIEZKI = "assets/efekty/sniezka.png";

// Cień śnieżki sunie po ziemi (na wysokości stóp), a śnieżka leci nad nim łukiem
function rysujCienieSniezek(ctx, stan) {
  const r = j(CONFIG.promienSniezki) * CONFIG.skalaSniezki;
  ctx.fillStyle = "rgba(50, 80, 120, 0.4)";
  for (const sn of stan.sniezki) {
    const p = pozycjaSniezki(sn);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PROMIEN_POSTACI * 0.85, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Śnieżka z grafiki (powiększona o skalaSniezki, żeby była lepiej widoczna)
function rysujJednaSniezke(ctx, x, y, skala = 1) {
  const obraz = OBRAZY[GRAFIKA_SNIEZKI];
  const { szer, wys } = rozmiarGrafiki(GRAFIKA_SNIEZKI);
  const k = CONFIG.skalaSniezki * skala; // skala: mnożnik dla mniejszych śnieżek (np. w dłoni)
  if (obraz) {
    ctx.drawImage(obraz, x - (szer * k) / 2, y - (wys * k) / 2, szer * k, wys * k);
  } else {
    const r = j(CONFIG.promienSniezki) * k;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Śnieżka o zadanym promieniu (np. trzymana w dłoni)
function rysujSniezkeOPromieniu(ctx, x, y, promien) {
  const { szer } = rozmiarGrafiki(GRAFIKA_SNIEZKI);
  rysujJednaSniezke(ctx, x, y, (promien * 2) / (szer * CONFIG.skalaSniezki));
}

function rysujSniezki(ctx, stan) {
  for (const sn of stan.sniezki) {
    const p = pozycjaSniezki(sn);
    if (mnoznikPredkosciSniezki(stan, sn) < 1) {
      // Spowolniona śnieżka: delikatna turkusowa poświata
      ctx.fillStyle = CONFIG.bonusy.poswiataSpowolnionejSniezki;
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.wysokosc, j(CONFIG.promienSniezki) * CONFIG.skalaSniezki * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    rysujJednaSniezke(ctx, p.x, p.y - p.wysokosc);
  }
}

// Rzecz do zebrania: znak zastępczy do czasu grafiki (docs/GRAFIKI.md): niebieski zeszyt z kartkami.
// (x, y): środek, r: promień
// wzor: numer obrazka z listy CONFIG.rzeczy.grafika (kolejne rzeczy wyglądają różnie)
function rysujRzecz(ctx, x, y, r, wzor = 0) {
  const g = CONFIG.rzeczy.grafika;
  const sciezka = Array.isArray(g) ? g[wzor % g.length] : g;
  if (rysujGrafike(ctx, sciezka, x, y, r * 2.4)) return;
  ctx.save();
  ctx.lineWidth = r * 0.16;
  ctx.strokeStyle = "#1c2f52";
  ctx.fillStyle = CONFIG.rzeczy.kolor;
  ctx.beginPath();
  ctx.rect(x - r * 0.8, y - r, r * 1.6, r * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - r * 0.45, y - r * 0.6, r * 0.9, r * 0.5);
  ctx.restore();
}

// Przedmiot (cel "przedmiot"): grafika (gdy jest) albo znak zastępczy: pomarańczowy plecak. (x, y): środek
function rysujPrzedmiot(ctx, x, y, r, grafika) {
  if (rysujGrafike(ctx, grafika, x, y, r * 2)) return;
  ctx.save();
  ctx.lineWidth = r * 0.14;
  ctx.strokeStyle = "#1c2f52";
  ctx.fillStyle = CONFIG.przedmiot.kolor;
  ctx.beginPath();
  ctx.roundRect(x - r * 0.8, y - r, r * 1.6, r * 2, r * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f6b27a";
  ctx.beginPath();
  ctx.roundRect(x - r * 0.5, y + r * 0.05, r, r * 0.6, r * 0.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Meta (cel "dojdź do mety"): grafika (cel.grafika albo CONFIG.meta.grafika) albo znak zastępczy:
// pulsujący złoty krąg na ziemi i flaga z napisem "Meta" (albo "Start" przy powrocie z przedmiotem)
function rysujMete(ctx, stan, m) {
  const r = j(CONFIG.meta.promien);
  const puls = 1 + 0.08 * Math.sin(stan.czasPoziomu * 4);
  ctx.save();
  ctx.fillStyle = "rgba(242, 185, 0, 0.25)";
  ctx.strokeStyle = CONFIG.meta.kolor;
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, r * puls, r * 0.5 * puls, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Grafika mety (np. szkoła): własna zadania (cel.grafika) albo wspólna; stoi na środku kręgu.
  // Przy powrocie na start zostaje flaga "Start".
  const grafika = m.napis === "Meta" && (celPlanszy(stan).grafika || CONFIG.meta.grafika);
  const obraz = grafika && OBRAZY[grafika];
  if (obraz) {
    const szer = r * 4; // ok. 160 jednostek pola (docs/GRAFIKI.md)
    const wys = (szer * obraz.height) / obraz.width;
    ctx.drawImage(obraz, m.x - szer / 2, m.y - wys, szer, wys);
    ctx.restore();
    return;
  }
  // Maszt i flaga
  const h = r * 2.2;
  ctx.strokeStyle = "#2a3a55";
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.moveTo(m.x, m.y);
  ctx.lineTo(m.x, m.y - h);
  ctx.stroke();
  ctx.fillStyle = CONFIG.meta.kolor;
  ctx.beginPath();
  ctx.moveTo(m.x, m.y - h);
  ctx.lineTo(m.x + r * 1.1, m.y - h + r * 0.35);
  ctx.lineTo(m.x, m.y - h + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.font = `bold ${r * 0.5}px sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#2a3a55";
  ctx.fillText(m.napis, m.x, m.y + r * 0.9);
  ctx.restore();
}

function rysujScene(ctx, stan) {
  // Świat rysujemy przesunięty o kamerę; pad i napisy na końcu, bez przesunięcia
  ctx.save();
  ctx.translate(-stan.kamera.x, -stan.kamera.y);
  rysujSwiat(ctx, stan);
  ctx.restore();
  rysujStrzalki(ctx, stan);
  rysujPad(ctx);
  rysujSamouczek(ctx, stan); // samouczek.js: podpowiedzi nad padem i przy przeciwniku
  rysujNapisy(ctx, stan);
}

// Rysujemy tylko to, co widać na ekranie (z zapasem na wysokie grafiki)
function widac(x, y) {
  return naEkranie(x, y, 150);
}

function rysujSwiat(ctx, stan) {
  // Tło jest na osobnej warstwie pod płótnem gry (warstwaTla.js); ściany nad tłem, pod postaciami
  rysujWarstweScian(ctx, stan);
  rysujCienieSniezek(ctx, stan);

  // Najpierw leżący (są na ziemi), potem stojący od góry do dołu,
  // żeby bliżsi (niżej) zasłaniali dalszych
  const wszyscy = wszystkiePostacie(stan);
  const lezacy = wszyscy.filter((z) => z.wyeliminowany);
  const stojacy = wszyscy.filter((z) => !z.wyeliminowany);
  for (const p of wszystkieDekoracje()) if (p.naZiemi && widac(p.x, p.y)) rysujSprite(ctx, p.sciezka, p.x, p.y);
  for (const z of lezacy) {
    rysujZawodnika(ctx, z, z === stan.gracz);
    zaslonScianami(ctx, stan, z); // leżący za ścianą: ściana go zasłania
  }
  for (const st of widoczneStanowiska(stan)) rysujStrefeStanowiska(ctx, stan, st);

  // Stojący zawodnicy i dekoracje razem, od góry do dołu według poziomu stóp/podstawy:
  // kto stoi niżej na ekranie (bliżej nas), zasłania tego, kto stoi wyżej
  const obiekty = [
    ...stojacy.map((z) => ({
      x: z.x,
      y: stopyY(z),
      rysuj: () => {
        rysujZawodnika(ctx, z, z === stan.gracz);
        zaslonScianami(ctx, stan, z); // za ścianą: ściana go zasłania
      },
    })),
    // Kolega-cień: ciemna, półprzezroczysta kopia właściciela
    ...stojacy.flatMap((z) => z.bonusy.filter((ab) => ab.typ === "kolegaCien" && ab.x !== undefined).map((ab) => ({
      x: ab.x,
      y: ab.y + PROMIEN_POSTACI * 0.85,
      rysuj: () => rysujKolegeCien(ctx, z, ab),
    }))),
    ...wszystkieDekoracje().filter((p) => !p.naZiemi).map((p) => ({ x: p.x, y: p.y, rysuj: () => rysujDekoracje(ctx, p) })),
    ...widoczneStanowiska(stan).map((st) => ({ x: st.x, y: st.y, rysuj: () => rysujStanowisko(ctx, st) })),
    ...stan.bonusy.map((b) => ({ x: b.x, y: b.y + PROMIEN_POSTACI * 0.85, rysuj: () => rysujBonusNaPlanszy(ctx, stan, b) })),
    ...stan.lupy.map((l) => ({ x: l.x, y: l.y + PROMIEN_POSTACI * 0.85, rysuj: () => rysujLup(ctx, stan, l) })),
    ...stan.wiezyczki.map((w) => ({ x: w.x, y: w.y + PROMIEN_POSTACI * 0.85, rysuj: () => rysujWiezyczke(ctx, w) })),
    ...[metaPlanszy(stan)].filter(Boolean).map((m) => ({ x: m.x, y: m.y, rysuj: () => rysujMete(ctx, stan, m) })),
  ]
    .filter((o) => widac(o.x, o.y))
    .sort((a, b) => a.y - b.y);
  for (const o of obiekty) o.rysuj();
  // Kropki z trafieniami na końcu, żeby żadna postać ich nie zasłoniła
  for (const z of stojacy) rysujZycia(ctx, z);
  // Przeciwnik niesie rzecz (cel "zbieranie"): mały zeszyt nad kropkami żyć
  for (const z of stojacy) if (z.niesiePrzedmiot) rysujPrzedmiot(ctx, z.x, z.y - PROMIEN_POSTACI * 3.6, j(CONFIG.przedmiot.promien) * 0.8, grafikaPrzedmiotu(stan));
  for (const z of stojacy) if (z.niesieRzecz) rysujRzecz(ctx, z.x, z.y - PROMIEN_POSTACI * 3.4, j(CONFIG.rzeczy.promien) * 0.7, z.id);

  rysujCelowanie(ctx, stan); // nad postaciami, żeby cel na przeciwniku był widoczny
  rysujSniezki(ctx, stan); // śnieżki są w powietrzu, więc nad postaciami
  rysujChmurki(ctx, stan);
  rysujZamiec(ctx, stan);
}

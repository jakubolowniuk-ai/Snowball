// Samouczek w pierwszym zadaniu (krok 4b): krótkie podpowiedzi na ekranie. Najpierw przy
// joysticku „Przesuń, żeby chodzić”, potem przy przeciwniku „Przytrzymaj tu i puść, żeby rzucić”,
// a gdy na planszy pojawi się moneta albo bonus: „Traf śnieżką, żeby zabrać” (do pierwszego zebrania).
// Przeciwnicy czekają, aż gracz się ruszy i rzuci (rdzen.js). Pokazuje się tylko za pierwszym razem
// (ZAPIS.kampania.samouczek); w Ustawieniach można go włączyć od nowa (decyzja Jakuba 6.12).

// Czy zadanie id zaczyna się z samouczkiem?
function czySamouczek(id) {
  if (!id || !ZADANIA[id] || !ZADANIA[id].samouczek) return false;
  const k = ZAPIS.kampania;
  // Zapis sprzed samouczka: kto już wykonał jakieś zadanie, ten gra umie
  if (k.samouczek === undefined) k.samouczek = k.wykonane.length > 0;
  return !k.samouczek;
}

function zacznijSamouczek(stan) {
  stan.samouczek = { ruch: false, rzut: false, zrobiony: false, zbior: false, startX: stan.gracz.x, startY: stan.gracz.y };
}

// Co klatkę (po padzie, we współrzędnych okna ekranu). Po przerobieniu zapamiętuje to w telefonie.
function rysujSamouczek(ctx, stan) {
  const s = stan.samouczek;
  if (!s) return;
  if (s.zrobiony) {
    if (!ZAPIS.kampania.samouczek) {
      ZAPIS.kampania.samouczek = true;
      zapiszZapis();
    }
    if (!s.zbior && !stan.koniec) podpowiedzZbierania(ctx, stan);
    return;
  }
  if (stan.koniec) return;
  const puls = pulsSamouczka();
  if (!s.ruch) {
    // Joystick: pulsujący pierścień, strzałki w stronę środka ekranu (w bok i w górę), napis nad padem
    const p = pozycjaPada(); // input.js
    const r = jSterowania(CONFIG.promienPadu);
    pierscienSamouczka(ctx, p.x, p.y, r * (1.25 + 0.15 * puls));
    const d = r * (1.7 + 0.2 * puls);
    const wBok = pad.lewy ? 1 : -1; // pad po lewej: strzałka w prawo
    strzalkaSamouczka(ctx, p.x + wBok * d, p.y, wBok, 0);
    strzalkaSamouczka(ctx, p.x, p.y - d, 0, -1);
    napisSamouczka(ctx, "Przesuń, żeby chodzić", p.x, p.y - r * 2.6);
    return;
  }
  // Rzut: przy najbliższym przeciwniku (we współrzędnych okna: świat minus kamera)
  const cel = najblizszyPrzeciwnik(stan);
  if (!cel) return;
  const x = cel.x - stan.kamera.x;
  const y = cel.y - stan.kamera.y;
  const r = j(CONFIG.rozmiarPostaci) * 0.6;
  pierscienSamouczka(ctx, x, y, r * (1.2 + 0.3 * puls));
  napisSamouczka(ctx, "Przytrzymaj tu i puść, żeby rzucić", x, y + r * 2.4); // pod przeciwnikiem
}

// 0..1, miga cztery razy na sekundę
function pulsSamouczka() {
  return 0.5 + 0.5 * Math.sin(performance.now() / 250);
}

// Moneta albo bonus na planszy: pierścień i napis przy najbliższym, aż gracz pierwszy raz coś zbierze
// (stan.samouczek.zbior zaznacza lupy.js i bonusy.js)
function podpowiedzZbierania(ctx, stan) {
  const cel = najblizszaRzecz(stan);
  if (!cel) return;
  const puls = pulsSamouczka();
  const x = cel.x - stan.kamera.x;
  const y = cel.y - stan.kamera.y;
  const r = j(CONFIG.rozmiarPostaci) * 0.45;
  pierscienSamouczka(ctx, x, y, r * (1.2 + 0.3 * puls));
  napisSamouczka(ctx, "Traf śnieżką, żeby zabrać", x, y - r * 2.6); // nad rzeczą
}

// Najbliższa graczowi moneta albo bonus (łup po przeciwniku albo bonus na planszy, bez Upicia)
function najblizszaRzecz(stan) {
  const g = stan.gracz;
  let najlepszy = null;
  let dNaj = Infinity;
  const sprawdz = (x, y) => {
    const d = odleglosc(x, y, g.x, g.y);
    if (d < dNaj) { dNaj = d; najlepszy = { x, y }; }
  };
  for (const l of stan.lupy || []) if (l.typ === "moneta" || l.typ === "bonus") sprawdz(l.x, l.y);
  for (const b of stan.bonusy || []) if (b.typ !== "upicie") sprawdz(b.x, b.y);
  return najlepszy;
}

function najblizszyPrzeciwnik(stan) {
  let najlepszy = null;
  for (const p of stan.przeciwnicy) {
    if (p.wyeliminowany) continue;
    if (!najlepszy || odleglosc(p.x, p.y, stan.gracz.x, stan.gracz.y) < odleglosc(najlepszy.x, najlepszy.y, stan.gracz.x, stan.gracz.y)) najlepszy = p;
  }
  return najlepszy;
}

function pierscienSamouczka(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = j(0.004);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.shadowColor = "rgba(30, 60, 110, 0.6)";
  ctx.shadowBlur = j(0.006);
  ctx.stroke();
  ctx.restore();
}

// Trójkąt wskazujący w kierunku (kx, ky): (1, 0) w prawo, (0, -1) w górę
function strzalkaSamouczka(ctx, x, y, kx, ky) {
  const a = j(0.012);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + kx * a, y + ky * a);
  ctx.lineTo(x - kx * a * 0.6 - ky * a, y - ky * a * 0.6 - kx * a);
  ctx.lineTo(x - kx * a * 0.6 + ky * a, y - ky * a * 0.6 + kx * a);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.shadowColor = "rgba(30, 60, 110, 0.6)";
  ctx.shadowBlur = j(0.006);
  ctx.fill();
  ctx.restore();
}

// Napis z ciemnym obrysem (czytelny na śniegu); nie wychodzi poza widoczny ekran
function napisSamouczka(ctx, tekst, x, y) {
  ctx.save();
  ctx.font = `700 ${j(0.024)}px "Helvetica Neue", Roboto, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const pol = ctx.measureText(tekst).width / 2 + j(0.01);
  x = Math.min(widoczny.x1 - pol, Math.max(widoczny.x0 + pol, x)); // ekran.js
  y = Math.min(widoczny.y1 - j(0.03), Math.max(widoczny.y0 + j(0.06), y)); // pod licznikiem monet
  ctx.lineJoin = "round";
  ctx.lineWidth = j(0.006);
  ctx.strokeStyle = "#2a3a55";
  ctx.strokeText(tekst, x, y);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(tekst, x, y);
  ctx.restore();
}

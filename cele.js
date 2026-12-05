// Cele zadań (krok 2): kiedy plansza jest wygrana. Cel jest w danych zadania (dane/zadania.js),
// plansza spoza kampanii (Mapy testowe) ma cel "eliminacja". Logika bez rysowania.

function celPlanszy(stan) {
  return (stan.zadanie && ZADANIA[stan.zadanie].cel) || { typ: "eliminacja" };
}

// Meta z mapy w jednostkach świata (albo null, gdy cel planszy jej nie używa albo mapa jej nie ma)
function metaPlanszy(stan) {
  const m = stan.mapa.meta;
  if (celPlanszy(stan).typ !== "meta" || !m) return null;
  return { x: j(m.x), y: j(m.y) };
}

// Czy cel planszy jest spełniony?
function celSpelniony(stan) {
  const cel = celPlanszy(stan);
  if (cel.typ === "eliminacja") return stan.przeciwnicy.every((p) => p.wyeliminowany) && !stan.kolejka.length;
  if (cel.typ === "meta") {
    // Dojdź do mety: wystarczy, że jeden z graczy (żywy) stanie na mecie; przeciwników można ominąć
    const m = metaPlanszy(stan);
    return !!m && stan.gracze.some((g) => !g.wyeliminowany && odleglosc(g.x, g.y, m.x, m.y) <= j(CONFIG.meta.promien));
  }
  return false;
}

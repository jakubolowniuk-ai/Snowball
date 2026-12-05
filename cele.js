// Cele zadań (krok 2): kiedy plansza jest wygrana. Cel jest w danych zadania (dane/zadania.js),
// plansza spoza kampanii (Mapy testowe) ma cel "eliminacja". Logika bez rysowania.

function celPlanszy(stan) {
  return (stan.zadanie && ZADANIA[stan.zadanie].cel) || { typ: "eliminacja" };
}

// Czy cel planszy jest spełniony?
function celSpelniony(stan) {
  const cel = celPlanszy(stan);
  if (cel.typ === "eliminacja") return stan.przeciwnicy.every((p) => p.wyeliminowany) && !stan.kolejka.length;
  return false;
}

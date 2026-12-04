// Losowość z ziarnem. Ziarno to liczba startowa: z tego samego ziarna zawsze wychodzi ten sam
// ciąg "losowych" liczb, więc ten sam przebieg gry da się powtórzyć (testy, a później serwer
// i multiplayer). Logika gry losuje tylko przez los(), nigdy przez Math.random().
// Stan generatora jest w stan.los (zapisuje się razem ze stanem gry).

// Losowe ziarno (początek nowej rozgrywki). Jedyne miejsce, gdzie gra używa Math.random().
function losoweZiarno() {
  return Math.floor(Math.random() * 4294967296);
}

// Nowe ziarno planszy; bez podanego losowe
function ustawZiarno(stan, ziarno) {
  if (ziarno === undefined) ziarno = losoweZiarno();
  stan.ziarno = ziarno >>> 0; // zapamiętane, np. do powtórzenia planszy w teście
  stan.los = stan.ziarno | 0;
}

// Losowa liczba od 0 (włącznie) do 1 (bez 1), jak Math.random(). Generator mulberry32
// (krótki znany wzór: miesza bity liczby, którą za każdym razem zwiększa o stałą).
function los() {
  let t = (stan.los = (stan.los + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Losowa liczba od a do b
function losuj(a, b) {
  return a + los() * (b - a);
}

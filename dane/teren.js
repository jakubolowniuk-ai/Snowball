// Materiały terenu (podłoże mapy). Mapa zapisuje w siatce tylko znak materiału każdego pola,
// a gra wypełnia ten obszar teksturą materiału (tekstura powtarza się bez szwów).
// Plik .js, a nie .json, bo przeglądarka nie wczyta JSON-a z dysku.
// Pola: znak (litera w mapie), nazwa (dla edytora), plik (tekstura), szer (ile jednostek pola
// zajmuje jedno powtórzenie tekstury), wlasciwosci (na później: ślizg, spowolnienie; gra ich nie używa).
// Znak "." w mapie = śnieg, czyli zwykłe tło (śnieg z paczki podłoży, podloza.js). Osobnego materiału
// "śnieg" już nie ma (decyzja Jakuba 29.11): starsze mapy ze znakiem "s" mają tam śnieg-tło.

// ksztalt (miękki brzeg, krok T2, docs/terrain-renderer.md): rozmycie = jak bardzo zaokrąglić
// kratki (jednostki pola), miekkosc = szerokość przejścia brzegu (0..1, więcej = łagodniej),
// falowanie = siła nieregularności brzegu, prog = gdzie leży brzeg (powyżej 0,5 = obszar węższy).
// Kolejność w MATERIALY = kolejność rysowania: ostatni jest na wierzchu (lód nad ubitym).
// Trawa, błoto, asfalt, kamień (kroki D2–D6, docs/ground-renderer.md): wygląd z paczki podłoży.
// podSpodem: materiały, pod które ten sięga (jego kratki liczą się też tam, rysuje się pod nimi).
// zimowa: podłoże zimowe z paczki (podloza.js, kroki D3–D5): kołnierz śnieżny, cień, obwódka; asfalt ze
// splatem 4 kafli i szronem, kamień z kamieni w 6 stanach, trawa i błoto ze splatem 4 kafli (błoto
// z kołnierzem błota na trawie). Zaśnieżenie trawy i błota: mapa.teren.snieg (krok D6). plik/kolor służą wtedy tylko do szybkiego
// podglądu w edytorze w trakcie malowania.
const MATERIALY = {
  trawa: {
    znak: "t", nazwa: "Trawa", plik: "assets/teren/podloza/trawa/trawa_1.webp", szer: 296, wlasciwosci: {}, zimowa: "trawa",
    podSpodem: ["bloto"], // trawa leży też pod błotem (bez śniegu w szczelinie)
    ksztalt: { rozmycie: 6, miekkosc: 0.3, falowanie: 0.35, prog: 0.5 },
  },
  bloto: {
    znak: "b", nazwa: "Błoto", plik: "assets/teren/podloza/bloto/bloto_1.webp", szer: 296, wlasciwosci: {}, zimowa: "bloto",
    ksztalt: { rozmycie: 6, miekkosc: 0.3, falowanie: 0.35, prog: 0.5 },
  },
  ubity: {
    znak: "u", nazwa: "Ubity śnieg", plik: "assets/teren/zima/ubity.jpg", szer: 600, wlasciwosci: {},
    ksztalt: { rozmycie: 7, miekkosc: 0.35, falowanie: 0.3, prog: 0.5 },
  },
  asfalt: {
    znak: "a", nazwa: "Asfalt", plik: "assets/teren/podloza/asfalt/asfalt_1.webp", szer: 296, wlasciwosci: {}, zimowa: "asfalt",
    ksztalt: { rozmycie: 4, miekkosc: 0.14, falowanie: 0.25, prog: 0.5 },
  },
  kamien: {
    znak: "k", nazwa: "Kamień", kolor: "rgb(104, 122, 152)", wlasciwosci: {}, zimowa: "kamien",
    ksztalt: { rozmycie: 4, miekkosc: 0.14, falowanie: 0.25, prog: 0.5 },
  },
  lod: {
    znak: "l", nazwa: "Lód", plik: "assets/teren/zima/lod.jpg", szer: 400, wlasciwosci: {},
    ksztalt: { rozmycie: 5, miekkosc: 0.16, falowanie: 0.35, prog: 0.55 },
    // Detale lodu (krok T4): cień wewnętrzny przy brzegu (szer = jak głęboko w jednostkach),
    // jasna linia tuż przy brzegu, cień pod taflą (przesunięty w dół) i połyski (krzyżyki:
    // jeden na kratkę "siatka" jednostek z prawdopodobieństwem "szansa"). Kolory [r, g, b], sila 0..1.
    detale: {
      cienWewnetrzny: { szer: 3.5, kolor: [70, 135, 190], sila: 0.38 },
      linia: { kolor: [110, 170, 215], sila: 0.55 },
      cienPod: { przesuniecie: 3, rozmycie: 5.5, kolor: [110, 140, 190], sila: 0.1 },
      polysk: { siatka: 45, szansa: 0.6, dlugosc: 5.5, sila: 0.55 },
    },
  },
};

// Wspólne dla miękkich brzegów: krok = co ile jednostek liczymy kształt (mniej = dokładniej, wolniej),
// szumDuzy/szumMaly = wielkość fal brzegu w jednostkach (szumMalyUdzial = ile drobnych fal dodać do dużych) (fale liczone od współrzędnych świata,
// więc malowanie w jednym miejscu nie zmienia brzegów gdzie indziej).
// wariantSkala = wielkość plam (jednostki), w których tekstura ma drugi wariant (ten sam obrazek
// obrócony i przesunięty), żeby na dużym obszarze nie było widać powtórzeń (krok T3).
// wariantKrok = co ile jednostek liczymy te plamy, wariantOstrosc = jak szybko plama przechodzi w tło.
const KSZTALT_TERENU = { krok: 1, szumDuzy: 30, szumMaly: 9, szumMalyUdzial: 0.2, wariantSkala: 260, wariantKrok: 4, wariantOstrosc: 3 };

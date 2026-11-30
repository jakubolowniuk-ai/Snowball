// Materiały terenu (podłoże mapy). Mapa zapisuje w siatce tylko znak materiału każdego pola,
// a gra wypełnia ten obszar teksturą materiału (tekstura powtarza się bez szwów).
// Plik .js, a nie .json, bo przeglądarka nie wczyta JSON-a z dysku.
// Pola: znak (litera w mapie), nazwa (dla edytora), plik (tekstura), szer (ile jednostek pola
// zajmuje jedno powtórzenie tekstury), wlasciwosci (na później: ślizg, spowolnienie; gra ich nie używa).
// Znak "." w mapie = śnieg, czyli zwykłe tło (assets/tlo/tlo_plansza.png). Osobnego materiału
// "śnieg" już nie ma (decyzja Jakuba 29.11): starsze mapy ze znakiem "s" mają tam śnieg-tło.

const MATERIALY = {
  ubity: { znak: "u", nazwa: "Ubity śnieg", plik: "assets/teren/zima/ubity.jpg", szer: 600, wlasciwosci: {} },
  lod: { znak: "l", nazwa: "Lód", plik: "assets/teren/zima/lod.jpg", szer: 400, wlasciwosci: {} },
};

// Spis wypieczonych map (krok W1, wypiekanie.js). Plik pisze narzędzie narzedzia/wypiecz.js: nie zmieniaj ręcznie.
// wersja: podbij, gdy zmieni się sposób rysowania terenu, ścian albo lasu (wszystkie wypieki stają się
// nieaktualne i gra buduje mapy sama, dopóki nie wypieczemy ich od nowa).
// mapy.<nazwa>: podpis (kod z zawartości mapy) i lista kawałków ścian, które mają obrazek ("kolumna,wiersz").
const WYPIECZONE = {
  wersja: 1,
  mapy: {
    p1_boisko: { podpis: "2d934150", sciany: ["0,0","0,1","1,0","1,1"] },
    p1_czapka: { podpis: "539a254c", sciany: ["0,0","0,1","1,0","1,1","2,0","2,1","3,0","3,1"] },
    p1_osiedle: { podpis: "8846ff56", sciany: ["0,0","0,1","1,0","1,1"] },
    p1_park: { podpis: "f68d38e0", sciany: ["0,0","0,1","0,2","1,0","1,1","1,2","2,0","2,1","2,2","3,0","3,1","3,2"] },
    p1_podworko: { podpis: "df69f7f6", sciany: ["0,0","0,1","1,0","1,1"] },
    p2_bitwa: { podpis: "49df5357", sciany: ["0,0","0,1","0,2","1,0","1,1","1,2","2,0","2,1","2,2"] },
    p2_garaze: { podpis: "76f46966", sciany: ["0,0","0,1","1,0","1,1"] },
    p2_koniec: { podpis: "016b1437", sciany: ["0,0","0,1","0,2","1,0","1,1","1,2","2,0","2,1","2,2","3,0","3,1","3,2"] },
    p2_polana: { podpis: "666e2227", sciany: ["0,0","0,1","1,0","1,1"] },
    p2_rynek: { podpis: "40b4a171", sciany: ["0,0","0,1","1,0","1,1"] },
    p3_arena: { podpis: "7ff56fda", sciany: ["0,0","0,1","1,0","1,1"] },
    p3_garaze: { podpis: "b92c3119", sciany: ["0,0","0,1","1,0","1,1","2,0","2,1","3,0","3,1"] },
    p3_jacek: { podpis: "f7fc1c79", sciany: ["0,0","0,1","1,0","1,1"] },
    p3_plac: { podpis: "1724a1cd", sciany: ["0,0","0,1","1,0","1,1"] },
    p3_stawy: { podpis: "59e51c79", sciany: ["0,0","0,1","0,2","1,0","1,1","1,2","2,0","2,1","2,2","3,0","3,1","3,2"] },
    przetrwanie_1: { podpis: "7765d8eb", sciany: ["0,0","0,1","0,2","1,0","1,1","1,2","2,0","2,1","2,2"] },
  },
};

// Wszystkie liczby wpływające na grę. Zmieniaj tutaj, żeby stroić rozgrywkę.
// Rozmiary, odległości i pozycje to ułamki SZEROKOŚCI pola gry (1 = cała szerokość).
// Przykład: 1/8 to jedna ósma szerokości pola. Czasy w sekundach.

const CONFIG = {
  // Pole gry: szerokość do wysokości (2 = pole dwa razy szersze niż wyższe)
  ASPECT: 2,

  // Do testów: od którego poziomu zaczyna się gra z menu (np. 15 = start od poziomu 15,
  // po wygranej idzie 16 itd.). Normalnie 1.
  poziomStartowy: 1,

  // Zawodnik
  rozmiarPostaci: 1 / 16, // średnica okręgu trafień (hitbox) zawodnika
  predkoscZawodnika: 0.3, // limit prędkości przeciwników i sojusznika: szerokości pola na sekundę
  predkoscGracza: 0.24, // limit prędkości gracza (Jakub 14.12: o 20% wolniej niż przeciwnicy)

  // Joystick (pad) do ruchu: w dolnym rogu widocznego ekranu, prawym albo lewym. W drugim rogu
  // mała ikona: jej dotknięcie przenosi pad na tę stronę (wybór zapamiętany w telefonie).
  // 1 cm na telefonie to ok. 0,08-0,11 szerokości pola (zależnie od telefonu).
  promienPadu: 0.05, // promień podstawy (bez jasnej obwódki, decyzja Jakuba 2.12; było 0.1)
  promienGalki: 0.025, // promień gałki
  marginesPadu: 0.03, // odstęp podstawy od bocznej i dolnej krawędzi ekranu
  promienIkonyPadu: 0.016, // ikona w drugim rogu, która przenosi tam pad (na wysokości środka pada)
  promienDotykuPadu: 0.04, // zapas: dotyk tyle poza podstawą też łapie pad (mały pad: większy zapas)
  strefaMartwaPadu: 0.12, // wychylenie mniejsze niż to (0-1) nie rusza zawodnika; większe = pełna prędkość
  przezroczystoscPadu: 0.35, // gdy nikt go nie dotyka
  przezroczystoscPaduAktywnego: 0.6, // gdy kciuk jest na padzie
  // Grafiki sterowania (11.12; null = rysowanie kodem jak dawniej). Pierścienie: promien = gdzie w obrazku
  // (ułamek połowy szerokości) leży linia pierścienia, żeby wypadła tam, gdzie dawny okrąg.
  grafikiSterowania: {
    podstawa: "assets/sterowanie/pad_podstawa.webp",
    galka: "assets/sterowanie/pad_galka.webp",
    ikona: "assets/sterowanie/pad_ikona.webp",
    celPierscien: { plik: "assets/sterowanie/cel_pierscien.webp", promien: 0.854 },
    celSila: { plik: "assets/sterowanie/cel_sila.webp", promien: 0.92 },
  },

  // Rzut
  MAX_CHARGE: 1.5, // ile sekund ładuje się pełna siła
  // false: śnieżka zawsze leci do dotkniętego punktu, siła zmienia tylko prędkość.
  // true: stare zachowanie, siła zmienia też zasięg (od zasiegMin do zasiegMax).
  zasiegZalezyOdSily: false,
  zasiegMin: 0.25, // zasięg śnieżki przy najsłabszym rzucie (tylko gdy zasiegZalezyOdSily)
  zasiegMax: 0.9, // zasięg przy pełnej sile
  predkoscSniezkiMin: 0.6, // szerokości pola na sekundę, najsłabszy rzut
  predkoscSniezkiMax: 1.6, // przy pełnej sile
  promienAnulowania: 0.05, // puszczenie palca bliżej zawodnika anuluje rzut
  // Rzucanie zza niskich osłon (krok L4): forty, płoty, zaspy, kamienie, kłody, krzaki (dekoracje
  // z "niska: true"), niska zaspa "z" i niski las. Kto stoi przy osłonie (stopy najwyżej "zasieg" od niej),
  // ten się za nią chowa. W zamachu i przez "czasWychylenia" s po rzucie wychyla się: jego śnieżka leci
  // nad osłoną, a śnieżki przeciwnika mogą go wtedy trafić. "glebokosc": jak daleko od stóp sięga osłona
  // z niskich kratek (gruby pas krzaków). Wysokie przeszkody (choinki, bałwany, murki, ściany) zawsze blokują.
  oslona: { zasieg: 0.03, czasWychylenia: 0.4, glebokosc: 0.12 },
  // Poślizg na lodzie (krok P3, wszyscy zawodnicy): na kratkach lodu ruch ma bezwładność.
  // rozpedzanie = ok. ile sekund do pełnej prędkości (i do skrętu), hamowanie = ok. ile sekund
  // sunie po puszczeniu. Poza lodem ruch bez zmian (pełna prędkość od razu, stop od razu).
  lod: { rozpedzanie: 0.5, hamowanie: 1 },
  // Omijanie ścian przez przeciwników i sojusznika (trasa A*): kratki = bok kratki trasy w kratkach
  // terenu, maxKratek = najwięcej sprawdzonych kratek (dłużej = brak trasy, idzie prosto),
  // coIle = co ile sekund trasa liczy się od nowa, zmianaCelu = o ile (ułamek szerokości pola) musi
  // przesunąć się cel, żeby liczyć trasę od razu (liczenie kosztuje, na telefonie do ok. 20 ms)
  omijanie: { kratki: 2, maxKratek: 4000, coIle: 2, zmianaCelu: 0.025 },
  // Zaspy do rozbicia (dekoracje z kruche: true): tyle trafień śnieżkami gracza (i sojusznika),
  // potem znikają. Przeciwnicy ich nie rozbijają. Po trafieniu zaspa drży (czasDrzenia s) i maleje.
  krucheZaspy: { zycia: 3, czasDrzenia: 0.25, zmniejszenie: 0.15 },
  // Łupy z pokonanych przeciwników (krok K4): szansaMonety = prawdopodobieństwo monety (wartość
  // losowa od połowy, w górę, do życia × wartoscMonety typu; Jakub 14.12), rozrzut = jak daleko od leżącego, promien = wielkość i okrąg trafienia,
  // czasZbierania = sekundy na zbieranie po wygranej (przycisk "Dalej" kończy wcześniej),
  // czasNapisu = jak długo widać "+N" po zebraniu
  // szansaBonusu = prawdopodobieństwo bonusu zamiast monety (do zapasu); maxZapasu = najwięcej sztuk
  // jednego rodzaju bonusu w zapasie gracza (krok K5); sloty = ile rodzajów bonusów gracz bierze
  // na planszę (krok 7a; zebrane na planszy dochodzą ponad ten limit)
  // zbieranieWejsciem: gracz zbiera łupy i bonusy, wchodząc na nie (oprócz Upicia; też trafieniem śnieżką)
  lupy: { zbieranieWejsciem: true, sloty: 3, szansaMonety: 0.6, szansaBonusu: 0.15, rozrzut: 0.02, promien: 0.014, czasZbierania: 5, czasNapisu: 1, maxZapasu: 3, grafika: "assets/lupy/moneta.webp" },
  // Ekwipunek (krok 7c, ekwipunek.js, przedmioty w dane/przedmioty.js): górny limit sumy każdej
  // statystyki z założonych przedmiotów. Ułamki (0.3 = 30%): predkosc (szybszy bieg), ogluszenie
  // (krótsze), przeladowanie (krótsze), czasBonusow (dłuższe), poslizg (mniejszy na lodzie),
  // dropMonet i dropBonusow (większa szansa na monetę i bonus po przeciwniku). Liczby: zycia (dodatkowe
  // życia gracza), kieszen (o ile sztuk kieszeń z rodzajem bonusu powiększa jego limit zapasu).
  // Miejsca na grafiki Jakuba (krok A): pole grafika to ścieżka do pliku, np. "assets/lupy/moneta.webp".
  // null = grafiki jeszcze nie ma, gra rysuje znak zastępczy (kółko, emoji). Dotyczy: lupy (moneta),
  // meta, rzeczy, przedmiot (plecak), kartka, sklep.skrzynie; do tego cel.grafika w dane/zadania.js
  // i grafika w dane/przedmioty.js.
  // Sklep (krok 7d, sklep.js; ceny robocze, decyzja Jakuba 8.12): ceny w monetach. Skrzynia daje
  // "losowania" nagród; każde losowanie: monety (od-do), bonus albo przedmiot, według szans (razem 1).
  // Przedmiot, który gracz już ma, i bonus przy pełnym zapasie: losujemy coś innego.
  // Który bonus: według udzial.skrzynia w bonusy.typy (też bonusy w nagrodach zadań).
  sklep: {
    cenaBonusu: 40, // ceny Jakuba 14.12 (po poziomie 1 gracz ma ok. 100 monet)
    // Cena przedmiotu ekwipunku według stopnia 1..6 (krok C4, robocze)
    cenyPrzedmiotow: [150, 250, 400, 600, 850, 1150],
    sprzedaz: 0.5, // sprzedaż przedmiotu w Ekwipunku: taka część ceny przedmiotu (decyzja Jakuba 13.12)
    skrzynie: {
      mala: { nazwa: "Mała skrzynia", ikona: "📦", cena: 120, losowania: 1, monety: [20, 60], szanse: { monety: 0.6, bonus: 0.35, przedmiot: 0.05 }, grafika: "assets/sklep/skrzynia_mala.webp" },
      duza: { nazwa: "Duża skrzynia", ikona: "🎁", cena: 300, losowania: 2, monety: [40, 120], szanse: { monety: 0.45, bonus: 0.4, przedmiot: 0.15 }, grafika: "assets/sklep/skrzynia_duza.webp" },
      wielka: { nazwa: "Wielka skrzynia", ikona: "💎", cena: 700, losowania: 3, monety: [80, 200], szanse: { monety: 0.3, bonus: 0.4, przedmiot: 0.3 }, grafika: "assets/sklep/skrzynia_wielka.webp" },
    },
  },
  // Skórki (krok 7e, dane/skorki.js): cena koloru kurtki w monetach, kolory odblokowane na start.
  // Pozostałe kolory można kupić dopiero po przejściu poziomu kampanii z pola "poziom" w dane/skorki.js.
  skorki: { cena: 250, darmowe: ["czerwony"] },
  ekwipunek: {
    limity: { predkosc: 0.3, ogluszenie: 0.5, przeladowanie: 0.4, czasBonusow: 1, poslizg: 0.8, dropMonet: 0.5, dropBonusow: 1, zycia: 2, kieszen: 3 },
  },
  promienCelu: 0.03, // pierścień celu pod palcem
  promienSniezki: 0.0065,
  wysokoscLuku: 0.15, // jak wysoko leci śnieżka (ułamek długości lotu), tylko wygląd
  maxWysokoscLuku: 0.035, // ale nie wyżej niż tyle (ułamek szerokości pola, ok. 35 jednostek)
  czasPrzeladowania: 0.5, // po rzucie: ten czas plus czas ładowania siły
  kolorPrzeladowania: "#b8c4d0", // szary pierścień pod stopami w trakcie przeładowania

  // Trafienia
  // Śnieżka nie trafia drużyny rzucającego (wyjątek: rzucił upity). true = stare zachowanie,
  // w którym trafia każdego na drodze oprócz rzucającego.
  trafianieSwoich: false,
  trafieniaDoEliminacji: 3, // wcześniejsze trafienia tylko ogłuszają
  czasOgluszenia: 1, // sekundy bez ruchu i bez rzutu
  wibracjaTrafienia: 60, // milisekundy wibracji telefonu przy trafieniu (Android)
  // Zbijanie śnieżek: gdy śnieżka typu z zbijaSniezki: true i śnieżka drużyny przeciwnej
  // znajdą się bliżej siebie niż tyle (ułamek szerokości pola), obie znikają z rozbryzgiem
  promienZderzeniaSniezek: 0.015,
  czasChmurki: 0.5, // jak długo widać obłoczek i rozbryzg po trafieniu
  // Stały krok logiki gry w sekundach (1/60 s): gra liczy ruch zawsze tymi samymi kawałkami
  // czasu, niezależnie od szybkości telefonu (ten sam przebieg na każdym telefonie, potrzebne do
  // serwera i multiplayera). Rysowanie dalej co klatkę ekranu.
  krokCzasu: 1 / 60,
  czasNapisuKonca: 2, // ile sekund widać "Wygrana!"/"Przegrana" przed ekranem wyniku
  // Gwiazdki za wygraną (tymczasowe kryterium, krok 1): najwięcej trafień gracza dla 3 i dla 2 gwiazdek, więcej = 1
  gwiazdki: { trzyMaxTrafien: 0, dwieMaxTrafien: 1 },
  // Meta (cel "dojdź do mety"): gracz wygrywa, gdy jego środek jest bliżej mety niż promien
  meta: { promien: 0.04, kolor: "#f2b900", strzalka: true, grafika: null },
  // Rzeczy do zebrania (cel "zbieranie"): podnosi się je trafieniem śnieżką, jak łupy.
  // grafika: jedna ścieżka albo lista; z listy kolejne rzeczy biorą kolejne obrazki (zeszyt, piórnik, rękawiczka...)
  rzeczy: { promien: 0.016, kolor: "#2a6fd6", grafika: ["assets/cele/zeszyt.webp", "assets/cele/piornik.webp", "assets/cele/rekawiczka.webp"] },
  // Przedmiot (cel "przedmiot": zdobądź i wróć na start): podnosi się go trafieniem śnieżką.
  // Modyfikator "spowolnienie": z przedmiotem gracz biega z mnoznikPredkosci; "gubienie": trafiony
  // gracz upuszcza przedmiot w odległości odrzut (w losowym kierunku)
  // Skrzynie stojące na mapie (krok 8a, mapa.skrzynie: { x, y, rodzaj, rzeczy }): promien = wielkość
  // i okrąg trafienia. Rozbija się trafieniem śnieżki gracza, zawsze (także przy powtórce, decyzja
  // Jakuba 8.12). Zawartość (losowana jak skrzynia tego rodzaju w sklepie, sklep.skrzynie) wypada na
  // planszę jako łupy do zebrania trafieniem, w odległości rozrzut[0]..rozrzut[1] (ułamki szerokości
  // pola) od skrzyni; do tego "rzeczy" z mapy, gdy cel zadania to zbieranie.
  skrzyniaNaMapie: { promien: 0.022, rozrzut: [0.03, 0.06] },
  przedmiot: { promien: 0.02, kolor: "#e8742a", mnoznikPredkosci: 0.75, odrzut: 0.08, grafika: "assets/cele/plecak.webp" },
  // Kartka od Jacka (łup z fabułą, krok 9d)
  kartka: { grafika: "assets/cele/kartka.webp" },
  // Strefy zasadzek (strefy.js): grupa wychodzi w kółku o tym promieniu wokół miejsca wejścia
  strefy: { rozrzutGrupy: 0.03 },
  statystykiCzasow: 10, // tryb testowy: ile ostatnich czasów przegranych pamiętać dla każdego zadania

  // Typy przeciwników: każdy typ ma stałe parametry, a poziom to skład (ile i jakich typów
  // oraz ile żyć). Życia nie są parametrem typu, tylko wpisu w składzie poziomu.
  // Gracz ich nie używa, ma wspólne ustawienia (trafieniaDoEliminacji, czasOgluszenia, ...).
  // Odległości i kroki to ułamki szerokości pola, czasy w sekundach, siła 0-1.
  typy: {
    // Zielony: najsłabszy (Rekrut). Rozmiar ×1,15 z karty typu pominięty (promień postaci
    // jest wspólny i używany w wielu miejscach kodu).
    zielony: {
      nazwa: "Zielony (Rekrut)",
      kolor: "zielony", // atlas assets/gracze/atlasy/<kolor>.webp
      wartoscMonety: 1, // moneta z tego przeciwnika warta losowo od 1 do (życia × wartoscMonety)
      czasOgluszenia: 1.5,
      mnoznikPredkosci: 0.7, // chodzi wolniej niż gracz
      // Ruch w Arenie: krótkie kroki w stronę gracza, kierunek z losowym odchyleniem
      krokMin: 0.05,
      krokMax: 0.09,
      odchylenieKroku: 25, // stopnie
      postojMin: 1.0, // postój po kroku
      postojMax: 1.5,
      // Rzuca z tej odległości albo bliżej (losowana przy każdej decyzji o rzucie)
      odlegloscRzutuMin: 0.3125,
      odlegloscRzutuMax: 0.375,
      czasAwaryjny: 5, // gdy przez tyle sekund nie podejdzie bliżej, rzuca z miejsca
      przerwaMin: 3, // przerwa między rzutami
      przerwaMax: 4.5,
      silaMin: 0.05, // siła rzutu = prędkość śnieżki (0-1)
      silaMax: 0.15,
      zamachMin: 0.6, // zamach (ostrzeżenie) trwa max(zamachMin, sila × MAX_CHARGE)
      celPrzedRzutem: [0.35, 0.6], // ile sekund przed rzutem wybiera cel (losowo od-do; czas na reakcję gracza)
      zbijaSniezki: false, // true: jego śnieżki zderzają się ze śnieżkami drużyny przeciwnej (obie znikają)
      // Celuje w miejsce gracza z tym błędem: 0,053 = ok. 70% trafień w stojącego (sprawdzone
      // symulacją; pudło "za" graczem i tak przez niego przelatuje, więc wzór z planu zaniżał)
      rozrzut: 0.053,
      szansaUniku: 0.15,
      czasReakcji: 0.5,
      mnoznikPrzeladowania: 1, // razy czasPrzeladowania
      szansaBonusu: 0.1,
      szansaStanowiska: 0,
    },
    // Limonkowy: Standard. Chodzi tak szybko jak gracz, celniejszy niż Zielony.
    limonkowy: {
      nazwa: "Limonkowy (Standard)",
      kolor: "limonkowy",
      wartoscMonety: 2,
      czasOgluszenia: 1.2,
      mnoznikPredkosci: 1.0,
      krokMin: 0.08,
      krokMax: 0.12,
      odchylenieKroku: 25,
      postojMin: 0.5,
      postojMax: 1.0,
      odlegloscRzutuMin: 0.375, // 6-7 ludzików
      odlegloscRzutuMax: 0.4375,
      czasAwaryjny: 5,
      przerwaMin: 3,
      przerwaMax: 4.5,
      silaMin: 0.1,
      silaMax: 0.3,
      zamachMin: 0.4,
      celPrzedRzutem: [0.15, 0.35],
      zbijaSniezki: false,
      rozrzut: 0.047, // ok. 80% trafień w stojącego
      szansaUniku: 0.3,
      czasReakcji: 0.6,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.2,
      szansaStanowiska: 0.1,
    },
    // Żółty: Biegacz. Szybki i nerwowy, ale bardzo niecelny (cena umiejętności).
    zolty: {
      nazwa: "Żółty (Biegacz)",
      kolor: "zolty",
      wartoscMonety: 3,
      czasOgluszenia: 1.0,
      mnoznikPredkosci: 1.4,
      krokMin: 0.1,
      krokMax: 0.16,
      odchylenieKroku: 45,
      postojMin: 0.3,
      postojMax: 0.7,
      odlegloscRzutuMin: 0.3,
      odlegloscRzutuMax: 0.4,
      czasAwaryjny: 5,
      przerwaMin: 2.5,
      przerwaMax: 3.5,
      silaMin: 0.1,
      silaMax: 0.3,
      zamachMin: 0.4,
      celPrzedRzutem: [0, 0.2],
      zbijaSniezki: false,
      rozrzut: 0.111, // ok. 30% trafień w stojącego (symulacja; start z planu 0,077 dawał ok. 45%)
      szansaUniku: 0.35,
      czasReakcji: 0.35,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.15,
      szansaStanowiska: 0.1,
    },
    // Pomarańczowy: Snajper. Celny i z daleka; cena: długi zamach (ostrzeżenie) i długa przerwa.
    pomaranczowy: {
      nazwa: "Pomarańczowy (Snajper)",
      kolor: "pomaranczowy",
      wartoscMonety: 4,
      czasOgluszenia: 1.2,
      mnoznikPredkosci: 0.8,
      krokMin: 0.06,
      krokMax: 0.1,
      odchylenieKroku: 25,
      postojMin: 1.0,
      postojMax: 2.0,
      odlegloscRzutuMin: 0.5,
      odlegloscRzutuMax: 0.6,
      czasAwaryjny: 5,
      przerwaMin: 5,
      przerwaMax: 6,
      silaMin: 0.35,
      silaMax: 0.55,
      zamachMin: 0.9,
      celPrzedRzutem: [0.7, 0.7],
      zbijaSniezki: false,
      rozrzut: 0.038, // ok. 99% trafień w stojącego (symulacja)
      szansaUniku: 0.1,
      czasReakcji: 0.7,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.1,
      szansaStanowiska: 0.1,
    },
    // Turkusowy: Szybkostrzelec. Rzuca często; cena: słabe i niecelne gałki.
    turkusowy: {
      nazwa: "Turkusowy (Szybkostrzelec)",
      kolor: "turkusowy",
      wartoscMonety: 5,
      czasOgluszenia: 1.2,
      mnoznikPredkosci: 0.9,
      krokMin: 0.06,
      krokMax: 0.1,
      odchylenieKroku: 25,
      postojMin: 0.5,
      postojMax: 1.0,
      odlegloscRzutuMin: 0.35,
      odlegloscRzutuMax: 0.45,
      czasAwaryjny: 5,
      przerwaMin: 1.5,
      przerwaMax: 2.5,
      silaMin: 0.1,
      silaMax: 0.2,
      zamachMin: 0.3,
      celPrzedRzutem: [0, 0.15],
      zbijaSniezki: false,
      rozrzut: 0.084, // ok. 40% trafień w stojącego (symulacja; start z planu 0,071 dawał ok. 49%)
      szansaUniku: 0.25,
      czasReakcji: 0.5,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.15,
      szansaStanowiska: 0.2,
    },
    // Błękitny: Unikacz. Często unika i ucieka przed graczem; cena: słabe, niecelne rzuty.
    blekitny: {
      nazwa: "Błękitny (Unikacz)",
      kolor: "blekitny",
      wartoscMonety: 6,
      czasOgluszenia: 1.0,
      mnoznikPredkosci: 1.0,
      krokMin: 0.08,
      krokMax: 0.12,
      odchylenieKroku: 25,
      postojMin: 0.3,
      postojMax: 0.8,
      odlegloscRzutuMin: 0.45,
      odlegloscRzutuMax: 0.55,
      czasAwaryjny: 5,
      ucieka: true, // Arena: gdy gracz bliżej niż progUcieczki × odlegloscRzutuMin, robi krok od niego
      progUcieczki: 0.8,
      przerwaMin: 3,
      przerwaMax: 4.5,
      silaMin: 0.1,
      silaMax: 0.3,
      zamachMin: 0.45,
      celPrzedRzutem: [0, 0.23],
      zbijaSniezki: false,
      rozrzut: 0.075, // ok. 45% trafień w stojącego (symulacja; start z planu 0,068 dawał ok. 50%)
      szansaUniku: 0.6,
      czasReakcji: 0.25,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.2,
      szansaStanowiska: 0.1,
    },
    // Szary: Wytrwały. Krótkie ogłuszenie; cena: wolny i rzadko rzuca.
    szary: {
      nazwa: "Szary (Wytrwały)",
      kolor: "szary",
      wartoscMonety: 7,
      czasOgluszenia: 0.4, // krótkie: po trafieniu prawie od razu wraca do gry
      mnoznikPredkosci: 0.5,
      krokMin: 0.04,
      krokMax: 0.07,
      odchylenieKroku: 25,
      postojMin: 1.5,
      postojMax: 2.5,
      odlegloscRzutuMin: 0.7, // praktycznie stoi tam, gdzie jest (w Arenie rzuca po zasadzie awaryjnej)
      odlegloscRzutuMax: 0.8,
      czasAwaryjny: 5,
      przerwaMin: 5,
      przerwaMax: 6.5,
      silaMin: 0.15,
      silaMax: 0.35,
      zamachMin: 0.5,
      celPrzedRzutem: [0, 0.26],
      zbijaSniezki: false,
      rozrzut: 0.058, // ok. 60% trafień w stojącego (symulacja)
      szansaUniku: 0.2,
      czasReakcji: 0.6,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.05,
      szansaStanowiska: 0.1,
    },
    // Fioletowy: Siłacz. Bardzo szybkie gałki; cena: długi zamach (ok. 1,3-1,5 s) i rzadkie rzuty.
    fioletowy: {
      nazwa: "Fioletowy (Siłacz)",
      kolor: "fioletowy",
      wartoscMonety: 8,
      czasOgluszenia: 1.2,
      mnoznikPredkosci: 0.6,
      krokMin: 0.05,
      krokMax: 0.08,
      odchylenieKroku: 25,
      postojMin: 1.0,
      postojMax: 2.0,
      odlegloscRzutuMin: 0.4,
      odlegloscRzutuMax: 0.5,
      czasAwaryjny: 5,
      przerwaMin: 5,
      przerwaMax: 6,
      silaMin: 0.85,
      silaMax: 1.0,
      zamachMin: 0.8, // zamach = max(zamachMin, siła × MAX_CHARGE), w praktyce ok. 1,3-1,5 s
      celPrzedRzutem: [0.51, 1.2],
      zbijaSniezki: false,
      rozrzut: 0.052, // ok. 70% trafień w stojącego (symulacja)
      szansaUniku: 0.1,
      czasReakcji: 0.7,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.1,
      szansaStanowiska: 0.3,
    },
    // Brązowy: po rzucie z dużą szansą idzie do stosu albo armatki i tam rzuca szybko.
    brazowy: {
      nazwa: "Brązowy (od stanowisk)",
      kolor: "brazowy",
      wartoscMonety: 9,
      czasOgluszenia: 1.2,
      mnoznikPredkosci: 0.9,
      krokMin: 0.06,
      krokMax: 0.1,
      odchylenieKroku: 25,
      postojMin: 0.5,
      postojMax: 1.0,
      odlegloscRzutuMin: 0.375,
      odlegloscRzutuMax: 0.45,
      czasAwaryjny: 5,
      przerwaMin: 3,
      przerwaMax: 4.5,
      silaMin: 0.2,
      silaMax: 0.4,
      zamachMin: 0.4,
      celPrzedRzutem: [0, 0.3],
      zbijaSniezki: false,
      rozrzut: 0.049, // ok. 75% trafień w stojącego (symulacja)
      szansaUniku: 0.25,
      czasReakcji: 0.5,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.2,
      szansaStanowiska: 0.9,
    },
    // Magenta: poluje na bonusy (często celuje w bonus zamiast w gracza).
    magenta: {
      nazwa: "Magenta (od bonusów)",
      kolor: "magenta",
      wartoscMonety: 10,
      czasOgluszenia: 1.0,
      mnoznikPredkosci: 1.1,
      krokMin: 0.08,
      krokMax: 0.12,
      odchylenieKroku: 35,
      postojMin: 0.4,
      postojMax: 0.9,
      odlegloscRzutuMin: 0.375,
      odlegloscRzutuMax: 0.45,
      czasAwaryjny: 5,
      przerwaMin: 3,
      przerwaMax: 4.5,
      silaMin: 0.2,
      silaMax: 0.4,
      zamachMin: 0.4,
      celPrzedRzutem: [0, 0.3],
      zbijaSniezki: false,
      rozrzut: 0.052, // ok. 70% trafień w stojącego (symulacja)
      szansaUniku: 0.3,
      czasReakcji: 0.5,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0.8,
      szansaStanowiska: 0.1,
    },
    // Boss Huligan Bartek (krok 5, brief 4.12): bez faz, pasek życia (życia w składzie zadania),
    // wachlarz śnieżek przy każdym rzucie i odbicie śnieżki z szansą (jak Bombka).
    // Grafika zastępcza: atlas "granatowy", rysowany większy ("skala": wygląd i obszar trafienia śnieżką;
    // zderzenia w ruchu jak u innych).
    bartek: {
      nazwa: "Huligan Bartek (boss)",
      boss: true, // pasek życia u góry ekranu zamiast kropek, cel zadania "boss"
      kolor: "granatowy",
      skala: 1.3,
      wartoscMonety: 3,
      czasOgluszenia: 0.6,
      mnoznikPredkosci: 0.9,
      krokMin: 0.06,
      krokMax: 0.1,
      odchylenieKroku: 30,
      postojMin: 0.6,
      postojMax: 1.0,
      odlegloscRzutuMin: 0.35,
      odlegloscRzutuMax: 0.45,
      czasAwaryjny: 4,
      przerwaMin: 2.2,
      przerwaMax: 3.2,
      silaMin: 0.25,
      silaMax: 0.45,
      zamachMin: 0.6,
      celPrzedRzutem: [0.3, 0.5],
      zbijaSniezki: false,
      rozrzut: 0.05,
      szansaUniku: 0.1,
      czasReakcji: 0.6,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0,
      szansaStanowiska: 0,
      katyWachlarza: [-12, 0, 12], // każdy rzut to wachlarz (stopnie, jak Gwiazdka)
      szansaOdbicia: 0.3, // trafienie: z tą szansą odbija śnieżkę w rzucającego (bez utraty życia)
    },
    // Boss Mikołaj (poziom 2, Jakub 9.12): wachlarz 3 śnieżek, które lecą prawie najwolniej (silaMin–silaMax
    // blisko 0: predkoscSniezkiMin), bez odbijania. Grafika zastępcza: atlas "bordowy" (czerwony ma gracz), większy.
    mikolaj: {
      nazwa: "Mikołaj (boss)",
      boss: true,
      kolor: "bordowy",
      skala: 1.4,
      wartoscMonety: 4,
      czasOgluszenia: 0.5,
      mnoznikPredkosci: 0.8,
      krokMin: 0.06,
      krokMax: 0.1,
      odchylenieKroku: 30,
      postojMin: 0.5,
      postojMax: 0.9,
      odlegloscRzutuMin: 0.3,
      odlegloscRzutuMax: 0.42,
      czasAwaryjny: 4,
      przerwaMin: 1.2,
      przerwaMax: 1.8,
      silaMin: 0.02,
      silaMax: 0.08,
      zamachMin: 0.5,
      celPrzedRzutem: [0.3, 0.5],
      zbijaSniezki: false,
      rozrzut: 0.04,
      szansaUniku: 0.05,
      czasReakcji: 0.7,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0,
      szansaStanowiska: 0,
      katyWachlarza: [-14, 0, 14],
      szansaOdbicia: 0,
    },
    // Boss Jacek (poziom 3, Jakub 9.12): pojedyncze, bardzo mocne śnieżki (silaMin–silaMax blisko 1:
    // predkoscSniezkiMax), mało życia (wpis składu, 7–8), bez odbijania. Zastępczo atlas "pomaranczowy".
    jacek: {
      nazwa: "Jacek (boss)",
      boss: true,
      kolor: "pomaranczowy",
      skala: 1.2,
      wartoscMonety: 4,
      czasOgluszenia: 0.5,
      mnoznikPredkosci: 1,
      krokMin: 0.06,
      krokMax: 0.12,
      odchylenieKroku: 35,
      postojMin: 0.4,
      postojMax: 0.8,
      odlegloscRzutuMin: 0.35,
      odlegloscRzutuMax: 0.5,
      czasAwaryjny: 4,
      przerwaMin: 1.4,
      przerwaMax: 2.0,
      silaMin: 0.9,
      silaMax: 1,
      zamachMin: 0.5,
      celPrzedRzutem: [0.3, 0.5],
      zbijaSniezki: false,
      rozrzut: 0.03,
      szansaUniku: 0.15,
      czasReakcji: 0.5,
      mnoznikPrzeladowania: 1,
      szansaBonusu: 0,
      szansaStanowiska: 0,
      szansaOdbicia: 0,
      // Powielenie (rdzen.js, powielPoTrafieniu): gdy stracił co najmniej "prog" życia (0.5 = połowę),
      // następne trafienie z szansą "szansa" (1 = zawsze) robi obok kopię z tą samą liczbą żyć; raz.
      // Zwykłe typy mogą dostać to samo pole (np. { szansa: 0.1, prog: 0 }); bez pola nie powielają się.
      powielenie: { szansa: 1, prog: 0.5 },
    },
  },
  // Skład poziomu: lista { typ, ile, zycia } (zycia = ile trafień eliminuje; 1 = od razu,
  // bez ogłuszenia). Ten sam typ może mieć kilka wpisów z różnymi życiami.
  // Poziom bez wpisu bierze skład najbliższego niższego.
  skladPoziomow: {
    1: [{ typ: "zielony", ile: 2, zycia: 1 }],
    2: [{ typ: "zielony", ile: 4, zycia: 1 }],
    3: [{ typ: "zielony", ile: 2, zycia: 1 }, { typ: "limonkowy", ile: 1, zycia: 1 }],
    4: [{ typ: "zielony", ile: 3, zycia: 1 }, { typ: "limonkowy", ile: 2, zycia: 1 }],
    5: [{ typ: "zielony", ile: 3, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 1 }],
    6: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }],
    7: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 1, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }],
    8: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 1, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }],
    9: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 2, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }],
    10: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 2, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }],
    11: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 3, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }],
    12: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 3, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }],
    13: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 4, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }],
    14: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 4, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }],
    15: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 5, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }],
    16: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 5, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }, { typ: "fioletowy", ile: 1, zycia: 2 }],
    17: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 6, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }, { typ: "fioletowy", ile: 1, zycia: 2 }],
    18: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 6, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }, { typ: "fioletowy", ile: 1, zycia: 2 }, { typ: "brazowy", ile: 1, zycia: 2 }],
    19: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 7, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }, { typ: "fioletowy", ile: 1, zycia: 2 }, { typ: "brazowy", ile: 1, zycia: 2 }],
    20: [{ typ: "zielony", ile: 3, zycia: 3 }, { typ: "zielony", ile: 7, zycia: 2 }, { typ: "limonkowy", ile: 2, zycia: 2 }, { typ: "zolty", ile: 1, zycia: 2 }, { typ: "pomaranczowy", ile: 1, zycia: 2 }, { typ: "turkusowy", ile: 1, zycia: 2 }, { typ: "blekitny", ile: 1, zycia: 2 }, { typ: "szary", ile: 1, zycia: 2 }, { typ: "fioletowy", ile: 1, zycia: 2 }, { typ: "brazowy", ile: 1, zycia: 2 }, { typ: "magenta", ile: 1, zycia: 2 }],
    // poziom 21 i dalej: skład ostatniego wpisu
  },
  // Ilu przeciwników naraz na planszy (null = wszyscy od razu). Reszta czeka w kolejce
  // i wchodzi opoznienieWejscia s po tym, jak zwolni się miejsce (ktoś odpadnie).
  maxNaraz: 8,
  opoznienieWejscia: 2,
  // Pierwszy rzut każdego przeciwnika: po napisie "Level N" + losowo 0-tyle s (żeby nie rzucali
  // wszyscy w tej samej chwili); rzuca, gdy gracz jest w jego zasięgu
  opoznienieStartuMax: 0.4,
  // Ustawienie na starcie w Arenie: rzędy równoległe do przekątnej (pierwszy: linia startu z mapy),
  // kolejne bliżej lewego górnego rogu co odstepRzedow, najwyżej maxWRzedzie w rzędzie,
  // postacie nie bliżej siebie niż minOdstep × rozmiarPostaci
  odstepRzedow: 0.14, // z przesunięciem rzędów daje odstęp co najmniej minOdstep × rozmiarPostaci
  maxWRzedzie: 6,
  minOdstep: 1.2,
  // Miękkie odpychanie przeciwników od siebie (żeby nie stali jeden na drugim):
  // postacie bliżej niż rozmiarPostaci rozsuwają się, im większe, tym szybciej (na sekundę)
  odpychaniePrzeciwnikow: 4,

  // Zachowanie przeciwników wspólne dla wszystkich typów
  wedrowka: 0.12, // Wielka arena: jak daleko odchodzi przy losowym chodzeniu
  odskok: 0.08, // jak daleko odskakuje w bok przy uniku

  // Płynność: najwyższa gęstość ekranu (pikseli płótna na piksel CSS). Telefony mają 2-3,
  // przy 2 różnicę w ostrości trudno zobaczyć, a pikseli do malowania jest dużo mniej.
  maxGestoscEkranu: 2,
  // Jakość grafiki w Ustawieniach: gęstość ekranu dla każdego poziomu jakości ("wysoka" = maxGestoscEkranu).
  // Niższa = mniej pikseli do malowania (płynniej na słabym telefonie), ale mniej ostro.
  gestoscJakosci: { niska: 1, srednia: 1.5 },
  // Zainstalowana aplikacja (PWA) na pełnym ekranie: pole gry zajmuje tylko tyle dostępnego miejsca
  // (0.85 = obraz oddalony o 15%, wokół więcej tła; w Wielkiej arenie widać więcej świata).
  // W zwykłej przeglądarce bez zmian (decyzja Jakuba 2.12).
  skalaWidokuPWA: 0.85,
  // Największe płótno warstwy tła (w pikselach; iPhone ma limit ok. 16,7 mln na płótno)
  maxPikseliTla: 12000000,
  // Warstwa tła obejmuje ekran plus taki zapas z każdej strony (ułamek szerokości i wysokości
  // ekranu). Gdy kamera dojedzie do brzegu warstwy, rysujemy ją od nowa (warstwaTla.js).
  zapasTla: 0.25,
  // Kawałek terenu (ułamek pola gry w każdą stronę, kawalki.js). Mniejszy kawałek = krótsza
  // przerwa przy budowaniu w trakcie gry i mniej pamięci, ale więcej kawałków do skopiowania.
  kawalekMapy: 0.25,
  // Ile ms w jednej klatce wolno budować kawałki terenu i ścian (kawalki.js): w trakcie gry mało,
  // żeby się nie zacinała, przy ładowaniu mapy (napis "Ładowanie...") dużo, żeby było krótko.
  // Jeden krok budowy jest niepodzielny, więc klatka może trwać trochę dłużej.
  // zapowiedz: na mapie wypieczonej (wypiekanie.js) tyle obrazków najbliższych kawałków wczytujemy naraz.
  budowaKawalkow: { wGrze: 6, przyLadowaniu: 45, zapowiedz: 12 },

  // Siatka terenu map: stały rozmiar kratki (jednostki pola; 12,5 = 1/4 dawnej kratki 50).
  // Starsze mapy z inną kratką gra i edytor przeliczają przy wczytaniu (mapy.js, przygotujMape).
  rozmiarKratkiTerenu: 12.5,

  // Teren mapy rysowany raz do bufora: ile pikseli bufora na jednostkę pola
  // (2 = jak grafiki; mniej = mniej pamięci telefonu, ale bardziej rozmyty teren)
  rozdzielczoscTerenu: 2,

  // Niebieskawe przyciemnienie przy brzegach pola: jak głęboko wchodzi
  glebokoscBrzegu: 0.05,
  silaPrzyciemnienia: 0.6, // 0 = brak przyciemnienia, 1 = pełny kolor brzegu

  // Napis "Level N" na początku poziomu
  czasNapisuLevel: 1.5,
  // Samouczek w pierwszym zadaniu (samouczek.js): gracz ma przejść tyle (ułamek szerokości pola),
  // żeby podpowiedź o joysticku zniknęła
  samouczek: { odlegloscRuchu: 0.05 },
  rozmiarNapisuLevel: 0.07,

  // Bonusy: ozdoby choinkowe przy przekątnej; trafienie śnieżką daje bonus rzucającemu
  bonusy: {
    pierwszyPoSekundach: 8, // pierwszy bonus po tylu sekundach poziomu (bez napisu "Level")
    odstepMin: 12, // kolejne co losowo od odstepMin do odstepMax sekund
    odstepMax: 18,
    czasZycia: 10, // ile sekund bonus leży na planszy
    miganieOstatnie: 2, // ostatnie sekundy życia bonus miga
    maxNaraz: [1, 1, 2, 2, 3], // ile naraz na poziomie 1, 2, 3, ... (dalej jak ostatni)
    promienTrafienia: 0.02, // okrąg trafienia bonusu (i jego wielkość na ekranie)
    pasPrzekatnej: 0.08, // szerokość pasa wokół przekątnej, w którym się pojawia
    marginesKrawedzi: 0.05, // odstęp od krawędzi pola
    odstepOdPostaci: 0.08, // nie bliżej żadnej postaci niż tyle
    zapasPrzeszkody: 0.02, // nie bliżej podstawy przeszkody niż tyle
    przeciwnicyZbierajaBonusy: true, // false: śnieżki przeciwników przelatują przez bonusy
    czasSerduszka: 1, // ile sekund widać serduszko po zjedzeniu Pierniczka
    // Upicie: promień wybuchu (ułamek szerokości pola), czas, największy skręt ruchu (stopnie)
    // i co ile sekund (od-do) losuje się nowy skręt
    upicie: { promien: 0.12, czasTrwania: 10, maxSkret: 80, zmianaCo: [0.3, 0.6] },
    rozmiarIkony: 0.034, // ikona bonusu leżącego na planszy (zawodnik ma ok. 0.072 wysokości)
    rozmiarIkonyAktywnej: 0.022, // ikona aktywnego bonusu nad głową postaci
    // Efekty widoczne na postaciach i śnieżkach
    odcienSpowolnienia: "120, 200, 255", // niebieskawy odcień spowolnionej postaci (R, G, B)
    silaOdcieniaSpowolnienia: 0.35, // 0 = brak, 1 = cała postać w tym kolorze
    kolysanieUpicia: 8, // upity kołysze się na boki o tyle stopni
    szybkoscKolysaniaUpicia: 3, // jak szybko (większe = szybciej)
    poswiataSpowolnionejSniezki: "rgba(58, 207, 176, 0.45)", // poświata wolniejszych śnieżek
    wymusTyp: null, // do testów: id bonusu (np. "kakao"), wtedy każdy nowy bonus jest tego typu; null = losowo
    // udzial: jak często bonus się losuje (Jakub 14.12), osobno: leżący na planszy, z pokonanego
    // przeciwnika, ze skrzyni (i w nagrodzie zadania). Liczby względne: gra je przelicza, suma nie musi
    // być 100 (np. 10 przy sumie 50 to 20%). 0 = z tego źródła nigdy.
    typy: [
      // grafika: ikona bonusu (to jedyne miejsce przypisania bonus -> ikona) albo null = kula zastępcza
      // Bombka: tarcza przez czasTrwania s. odbija: true = odbija śnieżkę w rzucającego,
      // false = tylko pochłania trafienie. jednorazowa: true = znika po pierwszym trafieniu,
      // false = działa na wszystkie trafienia do końca czasu (decyzja Jakuba 1.12)
      { id: "bombka", nazwa: "Bombka", kolor: "#3a7de0", czasTrwania: 15, udzial: { plansza: 5, przeciwnik: 7, skrzynia: 15 }, grafika: "assets/bonusy/bombka.png", odbija: true, jednorazowa: false },
      // Gwiazdka: następne rzuty (najwyżej "rzuty", najdłużej czasTrwania s) to wachlarz śnieżek
      { id: "gwiazdka", nazwa: "Gwiazdka", kolor: "#f2c417", czasTrwania: 8, udzial: { plansza: 10, przeciwnik: 11, skrzynia: 8 }, grafika: "assets/bonusy/gwiazdka.png", rzuty: 3, katyWachlarza: [-10, 0, 10] },
      // Laska cukrowa: szybszy bieg
      { id: "laska", nazwa: "Laska cukrowa", kolor: "#e03a3a", czasTrwania: 6, udzial: { plansza: 10, przeciwnik: 11, skrzynia: 8 }, grafika: "assets/bonusy/laska_cukrowa.png", mnoznikPredkosci: 1.4 },
      // Pierniczek: od razu dodaje jedno życie, bez limitu (czasTrwania 0 = działa natychmiast)
      { id: "pierniczek", nazwa: "Pierniczek", kolor: "#b5733a", czasTrwania: 0, udzial: { plansza: 4, przeciwnik: 4, skrzynia: 8 }, grafika: "assets/bonusy/pierniczek.png" },
      // Kakao: krótsze przeładowanie (ze stosem/armatką liczy się najmniejszy mnożnik, nie iloczyn)
      { id: "kakao", nazwa: "Kakao", kolor: "#6b3f26", czasTrwania: 10, udzial: { plansza: 10, przeciwnik: 11, skrzynia: 8 }, grafika: "assets/bonusy/kakao.png", mnoznikPrzeladowania: 0.3 },
      // Pełna siła: najwyżej "rzuty" rzutów albo czasTrwania s każdy rzut z maksymalną prędkością
      { id: "pelnaSila", nazwa: "Pełna siła", kolor: "#ff8c1a", czasTrwania: 10, udzial: { plansza: 10, przeciwnik: 11, skrzynia: 8 }, grafika: "assets/bonusy/pelna_sila.png", rzuty: 10 },
      // Spowolnienie przeciwników: wszyscy żywi z drużyny przeciwnej wolniej chodzą i przeładowują
      { id: "spowolnieniePrzeciwnikow", nazwa: "Spowolnienie przeciwników", kolor: "#7fd6ff", czasTrwania: 8, udzial: { plansza: 7, przeciwnik: 7, skrzynia: 8 }, grafika: "assets/bonusy/spowolnienie_przeciwnikow.png", mnoznikPredkosci: 0.33, mnoznikPrzeladowania: 3 },
      // Spowolnienie śnieżek: śnieżki drużyny przeciwnej lecą wolniej (także te już w locie)
      { id: "spowolnienieSniezek", nazwa: "Spowolnienie śnieżek", kolor: "#3acfb0", czasTrwania: 8, udzial: { plansza: 7, przeciwnik: 7, skrzynia: 8 }, grafika: "assets/bonusy/spowolnienie_sniezek.png", mnoznikPredkosci: 0.33 },
      // Niewidzialność: postać półprzezroczysta (alfa), przeciwnicy rzucają na oślep w koło
      // o promieniu promienPoszukiwania wokół miejsca, gdzie gracz był w chwili zebrania
      { id: "niewidzialnosc", nazwa: "Niewidzialność", kolor: "#bfe9ff", czasTrwania: 6, udzial: { plansza: 4, przeciwnik: 4, skrzynia: 8 }, grafika: "assets/bonusy/niewidzialnosc.png", alfa: 0.35, promienPoszukiwania: 0.12 },
      // Miotacz (armatka ręczna): "rzuty" = gałki; przytrzymany palec strzela co odstepStrzalow
      // z siłą silaStrzalu, bez przeładowania; czasTrwania = bezpiecznik czasu (decyzja: 20 s).
      // Przeciwnik strzela seriami po seriaAI strzałów, potem zwykła przerwa.
      { id: "miotacz", nazwa: "Miotacz", kolor: "#ff9a2e", czasTrwania: 20, udzial: { plansza: 7, przeciwnik: 7, skrzynia: 8 }, grafika: "assets/bonusy/miotacz.png", rzuty: 20, odstepStrzalow: 0.3, silaStrzalu: 0.7, seriaAI: 5 },
      // Wieżyczka: po trafieniu staje w miejscu bonusu (drużyna trafiającego). zycia, amunicja (gałki),
      // strzał co odstepStrzalow s z siłą silaStrzalu i rozrzutem; z szansą szansaNajblizszego
      // w najbliższego z drużyny przeciwnej, inaczej w losowego; promien trafienia wieżyczki.
      { id: "wiezyczka", nazwa: "Wieżyczka", kolor: "#6e6e7a", czasTrwania: 0, udzial: { plansza: 4, przeciwnik: 4, skrzynia: 8 }, grafika: "assets/bonusy/wiezyczka.png", zycia: 3, amunicja: 30, odstepStrzalow: 3, silaStrzalu: 0.5, rozrzut: 0.05, szansaNajblizszego: 0.6, promienTrafienia: 0.025 },
      // Sojusznik: obok zbierającego pojawia się zawodnik jego drużyny sterowany przez komputer,
      // z parametrami losowego typu i zycia życiami, do końca poziomu (sojusznik gracza w kurtce
      // w kolorze gracza). Najwyżej jeden naraz na drużynę. odleglosc: jak daleko od zbierającego.
      { id: "sojusznik", nazwa: "Sojusznik", kolor: "#d93a3a", czasTrwania: 0, udzial: { plansza: 4, przeciwnik: 4, skrzynia: 8 }, grafika: "assets/bonusy/czapka.png", zycia: 3, odleglosc: 0.1 },
      // Kolega-cień (krok 7b, brief 4.12): przez czasTrwania s towarzysz stoi w odległości "odleglosc"
      // od zbierającego, w stronę najbliższego przeciwnika, i zbija śnieżki drużyny przeciwnej
      // (w promieniu promienZbijania); śnieżki swojej drużyny lecą przez niego, nie da się go trafić.
      // Ikona zastępcza (kula w kolorze), docelowo grafika Jakuba.
      { id: "kolegaCien", nazwa: "Kolega-cień", kolor: "#4a4a5a", czasTrwania: 20, udzial: { plansza: 7, przeciwnik: 7, skrzynia: 8 }, grafika: "assets/bonusy/kolega_cien.png", odleglosc: 0.07, promienZbijania: 0.035 },
      // Upicie: bonus wybucha, wszyscy żywi w kręgu idą krzywo (czas i reszta w sekcji upicie wyżej)
      { id: "upicie", nazwa: "Upicie", kolor: "#a64ad6", udzial: { plansza: 6, przeciwnik: 0, skrzynia: 0 }, grafika: "assets/bonusy/upicie.png" },
    ],
  },

  // Stanowiska: stos gałek i armatka, osobno dla każdej drużyny. Nie blokują ruchu ani śnieżek.
  stanowiska: {
    // Stos: postać w promieniu ma przeładowanie razy mnoznikPrzeladowania; każdy taki rzut = 1 gałka
    stos: { amunicjaMin: 7, amunicjaMax: 9, promien: 0.06, mnoznikPrzeladowania: 0.3, grafika: "assets/stanowiska/stos_sniegu.webp" },
    // Armatka: postać w miejscu stania (za armatką) rzuca bez przeładowania, ale nie częściej
    // niż co minOdstepStrzalow sekund; każdy rzut = 1 gałka; pusta zostaje jako dekoracja
    armatka: {
      amunicja: 20,
      mnoznikPrzeladowania: 0,
      minOdstepStrzalow: 0.2,
      miejsceStania: { x: 0.025, y: 0.025 }, // przesunięcie od armatki (dla zielonych lustrzanie)
      promienStania: 0.035,
      grafika: "assets/stanowiska/armatka.webp", // lufa w lewo-górę; u zielonych gra ją odbija
    },
  },

  // Przetrwanie (krok 6, brief 4.12; przetrwanie.js). Liczby nagrody i odczekania są robocze (do decyzji Jakuba).
  przetrwanie: {
    mapa: "przetrwanie_1", // mapa Przetrwania (krok C3, 14.12); zamieć jak w mapach bez przekątnej (tryby.wielkaArena.czasDoZwezania)
    naStart: 3, // tylu przeciwników na start
    // Tempo (Jakub 10.12): od sekundy "od" co "odstep" s wchodzi "ilu" nowych przeciwników
    // (do 30 s: 1 co 4 s, potem 1 co 3 s, od 90 s: 2 co 3 s). Czas liczony od startu planszy.
    tempo: [
      { od: 0, odstep: 4, ilu: 1 },
      { od: 30, odstep: 3, ilu: 1 },
      { od: 90, odstep: 3, ilu: 2 },
    ],
    // Zamieć zwęża świat do tylu pól areny (powierzchnia; 2 = boki √2 razy większe niż jedno pole).
    // W mapach testowych zamieć zwęża do jednego pola, jak dotąd.
    polaPoZamieci: 2,
    maxNaraz: 0, // limit żywych przeciwników naraz; 0 = bez limitu (sprawdź płynność z ?fps=1)
    maxLezacych: 12, // tylu wyeliminowanych leży na planszy, starsi znikają
    rozrzutWejscia: 0.15, // nowi wchodzą tylko z lewego górnego rogu świata, losowo w kwadracie o tym boku (Jakub 7.12)
    // Trudność (Jakub 14.12, krok C3). Przed zamiecią (tryby.wielkaArena.czasDoZwezania) kolory i życia
    // z poziomu kampanii (id z dane/zadania.js; poziom bez wpisu bierze ostatni wpis): kolory = udziały
    // (liczby względne, jak udzial bonusów), zycia = życia przeciwnika tego koloru.
    poziomy: {
      poziom_1: { kolory: { zielony: 60, limonkowy: 40 }, zycia: { zielony: 1, limonkowy: 1 } },
      poziom_2: { kolory: { zielony: 30, limonkowy: 40, zolty: 30 }, zycia: { zielony: 1, limonkowy: 1, zolty: 2 } },
      poziom_3: {
        kolory: { zielony: 10, limonkowy: 30, zolty: 30, pomaranczowy: 15, blekitny: 15 },
        zycia: { zielony: 1, limonkowy: 1, zolty: 2, pomaranczowy: 2, blekitny: 3 }, // jak w zadaniach poziomu 3
      },
    },
    // Od zamieci co "co" sekund obie szanse rosną o "krok" (pierwszy wzrost w chwili zamieci), najwyżej
    // do "maxSzansy". szansa lepszego koloru: kolor o jeden wyżej w "kolejnosc"; gdy wypadnie, drugie
    // losowanie z tą samą szansą daje jeszcze jeden wyżej. Nie wyżej niż "kolorowPonad" kolory ponad
    // najlepszy kolor poziomu. Szansa +1 życia osobno; najwyżej maxZyc żyć.
    wzrost: { co: 30, krok: 0.1, maxSzansy: 0.6, kolorowPonad: 2, maxZyc: 3 },
    kolejnosc: ["zielony", "limonkowy", "zolty", "pomaranczowy", "turkusowy", "blekitny", "szary", "fioletowy", "brazowy", "magenta"],
    // Nagroda: minuty × monetyNaMinute × (1 + wzrostNagrody × minuty), np. 1 min = 5, 3 min = 21, 5 min = 45
    monetyNaMinute: 4,
    wzrostNagrody: 0.25,
    // Po rozegraniu czekamy tyle minut; przejście na kolejny poziom kampanii zeruje czekanie
    // (w trybie testowym bez czekania)
    odczekanieMinut: 30,
  },
  // Szybka misja (krok 6): losowe wykonane zadanie bieżącego poziomu; nagroda raz dziennie:
  // monety z nagród zadania razy mnoznikNagrody (robocze, do decyzji Jakuba)
  szybkaMisja: { mnoznikNagrody: 0.5 },

  // Mapa planszy spoza kampanii, gdy nie wybrano innej (Mapy testowe albo ?mapa= w adresie); tło pod menu
  mapaDomyslna: "arena_1",
  // Ustawienia map. Układ planszy (rozmiar świata, przekątna, dekoracje, stanowiska, starty) jest
  // w plikach map (mapy/*.js). "wielkaArena": mapy bez przekątnej (dawna Wielka arena): kamera, AI, zamieć.
  tryby: {
    wielkaArena: {
      wygladzanieKamery: 4, // jak szybko kamera dogania gracza (większe = szybciej)
      mnoznikPrzeciwnikow: 1, // liczba przeciwników = suma ze składu poziomu razy to
      odlegloscAI: 0.5, // zapasowa odległość od gracza dla postaci bez typu (typy mają odlegloscRzutuMin/Max)
      maxOdlegloscRzutuAI: 0.9, // dalej nie rzuca (musi być co najmniej największa odlegloscRzutuMax typów)
      // Przeciwnik z typem: dalej niż zaDaleko × odległość typu (albo poza ekranem) idzie bez postojów,
      // odcinkami najwyżej przejscieDaleko; bliżej niż zaBlisko × odległość typu cofa się
      zaDaleko: 1.25,
      // true: po czasAwaryjny s bez podejścia bliżej rzuca z miejsca (jak w Arenie); false: tylko z odległości typu
      zasadaAwaryjna: false,
      zaBlisko: 0.6,
      przejscieDaleko: 0.25,
      marginesWidoku: 0.05, // przeciwnik rzuca tylko na ekranie gracza (z tym zapasem)
      zasiegSniezki: 1, // śnieżka leci najwyżej tyle (szerokość widoku = 1), nie przez cały świat
      bonusyMaxNaraz: [2, 3, 4], // ile bonusów naraz na poziomie 1, 2, 3 i dalej
      // Odstęp między bonusami w Wielkiej arenie (krótszy niż w Arenie; przy 12-18 s
      // i czasie życia 10 s na planszy nigdy nie byłoby więcej niż jeden bonus)
      bonusyOdstepMin: 4,
      bonusyOdstepMax: 7,
      // Strzałki przy krawędzi ekranu do przeciwników poza widokiem
      strzalkaRozmiar: 0.018,
      strzalkaMargines: 0.03, // odstęp strzałki od krawędzi ekranu
      // Zamieć: po czasDoZwezania s granice zwężają się przez czasZwezania s do jednego pola
      czasDoZwezania: 90,
      czasZwezania: 30,
      ostrzezenieZamieci: 10, // tyle sekund wcześniej napis "Zamieć się zbliża!"
      predkoscWiatru: 0.15, // jak szybko wiatr spycha postać spoza granicy (szerokości pola/s)
      szerokoscZamieci: 0.06, // szerokość mgły wchodzącej do środka przy granicy
      gestoscZamieci: 0.75, // jak gęsta jest mgła poza granicą (0-1)
      kolorZamieci: "196, 212, 230", // kolor mgły (r, g, b): szaroniebieski, żeby było ją widać na śniegu
      wysokoscPodskoku: 0.012, // podskok postaci niesionej wiatrem (tylko wygląd)
    },
  },

  // Grafiki postaci i mnożnik ich wielkości (1 = rozmiar z sprites.json).
  // Mnożnik zmienia tylko wygląd; okrąg trafień ustawia rozmiarPostaci.
  // Animacje zawodnika (tylko wygląd)
  animacje: {
    drogaNaKlatkeChodu: 0.04, // co tyle drogi (ułamek szerokości pola) następna klatka chodu
    progRuchu: 0.02, // od tej prędkości (szerokości pola/s) postać "idzie"
    opoznienieStania: 0.1, // po tylu sekundach bez ruchu wraca do "stanie" (bez migania przy krótkich postojach)
    katBoku: 30, // ruch do tylu stopni od poziomu = widok z boku (przód odbity), dalej przód albo tył
    // Przeładowanie (animacja wypełnia czas przeładowania, który zostaje po animacji rzutu)
    progSchylania: 0.25, // gdy zostaje mniej sekund, zawodnik się nie schyla
    progPelnegoPrzeladowania: 0.9, // od tylu sekund pełne przeładowanie (z lepieniem), poniżej krótkie
    czasPrzenikania: 0.12, // płynne przejście z "wstawanie" do "stanie" (sekundy)
    // Trafienie z tyłu (brak klatek): drżenie i czerwony błysk
    drzenie: 0.004, // jak mocno drży w poziomie (ułamek szerokości pola)
    czasDrzenia: 0.5, // jak długo drży (sekundy)
    silaBlysku: 0.6, // jak mocny jest czerwony błysk (0-1)
    czasBlysku: 0.35, // jak długo znika błysk (sekundy)
    lepionaSniezkaPromien: 6, // z tyłu: śnieżka przy stopach (jednostki pola) przy końcu lepienia
    lepionaSniezkaOd: 0.3, // na początku ma tyle swojej końcowej wielkości
    lepionaSniezkaX: 0.3, // przesunięcie w bok od stóp (ułamek szerokości postaci), żeby było ją widać
  },

  // Kolory zawodników: nazwa atlasu w assets/gracze/atlasy/ (16 kolorów, lista w docs/GRAFIKI.md)
  kolorGracza: "czerwony",
  kolorPrzeciwnika: "zielony",
  skalaGrafik: 1,
  skalaSniezki: 1.6, // śnieżka rysowana większa niż jej okrąg trafień (lepiej widoczna)
  promienKropekZycia: 0.006, // kropki z trafieniami nad głową
  gruboscPierscienia: 0.004, // linia pierścienia pod stopami gracza

  // Kolory
  kolorCzerwony: "#d93a3a",
  kolorZielony: "#3a9a4a",
  kolorPierscienia: "#2a6fd6",
  kolorPadu: "#2a6fd6",
  kolorSniegu: "#ffffff",
  kolorBrzegu: "#b9d0e6", // przyciemnienie poza polem i przy jego brzegach
  kolorNapisu: "#8cc4ee",
  kolorCelu: "#2a6fd6",
  kolorZasiegu: "#e0902a", // łuk siły (niepełna siła) albo pierścień zasięgu, gdy nie doleci
  kolorZasieguDoleci: "#3a9a4a", // pełna siła albo zasięg sięga celu
};

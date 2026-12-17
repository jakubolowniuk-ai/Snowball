# Snowcraft: plan wdrożenia

Stan na 14.12.2026. Ten dokument mówi **co i w jakiej kolejności robimy**. Dlaczego, jest w `STRATEGIA.md`. Jak, jest w `INSTRUKCJA_WDRAZANIA.md`.

Statusy: ✅ zrobione · 🔨 teraz · ⏳ później · ❓ do decyzji.

## Etapy

| # | Etap | Status |
|---|---|---|
| 0 | Gra podstawowa: Arena, Wielka arena, bonusy, stanowiska, typy przeciwników, 20 poziomów | ✅ (strojenie po graniu trwa) |
| 1 | Umowa dla grafik i partia próbna | ✅ (27.11; brakuje tylko muru ze śnieżnych bloków w stylu gry) |
| 2 | Format map i ładowanie z pliku (kroki E0–E2) | ✅ |
| 3 | Edytor map (kroki E3–E7) | ✅ (29.11; do sprawdzenia na telefonie) |
| 3a | Renderer terenu: miękkie brzegi lodu i ubitego śniegu, pęknięcia, ślady (kroki T1–T6) | ✅ (T1 29.11, T2–T5 30.11, T6 1.12) |
| 3b | Ściany: pagórki ze śniegu z sopelkami i kryształami (kroki W1–W5) | ✅ (W1–W5 1.12) |
| 4 | Poziomy jako dane i wybór mapy w menu (krok E8 i dalej) | ✅ E8 (1.12); dalej według briefu z 4.12 (niżej) |
| 4a | Nowe mechaniki K1–K5 (osłony, zaspy do rozbicia, łupy, monety, zapas bonusów), sterowanie, AI wokół ścian, lód (P1–P3) | ✅ (2.12) |
| 5 | Hurtowa produkcja grafik i map | ⏳ |
| 6 | Kampania | ⏳ |
| 7 | PWA (gra i edytor jako jedna aplikacja) | ✅ (1.12; do sprawdzenia na telefonie) |
| 8 | Multiplayer | ⏳ |

## Plan według briefu z 4.12 (zaakceptowany 4.12)
Źródło: `docs/BRIEF_DLA_AGENTA.md` (przy sprzeczności wygrywa brief). Kolejność kroków 0–8 jest z briefu. Każdy krok ma osobny plan, zgodę i pull request (krok 0 w całości jednym scaleniem, decyzja Jakuba 4.12). Liczby i szczegóły ustalamy przy podkroku. Po scaleniu podkroku wpisujemy tu ✅ i datę.

### Krok 0: rdzeń pod serwer i multiplayer (gra wygląda i działa tak samo) ✅ 4.12
| Podkrok | Co | Jak sprawdzić |
|---|---|---|
| 0a | **Losowość z ziarnem**: nowy plik `losowosc.js` z jednym generatorem (np. mulberry32: krótki wzór, który z liczby startowej, czyli ziarna, daje zawsze ten sam ciąg liczb). `los()` zamiast `Math.random()` w logice (`ai.js`, `bonusy.js`, `game.js`, `lupy.js`, `stanowiska.js`, `tryby.js`, `wiezyczki.js`; ok. 29 miejsc). Ziarno losowane na początku planszy, zapisane w `stan`. Edytor zostaje przy `Math.random()` | gra jak dziś; test: to samo ziarno = ten sam przebieg pierwszych sekund bez dotyku |
| 0b | **Stały krok czasu** (`krokCzasu` w `config.js`, 1/60 s): pętla zbiera czas klatki i wykonuje tyle kroków logiki, ile się mieści (z górnym limitem kroków na klatkę). Rysowanie bez zmian | gra jak dziś; ta sama prędkość na ekranach 60 i 120 Hz |
| 0c | **Lista graczy**: `stan.gracze` (tablica) i `stan.gracz` jako skrót na lokalnego. Miejsca, które szukają celu „drużyny gracza”, przechodzą po liście (ok. 27 miejsc w 8 plikach) | gra jak dziś |
| 0d | **Podział `game.js`**: logika planszy do `rdzen.js` (stan, postacie, śnieżki, trafienia, `aktualizuj`), joystick do `input.js`, skala ekranu i pętla do `ekran.js`. `stan` bez obiektów przeglądarki: `JSON.stringify(stan)` działa | gra jak dziś; test zapisu stanu do JSON w konsoli |
| 0e | **Moduł zapisu `zapis.js`**: jeden obiekt zapisu z numerem wersji formatu (monety, zapas, strona joysticka), funkcje `wczytaj`/`zapisz`. Stare klucze przenoszone przy pierwszym uruchomieniu, monety i zapas zostają. Przedrostek kluczy w jednej stałej (nazwa gry jest robocza). Mapy robocze edytora też przez ten moduł, ale pod osobnym kluczem (są duże) | monety i zapas z telefonu zostają po aktualizacji |

**Wynik testu (4.12):** 38 przebiegów (3 mapy, poziomy 1, 6, 12, 20 i każdy bonus) identycznych z wersją sprzed zmian; zapis stanu do JSON i wczytanie w połowie gry daje ten sam dalszy przebieg; tempo gry 1,00 także przy spowolnionym procesorze. Uwaga: przy starcie z menu ziarno jest losowe, więc w grze przebieg i tak jest inny za każdym razem.

**Test kroku 0:** poziomy 1–20 na wszystkich mapach po kilka sekund bez błędów w konsoli. Porównanie liczb: przed 0a podmieniamy w teście `Math.random` na generator z ziarnem, zapisujemy przebieg (pozycje, rzuty, trafienia) i porównujemy z przebiegiem po każdym podkroku. Po 0b liczby mogą się nieznacznie różnić (inny krok czasu), ale zachowanie ma być to samo.

**Treści jako dane z identyfikatorami** (punkt 6 briefu): pliki `dane/zadania.js`, `dane/przedmioty.js`, `dane/skrzynie.js`, `dane/skorki.js` zakładamy w krokach, w których dostają treść (2, 4, 7), a nie puste w kroku 0.

### Krok 1: zapis postępów i szkielet menu
Część 1 (1a, 1b) i część 2 (1c, 1d) zrobione 5.12. Ustalenia Jakuba z 5.12: tryb testowy włącza adres `?test=1` i telefon go pamięta (`?test=0` wyłącza); zadanie „Wygrać z ekipą” ma skład dawnego poziomu 3 na Arenie 1; gwiazdki tymczasowo: 3★ wygrana bez trafienia, 2★ strata jednego życia, 1★ inna wygrana.

| Podkrok | Co |
|---|---|
| 1a ✅ | Menu główne: na środku bieżący poziom (lista zadań: wygaszone = niewykonane, podświetlone = wykonane; „Graj”). Po bokach: Ustawienia, Sklep, Ekwipunek, Szybka misja, Przetrwanie, Arena multiplayer (na razie nieaktywne, „wkrótce”, poza Ustawieniami). Flaga `?test=1`: Edytor, Mapy testowe, statystyki zadań. Na start jedno zadanie („Wygrać z ekipą” na obecnej mapie), żeby „Graj” działało |
| 1b ✅ | Ustawienia: wibracja, jakość grafiki (`maxGestoscEkranu`), kod zapisu (eksport i import tekstu) |
| 1c ✅ | Pauza (przycisk w rogu, automatycznie gdy aplikacja idzie w tło), powrót do tej samej planszy. Wyjście bez powrotu = przegrana. Zamknięcie aplikacji: zapis zapamiętuje „plansza w toku”, a przy następnym uruchomieniu liczy ją jako przegraną |
| 1d ✅ | Ekran wyniku po planszy: gwiazdki (na razie stałe kryterium), monety, bonusy, „Jeszcze raz”, „Menu”, w Mapach testowych „Następny poziom”. Statystyki zadań do menu testowego (przegrane, czas; w okienku Map testowych) |

### Krok 2: system celów (zadania jako dane)
Ustalenia Jakuba z 5.12: krok 2 w czterech częściach. 2a ✅ (5.12): zadanie jako pełny opis w danych, karta fabuły, nagrody, kryteria gwiazdek, powtórka raz dziennie. 2b ✅ (5.12): cel „dojdź do mety” (Wielka arena 1, meta w pliku mapy). 2c ✅ (5.12): cel „zbierz x rzeczy” (rzeczy w pliku mapy i u przeciwników). 2d ✅ (5.12): cel „zdobądź przedmiot i wróć” z modyfikatorami gubienia i spowolnienia (bez ponownego pojawienia się wrogów przy powrocie: to wymaga stref zasadzek z kroku 3). Przegrana powtórka też zużywa dzisiejszą próbę; nagrody z listy zadania tylko za pierwsze wykonanie; gwiazdki za liczbę trafień gracza (osobno dla zadania); dzień = data w telefonie.

`dane/zadania.js`: id, nazwa, mapa, cel, skład, grupy przeciwników, modyfikatory, nagrody (lista), kryteria gwiazdek, napisy fabuły. Cele: wyeliminuj wszystkich, dojdź do mety, zbierz x rzeczy, zdobądź przedmiot i wróć na start (boss w kroku 5). Modyfikatory: gubienie przedmiotu po trafieniu, spowolnienie z przedmiotem. Przedmioty i skrzynie podnosi się trafieniem (jak łupy w `lupy.js`). Zadania po kolei, powtórka raz dziennie na zadanie. Na obecnych mapach; pozycje mety i przedmiotów na razie wpisane w mapę ręcznie.

### Krok 3: mapa-ścieżka i format mapy 2
Plan z 5.12 w czterech częściach: 3a ✅ (5.12) format mapy 2 bez trybów; 3b ✅ (5.12) strefy zasadzek i grupy w grze; 3c ✅ (5.12) edytor: zakładka Cele (meta, przedmiot, rzeczy, strefy, miejsca wejścia grup; `edytorCele.js`), w zakładce Start przełącznik przekątnej i rozmiar świata co ćwierć pola, najwyżej 8 pól powierzchni; 3d ✅ (5.12) długie mapy: warstwa tła tylko wokół kamery (ekran + `zapasTla`, rysowana od nowa przy brzegu), teren w kawałkach ćwierć pola budowanych blisko kamery, po jednym materiale na klatkę (`kawalki.js`), dalekie wyrzucane z pamięci; ściany nadal budowane w całości przy starcie (kawałek ścian buduje się za długo, a dzielenie zmienia wygląd na szwach); poza światem mapy bez przekątnej jednolity kolor, arena z przekątną bez zmian. Pomiar (mapa 8 × 1 pola, procesor spowolniony 4×): start 6,5 s → 0,9 s, mediana klatki 69 → 50 ms, pamięć płócien ok. 40–90 MB zależnie od ścian zamiast ponad 170 MB. Odpowiedzi Jakuba z 5.12: gra pokazuje dokładnie to, co narysowano w edytorze (świat bez zapasu dookoła); ścieżka do 8 pól; na powrocie z przedmiotem działają osobne, kolejne strefy (po ich przekroczeniu wychodzą zawodnicy w innych składach); skrzynie w kroku 7.

- `wersja: 2`: znika podział Arena / Wielka arena. Mapa ma rozmiar w jednostkach, kamerę (stała albo za graczem, wynika z rozmiaru), opcjonalną przekątną, strefy zasadzek, miejsca wejścia grup, start, metę, przedmioty i skrzynie. Stare mapy przeliczane przy wczytaniu. Zamieć staje się modyfikatorem zadania, a nie trybu.
- Strefa zasadzki: wejście gracza wywołuje grupę przeciwników z jej miejsca wejścia.
- Pamięć terenu: bufory terenu tworzone tylko dla pól blisko kamery i zwalniane dla dalekich (dziś ok. 8 MB na pole gry, więc długa ścieżka zawsze w całości nie zmieści się w starszym telefonie).
- Przycinanie świata do narysowanego śniegu (✅ krok 8c).
- **Edytor (przeniesione z kroku 8, decyzja Jakuba 4.12):** stawianie stref zasadzek, miejsc grup, mety, przedmiotów i skrzyń. Bez tego Jakub nie zbuduje map pierwszego poziomu w kroku 4.

### Krok 4: pierwszy poziom kampanii (bez bossa)
4a ✅ (6.12) monety według `wartoscMonety` w typie; 4b ✅ (6.12) samouczek (przeciwnicy czekają, tylko za pierwszym razem, „Pokaż od nowa” w Ustawieniach); 4c: mapy Jakuba z edytora podpięte pod zadania (czeka na mapy).
Zadania: „Wygrać z ekipą”, „Dojść do szkoły”, „Zebrać x rzeczy”, „Zdobyć przedmiot” (mapy robi Jakub w edytorze). Samouczek w pierwszym zadaniu (joystick, rzut; krótkie podpowiedzi na ekranie), gwiazdki, nagrody (monety, bonusy, odblokowanie zadania; ekwipunek i skrzynie dochodzą w kroku 7), napisy fabuły przed zadaniem. Monety według nowej reguły (`wartoscMonety` w typie).

### Krok 5: boss Huligan Bartek ✅ (7.12, grafika zastępcza)
Zrobione: typ `bartek` w `config.js`, pasek życia, wachlarz, odbicie z szansą, cel `boss`, zadanie kampanii `huligan_bartek` na mapie zastępczej `arena_1` i zadanie `test_boss` w Testach. Czeka na Jakuba: grafika (atlas), mapa, liczba żyć.
Własny typ z paskiem życia, wachlarz śnieżek (mechanizm Gwiazdki) i odbicie z procentową szansą (mechanizm Bombki). Cel zadania „pokonaj bossa”. Potrzebna grafika (atlas jak u zawodników).

### Krok 6: Przetrwanie ✅ (7.12, liczby robocze)
Zrobione: `przetrwanie.js`, przyciski w menu, licznik czasu, nagroda, rekord, odczekanie, Szybka misja (raz dziennie, połowa monet z nagród zadania). Czeka na Jakuba: mapa Przetrwania, długość odczekania, wzór nagrody, typy przeciwników na poziomach, czy Szybka misja ma być raz dziennie.
Wielka mapa, przeciwnicy co 1–2 s, zamieć po 90 s, limit przeciwników naraz w `config.js` (domyślnie wyłączony) z pomiarem `?fps=1`, nagroda rosnąca z czasem, odczekanie po rozegraniu (zerowane po przejściu na kolejny poziom kampanii), trudność z poziomu kampanii. Szybka misja: jedno z zadań bieżącego poziomu.

### Krok 7: ekwipunek, sklep, bonusy
| Podkrok | Co |
|---|---|
| 7a ✅ (7.12) | Sloty bonusów: przed planszą wybór 3 rodzajów; zwrot niewykorzystanych także po przegranej; bonus z planszy do slotu, przy pełnym działa od razu |
| 7b ✅ (7.12) | Kolega-cień (nowy bonus; ikona zastępcza, czeka na grafikę Jakuba) |
| 7c ✅ (8.12) | Ekwipunek: 8 miejsc, statystyki sumowane z limitem w `config.js`; kieszenie z kurtką powiększają limit zapasu rodzaju; spodnie: szansa na monetę i bonus. Do ustalenia: które zadanie da przedmiot, czy kurtka daje +1 życie (`zycia` działa, żaden przedmiot go nie ma), wartości przedmiotów |
| 7d ✅ (8.12) | Sklep za monety: skrzynie (mała, duża, wielka), bonusy, przedmioty; skrzynie z nagród zadań. Ceny i szanse robocze. Skórki w sklepie dojdą w 7e; skrzynie „wylosowane” (brief) czekają na decyzję, skąd się losują |
| 7e ✅ (8.12) | Skórki: dane element → kolor, kolor kurtki z 16 atlasów, odblokowanie za monety (cena robocza) albo z nagrody zadania |

### Krok 8: edytor w nowej formie
Opcjonalna przekątna (✅ w 3c), rozmiar po narysowaniu, porządki w palecie; oddzielenie edytora od gry na komendę Jakuba.
| Podkrok | Co |
|---|---|
| 8a ✅ (8.12) | Skrzynie na mapie: w edytorze (zakładka Cele, rodzaj mała/duża/wielka, liczba rzeczy do zadania), w grze rozbijane trafieniem zawsze, także przy powtórce; zawartość wypada dookoła do zebrania; zebrane rzeczy trafiają do plecaka w ekwipunku |
| 8b ✅ (8.12) | Paleta jako drzewo rodzajów: dekoracje (Natura → Roślinność → Drzewa, Krzaki, Rośliny; Kamienie; Drewno; Śnieg i lód; Zabudowa; Bałwany; nowe kategorie same trafiają do „Inne”; `DRZEWO_DEKORACJI` w `edytorDekoracje.js`), teren (Podłoże, Ściany, Las → Wysoki, Niski; `DRZEWO_TERENU` w `edytorTeren.js`), „⬅” na poziom wyżej. Zakładki w siatce 2 × 2 przyklejone u góry, Ostatnie jako 4 małe ikony. Przy 4 pozycjach na najniższym poziomie paleta nadal trochę się przewija |
| 8c ✅ (8.12) | „✂️ Przytnij do śniegu” w zakładce Start: świat zmniejszony do prostokąta z tym, co narysowano (teren inny niż śnieg, ściany, las, dekoracje, stanowiska, start gracza, cele), brzegi co ćwierć pola, bez zapasu, co najmniej 1 pole; pusty śnieg z lewej i z góry usuwany, mapa przesuwana do rogu. Linia startu przeciwników zostaje jako ułamek świata, więc po przycięciu może się przesunąć |

### Krok 9: fabuła Jakuba (9.12)
Fabuła poziomów 1–3 od Jakuba (9.12):
- **Poziom 1: Za siostrę.** Huligan obrzucił Zosię śnieżkami. 1 Arena na podwórku. 2 Zbierz 5 rzeczy Zosi. 3 Odbierz czapkę i wróć; dowiadujemy się, że banda zabrała też rzeczy Marysi. 4 Droga przez park do kryjówki Bartka na boisku szkolnym. 5 Boss: Wielki Bartek.
- **Poziom 2: Pomyłka Mikołaja.** 1 Idziemy po rzeczy Marysi, mama dzwoni, wracamy. 2 W domu słyszymy o kradzieży worka i bitwie w parku, gdzie poszedł Kazik; idziemy tam, walcząc. 3 Trening: przetrwaj 45 s, potem Kazik idzie na obiad. 4 Arena z kolegami Bartka, odzyskujemy rzeczy Marysi w worku. 5 Boss: Mikołaj myli ten worek ze swoim. Po walce wyjaśniamy pomyłkę; Mikołaj mówi o Geraldzie, elfie, który ukrywa się na innym osiedlu i namówił chłopaków do sabotażu świąt.
- **Poziom 3: Na tropie Geralda.** 1 Droga na osiedle przez Dolinę Stawów. 2 Droga dalej; z pokonanych wypadają kartki „Mamy robotę na święta” podpisane przez Jacka (treść fabuły: na każdej instrukcja od Jacka). 3 Sam na wszystkich: przeciwnicy co 4 s z każdej strony, koniec po pokonaniu 30. 4 Arena z kolegami Jacka. 5 Boss: Jacek z kolegami; wypada z niego instrukcja sabotażu choinki, zdradza, gdzie jest Gerald.

Odpowiedzi Jakuba (9.12): Kazik nie walczy z nami w tych zadaniach (tylko postać z dialogów); worek wypada z ostatniego pokonanego i trzeba go zebrać; Mikołaj rzuca potrójne śnieżki z prawie najmniejszą prędkością; Jacek rzuca bardzo mocne śnieżki, ale ma mało życia (7–8 trafień); dialogi z twarzami postaci.

| Podkrok | Co |
|---|---|
| 9a ✅ (9.12) | Dialogi z twarzami (`dialog.js`, postacie w `dane/postacie.js`): przed zadaniem i po wygranej; poziom 1 „Za siostrę” w danych (nazwy, kolejność, dialogi; mapy zastępcze, id zadań bez zmian, żeby zapis został). Twarze zastępcze (emoji), czekają na grafiki Jakuba |
| 9b ✅ (9.12) | Cel `meta` z `powrot` (dojdź do mety i wróć na start; grupy powrotne ruszają po dotknięciu mety; rozmowa w trakcie gry `dialogNaMecie`, plansza wtedy stoi) i cel `przetrwaj` (licznik czasu, wygrana po `cel.czas` s), dopływ przeciwników w zadaniu (`doplyw`). Poziom 2: zadania 2.1–2.3 w danych (mapy zastępcze), 2.4 i 2.5 „wkrótce”. Testy: „Test: dojdź i wróć”, „Test: przetrwaj 45 s” |
| 9c ✅ (9.12) | Cel `zdobycz` (pokonaj wszystkich, z ostatniego wypada zdobycz, np. worek 💰, zbierz ją trafieniem), boss Mikołaj (typ `mikolaj`: wachlarz 3 śnieżek prawie najwolniejszych, bez odbijania, 15 żyć roboczo, sam, atlas zastępczy bordowy), poziom 2 cały w danych (mapy zastępcze), dialog z Mikołajem o Geraldzie. Testy: „Test: worek z ostatniego”, „Test: boss Mikołaj” |
| 9d ✅ (9.12) | Pole `kartki` w zadaniu (każdy pokonany zostawia kolejną kartkę 📜, trafienie pokazuje treść w okienku dialogu, plansza stoi; nie są warunkiem wygranej), cel `pokonaj` (licznik ⚔️), dopływ `ilu` i `zKazdejStrony` (zza krawędzi ekranu gracza; roboczo 2 co 4 s), boss Jacek (typ `jacek`: pojedyncze, bardzo mocne śnieżki, 8 żyć, z 2 kolegami, atlas zastępczy pomarańczowy), poziom 3 w danych (mapy zastępcze; miejsce Geralda w dialogu robocze: „stara szklarnia za ostatnim blokiem”). Rozmowy w trakcie gry z jednej kolejki `stan.dialogKolejka`. Niewidzialność: śnieżki przelatują przez niewidzialnego. Testy: kartki, sam na wszystkich, boss Jacek |
| A ✅ (10.12) | Miejsca na grafiki: pole `grafika` (null = znak zastępczy) dla monety, mety, rzeczy, przedmiotu, zdobyczy, kartki, skrzyń i przedmiotów ekwipunku; tabela w `docs/GRAFIKI.md` („Miejsca na grafiki”). Wystarczy wpisać ścieżkę pliku |

**Mapy zadań (decyzje Jakuba 10.12):** szkic każdej mapy generuje Claude kodem, Jakub poprawia w edytorze; po jednej mapie na krok; każde zadanie ma własną mapę. Areny większe niż jeden ekran (bez przekątnej), drogi z A do B nieregularne i długie. Brakujące grafiki zastępcze (osiedle z domów, szkoła jako flaga mety). Osłony na każdej mapie, lód i las jako ozdoba, estetycznie, z miejscem na rzucanie i uniki. Zaspy do rozbicia na razie nie. Las, krzaki i zaspy ze ścian także w środku mapy, nie tylko na brzegach. Skrzynia pojawia się dopiero po pokonaniu bossa (✅ pole `skrzyniaPoBossie` w zadaniu, 10.12). Rzeczy (1.2) w kątach, czapka (1.3) daleko. Na drogach 2–3 strefy zasadzek; trudność rośnie z poziomem (nowe kolory, więcej żyć).

| Mapa | Zadanie | Stan |
|---|---|---|
| `p1_podworko` (1500 × 750) | 1.1 Arena na podwórku | ✅ szkic (10.12) |
| `p1_osiedle` (2000 × 1000) | 1.2 Rzeczy Zosi | ✅ szkic (10.12): ulice na krzyż, rzeczy w trzech kątach |
| `p1_czapka` (3200 × 1000) | 1.3 Czapka Zosi | ✅ szkic (10.12): kręta droga tam i z powrotem, kępy lasu, krzaki i zaspy ze ścian w środku, strefy S1 (tam), S3 i S4 (powrót) |
| `p1_park` (3400 × 1200) | 1.4 Przez park | ✅ szkic (10.12): alejki, staw, meta przy szkole (prawa góra), strefy S1, S2 |
| `p1_boisko` (1700 × 900) | 1.5 Wielki Bartek | ✅ szkic (10.12): boisko z płotami, forty jak bramki; skrzynia mała po bossie |
| `p2_koniec` (3200 × 1100) | 2.1 Po rzeczy Marysi | ✅ szkic (10.12): koniec osiedla tam i z powrotem, strefy S2 (tam), S3 i S4 (powrót) |
| `p2_bitwa` (3000 × 1200) | 2.2 Bitwa w parku | ✅ szkic (10.12): start po prawej, meta po lewej, strefy S1, S2 |
| `p2_polana` (1700 × 900) | 2.3 Trening z Kazikiem | ✅ szkic (10.12): polana, wejścia W1–W4 dla dopływu |
| `p2_garaze` (1800 × 900) | 2.4 Worek z rzeczami Marysi | ✅ szkic (10.12): garaże za parkiem |
| `p2_rynek` (1700 × 900) | 2.5 Pomyłka Mikołaja | ✅ szkic (10.12): skwer z lodowiskiem; skrzynia duża po bossie |
| `p3_stawy` (3600 × 1200) | 3.1 Dolina Stawów | ✅ szkic (10.12): zamarznięte stawy na drodze, strefy S1, S2 |
| `p3_garaze` (3200 × 1000) | 3.2 Na tropie | ✅ szkic (10.12): obce osiedle, rzędy garaży, strefy S1, S2 |
| `p3_plac` (2000 × 1000) | 3.3 Sam na wszystkich | ✅ szkic (10.12): otwarty plac z osłonami |
| `p3_arena` (1800 × 900) | 3.4 Koledzy Jacka | ✅ szkic (10.12) |
| `p3_jacek` (1700 × 900) | 3.5 Jacek z kolegami | ✅ szkic (10.12): skrzynia wielka po bossie |

**Zabudowania (11.12):** na mapach 1.2, 1.4, 1.5, 2.1, 2.4, 2.5, 3.1, 3.2, 3.3 i 3.4 stoją budynki z nowych zestawów (osiedle, garaże, szkoła, rynek, park), w miejscu części domów i szop. Zestaw Geralda czeka na mapy poziomu 4. Joystick i celownik mają własne grafiki (`docs/GRAFIKI.md`, „Sterowanie”).

### Krok B: nowa szata graficzna menu ✅ (13.12)
Jedno scalenie (decyzja Jakuba 13.12): przyciski, panele, wstęgi i ikony z `assets/menu/`, czcionka Baloo 2; menu główne z mapą planszową poziomu (pola zadań, zawodnik w skórce, strzałki poziomów); twarze postaci w dialogach; nowe ekrany Ekwipunek (sylwetka, plecak, szczegóły z różnicą względem założonego, sprzedaż za połowę ceny), Sklep (rozwijane kategorie) i Skórki (duży podgląd, „Kup”); nakładki w grze (pauza, wynik, sloty) w tym samym stylu. 6 dzisiejszych przedmiotów dostało grafiki (stopień 1).

Po kroku B (13.12, osobne scalenia): zbieranie łupów i bonusów wejściem (tylko gracz; Upicie i skrzynie tylko trafieniem), powielenie przeciwnika (Jacek po połowie życia, raz; zwykłe typy szansa 0 na razie), nowa sylwetka w ekwipunku.

Ustalenia Jakuba (12–13.12) do następnego kroku z przedmiotami (jeszcze nie zrobione): 36 przedmiotów (6 miejsc × 6 stopni, grafiki są już w `assets/ekwipunek/`), bez kolorów rzadkości; jeden główny efekt na miejsce, stopnie 4–6 dodają drugi efekt; przedmioty nie zmieniają wyglądu postaci; wypadają ze skrzyń sklepu i z bossów, im trudniejszy poziom, tym lepsze. **Pytanie otwarte:** zasada wypadania. Jakub: „poziom 1 2-3 przedmiotów, poziom 2 kolejne 2-3 ewentualnie jakiś z poprzedniego, poziom 3 1-2 lepsze i z najsłabszych 1-2, żeby rozgrywka nie kończyła się na 3 poziomie”. Do potwierdzenia, czy „2-3” to stopnie czy sztuki (propozycja: poziom 1 stopnie 1–2, poziom 2 stopnie 3–4 i czasem 2, poziom 3 stopień 5 i czasem 1–2, stopień 6 na dalsze poziomy).

### Krok C: ustalenia Jakuba z 14.12 ✅ (14–15.12)
Kolejność: C1 → C2 → C3 → C4, każdy krok osobno (commit, PR, link do scalenia). Jakub prosił, żeby niczego nie scalać bez jego zgody. Pytania do C3 są otwarte (niżej).

**C1: liczby i drobne zmiany** (zgoda Jakuba 14.12) ✅ (14.12): osobne `predkoscGracza`, udziały bonusów `udzial` (plansza, przeciwnik, skrzynia), bonusy w nagrodach zadań bez `id` (losowane jak ze skrzyni), skórki z polem `poziom` w `dane/skorki.js`
- Kolega-cień: `czasTrwania` 20 s.
- Gracz chodzi o 20% wolniej: tylko gracz (przeciwnicy bez zmian), czyli 0,24 zamiast 0,3 szerokości pola na sekundę (`predkoscZawodnika` dziś wspólne, potrzebne osobne pole dla gracza).
- Gwiazdki: kryteria zostają (3★ bez trafienia, 2★ jedno trafienie, 1★ reszta). Nowe: na mapie od A do B (cel `meta`, też z powrotem), gdy przy wygranej na planszy zostali żywi przeciwnicy, tylko 1★.
- Moneta z przeciwnika: wartość losowa od połowy (w górę) do pełnej granicy (życia × `wartoscMonety`), nie od 1.
- Ceny: bonus 40, skrzynie 120 / 300 / 700, skórka 250. Po poziomie 1 Jakub miał ok. 100 monet.
- Skórki odblokowują się po przejściu poziomu kampanii i dopiero wtedy można je kupić: zielona i limonkowa po poziomie 1, żółta i pomarańczowa po 2, turkusowa i błękitna po 3, szara i fioletowa po 4, brązowa i magenta po 5, dalej po dwie z pozostałych (bordowa, złota, niebieska, granatowa, różowa). Czerwona od początku. Zablokowana: napis „Przejdź poziom N”.
- Bonusy: udział procentowy osobno na planszy, z przeciwnika i ze skrzyni (w `config.js` przy każdym typie, gra przelicza, suma nie musi być 100). Nagrody bonusowe za zadanie losowane jak ze skrzyni (zamiast stałego bonusu w `nagrody`). Wartości Jakuba (14.12):

| Bonus | Na planszy | Z przeciwnika | Ze skrzyni |
|---|---|---|---|
| Bombka | 5 | 7 | 15 |
| Gwiazdka | 10 | 11 | 8 |
| Laska cukrowa | 10 | 11 | 8 |
| Kakao | 10 | 11 | 8 |
| Pełna siła | 10 | 11 | 8 |
| Spowolnienie przeciwników | 7 | 7 | 8 |
| Spowolnienie śnieżek | 7 | 7 | 8 |
| Miotacz | 7 | 7 | 8 |
| Kolega-cień | 7 | 7 | 8 |
| Pierniczek | 4 | 4 | 8 |
| Niewidzialność | 4 | 4 | 8 |
| Wieżyczka | 4 | 4 | 8 |
| Sojusznik | 4 | 4 | 8 |
| Upicie | 6 | 0 | 0 |

Bez zmian: przeciwnik zostawia monetę z szansą 60%, bonus 15%; skrzynie: szanse monety/bonus/przedmiot 60/35/5 (mała), 45/40/15 (duża), 30/40/30 (wielka).
- Twarz Bartka: zrobione 14.12 (wersja z plastrem, bez granatowych cieni przy oczach).

**C2: mapy bez ścian śniegu.** ✅ (14.12): w 14 mapach (`p1_podworko` ich nie miało) ściany `#` i zaspy `z` zastąpione dekoracjami (szkic kodem, do poprawy w edytorze): wysoka ściana → bałwan albo murek, długa zaspa → rząd fortów, płotów albo kłód, krótka lub pionowa → kamienie albo krzaki; jedna zaspa = jeden rodzaj. Błąd z `p1_boisko`: tam przy prawej bramce las dotyka krawędzi świata; `wypchnijZPrzeszkod` i `wypchnijStopyZeScian` nie wypychają już poza świat. Z 15 map zadań (`mapy/p1_*`, `p2_*`, `p3_*`) usunąć ściany śniegu (Jakub: słabo wyglądają), w ich miejsce inne dekoracje (forty, płoty, kamienie, krzaki, bałwany), tyle samo osłon. Błąd na `p1_boisko` (zadanie 1.5, przy prawej bramce): ściana przy prawej krawędzi świata wypycha gracza poza świat (`wypchnijZPrzeszkod`), potem świat wciąga go z powrotem, gracz się zacina. Poprawić też samo wypychanie, żeby nie wyrzucało poza świat.

**C3: Przetrwanie.** ✅ (14.12): mapa `przetrwanie_1` (2800 × 1400, szkic kodem do poprawy w edytorze; `wielka_1` zostaje w Mapach testowych), trudność w `config.js` → `przetrwanie.poziomy` i `wzrost`, logika `losujPrzeciwnikaPrzetrwania` w `przetrwanie.js`. Nowa mapa większa od `wielka_1`, dużo budynków, osłon i dekoracji, bez ścian śniegu. Tempo pojawiania się zostaje (`tempo`). Trudność (Jakub 14.12): przed zamiecią (90 s) kolory i życia z poziomu kampanii; potem co 30 s rośnie procentowa szansa, że kolejny przeciwnik będzie lepszy (kolor) i dostanie więcej żyć; kolory też losowane z udziałem procentowym. **Parametry (Jakub 14.12, ustalone):**

| Przed zamiecią (0–90 s) | Udziały kolorów | Życia |
|---|---|---|
| Poziom 1 | zielony 60, limonkowy 40 | 1 |
| Poziom 2 | zielony 30, limonkowy 40, żółty 30 | 1, żółty 2 |
| Poziom 3 | zielony 10, limonkowy 30, żółty 30, pomarańczowy 15, błękitny 15 | 1–3 jak w zadaniach poziomu 3 |

Po zamieci co 30 s: szansa na lepszy kolor (o jeden wyżej w kolejności zielony → limonkowy → żółty → pomarańczowy → turkusowy → błękitny → szary → fioletowy → brązowy → magenta) +10 punktów procentowych, szansa na +1 życie też +10; obie najwyżej 60%. Najwięcej 3 życia. Przy dłuższej grze kolor nawet o dwa wyżej (propozycja: drugie losowanie z tą samą szansą, gdy pierwsze dało lepszy kolor). Najlepszy kolor: dwa ponad najlepszy kolor poziomu (propozycja, Jakub nie zaprzeczył).

**C4: przedmioty (36 sztuk).** ✅ (15.12): `dane/przedmioty.js` (36 przedmiotów, `PRZEDMIOTY_POZIOMOW` na 12 poziomów; poziom 3 ma 3 przedmioty stopnia 2, bo wszystkie stopnia 1 są już w poziomach 1–2), ceny według stopnia (`sklep.cenyPrzedmiotow`), przedmiot z bossa w skrzyni po bossie. **Do zrobienia przez Jakuba:** Jakub poprawia robocze nazwy i parametry przedmiotów (`dane/przedmioty.js`) i ceny. Nazwy i parametry robocze; do dokumentacji punkt „Jakub poprawia robocze nazwy i parametry przedmiotów”. Grafiki są w `assets/ekwipunek/{miejsce}_{1..6}.webp`. Jeden główny efekt na miejsce, rośnie ze stopniem; od stopnia 4 drugi efekt. Wypadanie (Jakub 14.12: „2-3” to sztuki nowych, jeszcze nieznalezionych przedmiotów na poziom): każdy poziom kampanii ma listę 2–3 nowych przedmiotów (poziom 1: 3 stopnia 1, poziom 2: 3 kolejne stopnia 1, poziom 3: 2 stopnia 2 i 1 z pozostałych słabych, dalej podobnie; 36 wystarczy na ok. 12 poziomów). Boss poziomu daje zawsze 1 nieposiadany z listy; skrzynie losują z list odblokowanych poziomów. Kategoria „Przedmioty” w sklepie zostaje (Jakub 14.12).

**Czeka na Jakuba:** poprawione dialogi (dokument „Snowcraft: fabuła i dialogi” w Claude Docs: https://claude.ai/artifact/SVUbSmqwng2UBHqiTgFp6z), grafiki bossów (prompty w `docs/PROMPTY_GRAFIK.md`, sekcja „14.12”). Kartka i worek są w grze od 16.12. Poziom 4 i dalej odłożone.

Trudność (10.12): poziom 1 kolory zielony i limonkowy; poziom 2 dochodzi żółty (część z 2 życiami); poziom 3 dochodzą pomarańczowy i błękitny (2–3 życia).

### Krok D: podłoża zimowe (paczka Jakuba 16.12) ✅
Specyfikacja i ustalenia: `docs/ground-renderer.md` (ramka na górze). Każdy krok osobno: commit, PR, link do scalenia, `?v=` w `index.html` i `editor.html`.

- **D0: zasoby i dokumenty** ✅ (16.12): paczka przerobiona do `assets/teren/podloza/` (WebP, 2 px na jednostkę, ok. 3 MB), spis w `dane/podloza.js`, specyfikacja w `docs/ground-renderer.md`, obrazy wzorcowe w `docs/terrain-reference/podloza/`. W grze bez zmian.
- **D1: nowy śnieg** ✅ (16.12, razem z D2): splat 3 kafli śniegu z paczki i jasnoniebieskie plamy, ze współrzędnych świata; zastępuje `tlo_plansza.png` w grze (kawałki terenu, warstwa tła, Wielka arena) i w edytorze. Sprawdzić, czy ściany, las, zaspy, lód i ubity śnieg nie odstają (zrzuty dla Jakuba przed poprawkami).
- **D2: edytor i mapa testowa** ✅ (16.12): grunty Trawa `t`, Błoto `b`, Asfalt `a`, Kamień `k` w palecie; narzędzie „Zaśnieżenie” z suwakiem 0–9 (warstwa `teren.snieg`); rysowane jeszcze obecnym sposobem (tekstura z miękkim brzegiem). Mapa `test_podloza` z 5 scenami jak obrazy wzorcowe (zadanie „Test: podłoża zimowe” w rozdziale Testy). Kamień ma na razie jednolity kolor; trawa sięga pod błoto, asfalt i kamień (`podSpodem`), bez szczeliny śniegu między nimi.
- **D3: wspólny rdzeń i asfalt** ✅ (16.12, razem z D4): odległość od brzegu (EDT, margines 64 px) w każdym kawałku, kołnierz śnieżny w kolorze śniegu, cień, obwódka od strony ścieżki; asfalt (splat 4 kafli, szron). Pomiar czasu budowy kawałka na telefonie: `?fps=1` pokazuje najdłuższy krok (na komputerze ok. 25–35 ms dla ścieżki). Brzeg liczony co 2 jednostki (`PODLOZA.sciezka.krok`), ostry brzeg kołnierza w pikselach. Obok trawy i błota kołnierza nie ma (miękki brzeg, pełna obsługa w D5). Lód na asfalcie (sprite'y) w D7.
- **D4: kamień** ✅ (16.12): układ rzędów kamieni z paczki liczony raz przy starcie, ale bez wypieku: każdy kamień rysowany wprost w kawałku w swoim stanie (stan ze stref szumu lodu i śniegu oraz hasha, ten sam w każdym kawałku), fuga jaśniejsza pod lodem. Bez odcienia ±4% z paczki.
- **D5: trawa i błoto** ✅ (16.12, razem z D6–D9): splat 4 kafli trawy i 4 błota, kołnierz śnieżny wokół trawy (z błotem pod spodem) i wokół błota tylko tam, gdzie obok leży śnieg; błoto przyciemnione przy brzegu i wylewa się na trawę postrzępionym kołnierzem błota z ciemną krawędzią.
- **D6: zaśnieżenie** ✅: pokrywa śnieżna na trawie i błocie z progu na szumie (cyfra z warstwy `snieg` = jaka część pokryta, cyfra/9), cień, niebieskawa dolna krawędź i obwódka. Plamy 2 razy większe niż w paczce (`PODLOZA.zasniezenie.powiekszenie`), bo w skali gry paczka dawała za drobne. W grze osobny krok budowy kawałka.
- **D7: dekoracje** ✅: `podlozaDekoracje.js`, miejsca z hasha na siatce co 22 jednostki; płaskie (kałuże, koleiny, plamy, łaty śniegu, lód na asfalcie, gałązki) wypalone w kawałkach terenu, stojące (kępy, kamyki, zaspy, grudki) sortowane z zawodnikami. Ilość zależy od jakości grafiki. Wczytujemy po 10 sprite'ów z kategorii. W edytorze ich nie widać.
- **D8: płatki śniegu** ✅: `platki.js`, płatki na płótnie gry nad światem (paralaksa 0,3), przełącznik „Płatki śniegu” w Ustawieniach (`ZAPIS.ustawienia.platki`).
- **D9: odbiór** ✅: zrzuty 5 scen porównane z obrazami wzorcowymi, bez błędów w konsoli na mapach kampanii, edytor (malowanie, cofanie, zaśnieżenie) działa. Czas budowy kawałka na komputerze: krok trawy ok. 20–35 ms, błota 20–50 ms, zaśnieżenia 12–27 ms; na telefonie sprawdzić `?fps=1`.

### Krok E: płynność i nowe mapy (prośba Jakuba 16.12) 🔨
Jakub 16.12: gra długo się ładuje, start mapy długo trwa, zacina się przy starcie i przy odkrywaniu mapy. Ustalenia: usunąć mapy, których nie używają zadania (zostają mapy zadań, `przetrwanie_1` i `arena_1` dla „Test: boss Bartek”; zadania testowe na usuniętych mapach też usunięte); w Przetrwaniu o 40% mniej zabudowań, osłon i dekoracji (liczba), rozmiar mapy i rzeczy bez zmian; mapy zadań zaktualizować nowymi grafikami (układ zostaje), z fabułą i celami. Kolejność: najpierw płynność, potem Przetrwanie, potem mapy po rozdziale. Telefon Jakuba: Sony Xperia 10 IV.
- **E1: płynność, część 1** ✅ (16.12):
  - menu po wczytaniu samych potrzebnych grafik (reszta w tle);
  - start mapy z napisem „Ładowanie…” zamiast zamrożenia;
  - budowa kawałków z limitem czasu na klatkę (`CONFIG.budowaKawalkow`), najbliższe kamery najpierw;
  - ciężkie kroki (podłoża zimowe, zaśnieżenie, las, głębia ścian) w częściach (generatory);
  - kawałki dorysowywane na warstwie tła bez rysowania jej od nowa;
  - w menu nic się nie buduje;
  - usunięte mapy `arena_2`, `wielka_1`, `test_lod`, `test_las`, `test_oslony`, `test_podloza`.

  Pomiar (komputer z procesorem spowolnionym 4×, jak telefon): zamrożenia 3–5 s zniknęły, łączny czas ładowania bez zmian (ok. 5–6 s). Przy ciągłym biegu w jedną stronę budowa czasem nie nadąża i gra na chwilę pokazuje „Ładowanie…”.
- **E2: Web Worker** ❌ (Jakub 16.12: zamiast tego wypiekanie map, kroki W1–W4).
- **E3: mapy z nowymi podłożami** ✅ (16.12, wszystkie w jednym PR, Jakub sprawdza przed wypiekaniem):
  - teren map zadań i Przetrwania przerobiony skryptem (układ, ściany, cele i starty bez zmian): ścieżki z ubitego śniegu → kamień (podwórko, park, skwer, plac, dziedziniec), asfalt (osiedla, garaże, arena, Przetrwanie; ulice poszerzone o kratkę z każdej strony), błoto w trawie (bitwa w parku, groble w Dolinie Stawów); boisko i polana z trawy pod śniegiem; trawniki przy lesie i brzegi stawów z trawy i błota, z zaśnieżeniem; dekoracje podłoża (kępy, kamyki, kałuże) dochodzą same z terenu;
  - nowe dekoracje w wolnych miejscach (z kontrolą przejść: start, meta, rzeczy, wejścia i stanowiska dalej osiągalne): średnie krzaki, pagórki, szopa `szopa_c`, zaspy do rozbicia (bitwa w parku, garaże, plac, arena, dziedziniec Jacka);
  - Przetrwanie: o 40% mniej przeszkód (28 z 72, z każdej kategorii najbardziej stłoczone), ozdoby bez kolizji zostają, rozmiar mapy i rzeczy bez zmian;
  - zaśnieżenie: cień, dolna krawędź i obwódka pokrywy tylko nad trawą i błotem (przy brzegu gruntu rysowały linię wyglądającą jak obrys trawnika).
- **E3a: bez trawy i błota** ✅ (Jakub 16.12, po scaleniu E3): z map usunięte trawa, błoto i zaśnieżenie; ścieżki, które były z błota albo trawy (bitwa w parku, Dolina Stawów, boisko, polana), wróciły do ubitego śniegu. Kamień i asfalt zostają. Grunty trawa i błoto zostają w edytorze.
- **Wypiekanie map** (plan zgodzony 16.12, po sprawdzeniu map przez Jakuba): teren i las liczone raz i zapisane jako obrazki, gra je tylko wczytuje.
  - **Przetrwanie, poprawki** ✅ (17.12): bez dekoracji roślin (kępy trawy i gałązki wyglądały jak ślady trawy i błota), gładkie brzegi ulic, budynki i bałwany odsunięte od lasu.
  - **W1: gra czyta obrazki.** ✅ (17.12) Każdy kawałek mapy (teren 250 × 125, ściany i las 1000 × 500 jednostek) ma plik WebP w `assets/mapy/<mapa>/`; spis `dane/wypieczone.js` z podpisem mapy (kod liczony z jej zawartości). Inny podpis (mapa zmieniona po wypieczeniu) = budowa jak dziś. Dekoracje podłoża stojące między postaciami liczone dalej z danych mapy.
  - **W2: narzędzie** ✅ (17.12, próba na `przetrwanie_1`) `narzedzia/wypiecz.js` (przeglądarka bez okna, uruchamia agent) i próba na jednej mapie: wygląd, czas startu, rozmiar plików.
  - **Porządki w dekoracjach** ✅ (17.12, przed wypiekaniem, wszystkie mapy zadań i Przetrwanie): z dróg i ścieżek (asfalt, kamień) zniknęły głazy, kłody, krzaki, choinki i małe zaspy (na szerokich placach głazy i kłody zamienione na zaspy, żeby osłony zostały); budynki, bramki oraz forty, płotki, murki i bałwany z wąskich dróg przesunięte obok; forty, płotki i murki stojące obok siebie mają jeden rodzaj; dekoracje wchodzące w las odsunięte. Przejścia (start, meta, rzeczy, wejścia, stanowiska) sprawdzone po każdej zmianie.
  - **W3: wszystkie mapy wypieczone** ✅ (17.12): 15 map zadań i Przetrwanie, 1607 plików, 29 MB (od 0,7 do 3,2 MB na mapę). Service worker zapisuje obrazki w telefonie przy pierwszym użyciu (jak inne grafiki), więc druga gra na tej mapie nie pobiera ich z internetu. Pomiar (procesor spowolniony 4×, „Przez park”): ładowanie 10,8 s → 2,8 s, bez „Ładowania…” w trakcie biegu. Mapy testowe (`?test=1`) nie są wypieczone. Głębia ścian (zasłanianie postaci) bez wypieku zależy od kolejności budowania kawałków; z wypiekiem jest zawsze taka sama.
  - **W4: ostrzeżenie w edytorze** ✅ (17.12): gdy teren, las albo rozmiar wypieczonej mapy zmienią się w edytorze, pasek informacji (i pytanie przed grą lub eksportem) mówi „teren zmieniony po wypieczeniu: po eksporcie poproś o nowe wypieczenie”. Dekoracje, cele i starty nie wymagają wypieczenia.
  - **Smugi lasu przy brzegu mapy** ✅ (17.12): kawałek ścian przy dolnym i prawym brzegu świata ma mniejsze płótno, a gra rysowała go w pełnym rozmiarze kawałka, więc las rozciągał się w pionie (i w poziomie). Teraz rysowany jest w swoim rozmiarze. Wypieczone obrazki były dobre, nie trzeba ich piec od nowa.
  - Ustalenie Jakuba 16.12: wypiekamy w pełnej jakości; ustawienie jakości dekoracji zostaje tylko dla dekoracji niewypieczonych. Wersje robocze z edytora (✱) grają się bez wypieczenia.

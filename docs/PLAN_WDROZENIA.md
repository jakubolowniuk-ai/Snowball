# Snowcraft: plan wdrożenia

Stan na 4.12.2026. Ten dokument mówi **co i w jakiej kolejności robimy**. Dlaczego, jest w `STRATEGIA.md`. Jak, jest w `INSTRUKCJA_WDRAZANIA.md`.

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

### Etap L: lód i las (paczka „las i lód”, zgoda Jakuba 7.12)
Kolejność: L1–L4, potem kroki 5–8 na testowych mapach i zadaniach agenta (rozdział Testy: `ZADANIA_TESTOWE` w `dane/zadania.js`, w trybie testowym w okienku Map testowych, bez nagród i postępu). Grafiki, których brakuje, zastępcze; Jakub poprawi je potem razem z mapami i fabułą.
| Krok | Co |
|---|---|
| L1 ✅ (7.12) | Ściana lodowa: znak `l`, `scianyLod.js` według `docs/ice-wall-renderer.md`, „Ściana lodu” w palecie edytora, mapa i zadanie `test_lod` |
| L2–L3 ✅ (7.12) | Las: 7 rodzajów w palecie edytora (z ostrzeżeniem o za cienkim pasie wysokiego lasu), dane `dane/las.js`, sprite'y WebP, rozsiew według odległości od brzegu (osobno dla rodzaju), podkład, cień, zasłanianie postaci jak przy ścianach, kolizja z kratek; mapa i zadanie `test_las` |
| L3b ✅ (7.12) | Warstwa ścian i lasu w kawałkach wielkości pola, budowanych blisko kamery (krok = rodzaj ściany albo ćwiartka lasu na klatkę) i wyrzucanych daleko od niej. Mapa 3×3 z lasem dookoła: start bez czekania (było ok. 1,7 s na komputerze), 40–48 MB zamiast 72. Krok budowy 100–250 ms na komputerze, czyli możliwe krótkie przycięcia na telefonie przy wejściu na nowe pole |
| L4 ✅ (7.12) | Niskie osłony (decyzja Jakuba 7.12): dekoracje z `niska: true` (forty, płoty, zaspy, kamienie, kłody, krzaki), niska zaspa `z` i niski las `5`–`7`. Zza nich rzucamy, a trafić nas można tylko w zamachu i chwilę po rzucie; śnieżki rozbijają się o osłony. Wysokie przeszkody (choinki, bałwany, murki, domy, ściany, lód, wysoki las) zawsze blokują, także rzut stojącego przy nich. Mapa i zadanie `test_oslony`. Dekoracje z paczek: wszystkie grafiki z `assets/dekoracje` już są w grze i w edytorze, nic nie brakowało |

### Słabe punkty planu (do wiadomości Jakuba)
- Krok 0 to ok. 5 pull requestów bez widocznej zmiany w grze. Dlatego każdy podkrok ma test porównania liczb, żeby nic się po cichu nie zepsuło.
- Grafiki (boss, ikona Kolegi-cienia, przedmioty, skrzynie, moneta) Jakub wrzuca na prośbę, gdy krok ich potrzebuje.
- Rdzeń dalej pyta o ekran gracza z tego telefonu (`stan.widok`: kogo przeciwnicy „widzą”, gdzie nie kłaść bonusu) i o jego celowanie (`stan.celowanie`). Przy multiplayerze każdy gracz będzie potrzebował własnego widoku.
- „Raz dziennie” liczony z zegara telefonu da się obejść zmianą daty. Przy kontach (serwer) to się zmieni.
- Przetrwanie bez limitu przeciwników: trasy A* wokół ścian kosztują do ok. 20 ms na telefonie, więc przy wielu przeciwnikach gra może zwolnić. Dlatego pomiar `?fps=1`.
- GitHub Pages: wszystkie projekty z adresu `jakubolowniuk-ai.github.io` dzielą jedną pamięć `localStorage`, dlatego klucze zapisu mają przedrostek gry.

## Etap 0: co jest zrobione
Krótki zapis historii. Stare prompty kroków są w `docs/archiwum/`.
- **Prototyp i sterowanie:** stały joystick, rzut drugim palcem w dowolny punkt, siła = prędkość śnieżki, przeładowanie, ogłuszenie i eliminacja.
- **Grafika:** tło, dekoracje jako przeszkody, atlasy animacji zawodników w 16 kolorach, efekty, 13 ikon bonusów.
- **Bonusy (B1–B5):** 13 bonusów, w tym Niewidzialność, Miotacz, Wieżyczka i Sojusznik.
- **Stanowiska:** stos gałek i armatka.
- **Wielka arena (W1–W3):** świat 2 × 2 pola, kamera, strzałki, neutralne stanowiska, zamieć.
- **Typy przeciwników (A1–A4, C0–C10):** 10 typów jako profile kompromisów, życia w składzie poziomu, 20 poziomów, `maxNaraz` 8, `poziomStartowy` do testów, ucieczka Błękitnego.
- **Poprawki z 26.11:** w Wielkiej arenie rzut tylko z odległości typu, podchodzenie krokami, stanowisko tylko blisko gracza, bez zasady awaryjnej; cel wybierany w trakcie zamachu (`celPrzedRzutem`); zbijanie śnieżek jako cecha typu.

### Poziomy 1–20 (obowiązujące, do strojenia po graniu)
Poziomy 1–5 ustalił Jakub. Od poziomu 6 poziom N = N przeciwników. Co drugi poziom wchodzi nowy kolor, w pozostałych dochodzi Zielony z 2 życiami. Nowe kolory mają 2 życia. Testowane najpierw na Wielkiej arenie.

| Poz. | Skład (Z = Zielony, L = Limonkowy, w nawiasie życia) | Wrogów | Trafień |
|---|---|---|---|
| 1 | 2 Z(1) | 2 | 2 |
| 2 | 4 Z(1) | 4 | 4 |
| 3 | 2 Z(1), 1 L(1) | 3 | 3 |
| 4 | 3 Z(1), 2 L(1) | 5 | 5 |
| 5 | 3 Z(2), 2 L(1) | 5 | 8 |
| 6 | 3 Z(3), 2 L(2), Żółty(2) | 6 | 15 |
| 7 | jak 6 + Z(2) | 7 | 17 |
| 8 | jak 7 + Pomarańczowy(2) | 8 | 19 |
| 9 | jak 8 + Z(2) | 9 | 21 |
| 10 | jak 9 + Turkusowy(2) | 10 | 23 |
| 11 | jak 10 + Z(2) | 11 | 25 |
| 12 | jak 11 + Błękitny(2) | 12 | 27 |
| 13 | jak 12 + Z(2) | 13 | 29 |
| 14 | jak 13 + Szary(2) | 14 | 31 |
| 15 | jak 14 + Z(2) | 15 | 33 |
| 16 | jak 15 + Fioletowy(2) | 16 | 35 |
| 17 | jak 16 + Z(2) | 17 | 37 |
| 18 | jak 17 + Brązowy(2) | 18 | 39 |
| 19 | jak 18 + Z(2) | 19 | 41 |
| 20 | jak 19 + Magenta(2) | 20 | 43 |

21 i dalej: skład poziomu 20.

### Typy elitarne (zaplanowane, niezrobione, nie robić bez prośby Jakuba)
Kolory 11–15, poza poziomami 1–20. Tylko one dostają umiejętności z bonusów, każda umiejętność ma cenę w innych liczbach typu. Bossowie później, z osobną grafiką.

| # | Kolor | chód | trafia | zamach | siła | unik | umiejętność |
|---|---|---|---|---|---|---|---|
| 11 | Różowy | 1,3 | 90% | 0,70 | 0,15 | 20% | wachlarz kilku śnieżek |
| 12 | Granatowy | 0,7 | 95% | 0,50 | 0,30 | 55% | niewidzialność (10–15 s od startu i po każdym trafieniu) |
| 13 | Bordowy | 1,3 | 40% | 0,50 | 0,80 | 25% | serie jak z armatki |
| 14 | Niebieski | 0,6 | 95% | 0,70 | 0,75 | 10% | dwie umiejętności |
| 15 | Złoty | 1,2 | 90% | 0,30 | 0,70 | 50% | dwie umiejętności |

## Etap 1: umowa dla grafik i partia próbna 🔨
- Dopisać do `GRAFIKI.md` nowe kategorie (krzak, dom, ściana, pagórek) i zasady kafelków terenu (już dopisane, do potwierdzenia przez Jakuba).
- Zrobić 1–2 sztuki z każdej nowej kategorii i 3 kafelki zestawu „zima” (np. śnieg, śnieg ubity, lód).
- Wynik: pliki zgodne ze skalą, gotowe do testu w edytorze.

## Etapy 2–4: mapy i edytor
Edytor to jedna strona `editor.html`, działa na telefonie i komputerze, pozwala zbudować mapę i od razu w nią zagrać.

**Wersja 1 edytuje:** teren z kafelków, dekoracje, stanowiska (stos i armatka), start gracza i przeciwników, rozmiar świata Wielkiej areny.
**Później:** cele poziomu, bonusy na stałych pozycjach, strefy specjalne, mapa kampanii, tło poza polem.
**Poza zakresem:** konta, zapis online, współdzielenie przez serwer.

### Format mapy
Plik `mapy/<nazwa>.js` z jedną linią `MAPY.<nazwa> = { ... }` (powód: `STRATEGIA.md`, zasada 3). Pole `wersja` pozwala wczytać stare mapy po zmianach formatu. Przykład danych:

```js
MAPY.arena_1 = {
  wersja: 2,
  nazwa: "Arena 1",
  przekatna: true,
  swiat: { szerokosc: 1000, wysokosc: 500 },
  teren: { rozmiarPola: 12.5, domyslny: "tlo", ziarno: 0, wiersze: ["....llll....", "...lllll..uu"] },
  dekoracje: [{ id: "choinka_1", x: 0.06, y: 0.105 }],
  stanowiska: {
    czerwoni: { stos: { x: 0.54, y: 0.4 }, armatka: { x: 0.3, y: 0.42 } },
    zieloni: { stos: { x: 0.46, y: 0.1 }, armatka: { x: 0.7, y: 0.08 } },
  },
  start: { gracz: { x: 0.62, y: 0.42 }, przeciwnicy: { regula: "linia", wartosc: 0.55 } },
};
```

- Pozycje to ułamki szerokości pola, jak w `config.js`.
- Wersja 2 (krok 3a, 5.12): bez `tryb`; `przekatna` (true = granica drużyn, stała kamera, stanowiska drużyn; false = kamera za graczem, stanowiska neutralne), rozmiar świata w jednostkach (pole gry = 1000 × 500). Mapy w wersji 1 przeliczane przy wczytaniu.
- Opcjonalnie (krok 2): `meta`, `rzeczy`, `przedmiot` (ułamki szerokości pola).
- Dekoracje odwołują się po `id` do opisu dekoracji `dane/dekoracje.js` (kategoria, rozmiar, typ kolizji). Paleta edytora czyta ten plik, więc nowa grafika pojawia się po dodaniu jednego wpisu.
- Znaki w `wiersze`: `.` = śnieg (zwykłe tło), `l` = lód, `u` = ubity (udeptany) śnieg (`dane/teren.js`). Siatka jest stała: `rozmiarPola` = `CONFIG.rozmiarKratkiTerenu` (od T1, 29.11). Starsze mapy (kratka 50, znak `s`, `domyslny: "snieg"`) gra i edytor przeliczają przy wczytaniu (`przygotujMape` w `mapy.js`). Puste `wiersze` = sam śnieg. `sciany: { wiersze: [...] }` (od W1): osobna warstwa w tej samej siatce, `#` = ściana, `z` = niska ściana (zaspa), `.` = brak; brak pola = bez ścian. `ziarno` (liczba całkowita, od T6) ustala wygląd fal brzegu, połysków i plam tekstur; brak = 0. W edytorze: Plik → „🎲 Inny wygląd brzegów”.

### Teren z kafelków
- Siatka 50 × 50 jednostek. Arena ma 20 × 10 pól siatki, Wielka arena 40 × 20 (800).
- **Zmiana z 27.11:** pole siatki zapisuje tylko **materiał** (np. śnieg, ubity śnieg, lód). Gra wypełnia obszar materiału jego teksturą dopasowaną do świata, więc tekstura może być duża i prostokątna (otrzymane tekstury są 16:9) i zawsze się łączy. Wycinanie kwadratów 100 × 100 px psułoby łączenie.
- Zestaw kafelków: folder `assets/teren/<zestaw>/` z plikiem `zestaw.js` (jednoznakowy `id`, plik, nazwa, liczba wariantów). Wariant wynika z pozycji kafelka (zawsze ten sam, bez migania).
- **Rysowanie (zrobione w E2, poprawione 28.11):** teren razem z tłem pod nim rysowany RAZ do bufora (osobne płótno na każde pole gry, `rozdzielczoscTerenu` pikseli na jednostkę), w każdej klatce gra tylko kopiuje bufor, a zwykłe tło rysuje już tylko poza światem. Pierwsza wersja (wypełnianie teksturą co klatkę) przycinała grę na telefonie: pomiar przy spowolnionym procesorze 152 ms na klatkę zamiast 93 ms. Po poprawce teren nie dokłada widocznego kosztu. **Druga poprawka 28.11 (cała gra):** pomiar pokazał, że ok. 80% czasu klatki zabierało rysowanie tła od nowa w każdej klatce, a rysowanie postaci kodem prawie nic. Tło przeniesione na osobną warstwę rysowaną tylko po zmianie, gęstość płótna ograniczona do 2: czas klatki w pomiarze 110 ms → ok. 23 ms (Arena), ok. 32 ms (Wielka arena). Zmiana technologii niepotrzebna. Licznik `?fps=1` do pomiaru na telefonie. Pamięć: ok. 8 MB na pole gry (Wielka arena 2 × 2 = ok. 32 MB), tylko dla map z materiałami. Od kroku 3d teren trzymany tylko blisko kamery (`kawalki.js`).
- Teren zmienia wygląd, a od 2.12 lód także ruch (poślizg, krok P3). Ubity śnieg tylko wygląd.
- Brak przejść między podłożami w wersji 1 (od T2 miękkie, nieregularne brzegi lodu i ubitego śniegu). Tło poza mapą zostaje (`tlo_plansza.png`).

### Interfejs edytora
- W poziomie jak gra. Płótno mapy na środku, narzędzia po lewej, paleta po prawej (zakładki: Teren, Dekoracje, Start, Cele), u góry: cofnij, ponów, siatka, zapisz, eksport, zagraj.
- Jeden palec używa narzędzia, dwa palce przesuwają i powiększają mapę.
- Narzędzia terenu: pędzel (okrągły, 4 rozmiary u góry: 2, 4, 7, 12 kratek; mniejsza plama znika po wygładzeniu brzegów), wypełnienie, prostokąt, gumka (też okrągła), pipeta.
- Dekoracje przyciągają się do siatki pół kafelka (25 jednostek), da się to wyłączyć. Zaznaczona dekoracja: usuń, duplikuj, następny wariant, przesuń o 1 jednostkę strzałkami.
- Podgląd kolizji (owale podstaw, starty, strefy stanowisk). Cofnij i ponów: co najmniej 50 kroków. Przyciski co najmniej 44 × 44 px.

### Kroki
| Krok | Co | Wynik |
|---|---|---|
| E0 ✅ | Dane wstępne: `dane/dekoracje.js` dla 16 dekoracji (kategoria, rozmiar, kolizja `owal`), zestaw `zima` (co najmniej 3 kafelki) z `zestaw.js` | pliki z danymi, gra bez zmian |
| E1 ✅ | Format mapy i ładowanie: Arena i Wielka arena z `mapy/*.js` zamiast z `config.js`, teren z jednego kafelka | obie areny wyglądają i grają jak dziś (porównanie liczb) |
| E2 ✅ | Rysowanie terenu w grze z bufora (w kawałkach), test na ręcznie wpisanej mapie | teren z kafelków bez spadku płynności |
| E3 ✅ | Szkielet `editor.html`: wczytanie mapy, widok, przesuwanie i powiększanie, siatka | można oglądać mapy na telefonie |
| E4 ✅ | Malowanie terenu, cofnij i ponów | można zmienić podłoże |
| E5 ✅ | Dekoracje: paleta, stawianie, przesuwanie, usuwanie, duplikowanie, warianty, podgląd kolizji | można przestawić przeszkody |
| E6 ✅ | Stanowiska i starty, **rozmiar świata** (ile pól gry wszerz i wzdłuż; decyzja Jakuba 29.11), ostrzeżenia (coś w przeszkodzie, za blisko startu) | pełna mapa do edycji |
| E7 ✅ | Zapis roboczy w pamięci telefonu, eksport i import pliku, sprawdzanie poprawności, „Zagraj tę mapę” | pętla: zrób mapę, zagraj, popraw |
| E8 ✅ | Menu (decyzje Jakuba 1.12): „Kampania” (wkrótce), „Mapy testowe” zamiast „Arena” i „Wielka arena”: wszystkie mapy z plików i wersje robocze z edytora (✱), wybór poziomu startowego; tryb z mapy. Mapy od Jakuba (eksport z edytora) wgrywa Claude Code do `mapy/` i dopisuje w `index.html` i `editor.html` | znajomi wybierają mapę w grze |

### Renderer terenu (kroki T1–T6)
Specyfikacja i ustalenia z Jakubem (29.11): `docs/terrain-renderer.md`. W krokach T1–T6 teren zmieniał tylko wygląd; poślizg na lodzie doszedł 2.12 (P3).

| Krok | Co | Wynik |
|---|---|---|
| T1 ✅ | Stała drobna siatka (`rozmiarKratkiTerenu`), okrągły pędzel z rozmiarem w edytorze, śnieg = tło, przeliczanie starych map | malowanie drobnymi kratkami, stare mapy działają |
| T2 ✅ | Kształt: maska → rozmycie → próg z „wobble” liczonym od współrzędnych świata (`rysujTerenMiekki` w `teren.js`, parametry `ksztalt` i `KSZTALT_TERENU` w `dane/teren.js`). Edytor: w trakcie ciągnięcia palcem kratki uproszczone, po puszczeniu miękki brzeg wokół zmian | miękkie, nieregularne brzegi zamiast schodków |
| T3 ✅ | Tekstury w współrzędnych świata (lód, ubity), cięte maską; było już od E2. Dodany drugi wariant tekstury (obrót o 180° i przesunięcie) w dużych plamach szumu (`wariantSkala` w `KSZTALT_TERENU`), żeby nie było widać powtórzeń. Osobne pliki wariantów i baza ubitego z koloru + detalu (jak w specyfikacji) dopiero, gdy będą potrzebne | ciągłe pęknięcia lodu w całej tafli, mniej widoczne powtórzenia |
| T4 ✅ | Lód: cień wewnętrzny, jasna linia przy brzegu, cień pod taflą, połyski (`detale` w `dane/teren.js`). Śladów stóp nie dorysowujemy: tekstura ubitego już je ma (byłyby podwójne) | detale jak w obrazach referencyjnych |
| T5 ✅ | Gra: bufor w kawałkach (po jednym na pole gry), obliczenia tylko wokół namalowanych kratek, szybsze rozmycie; budowa terenu ok. 2× szybsza. Edytor: po puszczeniu palca przerysowany tylko obszar wokół zmian (od T2). Maska kratek wygładzona przed rozmyciem (brzeg bez schodków przy małym rozmyciu) | płynny edytor i gra |
| T6 ✅ | `ziarno` w mapie (losowość detali zawsze ta sama, brak = 0), przycisk „Inny wygląd brzegów” w edytorze, test wczytania starej mapy (kratka 50, materiał „snieg”, bez ziarna) w grze i edytorze | stare mapy wyglądają dobrze po zmianie |

### Ściany (kroki W1–W5)
Specyfikacja i ustalenia z Jakubem (1.12): `docs/walls-renderer.md`, obrazy `docs/terrain-reference/walls-*.png`.

| Krok | Co | Wynik |
|---|---|---|
| W1 ✅ | Warstwa ścian w mapie, w edytorze „Ściana” w palecie, narzędzie Linia (📏, też dla terenu); ściany jako kolorowe kratki | można rysować proste i ukośne ściany |
| W2 ✅ | Sylwetka (rozmycie, próg, falowanie), bryła (wysokość frontu), kontur, cień; w grze i edytorze (`sciany.js`, wygląd w `dane/sciany.js`). Wtedy rysowane z terenem, pod postaciami (od W5 osobna warstwa z zasłanianiem). Gumka: zaczęta na ścianie usuwa ściany, gdzie indziej teren | ściany widać w grze (jeszcze bez kolizji) |
| W3 ✅ | Pagórek: mapa wysokości, światło, front i wierzch z nierównym brzegiem, kolory (`pagorek`, `brzeg` w `dane/sciany.js`). Niska ściana (zaspa, znak `z`): rysuje ją najmniejszy pędzel (decyzja Jakuba 1.12); czy blokuje ruch, do ustalenia przy W5 | wygląd jak na obrazach |
| W4 ✅ | Ozdoby (`ozdoby` w `dane/sciany.js`): kropki i grudki na wierzchu, kamyki na froncie, sopelki w kępach pod nawisem, kryształy przy podstawie i na wierzchu; losowanie z pozycji i ziarna. Dodany cień pod nawisem i węższe przejście front/wierzch (`nawis`, `przejscie`), żeby było widać krawędź. Niska zaspa: tylko ozdoby wierzchu | detale |
| W5 ✅ | Kolizje z kratek ścian, `#` i `z` (ruch, śnieżki, bonusy; `przeszkody.js`). Ściany w grze na osobnej warstwie rysowanej co klatkę (`warstwaScian` w `sciany.js`); zasłanianie postaci za ścianą z mapy głębi (zamiast pasków: dla każdego miejsca ściany y jej przodu). Zamieć: kratki poza granicą znikają z chmurką, warstwa przycięta do granicy (przy dolnej granicy maska z głębi) | ściany blokują jak przeszkody |

**Zmiany w grze przy E1–E2:** `przeszkody.js` czyta dekoracje z mapy, `stanowiska.js` i `tryby.js` czytają stanowiska i starty z mapy, `draw.js` rysuje teren z bufora, nowy plik `mapy.js` wczytuje i sprawdza mapę, rozmiar świata z mapy zastępuje `swiatSzerokosc` i `swiatWysokosc`. Kolizje w wersji 1: `owal` (jak dziś) i `brak`. Prostokąt (ściany, pagórki) dopiero z pierwszą taką grafiką.

**Testy:** po E1 te same pozycje przeszkód, stanowisk i startów co przed zmianą. Po E2 Wielka arena z 800 kafelkami bez spowolnienia na telefonie. Po E7 mapa z edytora wygląda i zachowuje się w grze tak samo, łącznie z kolizjami. Uszkodzona albo stara mapa daje czytelny komunikat zamiast pustego ekranu.

### Nowe mechaniki (K1–K5, prośba Jakuba 2.12)
| Krok | Co | Status |
|---|---|---|
| K1 | Rzucanie zza dekoracji (wychylenie w zamachu i po rzucie), przeciwnicy rzucają także w schowanego | ✅ |
| K2 | Zaspy do rozbicia: 3 trafienia gracza, przeciwnicy nie rozbijają; docelowo osobna grafika | ✅ |
| K3 | Joystick: mniejszy, niżej, zawsze pełna prędkość; strona wybierana ikoną w drugim rogu (zamiast automatycznego przenoszenia, decyzja Jakuba 2.12) | ✅ |
| K4 | Łupy z pokonanych: monety (zapis w telefonie, licznik w grze i w menu), zbieranie śnieżką, 5 s na zbieranie po wygranej, przycisk „Dalej” (`lupy.js`). Bonusy jako łup w K5 | ✅ |
| K5 | Zapas bonusów (najwyżej 3 sztuki rodzaju, także bonusy z planszy; pełny = bonus działa od razu; Upicie od razu), pasek ikon, bonusy jako łup, zapis w telefonie | ✅ |

### Sterowanie, AI, lód (2.12)
| Krok | Co | Status |
|---|---|---|
| P1 | Edytor ostrzega, gdy start albo stanowisko leży na ścianie | ✅ |
| P2 | Przeciwnicy i sojusznik obchodzą ściany (trasa A*, `omijanie`) | ✅ |
| P3 | Poślizg na lodzie dla wszystkich (`lod`), ubity śnieg bez działania | ✅ |

### Czeka (2.12)
- **Grafiki:** stanowiska (armatka i stos z 27.11 są na czarnym tle z poświatą: do wycięcia albo nowe z przezroczystym tłem), zaspy do rozbicia (3 stany), moneta (dziś rysowana kodem), mur ze śnieżnych bloków.
- **Kampania** (etap 6): poziomy po kolei, każdy na swojej mapie; decyzje Jakuba przed startem.
- **Słabe punkty do ewentualnej poprawy:** ściany zasłaniają tylko postacie (nie stosy, armatki, dekoracje, śnieżki); pasek zapasu nie pokazuje odliczania włączonego bonusu; przeciwnicy omijają według trasy tylko ściany (dekoracje ślizgiem); liczenie trasy do ok. 20 ms na telefonie przy długich ścianach.

## Etapy 5–8
- **5. Hurtowa produkcja grafik i map:** dopiero po edytorze, gdy widać rozmiary i styl na mapie.
- **6. Kampania:** przycisk w menu już jest (wyłączony, „wkrótce”); tryb, w którym poziomy idą po kolei, każdy na swojej mapie. Kolejność poziomów, mapa kampanii odkrywana od prawej do lewej, zapis postępów w pamięci telefonu, bossowie, inne cele (flaga, fort, przetrwaj 60 s), gwiazdki, odblokowywanie skórek.
- **7. PWA albo aplikacja:** instalacja na ekranie głównym, pełny ekran, numer wersji wymuszający odświeżenie. Jakub chce PWA zaraz po edytorze (decyzja 27.11). Co PWA zmienia w edytorze (sprawdzone 27.11):
  - Kroki E0–E6 bez zmian: PWA to tylko manifest (opis aplikacji) i service worker (skrypt, który zapamiętuje pliki gry w telefonie), logika i rysowanie zostają.
  - E7 (eksport): w zainstalowanej PWA na iPhonie zwykłe pobieranie pliku nie działa dobrze. Eksport ma używać udostępniania pliku (Web Share API), a gdy go brak, pobierania; dodatkowo „Kopiuj tekst mapy”.
  - Zapis roboczy w `localStorage` (pamięci strony w telefonie) jest wspólny dla gry i edytora z tego samego adresu, więc „Zagraj tę mapę” działa także w PWA.
  - Service worker musi zapamiętywać `editor.html`, `mapy/*.js` i `dane/*.js`. Numer wersji `?v=` zastąpi wersja pamięci service workera.
  - Wniosek: PWA nie trzeba robić przed edytorem. Robienie jej wcześniej utrudniłoby testowanie (telefon trzymałby stare pliki przy każdej zmianie).
  - **Zrobione 1.12 (decyzje Jakuba):** jedna aplikacja (manifest `manifest.webmanifest`: pełny ekran, poziomo, ikona z czerwonym zawodnikiem w `assets/ikony/`), w menu gry „🛠️ Edytor map”, w edytorze (☰) „⬅️ Wróć do gry”. Service worker `sw.js`: kod najpierw z internetu (zmiana względem pierwotnego planu: `?v=` zostaje, nowa wersja nigdy nie utknie w telefonie), grafiki najpierw z pamięci (`WERSJA_GRAFIK`). Pliki wczytane przed startem service workera strona przekazuje mu do zapisania (`pwa.js`), więc po pierwszej wizycie gra działa bez internetu; grafiki edytora zapisują się po pierwszym otwarciu edytora. iPhone: zainstalowana aplikacja ma osobną pamięć map roboczych niż Safari i nie blokuje orientacji.
- **8. Multiplayer:** najpierw stały krok czasu i losowość z ziarnem, potem serwer, na końcu tryb dwóch graczy. Po kampanii.

## Odłożone pomysły (bez etapu)
- Drużyna 3 zawodników (zaznaczanie zawodnika i celów, automatyczni koledzy).
- Bonusy negatywne.
- Przeszkody z własnym działaniem: zamarznięty staw (ślizganie), zaspy (spowolnienie), igloo, sanie, skrzynki z prezentami.
- Grafiki stanowisk (dziś kształty zastępcze).

## Pytania otwarte ❓
Przy każdym propozycja. Wystarczy odpowiedzieć „domyślnie” albo poprawić wybrane.

Odpowiedzi Jakuba z 27.11 są zapisane przy pytaniach (✔). Otwarte zostają tylko pytania, które pojawią się później.

**Rozgrywka (strojenie)** ✔
- [x] Zbijanie śnieżek: na razie żaden kolor.
- [x] Najnowszy kolor na planszy od startu poziomu (zrobione 27.11: przeplatanie wpisów od ostatniego).
- [x] Skok trudności z poziomu 5 na 6: zostaje.
- [x] Długie poziomy a zamieć po 90 s: na razie zostaje.

**Mapy i edytor** ✔
- [x] Kolizje nowych przeszkód: blokują głaz, kamienie_trzy, kamień średni, kłoda, pniak, krzak średni i duży, ostrokrzew, zaspy (wysoka, długa, z sankami, z łopatą), pagórek, murek, szopa, dom; same ozdoby: trawa, gałęzie, kamień mały, krzak mały, zaspa mała, staw.
- [x] Rozmieszczenie przeszkód: na stałe w mapie.
- [x] Rozmiar pola siatki terenu: do wpisania w edytorze (pole mapy, domyślnie 50 jednostek). *Zmienione 29.11: stała drobna siatka 12,5 i rozmiar pędzla (T1).*
- [x] Teren w wersji 1: tylko wygląd. *Zmienione 2.12: lód ślizga (P3).*
- [x] Materiały na start: śnieg, ubity śnieg, lód.
- [x] Obie areny od razu.
- [x] Zakres wersji 1 edytora: teren, dekoracje, stanowiska, starty, rozmiar świata.
- [x] Kolizje w wersji 1: owal i brak; prostokąt dopiero, gdy obiekt go potrzebuje.
- [x] Tło poza polem wspólne dla wszystkich map.
- [x] Przekątna w Arenie zawsze.
- [x] **Każdy poziom ma swoją mapę** (powiązanie poziom → mapa w etapie 4; do tego czasu poziomy bez własnej mapy używają domyślnej mapy trybu).
- [x] Cofnij i ponów: 50 kroków.
- [x] Liczby rozgrywki dalej w `config.js`, w plikach map tylko układ (teren, pozycje).

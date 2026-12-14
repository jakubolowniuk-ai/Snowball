# Snowcraft: brief dla agenta (kampania, ekwipunek, przetrwanie, przebudowa menu i edytora)

Stan na 4.12.2026. Ten dokument zbiera decyzje Jakuba z rozmowy planistycznej (2–4.12). Czytaj go razem z `CLAUDE.md`, `docs/ZASADY_GRY.md`, `docs/STRATEGIA.md` i `docs/PLAN_WDROZENIA.md`. Gdy brief jest sprzeczny z tymi dokumentami, **wygrywa brief**, a dokumenty trzeba potem poprawić (sekcja 8). Nazwa „Snowcraft” jest **robocza**: przed wersją komercyjną zostanie zmieniona (to tytuł gry Nicholson NY z 1998 r.). Nie wpisuj jej na stałe w nowe dane.

## 1. Cel
- Najpierw wersja dla znajomych: **jeden pełny poziom kampanii** (4–5 zadań) z przebudowanym menu. Jeśli odbiór będzie dobry, wersja komercyjna (sklepy Google i Apple, konta, multiplayer).
- Technologia: zostajemy przy czystym JavaScript i canvasie (płynność jest dziś dobra). Docelowo: Capacitor (opakowanie w aplikację na Androida i iOS), backend z logowaniem (Firebase albo Supabase, bez własnych haseł), serwer multiplayera w Node.js z tym samym rdzeniem gry. Renderer (PixiJS) dopiero, jeśli pomiary `?fps=1` na słabym telefonie tego zażądają. **Nie przepisujemy gry w Godot ani Unity.**
- Przy każdym kroku pytaj: czy da się to zrobić tak, żeby nie trzeba było tego robić drugi raz przy serwerze i multiplayerze? Jeśli tak i jest to tanie, rób teraz. Konta, sieć, sklepy i płatności robimy dopiero na prośbę.

## 2. Słownik (używaj tych nazw)
- **Kampania → Poziom → Zadanie → Plansza.** Poziom to grupa 4–5 zadań. Zadanie ma cel, mapę, skład przeciwników, modyfikatory i nagrody. Plansza to jedno rozegranie.
- **Skład przeciwników** (dawniej „poziom 1–20” z `skladPoziomow`): zostaje wyłącznie do testów („Mapy testowe”). Poziomy kampanii są robione ręcznie w edytorze.
- **Strefa zasadzki** (nie „checkpoint”): obszar na mapie, po wejściu w który wyskakuje grupa przeciwników. **Punktów odrodzenia nie ma**: po przegranej zaczynamy od początku.
- **Przetrwanie** (dawniej „Pokój samobójcy”), **Szybka misja**, **Kolega-cień** (nowy bonus).
- **Slot bonusu**, **Ekwipunek** (statystyki), **Skórka** (wygląd). Ekwipunek i skórka to dwie osobne rzeczy.

## 3. Zasady pracy (zmiany względem CLAUDE.md)
Wszystko z `CLAUDE.md` zostaje (po polsku, małe kroki, plan przed większą zmianą, commit + PR, podbijanie `?v=`, liczby w `config.js`, wyjaśniaj nowe terminy). Zmiany:
- **Zapis postępów jest teraz dozwolony** (kampania, ekwipunek, skórki, sklep). Dźwięk, multiplayer online i konta nadal nie, dopóki Jakub nie poprosi (dźwięk „w przyszłości na pewno”).
- Pierwszy krok zacznij od **planu do zgody**, bo to duża zmiana. Nie rób kilku kroków naraz.

## 4. Decyzje Jakuba

### Menu i kampania
- Menu główne: **na środku bieżący poziom** (od 13.12 jako mapa planszowa z polami zadań zamiast listy; wykonane z gwiazdkami, następne podświetlone, przycisk „Graj”), po bokach opcje: Ustawienia, Sklep, Ekwipunek, Szybka misja, Przetrwanie, Arena multiplayer (później, nieaktywna). W wersji testowej także Edytor i „Mapy testowe” (za flagą `?test=1`).
- Zadania wykonujemy **po kolei**. Po wykonaniu wszystkich zadań poziomu wchodzimy na następny. Zadania można **powtarzać raz dziennie na zadanie**, bez kosztu.
- Po każdej planszy: **ekran wyniku** (gwiazdki 1–3, zdobyte monety i bonusy, „Jeszcze raz”), potem menu.
- **Pauza** z możliwością powrotu do tej samej planszy. Wyjście z planszy bez powrotu (albo zamknięcie aplikacji) = plansza przegrana. Pauza też automatycznie, gdy aplikacja idzie w tło.
- Fabuła: krótkie napisy przed zadaniem. Poziomy 3–4 na start, 4–5 zadań każdy. Pierwsza wersja: jeden pełny poziom.
- Pierwszy poziom zadań (robocze): „Wygrać z ekipą” (arena), „Dojść do szkoły” (ścieżka A→B), „Zebrać x rzeczy” (duża mapa), „Zdobyć przedmiot” (A→B→A), „Osiedlowy huligan Bartek” (boss). Kolejne w roboczych nazwach: „Weekendowa wojna” (arena/zamieć).
- **Samouczek** w pierwszym zadaniu (joystick, rzut), bez długiego tekstu.
- **Gwiazdki** za zadanie (kryteria przy budowie zadania).

### Mapy i edytor
- **Znosimy rozgraniczenie Arena / Wielka arena.** Jedna mapa ma własności: rozmiar (swobodny, w jednostkach), kamera (stała albo za graczem, zależnie od rozmiaru), przekątna (opcjonalna linia podziału, ustawiana w edytorze), miejsca wejścia grup, strefy.
- **Rozmiar świata:** przycinamy do narysowanego śniegu (nie dodajemy marginesu).
- Edytor robi **tylko mapy** (teren, ściany, dekoracje, stanowiska, starty, strefy zasadzek, miejsca grup, start, meta, przedmioty i skrzynie). **Zadania** (cel, skład, modyfikatory, nagrody) są w osobnym pliku danych, więc jedna mapa obsłuży kilka zadań.
- Nowe elementy edytora oznaczamy w edytorze, a w grze są **niewidoczne**.
- Format mapy: podnieś `wersja` do 2 i przelicz stare przy wczytaniu (jak w T1). Pilnuj pamięci: teren kosztuje ok. 8 MB na pole gry, więc długie ścieżki mogą być za duże dla starszych telefonów (ustal limit albo rysuj w kawałkach).
- Edytor zostanie oddzielony od gry **na komendę Jakuba**. Na razie jest za flagą `?test=1`.

### Cele zadań (system celów)
Dziś jest tylko „wyeliminuj wszystkich”. Dodaj cele jako dane zadania: wyeliminuj wszystkich, dojdź do mety, zbierz x rzeczy, zdobądź przedmiot i wróć na start, pokonaj bossa. Modyfikatory (włączane w danych zadania, na trudniejszych poziomach): **gubienie przedmiotu po trafieniu** i **spowolnienie z przedmiotem**. Cele „obrona obiektu” i limit czasu **na razie nie**.
- **Przedmioty i skrzynie** podnosi się/otwiera **trafieniem śnieżką** (jak bonusy). Przedmioty pojawiają się jako drop z przeciwników albo ukryte w skrzyniach.
- **Zebrać x rzeczy:** mapa w stylu wielkiej areny.

### Ścieżka (mapa A→B, A→B→A)
- Przeciwnicy użyci na start to obecne typy. Po przekroczeniu strefy zasadzki wychodzą na nas. Da się przejść bez walki, ale kolejna strefa wywoła następną grupę. Powrót do A: ta sama mapa, wrogowie pojawiają się **ponownie, lepsi albo liczniejsi**.
- Brak punktów odrodzenia, brak limitu czasu.

### Boss: Huligan Bartek
- Pierwszy poziom z jednym bossem, **bez faz**, własna grafika. Pasek życia (liczbę żyć ustalamy przy tworzeniu poziomu). Umiejętności: wachlarz śnieżek oraz **odbicie śnieżki** (jak Bombka, ale z procentową szansą na odbicie).

### Przetrwanie
- Wielka mapa, przeciwnicy pojawiają się co 1–2 s, po 90 s zamieć. Im dłużej gracz przeżyje, tym większa nagroda. Trudność zależy od poziomu kampanii. **Limit przeciwników naraz: spróbujmy bez limitu**, ale jako ustawienie w `config.js` (domyślnie wyłączone), z pomiarem `?fps=1`.
- Po rozegraniu trzeba odczekać określony czas, **chyba że w tym czasie gracz wykona zadanie z bieżącego poziomu** (wtedy czekanie się resetuje po przejściu na kolejny poziom). Długość odczekania i dokładna nagroda: do ustalenia.

### Szybka misja
- Jedna z wybranych misji danego poziomu (mapa, cel i nagrody z zadania).

### Monety i łupy
- Moneta wypada **z szansą** (`szansaMonety`), a jej wartość jest losowana w przedziale **od połowy do (życia × wartość koloru)** (14.12; wcześniej od 1). Wartość koloru rośnie o 1 wraz z kolejnymi kolorami (pole `wartoscMonety` w typie przeciwnika w `config.js`).

### Bonusy i sloty
- **Przed startem mapy gracz wybiera 3 rodzaje bonusów** do użycia na tę mapę. Ilość sztuk każdego rodzaju to tyle, ile ma w zapasie (limit 3 sztuki rodzaju, do rozwinięcia przez kieszenie ekwipunku).
- **Niewykorzystane sztuki wracają do zapasu** także po przegranej.
- **Bonus zebrany na mapie** trafia do slotu, nawet jeśli nie był wybrany. Jeśli slot rodzaju jest pełny (limit), bonus działa od razu. Zebrane i niewykorzystane zostają w zapasie w granicach limitu (limit ogranicza farmienie).
- **Można trzymać w zapasie:** Bombka, Gwiazdka, Laska cukrowa, Kakao, Pełna siła, Spowolnienie przeciwników, Spowolnienie śnieżek, Niewidzialność, Miotacz, Wieżyczka, Sojusznik, Kolega-cień, Pierniczek (awaryjne leczenie). **Nie w zapasie:** Upicie (działa od razu, jak dziś).
- **Kolega-cień (nowy bonus):** towarzysz ustawiony **między nami a najbliższym przeciwnikiem**, w stałej odległości. Zbija śnieżki drużyny przeciwnej (użyj istniejącego mechanizmu zbijania), nasze lecą przez niego. Nie da się go trafić ani ogłuszyć. Trwa ograniczony czas (do ustalenia przy wdrożeniu). Może działać razem z Sojusznikiem.

### Ekwipunek (statystyki)
- 8 miejsc: czapka, rękawice, szalik, kurtka, buty, spodnie, kieszeń prawa, kieszeń lewa. Efekty się **sumują**, ale **suma każdej statystyki ma górny limit w `config.js`**.
- Statystyki: prędkość biegu, czas ogłuszenia, życia, przeładowanie, czas bonusów, limit zapasu, drop monet, poślizg na lodzie. Nie ruszamy prędkości śnieżki.
- Startowe efekty (do strojenia): czapka (krótsze ogłuszenie), rękawice (przeładowanie, ładowanie siły), szalik (czas bonusów), kurtka (+1 życie albo odporność), buty (bieg, poślizg), spodnie (mniejsze spowolnienie), kieszenie (limit zapasu, drop monet albo dodatkowy slot).
- Przedmioty dostaje się ze sklepu, za wykonane poziomy i ze skrzyń. **Bez poziomów ulepszeń** na razie.
- **12–13.12:** przedmioty można sprzedać (za połowę ceny); wypadają też z bossów; im trudniejszy poziom, tym lepsze przedmioty (stopnie, bez kolorów rzadkości); przedmioty nie zmieniają wyglądu postaci; dotknięcie przedmiotu pokazuje różnicę względem założonego. Zasada wypadania: pytanie otwarte w `PLAN_WDROZENIA.md` (krok B). Parametry przeciwników, gracza i ekwipunku będą dostrajane (poziom 15 w obecnej postaci jest tymczasowy).

### Skórki
- **Rozdzielone od ekwipunku.** W menu można wybrać kolor **każdego elementu ubrania**, nieodblokowane są wygaszone. Kolory kurtek przeciwników **mogą** być użyte przez gracza (bez znacznika nad głową).
- **Wersja testowa:** wybór koloru tylko kurtki (mamy 16 gotowych kolorów atlasów, nie ma osobnych elementów: czapki, szalika, rękawic, butów, spodni). Dane skórki zrób od razu jako element → kolor, żeby rozbudowa nie wymagała zmian.
- **Docelowo (późna faza):** nowe atlasy **warstwowe** (po jednej warstwie na element, te same klatki), kolorowane osobno. Nie rysujemy tego dwa razy: teraz tylko system i dane.

### Sklep i skrzynie
- Za monety z gry. Zestawy monet, bonusy, skórki, skrzynie. W przyszłości możliwe prawdziwe pieniądze (Apple i Google wymagają własnych płatności; skrzynie losowe wymagają ujawnienia szans), **teraz nie robimy**. Skrzynie można kupić, wylosować albo dostać jako nagrodę.

### Nagrody zadań
- Ustalane przy budowie zadania. Na pewno: monety, ekwipunek, skrzynie, skórki, bonusy, odblokowanie kolejnego zadania. Zadanie ma w danych **listę nagród**.

### Ustawienia i test
- Ustawienia: wibracja, jakość grafiki (`maxGestoscEkranu`), kod zapisu (eksport i import). Strona joysticka zostaje jak jest (ikona w drugim rogu), nie przenosimy jej do ustawień.
- W menu testowym (`?test=1`) **statystyki zadań**: ile razy przegrane i po jakim czasie, żeby dostroić trudność po pokazie.

## 5. Przygotowanie pod serwer i multiplayer (krok 0, bez zmian widocznych dla Jakuba)
Z audytu: `stan.gracz` jest w 27 miejscach w 8 plikach, `Math.random()` w ok. 29 miejscach logiki, `localStorage` używany bezpośrednio w kilku plikach.
1. **Rdzeń bez canvasa i dotyku:** wydziel z `game.js` (ponad 1000 linii) logikę od wejścia, kamery i rysowania. Stan gry ma być serializowalny (da się zapisać do JSON).
2. **Lista graczy:** `stan.gracze` plus `stan.gracz` jako skrót na lokalnego (drużyny wieloosobowe w przyszłości).
3. **Losowość z ziarnem:** jeden generator zamiast `Math.random()` w logice.
4. **Stały krok czasu** zamiast zmiennego `dt`.
5. **Moduł zapisu** (`zapis.js`): dziś `localStorage`, jutro serwer, z numerem wersji formatu. Przenieś tu klucze z `ZASADY_GRY.md`.
6. **Treści jako dane z identyfikatorami:** zadania, przedmioty, skrzynie, mapy, skórki.
Po kroku 0: ten sam wynik gry co dziś (porównanie liczb jak przy E1), brak błędów w konsoli, poziomy 1–20 w obu arenach bez zmian.

## 6. Kolejność kroków
0. Rdzeń i przygotowanie (sekcja 5).
1. **Model zapisu i szkielet menu** (menu z poziomem na środku, pauza, ekran wyniku, flaga `?test=1`).
2. **System celów** na obecnych mapach (zadania jako dane).
3. **Mapa-ścieżka:** kamera, strefy zasadzek, meta, przycinanie świata do śniegu, wersja mapy 2 i przeliczanie starych map.
4. **Pierwszy poziom kampanii** z zadaniami (bez bossa): zbieranie, przedmiot i powrót, gwiazdki, samouczek, nagrody.
5. **Boss Huligan Bartek** (grafika, wachlarz, odbicie).
6. **Przetrwanie** (zegar, zamieć, nagroda, odczekanie).
7. **Ekwipunek, sklep, skrzynie, sloty bonusów, Kolega-cień, skórki (kolor kurtki).**
8. **Edytor w nowej formie** (tylko mapy: strefy, miejsca grup, przedmioty, skrzynie, przekątna opcjonalna, rozmiar po narysowaniu).
Każdy krok osobno: plan, zgoda, commit, PR, link do scalenia. Jakub musi móc zagrać jeden pełny poziom po krokach 0–5, a menu ma już być przebudowane od kroku 1.

## 7. Czego nie robić bez prośby
Dźwięku, multiplayera online, kont, prawdziwych płatności, poziomów ulepszeń ekwipunku, punktów odrodzenia, limitu czasu w zadaniach, celu „obrona obiektu”, faz bossa, typów elitarnych, atlasów warstwowych (późna faza).

## 8. Dokumenty do poprawy po kroku, którego dotyczą
`ZASADY_GRY.md` (menu, cele, bonusy-sloty, moneta, zapis, tryby), `PLAN_WDROZENIA.md` (nowe etapy i statusy, pytania otwarte), `STRATEGIA.md` (decyzje: kampania, zapis dozwolony, technologia docelowa, zmiana „każdy poziom ma swoją mapę” na „zadanie ma mapę”), `CLAUDE.md` (zapis postępów, flaga `?test=1`, link do tego briefu), `GRAFIKI.md` (atlas warstwowy, grafika bossa). Daty „stan na” zaktualizuj: dziś część dokumentów ma 26.11 mimo zmian z 1–2.12.

## 9. Pytania otwarte (nie zgaduj, zapytaj Jakuba, gdy dojdziesz do kroku)
- Długość odczekania w Przetrwaniu i dokładna nagroda.
- Liczba żyć Bartka i kryteria gwiazdek.
- Czas działania Kolegi-cienia.
- Czy minimalna wartość monety to zawsze 1.
- Maksymalna długość mapy-ścieżki (pamięć telefonu).
- Zasada wypadania przedmiotów według poziomu (stopnie czy sztuki, `PLAN_WDROZENIA.md`, krok B).

## 10. Ryzyka komercyjne (do wiadomości, bez działania teraz)
Zmiana nazwy gry przed sklepami. Płatności tylko przez Apple i Google. Konta dzieci (RODO, zgoda rodzica, usuwanie konta w aplikacji). Zapis w telefonie da się podrobić, więc przy kontach monety i zakupy musi zatwierdzać serwer.

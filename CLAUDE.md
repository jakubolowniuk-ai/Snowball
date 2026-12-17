# Snowcraft: instrukcje dla agenta

## O projekcie
Snowcraft (repozytorium Snowball) to gra na telefon w przeglądarce inspirowana klasyczną grą Flash z 1998 r. od Nicholson NY. Gracz (czerwony zawodnik) rzuca śnieżkami w drużynę przeciwników sterowaną przez komputer. Gra jest dla właściciela projektu (Jakub) i jego znajomych. **Gramy jednym zawodnikiem po stronie gracza** (wyjątek: bonus Sojusznik daje zawodnika sterowanego przez komputer).

## Dokumenty (przeczytaj, co dotyczy zadania)
- `docs/BRIEF_DLA_AGENTA.md`: decyzje Jakuba z 2–4.12 (kampania, zadania, menu, ekwipunek, sklep, Przetrwanie, rdzeń pod multiplayer). **Czytaj przy każdym zadaniu.** Gdy jest sprzeczny z innymi dokumentami, wygrywa brief (m.in. zapis postępów jest już dozwolony). Plan kroków: `docs/PLAN_WDROZENIA.md`, sekcja „Plan według briefu z 4.12”.
- `docs/ZASADY_GRY.md`: jak gra działa dziś (mechanizmy, typy przeciwników, bonusy, tryby). **Czytaj przy każdym zadaniu dotyczącym rozgrywki.**
- `docs/INSTRUKCJA_WDRAZANIA.md`: jak pracujemy krok po kroku, testy, numer wersji, który dokument poprawić. **Czytaj przy każdym zadaniu z kodem.**
- `docs/PLAN_WDROZENIA.md`: etapy ze statusem, kroki (edytor map), pytania otwarte.
- `docs/STRATEGIA.md`: cel, zasady architektury, decyzje, czego nie robimy.
- `docs/GRAFIKI.md`: skala, kotwice, pliki grafik, umowa dla nowych grafik.
- `config.js`: wszystkie liczby rozgrywki (jedyne miejsce, gdzie są wartości).
- `docs/terrain-renderer.md`, `docs/walls-renderer.md`, `docs/ice-wall-renderer.md`, `docs/forest-renderer.md`, `docs/ground-renderer.md` (podłoża zimowe: kamień, asfalt, trawa, błoto, krok D): specyfikacje wyglądu terenu, ścian, ścian lodowych, lasu i podłoży (z ustaleniami Jakuba na początku), obrazy w `docs/terrain-reference/`.
- `podloza.js` (śnieg z paczki: `rysujSnieg`, ścieżki i grunty zimowe: `rysujSciezkeZimowa`, zaśnieżenie: `rysujZasniezenie`; w grze i edytorze), `podlozaDekoracje.js` (dekoracje podłoża: kępy, kałuże, zaspy; tylko w grze), `platki.js` (płatki śniegu na ekranie) i `dane/podloza.js`: spis plików podłoży zimowych (kafle, kamienie, sprite'y) z rozmiarami w jednostkach i liczby wyglądu.
- `mapy/*.js`, `dane/dekoracje.js`, `dane/teren.js` i `dane/sciany.js`: układ plansz (świat, teren, dekoracje, stanowiska, starty) i opis dekoracji (rozmiar, kolizja). Nowe mapy i dekoracje idą tam, nie do `config.js`.
- `editor.html`, `edytor.js`, `edytorTeren.js` (narzędzia terenu), `edytorDekoracje.js` (dekoracje), `edytorStart.js` (stanowiska, starty, rozmiar świata, przekątna, ostrzeżenia), `edytorCele.js` (meta, przedmiot, rzeczy, strefy zasadzek, miejsca wejścia grup), `edytorPlik.js` (zapis roboczy, eksport, import, zagraj), `edytor.css`: edytor map (osobna strona, nie ładuje game.js). Wspólne stałe gry i edytora są w `podstawy.js`; edytor ma własny numer `?v=` w `editor.html`.
- `manifest.webmanifest`, `sw.js` (service worker: pliki w pamięci telefonu, offline), `pwa.js` (rejestracja), `assets/ikony/`: PWA, czyli gra i edytor jako jedna aplikacja do zainstalowania (etap 7).
- `sciany.js` (ściany śnieżne i zaspy, warstwa ścian w grze), `scianyLod.js` (wnętrze ściany lodowej, znak `l`), `las.js` (las i krzaki, znaki `1`..`7`; dane `dane/las.js`, grafiki `assets/las/`), `rdzen.js` (stan gry, postacie, śnieżki, trafienia, ruch, krok logiki `aktualizuj`; zapis stanu do JSON), `losowosc.js` (losowość z ziarnem: `los()`), `zapis.js` (jedyne miejsce zapisu w telefonie, kod zapisu), `kampania.js` (postęp kampanii, nagrody, powtórki; bez ekranu), `cele.js` (cele zadań: warunek wygranej), `strefy.js` (strefy zasadzek: grupy przeciwników), `przetrwanie.js` (Przetrwanie: nowi przeciwnicy co chwilę, nagroda za czas), `menu.js` (menu główne, Ustawienia, statystyki zadań, Przetrwanie i Szybka misja), `sloty.js` (wybór bonusów przed planszą), `ekwipunek.js` (ekwipunek: statystyki, kieszenie, zapis; dane `dane/przedmioty.js`), `ekwipunekEkran.js` (ekran ekwipunku w menu), `sklep.js` (sklep i skrzynie: zakupy, losowanie zawartości), `sklepEkran.js` (ekran sklepu w menu), `skorki.js` (skórki: odblokowanie i wybór koloru kurtki; dane `dane/skorki.js`), `skorkiEkran.js` (ekran skórek w menu), `wynik.js` (ekran wyniku po planszy), `dialog.js` (dialogi fabuły z twarzami postaci; postacie `dane/postacie.js`), `pauza.js` (pauza), `samouczek.js` (podpowiedzi w pierwszym zadaniu), `dane/zadania.js` (zadania i poziomy kampanii), `ekran.js` (płótno, skalowanie, `stan.widok`), `warstwaTla.js` (warstwa tła wokół kamery), `kawalki.js` (teren w kawałkach blisko kamery), `wypiekanie.js` (mapy wypieczone: kawałki terenu i ścian z obrazków `assets/mapy/<mapa>/<podpis>/`, spis `dane/wypieczone.js`, narzędzie `narzedzia/wypiecz.js`; **po każdej zmianie mapy wypiecz ją od nowa**), `input.js` (dotyk, pad, celowanie), `game.js` (pętla ze stałym krokiem i start).
- `docs/archiwum/`: stare plany i wykonane prompty, nieaktualne, tylko historia.

## Jak ze mną pracować (Jakub)
- Piszemy po polsku. Komentarze w kodzie też po polsku, proste i krótkie.
- Jakub dopiero uczy się programowania. Każdy nowy termin techniczny wyjaśnij jednym zdaniem przy pierwszym użyciu.
- Pracuj małymi krokami. Jeden krok = jedna działająca rzecz, którą Jakub może sprawdzić na telefonie. Nie rób wielu funkcji naraz.
- Przed większą zmianą pokaż krótki plan (kilka punktów) i poczekaj na zgodę.
- Jeśli widzisz słaby punkt pomysłu lub błąd w założeniach, powiedz to wprost, bez łagodzenia.
- Dawaj gotowy, działający kod, a nie podpowiedzi. To jest jego własny projekt, nie ćwiczenie.
- Nie dodawaj funkcji, o które nikt nie prosił. Zapytaj, gdy coś jest niejasne.
- Po każdym działającym kroku zrób commit (zapis zmian w historii) z krótkim opisem po polsku, wypchnij gałąź, załóż pull request do `main` i **na końcu odpowiedzi zawsze podaj link do scalenia**. Powiedz Jakubowi, jak sprawdzić grę.

## Technologia
- Czysty HTML, CSS i JavaScript. Bez frameworków i bez narzędzi budowania. Rysowanie na `<canvas>` (element HTML do rysowania grafiki 2D).
- Brak serwera. Hosting: GitHub Pages (darmowy hosting plików statycznych). Gra musi działać po otwarciu `index.html` bez żadnej dodatkowej konfiguracji. Dlatego dane w osobnych plikach mają postać plików `.js` (np. `MAPY.arena_1 = {...}`), nie `.json`: przeglądarka nie wczyta pliku JSON otwartego z dysku.
- **Przy każdej zmianie pliku `.js` lub `.css` podbij numer wersji `?v=` we wszystkich odnośnikach w `index.html`**, inaczej telefon może używać starych, zapamiętanych plików. Gdy zmienia się zawartość grafiki (ten sam plik), podbij też `WERSJA_GRAFIK` w `sw.js` (grafiki service worker bierze najpierw z pamięci telefonu).
- Sterowanie dotykiem przez Pointer Events (jedno API na dotyk i mysz). **Obsługuj wiele dotknięć naraz** (każdy palec po `pointerId`), bo gracz używa dwóch palców naraz. Wyłącz przewijanie i powiększanie gestem na canvasie (`touch-action: none`).
- Pole gry ma **stałe proporcje 2:1** (`ASPECT` w `config.js`) i jest skalowane tak, żeby mieściło się w ekranie telefonu w poziomie. Tło wychodzi poza pole gry i wypełnia resztę ekranu. Wszystkie rozmiary liczymy względem szerokości pola gry, nie pikseli ekranu. Uwzględnij `devicePixelRatio` (ostrość). Gra tylko w poziomie, w pionie komunikat "Obróć telefon".
- Wszystkie liczby wpływające na rozgrywkę (czasy, prędkości, zasięgi, limity) trzymaj w `config.js`, z komentarzem po polsku. Dokumenty opisują mechanizmy i nazwy pól, nie przepisują wartości.
- Struktura plików ma być prosta, kilka małych plików zamiast jednego wielkiego. Logika (`rdzen.js`, `cele.js`, `strefy.js`, `przetrwanie.js`, `ai.js`, `bonusy.js`, `lupy.js`, `stanowiska.js`, `przeszkody.js`, `wiezyczki.js`) nie używa canvasa ani dotyku i losuje tylko przez `los()`, nigdy `Math.random()`. Stan gry ma dać się zapisać do JSON: obiekty wskazują się numerami (`id`), nie same sobą.
- Grafiki rysujemy własne i nie kopiujemy grafik z oryginału.

## Czego nie robić bez prośby Jakuba
- Dźwięku, multiplayera online, kont, prawdziwych płatności, drużyny kilku zawodników. Zapis postępów jest dozwolony (brief 4.12), zawsze przez `zapis.js`.
- Typów elitarnych (kolory 11–15) i kroków z `docs/PLAN_WDROZENIA.md`, o które Jakub nie poprosił.
- Odpowiedzi na pytania otwarte z planu: to decyzje Jakuba.

## Definicja "gotowe"
Krok jest gotowy, gdy: działa na telefonie po otwarciu linku z GitHub Pages, nie ma błędów w konsoli, zmiany są zapisane commitem i scalone przez pull request, a Jakub wie, jak je sprawdzić.

# Snowcraft: instrukcja wdrażania

Stan na 4.12.2026. Ten dokument mówi **jak pracujemy**: od pomysłu na czacie do działającej zmiany na telefonie. Dla agenta (Claude Code) i dla Jakuba.

## Mapa dokumentów
| Plik | Co zawiera | Kiedy czytać |
|---|---|---|
| `CLAUDE.md` | krótkie zasady pracy dla agenta i mapa dokumentów | agent czyta zawsze |
| `docs/ZASADY_GRY.md` | jak gra działa dziś (mechanizmy) | zadanie dotyczy rozgrywki |
| `docs/STRATEGIA.md` | cel, zasady architektury, decyzje, czego nie robimy | większe zmiany, nowe etapy |
| `docs/PLAN_WDROZENIA.md` | etapy ze statusem, kroki, pytania otwarte | wybór następnego kroku |
| `docs/INSTRUKCJA_WDRAZANIA.md` | ten plik | zawsze przy pracy nad krokiem |
| `docs/GRAFIKI.md` | skala, kotwice, pliki grafik, umowa dla nowych grafik | zadanie dotyczy grafik |
| `config.js` | **wszystkie liczby rozgrywki** | strojenie |
| `mapy/*.js`, `dane/dekoracje.js`, `dane/teren.js`, `dane/sciany.js` | układ plansz (mapy), opis dekoracji, wygląd terenu i ścian | zmiany plansz, edytor map |
| `docs/terrain-renderer.md`, `docs/walls-renderer.md` | specyfikacje wyglądu terenu i ścian (ustalenia na początku) | zmiany wyglądu terenu i ścian |
| `docs/archiwum/` | stare plany i wykonane prompty | tylko do historii |

## Zasady pracy
1. **Rozmowa po polsku**, komentarze w kodzie po polsku, krótko. Każdy nowy termin techniczny wyjaśniony jednym zdaniem przy pierwszym użyciu (Jakub uczy się programowania).
2. **Małe kroki.** Jeden krok = jedna działająca rzecz do sprawdzenia na telefonie.
3. **Plan przed większą zmianą.** Kilka punktów, potem czekamy na zgodę Jakuba. Gdy Jakub zgodzi się na kilka kroków naraz, każdy krok i tak ma osobny commit.
4. **Słabe punkty mówimy wprost**, bez łagodzenia.
5. **Gotowy kod, nie podpowiedzi.** Nic ponad prośbę. Gdy coś jest niejasne, pytamy.
6. **Liczby tylko w `config.js`.** Dokumenty opisują mechanizmy i podają nazwy pól, nie przepisują wartości (inaczej się rozjeżdżają). Wyjątek: tabele planu (np. poziomy 1–20) jako zapis decyzji.

## Krok po kroku
1. **Przeczytaj** `CLAUDE.md`, potrzebne dokumenty z mapy i kod, którego dotyczy zmiana.
2. **Plan** (gdy zmiana jest większa niż poprawka jednej liczby) i zgoda Jakuba.
3. **Zmiana w kodzie**, liczby w `config.js` z komentarzem po polsku.
4. **Numer wersji:** przy każdej zmianie pliku `.js` albo `.css` podbij `?v=` we wszystkich odnośnikach w `index.html` (np. `?v=24` → `?v=25`). Bez tego telefon może używać starych, zapamiętanych plików. PWA (`sw.js`): kod (HTML, JS, CSS, dane, mapy) service worker pobiera najpierw z internetu, więc `?v=` działa jak dotąd. Grafiki bierze najpierw z pamięci telefonu: gdy zmieniasz zawartość istniejącej grafiki, podbij `WERSJA_GRAFIK` w `sw.js` (nowe pliki grafik nie wymagają zmiany). Nowe skrypty dopisane do `index.html` albo `editor.html` service worker znajdzie sam.
5. **Test w przeglądarce** (niżej) i brak błędów w konsoli.
6. **Dokumenty:** popraw te, których dotyczy zmiana (tabela niżej).
7. **Commit** z krótkim opisem po polsku, jeden na krok.
8. **Wypchnięcie i pull request** do `main` (prośba o scalenie zmian). Link do scalenia podawaj Jakubowi **zawsze** na końcu skończonego zadania.
9. **Jak sprawdzić:** napisz Jakubowi, co i gdzie zobaczyć na telefonie (np. `poziomStartowy: 8`, Wielka arena).

**Gotowe** = działa na telefonie po otwarciu linku z GitHub Pages, bez błędów w konsoli, zmiana jest w commicie i scalona, Jakub wie, jak ją sprawdzić.

## Który dokument poprawić
| Zmiana | Popraw |
|---|---|
| Tylko liczba w `config.js` | nic (komentarz w `config.js`, jeśli zmienia sens) |
| Nowe albo zmienione zachowanie gry | `ZASADY_GRY.md` |
| Krok z planu zrobiony | `PLAN_WDROZENIA.md` (status, krótki wpis w „co jest zrobione”) |
| Nowa decyzja Jakuba | `STRATEGIA.md` (tabela decyzji), a jeśli zmienia plan, też `PLAN_WDROZENIA.md` |
| Nowe pytanie albo odpowiedź na pytanie otwarte | `PLAN_WDROZENIA.md` (pytania otwarte) |
| Nowa grafika albo zmiana skali | `GRAFIKI.md` |
| Zmiana sposobu pracy | ten plik i, jeśli trzeba, `CLAUDE.md` |

## Gałęzie i scalanie
- Agent pracuje na swojej gałęzi, wypycha ją i zakłada pull request do `main`. Jakub scala go na GitHubie („Merge pull request”, „Confirm merge”). GitHub Pages odświeża się w 1–2 minuty.
- Gdy pull request z gałęzi jest już scalony, następna praca zaczyna się od aktualnego `main` i ma nowy pull request.
- Agent nie scala sam i nie wypycha do `main`.

## Testowanie
**Tryb testowy:** otwórz raz `index.html?test=1` (telefon zapamięta), wtedy w menu są „Mapy testowe” (z „📊 Statystykami” zadań) i „Edytor map”. `?test=0` wyłącza.

**Narzędzia w `config.js`:**
- `poziomStartowy`: poziom domyślnie ustawiony w „Mapach testowych” (po testach wróć do 1). W grze poziom wybiera się też przyciskami − / + w okienku.
- `bonusy.wymusTyp`: id bonusu, każdy nowy bonus jest tego typu (po testach `null`).
- Mapa z edytora: w edytorze ☰ → „Zagraj tę mapę” otwiera `index.html?mapa=robocza` (mapa przekazana przez pamięć strony). Adres z `?mapa=nazwa` startuje grę od razu w trybie tej mapy, bez menu.
- **Nowa mapa od Jakuba:** Jakub eksportuje plik (☰ → „Eksportuj plik”) i wysyła go w czacie. Plik trafia do `mapy/<id>.js` i do `index.html` oraz `editor.html` jako `<script>`; nazwę mapy przypisuje się trybowi albo poziomowi zgodnie z planem.
- Edytor map: `editor.html` (np. `editor.html?mapa=p1_park`). W edytorze ☰ → „Zagraj tę mapę” albo „Wróć do gry”; w grze menu → „Edytor map”. Mapy robocze z edytora są też na liście „Map testowych” (✱).
- **Mapy wypieczone** (`wypiekanie.js`, krok W1): teren i ściany z lasem mapy z `dane/wypieczone.js` gra wkleja z obrazków (`assets/mapy/<mapa>/<podpis>/`: `t_k_w.webp` teren, `s_k_w.webp` ściany, `g_k_w.png` głębia ścian do zasłaniania postaci), zamiast je liczyć. **Po każdej zmianie mapy (teren, ściany, rozmiar) i po zmianie rysowania terenu, ścian albo lasu wypiecz mapy od nowa**: `node narzedzia/wypiecz.js <mapa>` albo `--wszystkie` (narzędzie otwiera grę w Chromium z Playwright, usuwa stary katalog mapy i zapisuje spis). Zmiana rysowania: najpierw podbij `WYPIECZONE.wersja`. Nieaktualny wypiek nie psuje gry: podpis się nie zgadza i gra buduje mapę jak dawniej (wolniej). Adres z `?bezWypieku=1` wyłącza wypiek (porównania); z dysku (`file://`) gra zawsze buduje sama. Dekoracje podłoża w wypieku są w pełnej jakości. Edytor (krok W4) ostrzega w pasku informacji, gdy teren, las albo rozmiar wypieczonej mapy różni się od wypieku (`uwagaWypieku` w `edytorStart.js`, podpis z `liczPodpisMapy`); dekoracje, cele i starty nie wymagają nowego wypieczenia. Kawałek ścian przy brzegu świata ma mniejsze płótno: budowniczy oddaje wtedy jego rozmiar (`w`, `h`), inaczej `kawalki.js` rozciągnąłby go do pełnego kawałka.
- Adres z `?fps=1`: licznik płynności w rogu ekranu (klatki na sekundę, czas klatki, logiki i rysowania w ms, gęstość płótna, najdłuższy krok budowy kawałka terenu na tej mapie). Czas rysowania to tylko wydanie poleceń, prawdziwy koszt malowania widać w czasie klatki. Można łączyć: `?mapa=p1_park&fps=1`.
- Start mapy pokazuje „Ładowanie…”, dopóki nie są gotowe kawałki terenu i ścian wokół kamery (`widokGotowy` w `warstwaTla.js`). Kawałki buduje się z limitem czasu na klatkę (`CONFIG.budowaKawalkow`: w grze i przy ładowaniu), ciężkie kroki są generatorami (funkcja `function*`, która oddaje sterowanie przez `yield` i wraca w następnej klatce). Nowy ciężki krok rysowania terenu pisz tak samo, z `yield` co kawałek pracy.
- Adres z `?mapa=nazwa` (np. `index.html?mapa=p1_park`): gra startuje od razu na tej mapie, w jej trybie.
- Dane zapisane w telefonie (monety, zapas, strona joysticka, mapy robocze): tylko przez `zapis.js`, klucze w `ZASADY_GRY.md`, „Dane zapisane w telefonie”. Po zmianie formatu zapisu podbij `WERSJA_ZAPISU` i dopisz przeliczenie starego zapisu w `wczytajZapis`. W teście można je czyścić `localStorage.clear()`.
- `tryby.wielkaArena.czasDoZwezania`: duża liczba wyłącza zamieć na czas testu długich poziomów.

**Test porównawczy (agent, przy zmianach logiki, które nie mają zmieniać gry):** przebieg ze stałym ziarnem (`zacznijPoziom(stan, poziom, ziarno)`) i stałymi ruchami gracza, kroki `aktualizuj(1 / 60)` wywoływane w teście, zapis pozycji, trafień i liczby śnieżek po każdym kroku; ten sam przebieg przed zmianą i po niej ma dać identyczne liczby. Zapis stanu: `zapisStanu()` w połowie przebiegu, `wczytajStan()` i dalszy przebieg ma wyjść taki sam jak bez wczytania. Logika losuje tylko przez `los()` (`losowosc.js`), nigdy przez `Math.random()`.

**Test w przeglądarce (agent):** Chromium z Playwright otwiera `index.html` z dysku (albo z `?mapa=nazwa`, albo przez „Mapy testowe”), sprawdza konsolę. Service worker (PWA) działa tylko przez https albo lokalny serwer (`python3 -m http.server`), nie z dysku. Zrzuty ekranu z testów zapisuj poza repozytorium. Przez `page.evaluate` można zmieniać `CONFIG` przed startem, sprawdzać `stan` (np. `stan.przeciwnicy`, `stan.sniezki`) i podmieniać funkcje, żeby zapisywać zdarzenia (np. każdy rzut z odległością). Przed oddaniem zmiany: wszystkie poziomy 1–20 w obu arenach po kilka sekund bez błędów w konsoli.

**Strojenie celności (rozrzut):** przeciwnik celuje w punkt gracza z błędem losowym w kole o promieniu `rozrzut`. Śnieżka trafia, gdy jej tor przechodzi bliżej niż ok. 0,038 od środka gracza (promień postaci plus śnieżki), także gdy punkt celu jest za graczem. Dlatego prosty wzór P ≈ (0,038 / rozrzut)² zaniża wynik. Rozrzut dobieramy symulacją Monte Carlo (wiele losowych rzutów, liczymy odsetek trafień): punkty odniesienia 0,111 ≈ 30%, 0,084 ≈ 40%, 0,075 ≈ 45%, 0,058 ≈ 60%, 0,052 ≈ 70%, 0,049 ≈ 75%, 0,047 ≈ 80%, 0,038 ≈ 99% (gracz stoi, odległość rzutu ma mały wpływ).

**Test na telefonie (Jakub):** po scaleniu otwórz link z GitHub Pages. Gdy zmiany nie widać, odśwież stronę (numer `?v=` powinien to załatwić). Sama strona HTML bywa pamiętana do 10 minut: link do sprawdzenia ma dopisane `?v=` aktualnej wersji. Zainstalowana aplikacja (PWA) przy uruchomieniu z internetem pobiera nowy kod sama (service worker zawsze pyta serwer, `cache: "no-cache"`). Po zmianie `sw.js` nowa wersja service workera działa od drugiego otwarcia.

## Jak pisać prośby do agenta
- Wystarczy opis po polsku, co ma się zmienić i jak to poznać w grze. Agent sam pokaże plan.
- Dobrze działa: „Zrób krok X z PLAN_WDROZENIA.md”, „Sprawdź, dlaczego na poziomie 6 w Wielkiej arenie…”, „Ustalamy, niczego nie przerabiaj”.
- Gdy coś w grze wygląda źle, opisz: tryb (Arena/Wielka arena), poziom, kto (kolor), co robi i co powinien robić.

## Przed większym etapem
- Przejrzyj pytania otwarte w `PLAN_WDROZENIA.md` dotyczące tego etapu.
- Sprawdź, czy zasady z `STRATEGIA.md` (np. pliki danych jako `.js`) są zachowane w planie kroku.

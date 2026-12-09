# Snowcraft: zasady gry (jak gra działa dziś)

Stan na 5.12.2026. Ten dokument opisuje **mechanizmy**. Dokładne liczby są tylko w `config.js` (w nawiasach podane są nazwy pól). Gdy zmieniasz zachowanie gry, popraw ten dokument. Gdy zmieniasz tylko liczbę w `config.js`, tego dokumentu nie trzeba ruszać.

## Ogólnie
- Gracz steruje jednym czerwonym zawodnikiem (zawsze zaznaczony niebieskim pierścieniem pod stopami). Przeciwnicy to drużyna sterowana przez komputer, w kurtkach w kolorze swojego typu. Wyjątek po stronie gracza: bonus Sojusznik.
- **Wygrana:** wyeliminowani wszyscy przeciwnicy, także ci czekający w kolejce. Gdy leżą łupy, najpierw `lupy.czasZbierania` s na zbieranie (napis „Zbierz łupy: N”, przycisk „Dalej ▶” kończy wcześniej, zebranie wszystkich też). **Przegrana:** wyeliminowany zawodnik gracza. Po końcu poziomu napis przez `czasNapisuKonca` s, potem ekran wyniku (niżej).
- **Ekran wyniku** (`wynik.js`): „Wygrana!” albo „Przegrana”, nazwa zadania (albo mapa i poziom), za wygrane zadanie gwiazdki (według trafień gracza: kryteria w zadaniu albo `gwiazdki` w `config.js`), monety i bonusy zebrane na tej planszy, przyciski „Jeszcze raz” i „Menu”, a w Mapach testowych po wygranej „Następny poziom”. Plansza za ekranem stoi.
- **Pauza** (`pauza.js`): przycisk ⏸ w prawym górnym rogu w trakcie planszy, a także sama, gdy aplikacja idzie w tło. „Wróć do gry” = ta sama plansza dalej, „Wyjdź” = przegrana i menu.
- Gra tylko w poziomie (w pionie komunikat „Obróć telefon”). Pole gry ma proporcje 2:1 (`ASPECT`), wszystkie rozmiary są ułamkami szerokości pola, w kodzie pole ma 1000 jednostek szerokości.
- Gra i edytor map to jedna aplikacja do zainstalowania na telefonie (PWA): pełny ekran, działa bez internetu po pierwszym uruchomieniu. W zainstalowanej aplikacji obraz jest oddalony (`skalaWidokuPWA`), w przeglądarce bez zmian. Menu: „🛠️ Edytor map”; w edytorze (☰) „⬅️ Wróć do gry”.
- **Edytor:** ostrzeżenia (znak na mapie, pytanie przed grą i eksportem), gdy start albo stanowisko leży poza światem, w przeszkodzie, na ścianie albo zaspie, po złej stronie przekątnej, albo start gracza jest za blisko przeciwników. Przycisk „✂️ Przytnij do śniegu” (zakładka Start, mapa bez przekątnej) zmniejsza świat do tego, co narysowano, co ćwierć pola i bez zapasu.
- **Menu:** na środku karta bieżącego poziomu kampanii z listą zadań (✓ wykonane, podświetlone następne, „wkrótce” bez treści) i przyciskiem „Graj” (następne zadanie). Po lewej Ustawienia, Ekwipunek i Sklep, po prawej Szybka misja, Przetrwanie i Multiplayer (z 🔒 na razie nieaktywny).
- **Przetrwanie** (krok 6, `przetrwanie.js`, liczby w `config.js` → `przetrwanie`):
  - Na wielkiej mapie (`przetrwanie.mapa`) co `odstepMin`–`odstepMax` s wchodzi nowy przeciwnik, zawsze z lewego górnego rogu świata (losowo w kwadracie `rozrzutWejscia`; przy zamieci róg zwężonego świata).
  - Typy przeciwników zależą od poziomu kampanii (`typyPoziomow`). Limit żywych naraz `maxNaraz` (0 = bez limitu). Starsi wyeliminowani znikają ponad `maxLezacych`.
  - Po `czasDoZwezania` s przychodzi zamieć. Na górze ekranu jest licznik czasu.
  - Koniec, gdy gracz padnie albo wyjdzie z pauzy. Nagroda w monetach rośnie z czasem (`monetyNaMinute`, `wzrostNagrody`); zapisujemy rekord.
  - Potem trzeba odczekać `odczekanieMinut`; przejście na kolejny poziom kampanii zeruje czekanie, a w trybie testowym czekania nie ma.
- **Szybka misja** (krok 6): losowe wykonane zadanie bieżącego poziomu, raz dziennie (w trybie testowym bez limitu). Wygrana daje monety z nagród zadania razy `szybkaMisja.mnoznikNagrody`, bez gwiazdek i bez postępu. Monety w nagłówku.
- **Kampania** (`dane/zadania.js`, `kampania.js`): `KAMPANIA` to lista poziomów, każdy z listą zadań. Zadanie ma nazwę, mapę, napis fabuły (`fabula`), cel (`cel.typ`: `eliminacja` = wyeliminuj wszystkich, `meta` = dojdź do mety, `zbieranie` = zbierz `cel.ile` rzeczy, `przedmiot` = zdobądź przedmiot i wróć na start; warunek wygranej w `cele.js`), skład przeciwników (`sklad`, jak wpis `skladPoziomow`), modyfikatory (`zamiec`, `gubienie`, `spowolnienie`), listę nagród (`nagrody`: monety, bonusy) i kryteria gwiazdek (`gwiazdki`, brak = `CONFIG.gwiazdki`). Przed zadaniem karta z napisem fabuły i „Start” (przy „Jeszcze raz” bez karty). Zadanie z dialogiem (`dialogPrzed`, `dialogPo`: linie `{ kto, tekst }`, postacie w `dane/postacie.js`, okienko `dialog.js`) zamiast karty pokazuje rozmowę z twarzami postaci (bohater po lewej, rozmówca po prawej; dotknięcie dymku albo „Dalej” = następna linia, „Pomiń”, „Wróć”), a po wygranej rozmowę nad ekranem wyniku (bez niej w Szybkiej misji). Cel `przedmiot` może mieć `cel.nazwa` i `cel.ikona` (napis „🧢 Zdobądź czapkę”). Zadania robi się po kolei. Nagrody z listy tylko za pierwsze wykonanie (gdy zapas bonusu z nagrody jest pełny, zamiast niego wpada losowy inny bonus z niepełnym zapasem; przepada tylko, gdy wszystkie są pełne); na ekranie wyniku wiersz „Nagroda za zadanie”. Wykonane zadanie można powtórzyć raz dziennie (dzień = data w telefonie, od północy); start powtórki zużywa dzisiejszą próbę, także gdy przegrana. Zablokowane ma w menu dopisek „(jutro)”. W trybie testowym bez limitu. Wygrana zalicza zadanie i zapamiętuje najlepsze gwiazdki (widać je na liście zadań). Wyjście z pauzy albo zamknięcie aplikacji w trakcie zadania liczy się jako przegrana (zamknięcie: przy następnym uruchomieniu). Po zaliczeniu wszystkich zadań poziomu odblokowuje się następny poziom.
- **Samouczek** (`samouczek.js`, zadanie z `samouczek: true`, dziś „Wygrać z ekipą”): najpierw pulsujący pierścień przy joysticku i napis „Przesuń, żeby chodzić” (znika, gdy gracz odejdzie o `samouczek.odlegloscRuchu`), potem pierścień przy najbliższym przeciwniku i „Przytrzymaj tu i puść, żeby rzucić” (znika po rzucie). Do tego czasu przeciwnicy stoją. Potem, gdy na planszy pojawi się moneta albo bonus, pierścień przy najbliższym i „Traf śnieżką, żeby zabrać” (znika po pierwszym zebraniu: `stan.samouczek.zbior`). Tylko za pierwszym razem (`ZAPIS.kampania.samouczek`; stary zapis z wykonanym zadaniem = przerobiony); Ustawienia → Samouczek „Pokaż od nowa”.
- **Cel „meta”** (zadanie „Dojść do szkoły”, Wielka arena 1): mapa ma pole `meta` (x, y jak start gracza, wpisane ręcznie do czasu edytora w kroku 3). Gracz wygrywa, gdy stanie na mecie (bliżej niż `meta.promien`), przeciwników można ominąć; łupów się wtedy nie zbiera. Meta to pulsujący złoty krąg z flagą (znak zastępczy do czasu grafiki szkoły), a gdy jest poza ekranem, złota strzałka przy krawędzi. W Mapach testowych meta jest niewidoczna. Zamieć działa w zadaniu tylko z modyfikatorem `zamiec`.
- **Cel „zbieranie”** (zadanie „Zebrać rzeczy”, Wielka arena 1): mapa ma listę `rzeczy` (x, y), które na starcie leżą na ziemi jako łupy typu „rzecz”; pierwszych `cel.zPrzeciwnikow` przeciwników niesie po jednej (mały zeszyt nad głową) i upuszcza ją przy eliminacji. Rzecz zbiera się trafieniem śnieżką (`rzeczy.promien`), jak monetę. Licznik „📒 2/5” na górze ekranu, niebieskie strzałki do rzeczy poza ekranem. Wygrana od razu po zebraniu `cel.ile` (przeciwników nie trzeba eliminować). Znak zastępczy: niebieski zeszyt (do czasu grafiki).
- **Cel „przedmiot”** (zadanie „Zdobyć przedmiot”, Wielka arena 1): mapa ma pole `przedmiot` (x, y). Przedmiot (plecak) leży na ziemi i podnosi się go trafieniem śnieżką; gracz niesie go nad głową, a meta pojawia się na jego starcie (flaga „Start”, złota strzałka). Wygrana, gdy gracz z przedmiotem stanie na starcie. Pomarańczowa strzałka do leżącego przedmiotu, podpowiedź „🎒 Zdobądź plecak” / „🎒 Wróć na start!” na górze ekranu. Modyfikatory: `spowolnienie` (z przedmiotem prędkość razy `przedmiot.mnoznikPredkosci`), `gubienie` (każde trafienie gracza: przedmiot spada w odległości `przedmiot.odrzut` w losowym kierunku i trzeba go znowu trafić). Znak zastępczy: pomarańczowy plecak.
- **Strefy zasadzek** (`strefy.js`, krok 3b): mapa ma `strefy` (prostokąty: `id`, `x`, `y` lewego górnego rogu, `szer`, `wys`) i `wejscia` (`id`, `x`, `y`), ułamki szerokości pola; w grze niewidoczne. Zadanie ma `grupy`: `{ strefa, wejscie, sklad, powrot }`. Gdy gracz wejdzie w strefę, grupa wychodzi z wejścia (kółko o promieniu `strefy.rozrzutGrupy`, od razu na planszy, bez limitu `maxNaraz`) i idzie na gracza. Każda grupa wychodzi raz. Grupy z `powrot: true` działają dopiero, gdy gracz niesie przedmiot (droga powrotna ma własne strefy). Skład na start (`sklad`) może być pusty. Brakująca strefa albo wejście = błąd w konsoli. Wielka arena 1 ma strefy S1–S4 i wejścia W1–W4. W edytorze strefy, wejścia, metę, przedmiot i rzeczy stawia się w zakładce Cele (`edytorCele.js`); kto wychodzi ze strefy, zapisuje się w zadaniu (`dane/zadania.js`), nie w mapie. Rozmiar świata (co ćwierć pola, najwyżej 8 pól powierzchni) i przekątną ustawia zakładka Start.
- **Skrzynie na mapie** (krok 8a): mapa ma `skrzynie` (`x`, `y`, `rodzaj`: `mala`, `duza`, `wielka` z `sklep.skrzynie`). Mapa może też podać `rzeczy` (ile rzeczy do zadania jest w skrzyni). Na każdej planszy z tą mapą (każde zadanie, każdy tryb, także powtórka; decyzja Jakuba 8.12) stoją jako łup typu `skrzynia` (ikona emoji, `skrzyniaNaMapie.promien`). Śnieżka gracza albo sojusznika rozbija ją, a zawartość (jak ze skrzyni w sklepie, losowana przez `los()`) wypada dookoła w odległości `skrzyniaNaMapie.rozrzut` jako łupy do zebrania trafieniem: monety, bonusy, przedmioty ekwipunku (łup `ubranie`, ikona emoji; przedmiotu, który już leży na planszy, nie losujemy drugi raz) i, w zadaniu z celem zbieranie, rzeczy. Zebrane monety, bonusy (do zapasu i na pasek) i przedmioty pokazuje ekran wyniku. Nierozbita skrzynia po wygranej w celu eliminacji daje czas na zbieranie jak inne łupy. W edytorze: zakładka Cele → „📦 Skrzynia”, przy zaznaczonej „🔁 Rodzaj” i „📒 Rzeczy” (0–5). Mapa `test_oslony` ma po jednej skrzyni każdego rodzaju.
- **Ustawienia:** wibracja (wł./wył.), jakość grafiki (niska, średnia, wysoka: ostrość płótna, `gestoscJakosci`, wysoka = `maxGestoscEkranu`), kod zapisu: „Pokaż mój kod” kopiuje cały zapis jako tekst (`SB1:…`), „Wczytaj kod” zastępuje zapis w tym telefonie (po pytaniu). Kodem można przenieść postępy np. z Safari do zainstalowanej aplikacji.
- **Tryb testowy:** adres z `?test=1` włącza go i telefon to zapamiętuje (`?test=0` wyłącza). Pokazuje w menu „🗺️ Mapy testowe” (w ich okienku „📊 Statystyki”: dla każdego zadania wygrane, przegrane i czasy ostatnich przegranych, `statystykiCzasow`) i „🛠️ Edytor map”. Mapy testowe: lista wszystkich map (z plików `mapy/*.js` i wersje robocze z edytora w tym telefonie, oznaczone ✱) i wybór poziomu startowego (− / +). Przy mapie: rozmiar w polach gry i „przekątna”. Po wygranej „Następny poziom” na ekranie wyniku daje następny poziom na tej samej mapie.

## Sterowanie
- **Ruch: joystick (pad)** w prawym albo lewym dolnym rogu ekranu. W drugim rogu mała ikona (na wysokości środka pada): jej dotknięcie przenosi pad na tę stronę, a ikona przechodzi na drugą (wybór zapamiętany w telefonie). Dotyk ikony nie celuje. Gałka idzie za kciukiem (nie wychodzi poza podstawę, palec może). Pad wybiera tylko kierunek: po przekroczeniu strefy martwej (`strefaMartwaPadu`) zawodnik idzie zawsze z pełną prędkością `predkoscZawodnika`. Puszczenie zatrzymuje zawodnika. W strefie pada dotyk steruje ruchem, nie celuje.
- **Rzut:** drugi palec dotyka dowolnego punktu planszy. Znacznik celu jest pod palcem, cienka linia łączy go z zawodnikiem. Przytrzymanie ładuje siłę (do `MAX_CHARGE` s), łuk wokół celu pokazuje siłę (pełna = zielony). Puszczenie = rzut. Puszczenie bardzo blisko zawodnika (`promienAnulowania`) anuluje rzut. Rzut można ładować w trakcie ruchu.
- Obsługa wielu palców naraz (każdy palec po `pointerId`).

## Śnieżka
- Siła zmienia **tylko prędkość** (`predkoscSniezkiMin`–`Max`). Śnieżka leci prosto do celu i zatrzymuje się w nim, nigdy dalej. Łuk lotu i cień to tylko wygląd. (`zasiegZalezyOdSily: true` przywraca stary zasięg zależny od siły.)
- **Trafia pierwszą postać z drużyny przeciwnej** na swojej drodze (liczone na ziemi). Swoich nie trafia (`trafianieSwoich: false`). Wyjątek: rzucona przez upitego (bonus Upicie) trafia też swoich.
- Rozbija się o podstawę dekoracji (owal na ziemi). **Rzucanie zza niskich osłon:** niskie osłony to dekoracje z `niska: true` w `dane/dekoracje.js` (forty, płoty, zaspy, kamienie, kłody, krzaki), niska zaspa `z` i niski las (`5`–`7`). Kto stoi przy osłonie (`oslona.zasieg`; przy kratkach osłona sięga po sąsiednich niskich kratkach do `oslona.glebokosc` od stóp), ten jest za nią schowany. W zamachu (gracz ładuje rzut, przeciwnik unosi śnieżkę) i przez `oslona.czasWychylenia` s po rzucie wychyla się: jego śnieżka leci nad tą osłoną, a śnieżki drużyny przeciwnej mogą go wtedy trafić. Kto stoi i nie rzuca, tego osłona chroni. Wysokie przeszkody (choinki, bałwany, murki, budynki, ściana `#`, lód, wysoki las) zawsze blokują, także śnieżkę stojącego przy nich.
- **Zaspy do rozbicia** (dekoracje z `kruche: true`, w edytorze kategoria „Zaspy do rozbicia”): po `krucheZaspy.zycia` trafieniach śnieżkami gracza (albo sojusznika) znikają z chmurką; po każdym trafieniu drżą i maleją. Przeciwnicy ich nie rozbijają. Nowy poziom przywraca je. Trafia też bonusy, wieżyczki (drużyny przeciwnej) i je zbiera albo uszkadza (szczegóły niżej).
- **Zbijanie śnieżek:** śnieżka przeciwnika typu z `zbijaSniezki: true` zderza się ze śnieżką drużyny przeciwnej, gdy zbliżą się na `promienZderzeniaSniezek` (najbliższe zbliżenie w czasie klatki). Obie znikają z rozbryzgiem. Na razie żaden typ nie ma włączonego zbijania.
- **Przeładowanie:** po rzucie `czasPrzeladowania` plus czas ładowania siły (u przeciwnika: siła × `MAX_CHARGE`). W tym czasie można się ruszać, ale nie rzucać. Pierścień pod stopami pokazuje odliczanie.

## Trafienia, ogłuszenie, eliminacja
- Każda postać ma liczbę żyć (`maxTrafien`). Gracz: `trafieniaDoEliminacji`. Przeciwnik: `zycia` z wpisu składu poziomu. Sojusznik: `zycia` z bonusu.
- Trafienie, które nie eliminuje, **ogłusza**: postać nie rusza się i nie rzuca przez swój czas ogłuszenia (gracz `czasOgluszenia`, przeciwnik z typu). Ostatnie trafienie eliminuje. Przy 1 życiu pierwsze trafienie od razu eliminuje, bez ogłuszenia.
- Trafienia liczą się przez cały poziom. Wyeliminowani leżą do końca poziomu. Przy trafieniu: biała chmurka, rozbryzg, krótka wibracja telefonu.
- Kropki nad głową pokazują życia (pełne = zostały).

## Strony pola: mapa z przekątną albo bez (dawniej tryby Arena i Wielka arena)
Od kroku 3a (5.12) nie ma trybów: mapa ma własność `przekatna` i rozmiar świata w jednostkach. Poniżej „Arena” = mapa z przekątną, „Wielka arena” = mapa bez przekątnej (nazwy zostają w opisach i w `config.js`, `tryby.wielkaArena`).
- **Arena:** jedno pole. Granica drużyn to przekątna od lewego dolnego do prawego górnego rogu. Gracz w prawym dolnym trójkącie, przeciwnicy w lewym górnym. Nikt nie przechodzi przez przekątną. Kamera stoi.
- **Wielka arena:** świat o rozmiarze z mapy (`swiat.szerokosc` × `swiat.wysokosc` jednostek), kamera łagodnie jedzie za graczem, bez przekątnej (ograniczają tylko granice świata). Zielone strzałki przy krawędzi ekranu pokazują przeciwników poza widokiem. Zasięg śnieżki najwyżej `zasiegSniezki` (szerokość widoku). Stanowiska są neutralne (jeden stos i jedna armatka dla wszystkich).
- **Zamieć (Wielka arena):** po `czasDoZwezania` s granice zwężają się przez `czasZwezania` s do jednego pola, `ostrzezenieZamieci` s wcześniej napis „Zamieć się zbliża!”. Poza granicą mgła, przeszkody, stanowiska i bonusy znikają, wiatr spycha postacie do środka (bez obrażeń).
- **Do testów:** wybór poziomu w „Mapach testowych”; `poziomStartowy` (poziom domyślnie ustawiony w okienku).

## Poziomy
- Skład poziomu: `skladPoziomow`, lista wpisów `{ typ, ile, zycia }`. Ten sam typ może mieć kilka wpisów z różnymi życiami. Poziom bez wpisu bierze skład najbliższego niższego (poziom 21+ = 20).
- Wpisy są przeplatane (jeden z każdego wpisu po kolei, zaczynając od ostatniego wpisu, czyli najnowszego koloru), więc przy limicie widać różne typy, a najnowsze kolory są na planszy od startu.
- Na planszy najwyżej `maxNaraz` przeciwników. Reszta czeka w kolejce i wchodzi `opoznienieWejscia` s po zwolnieniu miejsca, na swoje miejsce startowe.
- Start w Arenie: rzędy równoległe do przekątnej. W Wielkiej arenie: linia w lewej górnej części świata. Pierwszy rzut każdego: zaraz po napisie „Level N” (losowo do `opoznienieStartuMax` s), gdy gracz jest w jego zasięgu; bez czekania zwykłej przerwy między rzutami.
- Plan poziomów 1–20 (kto wchodzi na którym poziomie i dlaczego) jest w `PLAN_WDROZENIA.md`, aktualne wartości w `config.js`.

## Przeciwnicy
Te same reguły co gracz (prędkość, siła, przeładowanie, ogłuszenie). Różnią się tym, że decyzje podejmuje komputer (`ai.js`). Przeciwnicy bliżej siebie niż rozmiar postaci miękko się odpychają.

### Rzut przeciwnika
1. Decyzja: cel jest w odległości rzutu typu (losowanej przed każdym rzutem z `odlegloscRzutuMin`–`Max`), minęła przerwa (`przerwaMin`–`Max`) i przeładowanie, przeciwnik nie jest w trakcie kroku.
2. Siła losowana z typu (`silaMin`–`Max`). Zamach (ręka za głową, ostrzeżenie) trwa max(`zamachMin`, siła × `MAX_CHARGE`).
3. **Wybór celu w trakcie zamachu:** `celPrzedRzutem` [od, do] = ile sekund przed rzutem przeciwnik ustala punkt rzutu (Twoje miejsce plus losowy błąd w kole o promieniu `rozrzut`). To jest czas, w którym możesz zejść z miejsca. Od tej chwili patrzy w ten punkt.
4. Rzut w zapamiętany punkt. Przeciwnik nie wyprzedza ruchu gracza.
5. Z szansą `szansaBonusu` celuje zamiast tego dokładnie w bonus (tylko gdy bonus jest bliżej niego niż gracza i ma do niego czystą linię).
6. Cel przeciwnika to najbliższy z drużyny gracza: gracz, sojusznik (w Wielkiej arenie tylko na ekranie) albo wieżyczka gracza.

### Ruch przeciwnika
- **Arena:** krótkie kroki w stronę celu (`krokMin`–`Max`, odchylenie `odchylenieKroku`), po kroku postój (`postojMin`–`Max`). W odległości rzutu stoi i rzuca. **Zasada awaryjna:** gdy przez `czasAwaryjny` s nie podejdzie bliżej (np. przekątna nie pozwala), rzuca z miejsca.
- **Wielka arena:** poza ekranem albo dalej niż `zaDaleko` × odległość typu idzie bez postojów odcinkami (`przejscieDaleko`). Bliżej: krótkie kroki z postojami jak w Arenie. Bliżej niż `zaBlisko` × odległość typu cofa się. Rzuca tylko z odległości typu albo bliżej i na ekranie gracza (zapas `marginesWidoku`), także gdy cel stoi za przeszkodą. Zasada awaryjna wyłączona (`zasadaAwaryjna: false`).
- **Ucieczka** (typ z `ucieka: true`, Arena): gdy cel jest bliżej niż `progUcieczki` × `odlegloscRzutuMin`, robi krok od niego. W rogu albo przy przeszkodzie stoi i rzuca.
- **Unik:** gdy śnieżka drużyny przeciwnej leci blisko, z szansą `szansaUniku` po `czasReakcji` s odskakuje w bok (`odskok`). Unik przerywa zamach. Śnieżek własnej drużyny nie unika. Przy stanowisku nie robi uników.
- **Stanowiska:** po rzucie z szansą `szansaStanowiska` idzie do wolnego stanowiska (najwyżej jeden przy stanowisku), stoi tam do wyczerpania amunicji albo ogłuszenia i rzuca z każdej odległości. W Wielkiej arenie wybiera stanowisko tylko, gdy cel jest od niego najwyżej `odlegloscRzutuMax`, i odchodzi, gdy cel się oddali.

### Typy przeciwników
Każdy kolor kurtki to profil kompromisów: lepszy w jednym, słabszy w czymś innym. Liczby w `config.js` → `typy`. „Trafia” to zakładana szansa trafienia stojącego gracza (rozrzut dobrany symulacją, opis w `INSTRUKCJA_WDRAZANIA.md`).

| Typ | Rola | Mocna strona | Cena | Trafia |
|---|---|---|---|---|
| Zielony | Rekrut | dużo czasu na reakcję | wolny, słabe gałki | ok. 70% |
| Limonkowy | Standard | celny, tak szybki jak gracz | nic szczególnego | ok. 80% |
| Żółty | Biegacz | bardzo szybki, rzuca często | bardzo niecelny | ok. 30% |
| Pomarańczowy | Snajper | celny z daleka | długi zamach, długa przerwa | ok. 99% |
| Turkusowy | Szybkostrzelec | rzuca najczęściej | słabe, niecelne gałki | ok. 40% |
| Błękitny | Unikacz | często unika, ucieka przed graczem | słabe rzuty | ok. 45% |
| Szary | Wytrwały | bardzo krótkie ogłuszenie | wolny, rzadko rzuca | ok. 60% |
| Fioletowy | Siłacz | najszybsze gałki | bardzo długi zamach, rzadkie rzuty | ok. 70% |
| Brązowy | od stanowisk | prawie zawsze idzie do stanowiska | zwykły poza nim | ok. 75% |
| Magenta | od bonusów | często celuje w bonusy | zwykły poza tym | ok. 70% |

Typy elitarne (kolory 11–15) są zaplanowane, ale niezrobione (`PLAN_WDROZENIA.md`).

**Boss Huligan Bartek** (typ `bartek`, `boss: true`; krok 5):
- Bez faz. Życia ustawia wpis składu zadania. Zamiast kropek nad głową ma pasek życia u góry ekranu.
- Każdy jego rzut to wachlarz (`katyWachlarza`, jak Gwiazdka).
- Trafiony z szansą `szansaOdbicia` odbija śnieżkę w rzucającego, jak Bombka, bez utraty życia. Odbitej śnieżki nie odbija drugi raz.
- Cel zadania `boss`: wygrana, gdy wszyscy bossowie padną; zwykli przeciwnicy mogą zostać.
- Sojusznik nigdy nie bywa bossem.
- Grafika zastępcza: atlas `granatowy` rysowany większy (`skala`, sam wygląd: trafia się go jak każdego zawodnika).

## Łupy i monety (`lupy.js`)
- Wyeliminowany przeciwnik z szansą `lupy.szansaMonety` zostawia monetę o wartości losowej od 1 do (życia × `wartoscMonety` jego typu; Zielony 1, Limonkowy 2, każdy kolejny kolor +1), a z szansą `lupy.szansaBonusu` bonus (losowy, bez Upicia). Leży do końca poziomu. Zbiera ją gracz albo sojusznik, trafiając śnieżką (przeciwnicy nie zbierają); po zebraniu „+N”.
- Monety zapisują się w telefonie (zapis gracza, „Dane zapisane w telefonie” niżej). Licznik 🪙 w lewym górnym rogu w grze i w menu. Na razie tylko licznik.
- **Kolega-cień** (krok 7b, `kolegaCien`): przez `czasTrwania` s obok zbierającego stoi ciemna, półprzezroczysta kopia jego postaci, w odległości `odleglosc`, w stronę najbliższego przeciwnika. Zbija śnieżki drużyny przeciwnej, które przelecą w promieniu `promienZbijania`. Śnieżki swojej drużyny lecą przez niego. Nie da się go trafić ani ogłuszyć. Działa razem z Sojusznikiem. Ikona zastępcza (kula w kolorze).
- **Zapas bonusów:** każdy bonus zebrany przez gracza (z planszy i z łupu) trafia do zapasu, najwyżej `lupy.maxZapasu` sztuk rodzaju; gdy zapas tego rodzaju jest pełny, bonus działa od razu. Upicie wybucha od razu jak dawniej. **Sloty (krok 7a, `sloty.js`):** gdy w zapasie jest więcej rodzajów niż `lupy.sloty`, przed planszą okienko „Bonusy na planszę” (wybór najwyżej `lupy.sloty` rodzajów; na start ostatni wybór, zapisany w `ZAPIS.sloty`). Na pasku są tylko wybrane rodzaje i te zebrane na tej planszy (`stan.sloty`). Zużyta sztuka znika z zapasu; niewykorzystane zostają w zapasie, także po przegranej. Pasek ikon z liczbą sztuk w lewym górnym rogu (pod monetami): dotknięcie włącza bonus (gdy gracz może sterować; Wieżyczka staje przy graczu). Zapas zapisuje się w telefonie (w zapisie gracza), działa na wszystkich mapach. Przeciwnicy i sojusznik używają bonusów od razu.

## Bonusy
Ozdoby choinkowe na planszy (`bonusy.js`, ustawienia w `config.js` → `bonusy`). Zdobywa je ten, kto trafi je śnieżką (kosztuje to rzut). Przeciwnicy też je zbierają. Gracz odkłada je do zapasu (niżej, „Łupy i monety”).
- **Pojawianie się:** Arena: w pasie wokół przekątnej. Wielka arena: w całym aktualnym świecie. Pierwszy po `pierwszyPoSekundach` s, potem co `odstepMin`–`Max` s (Wielka arena: `bonusyOdstepMin`–`Max`), najwyżej `maxNaraz` naraz (zależnie od poziomu), każdy żyje `czasZycia` s i miga pod koniec. Nigdy w strefie pada, w przeszkodzie, przy postaci, za przeszkodą widzianą od gracza ani na stanowisku.
- **Aktywne bonusy** widać jako ikony nad głową z odliczaniem (przy Gwiazdce, Pełnej sile i Miotaczu liczba pozostałych rzutów). Jeden bonus danego typu naraz, ponowne zdobycie odnawia czas. Liczniki stoją w trakcie napisu „Level N” i po końcu poziomu. Nowy poziom i eliminacja czyszczą bonusy.
- Bonus zebrany przez przeciwnika, który działa na drużynę przeciwną, działa na gracza.
- Losowanie według wag (`waga`), do testów `wymusTyp` (każdy nowy bonus tego typu).

| Bonus | Działanie |
|---|---|
| Bombka | tarcza przez cały czas działania (`jednorazowa: false`): każde trafienie bez zliczenia i ogłuszenia; przy `odbija: true` śnieżka wraca do rzucającego (odbita nie odbija się drugi raz) |
| Gwiazdka | kilka następnych rzutów albo kilka sekund: wachlarz 3 śnieżek, jedno przeładowanie |
| Laska cukrowa | szybszy bieg przez kilka sekund |
| Pierniczek | od razu dodaje jedno życie, bez limitu (ponad pełne życia: napis „+N” obok kropek), serduszko nad głową |
| Kakao | krótsze przeładowanie (u przeciwników też przerwa); ze stosem/armatką liczy się najmniejszy mnożnik |
| Pełna siła | kilka rzutów albo kilka sekund: każdy rzut z maksymalną prędkością |
| Spowolnienie przeciwników | drużyna przeciwna chodzi wolniej i dłużej przeładowuje, niebieskawy odcień |
| Spowolnienie śnieżek | śnieżki drużyny przeciwnej lecą wolniej (także te w locie), turkusowa poświata |
| Upicie | wybuch w miejscu bonusu; wszyscy w kręgu (obie drużyny) idą krzywo i kołyszą się; rzut upitego trafia też swoich |
| Niewidzialność | gracz półprzezroczysty; przeciwnicy rzucają na oślep w koło wokół miejsca, gdzie był w chwili zebrania |
| Miotacz | przytrzymany palec strzela seriami bez przeładowania (licznik gałek); przeciwnik strzela seriami |
| Wieżyczka | w miejscu bonusu staje wieżyczka drużyny trafiającego: życia, amunicja, strzela w drużynę przeciwną; nie blokuje ruchu; najwyżej jedna na drużynę |
| Sojusznik | obok zbierającego pojawia się zawodnik jego drużyny sterowany przez komputer (parametry losowego typu, do końca poziomu); u gracza czerwona kurtka, nie liczy się do wygranej ani przegranej; najwyżej jeden na drużynę |

Ikony: `assets/bonusy/`, przypisanie w polu `grafika` typu bonusu (opis w `GRAFIKI.md`).

## Stanowiska
`stanowiska.js`, ustawienia w `config.js` → `stanowiska`. Nie blokują ruchu ani śnieżek. Nowy poziom ustawia amunicję od nowa. W Arenie każda drużyna ma swój stos i swoją armatkę (pozycje lustrzane), w Wielkiej arenie są neutralne ze wspólną amunicją.
- **Stos gałek:** postać w jego promieniu ma przeładowanie razy `mnoznikPrzeladowania`, każdy taki rzut zużywa gałkę, stos maleje i znika.
- **Armatka:** postać w miejscu stania (tuż za armatką) rzuca bez przeładowania, najczęściej co `minOdstepStrzalow` s. Licznik gałek nad armatką, pusta zostaje jako dekoracja. Armatka ma pierwszeństwo przed stosem.
- Gwiazdka (wachlarz) to jeden rzut = jedna gałka. Przy postaci w strefie widać delikatny okrąg.

## Przeszkody i wygląd
- **Mapy** (`mapy.js`, pliki `mapy/<nazwa>.js`): układ planszy, czyli rozmiar świata, teren, dekoracje, stanowiska i miejsca startu. Mapę ma zadanie kampanii; poza kampanią wybiera ją gracz w „Mapach testowych” albo adres `?mapa=`, bez wyboru `mapaDomyslna` z `config.js`. Format w wersji 2 (`WERSJA_MAPY`): `przekatna`, `swiat.szerokosc`, `swiat.wysokosc`; mapy w wersji 1 (z `tryb` i `szerokoscPol`) gra i edytor przeliczają przy wczytaniu (`naWersje2` w `mapy.js`), edytor eksportuje wersję 2. Mapa z błędem daje komunikat w konsoli.
- **Teren** (`teren.js`, materiały w `dane/teren.js`): mapa ma stałą drobną siatkę pól (`rozmiarKratkiTerenu` w `config.js`), każde pole ma znak materiału (ubity śnieg `u`, lód `l`) albo `.` (śnieg, czyli zwykłe tło). Starsze mapy z inną kratką są przeliczane przy wczytaniu. Brzegi lodu i ubitego śniegu są miękkie i nieregularne (rozmycie maski kratek + szum, `teren.js`, `rysujTerenMiekki`). Lód ma cień i jasną linię przy brzegu, cień pod taflą i połyski. Gra raz, na starcie mapy, rysuje teren z tłem do bufora (`rozdzielczoscTerenu`) i w każdej klatce tylko go kopiuje. Teren zmienia wygląd, a lód także ruch: na kratkach lodu wszyscy zawodnicy mają bezwładność (rozpędzają się w ok. `lod.rozpedzanie` s, po puszczeniu sterowania suną ok. `lod.hamowanie` s; zderzenie z przeszkodą zabiera prędkość). Ubity śnieg tylko wygląd.
- **Ściany** (`sciany.js`, wygląd w `dane/sciany.js`): mapa może mieć warstwę ścian (`sciany.wiersze`: `#` ściana, `z` niska zaspa, `l` ściana lodowa), rysowanych jako oświetlone pagórki ze śniegu z frontem, konturem, cieniem i ozdobami (sopelki, kryształy lodu, kropki, grudki). Ściana lodowa (`scianyLod.js`, `WYGLAD_LODU`) ma tę samą bryłę i wysokość, ale front z bloków lodu (pęknięcia, bąbelki) pod czapą śniegu z soplami; działa w grze tak samo jak ściana śnieżna. **Las** (`las.js`, dane `dane/las.js`, znaki `1`..`7`): 7 rodzajów, 4 wysokie (świerkowy gęsty, mieszany, rzadki, liściasty) i 3 niskie (świerkowy, liściasty, mieszany). Z namalowanej maski gra rozsiewa drzewa i krzaki (przy brzegu krzaki, w głębi drzewa), pod nimi ciemny podkład i cień na ziemi. Las blokuje ruch i śnieżki jak ściana i zasłania postać, która stoi za nim (wysokie drzewa mogą zasłonić ją całą). Ściany i zaspy blokują ruch i śnieżki jak przeszkody (kolizja z kratek mapy w `przeszkody.js`: zawodnik ślizga się wzdłuż ściany, śnieżka się rozbija, bonus nie pojawi się w ścianie). Postać stojąca za ścianą jest przez nią zasłaniana. Na Wielkiej arenie ściany poza granicą zamieci znikają z chmurką i przestają blokować. Przeciwnicy i sojusznik obchodzą ściany: gdy prosta droga przecina ścianę, idą trasą wokół (A* po siatce, `omijanie` w `config.js`; w Arenie z przekątną). Dekoracje omijają ślizgając się po nich jak dawniej.
- **Dekoracje** (opis w `dane/dekoracje.js`): z kolizją `owal` są przeszkodami (śnieżka rozbija się o podstawę, postacie nie mogą przez nie przejść), z kolizją `brak` to same ozdoby. Dekoracje z warstwy `ziemia` (np. zamarznięty staw) rysują się zawsze pod postaciami.
- **Warstwy rysowania (płynność):** tło (śnieg, teren, przyciemnienie brzegów) jest na osobnym płótnie pod grą (`warstwaTla.js`), rysowanym tylko po zmianie mapy albo ekranu; w Wielkiej arenie przesuwa je CSS za kamerą. Płótno gry co klatkę rysuje tylko to, co się rusza. Gęstość płótna ograniczona do `maxGestoscEkranu`.
- Widok skośnie z góry, tło `assets/tlo/tlo_plansza.png` z niebieskawym przyciemnieniem poza polem i przy brzegach. Cienie, pierścienie, kropki żyć, linie celowania i napisy rysuje kod.
- Postacie z atlasów animacji (`assets/gracze/atlasy/<kolor>.webp`, dane klatek w `obrazy.js`). Kierunek widoku: ruch w dół = przód, w górę = tył, w bok = przód odbity. Animacje: chód, zamach, rzut, przeładowanie (dopasowane do jego czasu), ogłuszenie, eliminacja. Szczegóły klatek w `GRAFIKI.md`.
- **Animacje** (`animacje.js`, ustawienia w `config.js` → `animacje`):
  - Kierunek widoku: w bok do `katBoku` od poziomu = przód odbity. Przy celowaniu (gracz: palec, przeciwnik: zamach) postać patrzy w stronę celu. W bezruchu zostaje ostatni kierunek. Na starcie gracz tyłem, przeciwnicy przodem.
  - Celowanie = zamach (`zamach_1`, potem trzymana `zamach_2`). Puszczenie = rzut, przedłużenie, powrót. Śnieżka wylatuje od razu, kierunek w trakcie rzutu stoi.
  - Przeładowanie dopasowuje się do swojego czasu: zaczyna się po animacji rzutu. Gdy zostaje mniej niż `progSchylania`, zawodnik się nie schyla. Do `progPelnegoPrzeladowania` krótkie (schylenie, przysiad, wstawanie), powyżej pełne (z lepieniem). W ruchu idzie z pustą ręką. Z tyłu przy stopach rośnie śnieżka rysowana kodem. Przejście wstawanie → stanie płynne (`czasPrzenikania`). Śnieżka w dłoni dopiero po końcu przeładowania.
  - Ogłuszenie: `trafiony`, potem `ogluszony_a`/`ogluszony_b` na zmianę tak długo, jak trwa ogłuszenie. Z tyłu (brak klatek) `stanie` z drżeniem i czerwonym błyskiem.
  - Eliminacja: `trafiony`, `upadek`, `siedzi`, `lezy` (zostaje), zawsze z klatek przodu. Czerwony leży głową w lewo, przeciwnicy odbici. Animacje działają też na ekranie końca poziomu.
- Interfejs minimalny: napis „Level N” na początku poziomu, napis końca poziomu, ostrzeżenie o zamieci, strzałki do przeciwników poza ekranem, ikony bonusów i kropki żyć nad głowami.

## Ekwipunek (krok 7c, `ekwipunek.js`, ekran `ekwipunekEkran.js`)
- Menu → „🎒 Ekwipunek”: 8 miejsc. Na ubranie: czapka, rękawice, szalik, kurtka, buty, spodnie (przedmioty w `dane/przedmioty.js`, ikony na razie emoji). Dotknięcie miejsca pokazuje posiadane przedmioty na to miejsce (założenie albo „Zdejmij”). Na start ekwipunek jest pusty; przedmioty daje nagroda zadania `{ typ: "przedmiot", id }` (sklep i skrzynie w kroku 7d). W trybie testowym przycisk „Dodaj wszystkie przedmioty”.
- Efekty założonych przedmiotów się sumują, a suma każdej statystyki ma limit `ekwipunek.limity`. Statystyki: `predkosc` (szybszy bieg), `ogluszenie` (krótsze), `przeladowanie` (krótsze), `czasBonusow` (dłuższe bonusy użyte przez gracza, także Spowolnienie przeciwników), `poslizg` (krótsze rozpędzanie i hamowanie na lodzie), `dropMonet` i `dropBonusow` (spodnie: większa szansa na monetę i na bonus po przeciwniku, razem najwyżej 100%), `zycia` (dodatkowe życia; żaden przedmiot jeszcze ich nie daje), `kieszen` (kurtka). Działa tylko na gracza, we wszystkich trybach. Na start planszy suma trafia do stanu (`stan.ekwipunek`), logika nie czyta zapisu.
- **Plecak** (pod miejscami, zawsze jest, nie zakłada się go): zebrane rzeczy do zadań (`ZAPIS.plecak`, rodzaj → liczba; dziś tylko `rzecz`, dopisywana przy każdym zebraniu rzeczy na planszy) i przedmioty ekwipunku, których gracz nie ma na sobie (dotknięcie zakłada).
- **Kieszenie** (prawa, lewa): bez kurtki wygaszone. Do kieszeni wkłada się rodzaj bonusu, który gracz ma w zapasie; to tylko wybór, sztuka zostaje w zapasie. Kieszeń powiększa limit zapasu tego rodzaju (`lupy.maxZapasu`) o statystykę `kieszen` kurtki. Wybór bonusów przed planszą nie zależy od kieszeni.

## Sklep i skrzynie (krok 7d, `sklep.js`, ekran `sklepEkran.js`)
- Menu → „🛒 Sklep”, za monety z gry (ceny robocze w `config.js` → `sklep`). Towary: skrzynie, bonusy do zapasu (`cenaBonusu`; nie przy pełnym zapasie rodzaju, limit z kieszeniami), przedmioty ekwipunku (`cenaPrzedmiotu`; posiadanych nie da się kupić drugi raz). W trybie testowym przycisk „+100 monet”.
- **Skrzynie:** mała, duża, wielka (`sklep.skrzynie`). Każda daje `losowania` nagród; każde losowanie to monety (od-do `monety`), bonus albo przedmiot według `szanse`, które widać przy skrzyni. Przedmiot, który gracz już ma, i bonus z pełnym zapasem nie wypadają: losujemy spośród tego, co da się dać (decyzja Jakuba 8.12), a gdy nic, to monety. Skrzynia kupiona otwiera się od razu, zawartość widać nad listą. Zadanie może dać skrzynię w nagrodę: `{ typ: "skrzynia", id }`, zawartość pokazuje ekran wyniku. Sklep należy do menu, więc losuje przez `Math.random`, nie `los()`.

## Skórki (krok 7e, `skorki.js`, ekran `skorkiEkran.js`)
- Menu → „🎨 Skórka” (także ze Sklepu: „Kolory kurtki”): 16 kolorów kurtki (atlasy z `assets/gracze/atlasy/`, lista w `dane/skorki.js`) z podglądem postaci. Kolory z `skorki.darmowe` są odblokowane od początku, reszta jest wygaszona z ceną `skorki.cena`; dotknięcie kupuje i od razu zakłada. Odblokowany kolor zakłada się dotknięciem. Skórka nie zmienia statystyk (to nie ekwipunek). Gracz może nosić kolor przeciwników. Sojusznik zostaje w `kolorGracza`.
- Dane od razu jako element → kolor (`ELEMENTY_SKORKI`; dziś tylko `kurtka`), żeby później doszły czapka, szalik i reszta (atlasy warstwowe, późna faza). Nagroda zadania: `{ typ: "skorka", element: "kurtka", kolor }`. Na start planszy wybór trafia do stanu (`stan.skorka`), gracz dostaje atlas w tym kolorze.

## Dane zapisane w telefonie
Pamięć strony (`localStorage`), osobna w każdej przeglądarce; wyczyszczenie danych przeglądarki je kasuje (na iPhonie Safari i zainstalowana aplikacja mają osobne zapisy). Gra i edytor zapisują tylko przez moduł `zapis.js`. Klucze mają przedrostek `snowball_` (wszystkie strony z adresu `jakubolowniuk-ai.github.io` dzielą jedną pamięć, a nazwa gry jest robocza).

| Klucz | Co |
|---|---|
| `snowball_zapis` | zapis gracza: `wersja` (format zapisu, `WERSJA_ZAPISU`), `monety`, `zapas` (rodzaj bonusu → liczba sztuk), `sloty` (ostatni wybór rodzajów na planszę), `ekwipunek` (`posiadane`: id przedmiotów, `zalozone`: miejsce → id, `kieszenie`: `prawa`/`lewa` → rodzaj bonusu), `plecak` (rzeczy do zadań: rodzaj → liczba), `skorki` (`wybrane`: element → kolor, `odblokowane`: element → lista kolorów), `przetrwanie` (`ostatnio`, `poziom`, `najlepszy`), `szybkaMisja` (`dzien`), `ustawienia` (`padLewy`: joystick po lewej, `test`: tryb testowy, `wibracja`, `jakosc`), `kampania` (`poziom`: id bieżącego poziomu, `wykonane`: id zaliczonych zadań, `gwiazdki`: najlepszy wynik zadania, `wToku`: zadanie trwające przy zamknięciu aplikacji, `powtorki`: id → dzień ostatniej powtórki), `statystyki` (tryb testowy: id zadania → `wygrane`, `przegrane`, `czasyPrzegranych`, null = zamknięta) |
| `snowball_edytor_robocze` | wersje robocze map z edytora |
| `snowball_mapa_do_gry` | mapa przekazana z edytora („Zagraj tę mapę”) |

Stare klucze sprzed 4.12 (`snowcraft_monety`, `snowcraft_zapas`, `snowcraft_pad_lewy`, `snowcraft_edytor_robocze`) są przenoszone do nowych przy pierwszym uruchomieniu i zostają w pamięci nieużywane.

## Rdzeń gry (pod serwer i multiplayer)
- **Stały krok czasu:** logika liczy się zawsze krokami `krokCzasu` (1/60 s), niezależnie od szybkości telefonu; rysowanie co klatkę ekranu (`game.js`).
- **Losowość z ziarnem** (`losowosc.js`): logika losuje tylko przez `los()`. Ziarno losowane przy starcie gry z menu (`stan.ziarno`), kolejne poziomy idą dalej tym samym ciągiem. To samo ziarno i te same ruchy gracza dają ten sam przebieg.
- **Stan gry da się zapisać do JSON** (`zapisStanu()`, `wczytajStan()` w `rdzen.js`): obiekty wskazują się numerami (`id`), np. śnieżka pamięta `rzucajacyId`, a nie samego rzucającego. Dekoracje i ściany poziomu też są w stanie (`stan.dekoracje`, `stan.sciany`), bo zamieć i rozbijanie zasp je zmieniają.
- **Lista graczy:** `stan.gracze` (dziś jeden), `stan.gracz` to skrót do gracza z tego telefonu. Przegrana, gdy wyeliminowani są wszyscy gracze.
- **Rdzeń nie czyta dotyku ani ekranu:** przed każdym krokiem `input.js` wpisuje kierunek z pada do `stan.gracz.ruch`, a `ekran.js` widok ekranu do `stan.widok` (z miejscem pada); kamera jest w `stan.kamera`.

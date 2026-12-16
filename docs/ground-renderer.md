> **Ustalenia z Jakubem (16.12.2026), ważniejsze niż tekst niżej:**
> - Paczka „snowball-podloza” od Jakuba; ten plik to jej specyfikacja (`docs/ground-renderer.md` z paczki) bez zmian poniżej tej ramki. Obrazy wzorcowe: `docs/terrain-reference/podloza/01…05_*.jpg`. Prototyp w Pythonie (`reference/ground_ref.py`) nie jest w repozytorium (agent ma go w katalogu roboczym jako źródło liczb).
> - **Śnieg z paczki zastępuje śnieg w całej grze** (tło planszy, margines ekranu, edytor). Kołnierz ma kolor tego śniegu.
> - **Grafiki zmniejszone** do 2 px na jednostkę pola przy największej skali z prototypu, wszystko WebP (`assets/teren/podloza/`, 448 plików, ok. 3 MB zamiast 35 MB). Kafle zmniejszone z zawinięciem (bez szwów). Kolory bez zmian. Spis plików i rozmiary w jednostkach: `dane/podloza.js` (zamiast `manifest.json` i `stones.json`, bo przeglądarka nie wczyta JSON-a z dysku).
> - Skala: komórka 108 px paczki = kratka 50 jednostek, więc 1 px paczki = 50/108 ≈ 0,463 jednostki. Siatka maski 27 px = nasza kratka terenu 12,5 jednostki (`rozmiarKratkiTerenu`).
> - **Dekoracje sortowane z zawodnikami i śnieżkami**, jak w poleceniu: sterczące (kępy, sucha trawa, gałązki, kamyki, zaspy, grudki, łaty śniegu, śnieżki). Płaskie, leżące na ziemi (kałuże, koleiny, tafle lodu, plamy trawy i błota) są wrysowane w teren, bo sortowane przykrywałyby stopy postaci.
> - **Trawa i błoto to osobne grunty** (znaki `t`, `b`), asfalt `a`, kamień `k`. Sceny „trawa w śniegu” i „błoto + trawa w śniegu” robi osobna warstwa **zaśnieżenia** (`teren.snieg`, cyfry 0–9 na kratkę, malowana pędzlem z suwakiem w edytorze): próg pokrywy śnieżnej zależy od tej cyfry i płynnie przechodzi między kratkami. Brak warstwy = 0 (bez śniegu na trawie).
> - Brzeg zależy od sąsiada: asfalt, kamień i błoto obok śniegu mają kołnierz śnieżny; błoto obok trawy kołnierz błotny; asfalt i kamień obok trawy miękki brzeg z cieniem.
> - **Płatki śniegu robimy**, z przełącznikiem w Ustawieniach.
> - **Stan po D1 i D2 (16.12):** śnieg z paczki rysuje `podloza.js` (`rysujSnieg`: kafel bazowy, dwa kolejne w plamach szumu n(140), jasnoniebieskie plamy n(70); szum ze współrzędnych świata, `szumTerenu`/0,43 przy siatce 1,2·σ jednostek; liczby w `PODLOZA.snieg`). Kafle śniegu są zapisane bezstratnie (stratny WebP gubił ziarno i było widać pasy i brzegi kafli); lekki szew na brzegach kafli `snow_b1`/`snow_b3` jest już w paczce. Grunty `t`, `b`, `a`, `k` rysują się na razie zwykłą teksturą z miękkim brzegiem (pierwszy kafel), kamień jednolitym kolorem; trawa sięga pod błoto, asfalt i kamień (`podSpodem` w `dane/teren.js`), żeby między nimi nie prześwitywał śnieg. Warstwa `teren.snieg` jest w mapach i edytorze, gra jej jeszcze nie rysuje (D6).
> - **Stan po D3 i D4 (16.12):** `rysujSciezkeZimowa` w `podloza.js` (materiały z `zimowa` w `dane/teren.js`). Liczby w `PODLOZA.sciezka`, `PODLOZA.asfalt`, `PODLOZA.kamien`. Różnice wobec prototypu: odległość (EDT) i kołnierz liczone co 2 jednostki (szybkość na telefonie), a ostry brzeg kołnierza i obwódka w pikselach z gładkiego pola (zamiast progu i rozmycia σ 1,2); szum n(4) w grudkach pominięty, bo jest drobniejszy niż siatka; obok trawy i błota kołnierza nie ma (do D5); kamienie nie są wypiekane w kafle: układ rzędów jak w wypieku, a każdy kamień rysowany wprost w swoim stanie (bez mapy numerów i bez odcienia); śnieg kołnierza to kopia śniegu spod ścieżki z kawałka.
> - **Stan po D5–D9 (16.12):** trawa i błoto też idą przez `rysujSciezkeZimowa` (ustawienia rodzaju w `PODLOZA.trawa`, `PODLOZA.bloto`: kolor cienia, `bezKolnierza`, przyciemnienie brzegu); błoto ma kołnierz śnieżny tylko obok śniegu (`kolnierzTylkoPrzySniegu`), bo trawa leży pod nim, i kołnierz błota na trawie (`_kolnierzBlota`, liczony co 1 jednostkę; szum n(0,9) pominięty). Zaśnieżenie: `rysujZasniezenie` (próg z cyfry przez odwrotny rozkład normalny, tak że cyfra/9 obszaru jest pod śniegiem; szum n(3) pominięty; plamy 2 razy większe niż w paczce). Dekoracje: `podlozaDekoracje.js` (hash na siatce zamiast losowania z maski; reguły z `snow_scene` i `mud_path` uproszczone do kratek mapy). Płatki: `platki.js` (na ekranie, nie w świecie).
> - **Krok E3 (16.12):** cień, dolna krawędź i obwódka zaśnieżenia tylko nad trawą i błotem (maska `wewn` z rozmytej maski gruntu w `rysujZasniezenie`): przy brzegu gruntu śnieg pokrywy styka się ze zwykłym śniegiem i rysowały się tam linie jak obrys trawnika.
> - Kolejność prac: kroki D0–D9 w `docs/PLAN_WDROZENIA.md` (sekcja „Krok D”).

# Podłoża zimowe — specyfikacja renderera

Zakres: ścieżka **kamienna**, ścieżka **asfaltowa**, ścieżka **błoto w trawie**, **trawa pod śniegiem**, **błoto + trawa pod śniegiem**.
Wzorzec wyglądu: `images/01…05_*.png`. Liczby i algorytm: `reference/ground_ref.py` (prototyp, źródło prawdy).
Śladów stóp/łap/butów **nie ma i nie robimy** (decyzja projektu). Postaci nie ma w obrazach referencyjnych — to tylko podłoże.

## 0. Idea (czytaj najpierw)
Nie rysujemy podłoża kafelkami z gotowymi krawędziami (autotiling — odrzucone). Rozdzielamy to na trzy warstwy:
1. **Tekstura powierzchni** — bezszwowy kafel (śnieg, asfalt, trawa, błoto) lub kamienie z wypieczonych kafli, nakładany *przez maskę* terenu.
2. **Brzeg z kodu** — z maski liczymy odległość ze znakiem (sd), z niej kołnierz śnieżny / błotny, cień i cienką obwódkę. To daje brzeg „jak w grze", niezależny od kształtu malowanego w edytorze.
3. **Dekoracje (sprite'y)** — kępy, kamyki, zaspy, kałuże, koleiny, płatki. Tylko ozdoba; **nigdy** nośnik brzegu ani śniegu na ścieżce (naklejki — odrzucone).

Maska: ta sama siatka co ściany/las — 27 px = 1/4 komórki 108 px. Miękki brzeg = rozmycie + wobble od współrzędnych **świata**.

## 1. Pojęcia
- **EDT** — mapa odległości do najbliższego piksela innego typu. `d` = wewnątrz maski, `do` = na zewnątrz. **sd = d − do** (dodatnie w środku ścieżki, ujemne na zewnątrz).
- **Splat** — mieszanie 3–4 bezszwowych kafli maskami z niskoczestotliwościowego szumu, żeby nie było widać powtarzalnej kratki.
- **Kołnierz (collar/lip)** — pas materiału na zewnątrz granicy maski (śnieg przy kamieniu/asfalcie, błoto przy trawie).
- **Stany kamienia** — 6 wersji każdego kamienia o tym samym kształcie: `clean, cap, half, snow, ice, crack` (0–5).

## 2. Zasoby
| Ścieżka | Zawartość |
|---|---|
| `textures/snow/*.png` | 3 kafle śniegu, bezszwowe, wyrównane kolorystycznie do (224,235,248) |
| `textures/asphalt/asphalt_1..4.png` | 4 kafle asfaltu (clean), dopasowane do (86,97,118) |
| `textures/asphalt/frost_1..2_alpha.png` | maski szronu (alfa 0–1) do nałożenia na asfalt |
| `textures/grass/grass_1..4.png`, `textures/mud/mud_1..4.png` | bezszwowe kafle trawy i błota |
| `stones/sNN_<stan>.png` | 17 kamieni × 6 stanów, RGBA, ten sam kształt i środek w obrębie kamienia; `stones.json` |
| `sprites/manifest.json` | kategorie → lista PNG (RGBA). Kategorie: `tuft, clump, tuft2, dry, gpatch, mpatch, twig, rock, rut, puddle, drift, lump, patch, small, ice, flake` |
| `mask/test_mask.png` | maska testowa 1400×840 (tylko do reference) |
Wszystko ładuj **z manifestu**, nie z listy w kodzie. Dodanie sprite'a = dodanie pliku + wpis.
Wszystkie wymiary w px dotyczą komórki 108 px — skaluj liniowo z rozmiarem komórki.

## 3. Wspólny rdzeń: ścieżka zimowa (kamień i asfalt)
Kolejność warstw (każda to `mix(poprzednia, kolor/tekstura, alfa)`):
1. **Śnieg bazowy** = splat 3 kafli śniegu (`thr=.35, wd=.4, scale_noise=140`) + jasnoniebieskie plamy (206,220,244) z szumu(70), alfa ≤ .35. Zapamiętaj jako `GROUND`.
2. **Powierzchnia ścieżki** × (1 + szum(60)·.04), przyciemniona przy brzegu: `mix (40,48,70)` alfa `clip(1−d/10)·.35`. Wstaw maską rozmytą σ=.9.
3. **Szron** (asfalt): alfa szronu × strefy z szumu(55) (`clip((n−.1)/.5)`), kolor (190,214,240), alfa ≤ .9.
4. **Kołnierz śnieżny.**
   `lumps = n(24)+0.7·n(10)+0.3·n(4)`;  `f = (20 − sd)/6 + 1.7·lumps`;
   `snow = (f>0) & (sd>−12)` → rozmycie σ=1.2 → `clip((x−.5)·5+.5)`.
   - **Kolor kołnierza = kolor śniegu dookoła** (`GROUND`). Nie koloruj go na szaro ani inaczej — wcześniejsza wersja się „odróżniała".
   - Tylko dolna krawędź zaspy odrobinę niebieskawa: `low = clip(snow − blur(roll(snow,0,−5),1.4))` → mix (206,220,244).
   - Cień na ścieżce pod kołnierzem: `blur(roll(snow,2,7),3.2) − snow`, kolor (44,58,98) (asfalt) / (70,84,120) (kamień), alfa .5, tylko `sd>−2`.
   - Cienka obwódka **tylko od strony wnętrza ścieżki**: `dilate(snow,5×5) − snow`, ×`clip((sd+1)/3)`, kolor (96,122,176), alfa .85, σ=.5. **Bez obwódki od zewnątrz** (to ona sprawiała, że kołnierz odstawał).
5. **Dekoracje**: tafle lodu (`ice`, tylko asfalt, d>45), kilka `patch`/`small` jako zaspy przy brzegu (d 10–80). Mało i bez obrotu >±.35 rad. **Śnieg na kamieniach jest w stanach, nie w naklejkach.**
6. **Płatki** na wierzchu (patrz 8).

### 3a. Kamień (6 stanów)
- **Bake (raz przy starcie lub w narzędziu):** układ rzędów `rh=62`, `T=620` (T musi być wielokrotnością rh, inaczej nakładanie na szwie), kamienie losowo z 17, skala wysokości ×1.0–1.18, szerokość ≤165, ±.05 rad, flip 50%, tint .96–1.04. Każdy kamień wklejany 3×3 z przesunięciem ±T (**zawinięcie** → kafel bezszwowy). *Te same losowe parametry dla każdej kopii.* Wynik: 6 wyrównanych kafli + **mapa id** (id kamienia na piksel, 0 = fuga).
- **Dlaczego nie quilting:** szycie krawędzi kafla ze zwykłej tekstury kamienia zlewa kontury kamieni (próbowaliśmy, wychodzi poszarpane). Dlatego bake z pojedynczych kamieni.
- **Stan na instancję w świecie:** dla każdego id wylicz spójne składowe po współrzędnych świata (ten sam kamień powtórzony na mapie to osobne instancje). Stan wg szumu świata: `ice = clip((n70−.35)/.3)`, `snw = clip((n90−.1)/.45)`.
  - ice>.55 → stan 4 (60%) lub 5 (40%)
  - snw>.5 → 1/2/3 z p=.35/.35/.30
  - inaczej → 0 w 68%, 1 w 25%, 2 w 7%
  Losowość deterministyczna z hasha (id kamienia, komórka świata).
- **Fuga:** mix (104,122,152) i (116,164,204) po polu `ice` (lód skuwa też fugi).
- Kafel jest 620 px; skaluj próbkowanie nie tak jak sprite'y (patrz „Skala").

### 3b. Asfalt
Splat 4 kafli (`scale .7, thr .1, wd .35, scale_noise 110`) + szron jak w pkt 3.3. Lód (`ice`) jako sprite'y tylko na asfalcie.

## 4. Trawa + błoto (ścieżka)
- Trawa i błoto: osobne splaty po 4 kafle (`scale .7, thr .1, wd .3`).
- Ścieżka z błota wstawiona maską; przy brzegu przyciemnienie ×(1 − .22·clip(1−d/12)).
- **Kołnierz błotny (agresywny)**: `rag = clip(.7·n(5)+.8·n(2)+.5·n(.9)+.5)`; `kolnierz = (do < 6 + 24·rag^1.3) & ~M` → rozmycie σ=.8 → `clip((x−.5)·4+.5)`; ziarno: `× clip(1 − clip(do−8)/26·(1−.5·grain))`. Obwódka ciemnobrązowa (70,48,30), alfa .75, z dilate 3×3. Wnętrze = błoto ×.92 z jaśniejszym (120,86,54) wg do/24, alfa .4.
- **Kępy na granicy — oszczędnie!** Krok po konturze ≈100 px (nie 70); kępa p=.6, sucha trawa p=.1, kamyk p=.15, offset 8–30 px na zewnątrz po normalnej. Poprzednia wersja (krok 70, p≈1) była „za bogata" wg użytkownika.
- Reszta: kałuże zamarznięte (`puddle`) i koleiny (`rut`) tylko wewnątrz błota, koleiny wzdłuż kąta ścieżki; zaspy/grudki (`drift`,`lump`) na trawie poza ścieżką; kamienie ze śniegiem; kępy/gałązki po trawie.
- Sortowanie dekoracji po y stopy, **razem z zawodnikami i pociskami**.

## 5. Trawa w śniegu (A) i błoto + trawa w śniegu (B)
Tu nie ma maski ścieżki: pokrywa śnieżna jest **warstwą z kodu** na trawie (lub błocie+trawie).
1. Pod spodem trawa (splat); w B dodatkowo strefy błota z szumu (`n95+.45·n34+.15·n11 > .12`) + kołnierz błotny (`widthA=5, widthB=18`).
2. **Śnieg = próg na szumie**: `fs = n70 + .55·n24 + .25·n8 + .1·n3`; `snow = fs > −.15` (A) lub `> .1` (B — więcej odsłoniętej ziemi). Miękko σ=1.4, `clip((x−.5)·5+.5)`. Czyli parametr **„zaśnieżenie" = próg** — wystawiamy go w edytorze/zonach.
3. Cień pod krawędzią śniegu `blur(roll(snow,2,7),3.2)` w (44,60,50)/(40,52,48), alfa .5; dolna krawędź zaspy (206,220,244); obwódka (96,122,176) .85 po stronie nieśnieżnej.
4. Dekoracje: kępy po trawie, **kępy wystające spod śniegu** (strefa `dsn` 1–9 px od krawędzi śniegu), zaspy i grudki **tylko na śniegu**, kamienie, gałązki; w B kałuże i koleiny tylko w błocie.

## 6. Płatki (opcjonalne)
Płatki ekranowe, ~95 na 1400×840, parallax .3, pula obiektów. 8 sprite'ów w `sprites/flakes`. Wagi: 0 → .34, 2,3 → .16 każdy, 4 → .12, 5 → .10, 6 → .07, 7 → .05. Skala .3–.55 (duże: .6–1.0 dla k=0). Przełączalne w ustawieniach (wydajność).

## 7. Chunki, determinizm, wydajność
- Rysuj do chunków 512×512 z cache'em; przerysowuj tylko chunki dotknięte edycją maski.
- **Cały szum liczony po współrzędnych świata** (np. wartościowy/Perlin z hasha komórki), a nie jako rozmyty bufor ekranu jak w prototypie — inaczej szwy na granicach chunków. Prototyp robi `GaussianBlur(randn(H,W))` wyłącznie dla prostoty.
- EDT liczysz na masce z **marginesem ≥ 64 px** wokół chunka (kołnierz sięga 30–50 px).
- Losowość z hasha `(seed mapy, chunk, id warstwy, indeks)`. Ta sama mapa = ten sam obraz.
- Dekoracje, których sprite wystaje poza chunk, rysuj w obu chunkach (margines ~150 px).
- Splat kafli też po współrzędnych świata (offset = współrzędna świata mod rozmiar kafla).
- **Kolizje** z maski (pomniejszonej ~12 px), nie z grafiki. Ścieżki podłoża są **bez** kolizji (to podłoże) — kolizje mają tylko ściany/las/lód z poprzedniej paczki.

## 8. Skala
Referencja renderowana jest w 1400×840 przy komórce 108 px. Kafle teksturowe są próbkowane ze skalą ~.7–.9 (tabele wyżej), sprite'y ze skalą .3–.65. Przy innym rozmiarze komórki przemnóż wszystkie skale i promienie w px przez `cell/108`. Kafel kamienia (T=620) wypiekaj w docelowej skali, nie skaluj po wypieczeniu.

## 9. Kryteria odbioru
- Ten sam seed → identyczny obraz po restarcie i przy przewijaniu kamery (brak „pływania" szumu).
- Brak widocznych szwów na granicy chunków i na łączeniu kafli (przejedź kamerą).
- Kołnierz śnieżny jest **w kolorze otaczającego śniegu**; widać tylko cień i cienką niebieską linię od strony ścieżki.
- Na kamieniu: śnieg tylko jako stany kamieni (cap/half/snow), brak „placków" nałożonych na kamień.
- Granica błoto/trawa: kępy rzadko, nie „szczotka".
- Edycja pędzlem przerysowuje tylko dotknięte chunki; 60 FPS na telefonie przy przewijaniu.
- Brak jakichkolwiek śladów stóp/łap/butów.

## 10. Znane słabe punkty (zgłoś, jeśli w grze wyjdą gorzej)
- Tylko **17 kształtów kamieni** i ~30 kształtów kęp — powtarzalność na dużych mapach. Kolejny arkusz kamieni to największa realna poprawa.
- Lód na kamieniu to płaski jasnoniebieski odcień; lód na asfalcie to sprite'y, zamarznięte kałuże mają słaby kontrast na ciemnym asfalcie.
- Asfalt jest ciemny i niebieski, mocno kontrastuje z jasnym śniegiem; trawa jest ciemnooliwkowa obok jasnego śniegu.
- Kępy przy krawędzi śniegu mogą wyglądać jak szczotka — jeśli tak, zmniejsz gęstość strefy `dsn` 1–9.
- Koleiny (`rut`) na obrazach referencyjnych wyglądają jak jasne rysy; jeśli przeszkadzają, wyłącz kategorię w kodzie (jedna linia) — nie wpływają na resztę.
- Prototyp jest w Pythonie na całym obrazie; w grze trzeba chunków i szumu ze świata (pkt 7).

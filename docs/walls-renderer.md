> **Ustalenia z Jakubem (1.12.2026), ważniejsze niż tekst niżej:**
> - Ściany są kolizyjne: nie da się przez nie przejść ani przerzucić śnieżki. Kolizje robimy na końcu (krok W5), jak w kolejności prac niżej.
> - Przeciwnicy na razie bez szukania drogi naokoło ścian (sprawdzimy w grze).
> - Wielka arena: ściany poza granicą zamieci znikają jak dekoracje.
> - Dane: osobna warstwa `mapa.sciany.wiersze` w tej samej drobnej siatce co teren (`#` = ściana, `.` = brak), więc ściana nie kasuje lodu pod sobą. Ziarno wspólne z terenem (`teren.ziarno`).
> - W edytorze „Ściana” jest w palecie Teren; wybrana przełącza pędzel, linię, prostokąt, wypełnienie i gumkę na warstwę ścian.
> - Niska ściana (zaspa, znak `z`, prawie sam biały wierzch): rysuje ją najmniejszy pędzel (1.12). Blokuje ruch i śnieżki tak jak wysoka ściana (decyzja Jakuba 1.12).
> - Zasłanianie zrobione mapą głębi (y przodu ściany dla każdego miejsca ściany) zamiast pasków y-sort: nad postacią dorysowujemy kawałki ścian bliżej widza niż jej stopy. Inne obiekty (dekoracje, stanowiska, śnieżki) nie są zasłaniane.
> - Kroki W1–W5 w `docs/PLAN_WDROZENIA.md`. „Koniec planszy” (mgła) poza planem, dopiero na prośbę Jakuba.

# Snowball — renderer ścian (pagórki ze śniegu)

Uzupełnienie do `docs/terrain-renderer.md` (teren: lód i udeptany śnieg jest już zaimplementowany).
**Używaj tej samej infrastruktury co teren:** drobna siatka maski, blur + próg + wobble liczony od
współrzędnych świata, chunki z cache'em, deterministyczne losowanie z hasha (pozycja, seed mapy),
edytor z pędzlem na pasku narzędzi. Ściany to kolejny typ w tej samej siatce / kolejna warstwa.

Obrazy referencyjne (w `docs/terrain-reference/`): `walls-level.png`, `walls-catalog.png`,
`walls-closeup.png`, a stylem odniesienia jest pagórek na `original.png`.

Ściany generujemy tak samo jak teren: **z maski, kodem**, bez ręcznie rysowanych kafli i bez autotilingu.
Każdy kształt (prosta, narożnik, T, skrzyżowanie, zakończenie, ślepa uliczka, ukosy, X, V, romb) to po
prostu inny kształt namalowanej maski. Narożniki i zakończenia zaokrąglają się same.

## Styl i kąt widzenia
- Ściana ma wyglądać jak **jeden zaokrąglony pagórek ze śniegu**, jak ten ze zrzutu (`original.png`):
  jasny wierzch, niebieskawy front, ciemnoniebieski kontur taki jak na pozostałych obiektach.
- **Kąt jak u postaci:** widok z lekką górą; front ściany jest główną częścią, wierzch jest dopełnieniem.
  Wysokość frontu ≈ **110 px przy komórce gry ≈ 108 px** (ok. 2/3 wysokości postaci). Skalować razem
  z rozmiarem komórki; docelowo dostroić na żywej grze.
- Widać tylko front (strona południowa) i wierzch. Boków (wschód/zachód) nie widać — wynika z rzutu
  (pionowa ściana pokazuje wierzch i tylko dolny "czop" jako front). To zamierzone.
- Ściany ukośne działają tym samym kodem — to tylko inna maska. Siatka maski musi być wtedy
  drobna (**27 px**), żeby skos nie wyglądał jak schody.

## Dane
- Siatka ścian (0/1) w drobnej siatce 1/4 komórki gry (27 px przy komórce 108). W edytorze: pędzel okrągły
  + narzędzie linii (do ukosów). Zapis: siatka + seed.
- Zalecana grubość ścian: 1–2 komórki. Gruby blok (3×3+) ma duży płaski biały wierzch i wygląda
  nienaturalnie — unikać lub ograniczyć w edytorze.

## Algorytm renderu (wszystkie liczby dla ekranu 2520×1080, komórka gry ≈108 px)
1. **Sylwetka podstawy** `S`: maska siatki → nearest do pikseli → blur (sigma 12) → szum wobble
   (skale 28 i 9×0.4, amplituda 0.12, waga `4·v·(1−v)`, czyli tylko przy brzegu) → próg z szerokością 0.14.
2. **Bryła (body)** = suma `S` przesuniętych w górę o 0..HH (HH=110): dylatacja pionowa, kotwica na górze.
3. **Pagórek jako jedna bryła:** mapa wysokości z odległości od krawędzi (EDT bryły):
   `h = 1 − exp(−d/26) + szum(skala 20, 0.15)·clip(d/14)`, blur 3. Normalne z gradientu (k=30),
   światło `L=(−0.5,−0.6,0.65)`, `shade = clip((n·L − L.z)·2.2, −1, 1)`.
4. **Strefy pionowe** od dołu bryły: `rb` = długość ciągłego odcinka bryły licząc od jej dolnej krawędzi
   (blur 2). **Brzeg nierówny:** `rbn = rb + (szum(34,16) + szum(10,5))` — używać `rbn` do granicy
   front/wierzch (ważne: bez tego linia jest idealnie prosta i sopelki wyglądają jak grzebień).
   - front: gradient niebieski `(118,158,207)` → `(230,241,252)`, `t = clip(rbn/HH)^0.75`
   - wierzch: mieszanie do `(253,254,255)` dla `rbn > 0.55·HH` (pełne przy `1.05·HH`)
   - na wierzchu cieniowanie: cień `(188,212,240)` ×0.75, światło biel ×0.5; lekki szum `(1 + szum(7)·0.025)`.
5. **Cień na podłożu:** bryła przesunięta o (12 dół, 10 prawo), blur 10, siła 0.38, kolor `(105,135,185)`.
6. **Kontur:** dylatacja bryły elipsą 9×9, kolor `(36,56,104)` pod bryłą.
7. **Dekory (wierzch):** niebieskie kropki — grupy 3–5 kółek (r 5–7, `(100,150,218)` z jasnym środkiem
   `(170,208,246)`), próbkowanie co 30 px, p=0.07; grudki śniegu — biała elipsa 26×14 z niebieskim cieniem,
   p=0.05. **Front:** kamyki (elipsa 9×6 `(150,170,200)`), p=0.025 w pasie `0.25–0.8·HH`.

## Sopelki i kryształy lodu
**Sopelki** (rysowane na froncie, przed złożeniem):
- Linia podstawy = `|rbn − HH| < 0.8` w obrębie bryły, czyli nierówny brzeg nawisu śnieżnego.
- Rozmieszczanie **w kępach**: przerwa z p=0.3 (14–45 px), potem kępa 2–6 sopelków w odstępach 6–12 px,
  po kępie przerwa 18–55 px. **Każdy sopelek pomijany z p=0.2** (po zmniejszeniu gęstości o 20% — wybrane
  przez użytkownika; to docelowa gęstość).
- Długość 14–34 px, co ~4. dłuższy: +20–48 px. Szerokość u nasady `6–11 + L/9`, pochylenie ±3 px.
- Wygląd: wypełnienie `(206,236,253)`, ciemniejsza prawa połowa `(150,205,240)`, kontur 1 px `(60,104,170)`,
  biały refleks po lewej. U nasady biała grudka śniegu (elipsa `(w·0.9)×5`) z niebieskim cieniem
  `(190,214,240)` — maskuje ostre cięcie. Czasem (p=0.4) jaśniejsza zmarznięta smuga pod sopelkiem.

**Kryształy lodu** (rysowane **po** złożeniu bryły, żeby mogły wystawać poza sylwetkę):
- Skupiska 2–4 kryształów: przy podstawie ścian (miejsca gdzie `rb` w 3–9, odstęp ≥150 px, p=0.05
  na próbkę co 6 px) i na wierzchu (p=0.018 na próbkę co 30 px).
- Kryształ: wysokość 22–50, szerokość 10–18, pochylenie ±0.35 rad; jasna ścianka `(198,234,253)`,
  ciemna `(128,194,236)`, kontur 2 px `(56,100,166)`, biały refleks i krzyżyk-błysk na czubku.
- Do zrobienia: 2–3 warianty kształtu kryształów (teraz zmienia się tylko rozmiar i kąt).

## KRYTYCZNE: deterministyczne losowanie
Sopelki, kryształy i dekory **nie mogą** używać jednego globalnego generatora liczb losowych przesuwanego
po kolei — wtedy edycja jednej ściany zmienia wygląd wszystkich pozostałych. Losowość ma wynikać z
**hasha (pozycja komórki, seed mapy)**, niezależnie dla każdego miejsca. Prototyp używał sekwencyjnego
RNG tylko dlatego, że renderował cały obraz naraz.

## Koniec planszy
Obwód z grubych ścian (2–3 komórki), a za nim **płaska mgła** (kolor `(168,196,228)` z lekką teksturą
śniegu ×0.6). Maska "poza planszą" = dopełnienie wypełnionej bryły obwodu (fill holes), rozmyta ~3 px.
Docelowo można zastąpić mgłę warstwą odległych gór.

## Rozgrywka
- **Kolizje i blokowanie śnieżek z maski** (dla ukosów z maski o drobnej siatce, nie z siatki kafli
  ani z grafiki). Ukośne ściany wymagają sprawdzania kolizji z maską lub liniami — zaplanować od początku.
- **Zasłanianie postaci:** postać stojąca za ścianą jest zasłaniana (widać na `walls-level.png`).
  Realizacja: ciąć bryłę na poziome paski (po jednym na rząd siatki) i sortować je razem z postaciami
  po pozycji stóp (y-sort). Na pierwszą wersję można pominąć i rysować ściany zawsze pod postaciami.
- Front ma 110 px, więc ściany ukośne i wysokie zabierają dużo widocznej podłogi — projektować cienkie
  i rzadkie, albo zmniejszyć HH.

## Słabe punkty (świadomie zaakceptowane)
- Wygląd jest "komputerowy" (oświetlenie liczone, nie rysowane). Upgrade: stemplowanie kilku
  ręcznych pagórków **bez konturu** (kontur dorysowuje kod na zewnętrznej sylwetce).
- Kontrast wierzchu ściany z podłogą jest niski — w razie potrzeby wzmocnić kontur/cień lub przyciemnić podłogę.
- Rozmiar frontu i sopelków to estymacja z proporcji postaci; dostroić na żywej grze.

## Kolejność prac dla ścian
1. Siatka ścian + pędzel i linia w edytorze (same kolorowe komórki).
2. Sylwetka (blur+próg+wobble) + bryła (dylatacja pionowa) + kontur + cień.
3. Pagórek: mapa wysokości, strefy pionowe z nierównym brzegiem (`rbn`), kolory.
4. Dekory, potem sopelki, potem kryształy (z deterministycznym hashem).
5. Chunki z cache'em (jak teren), y-sort pasków, kolizje z maski.

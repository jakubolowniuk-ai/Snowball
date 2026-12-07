# Ściany lodowe: specyfikacja (paczka „las i lód”, 7.12)

> **W grze (krok L1, 7.12):** znak `l` w `mapa.sciany.wiersze`, rysowanie w `scianyLod.js` (bryła, cień i kontur wspólne z `sciany.js`), liczby w `dane/sciany.js` (`WYGLAD_LODU`, piksele specyfikacji przeliczone na jednostki: 1 jednostka = 2,16 px). Ściany są rysowane raz na planszę (jak śnieżne), nie w kawałkach blisko kamery. Obrazy wzorcowe: `docs/terrain-reference/lod-poziom.jpg`, `lod-zblizenie.jpg`. Prototyp w Pythonie (`ice_reference.py`) nie jest w repozytorium (był w paczce).

# Snowball — ściany lodowe (renderer proceduralny z maski)

Uzupełnienie do `docs/walls-renderer.md` (ściany śnieżne). **Ten sam pipeline co ściany śnieżne:** siatka maski 27 px,
`soft2` (blur + wobble od współrzędnych świata + próg), bryła `body` (dylatacja pionowa HH=110), `run_bottom`,
chunki z cache'em, seed. Różni się tylko wnętrze: zamiast gładkiego pagórka jest **mur z bloków lodu pod czapą śniegu**.

Obrazy: `images/lod-poziom.png` (cały poziom: prosta, narożniki, X, V, koniec planszy), `images/lod-zblizenie.png`.
Kod: `reference/ice_reference.py` (prototyp; kolory w RGB, zapis przez `[:, :, ::-1]` do BGR).

**Dlaczego nie sprite'y:** wcześniejsza wersja ze sprite'ów (łańcuchy modułów, ukosy ścinane do 35°) wyszła słabo
(szwy, brak ciągłości na ukosach i skrzyżowaniach), użytkownik ją odrzucił. **Nie wracać do modułów sprite'owych.**
Sprite'y lodu (`ice/`, `ice2/`) nie są używane.

## Dane
Ta sama siatka ścian co śnieżne; **dodaj typ ściany `lód`** (id w siatce obok `śnieg`), wybierany w edytorze tym samym
pędzlem i narzędziem linii. Lód i śnieg mają osobne maski (jak rodzaje lasu): każda maska renderowana swoim kodem.

## Algorytm (liczby dla komórki gry ≈ 108 px; kolory RGB)
1. `S,T,body = wall_masks(g)`; `M = body > 0.5`; `rb = run_bottom(M)` = długość ciągłego odcinka bryły od jej dolnej
   krawędzi w górę (blur 2). Brzeg wobbluje jak przy śnieżnych.
2. **Czapa śniegu:** grubość `capth = 0.25·HH + 7·noise(16) + 3·noise(6)`. `cap = (rb ≥ HH − capth) & M`.
   Wszystko poniżej czapy (`ice = M & ~cap`) to front z lodu.
3. **Bloki lodu** (rzędy cegieł): `ICEH = HH − 0.25·HH`, dwa rzędy po `rowh = ICEH/2`. Szerokość bloku `BW = 56 px`,
   co drugi rząd przesunięty o `BW/2`. Dla piksela: `row = floor(rb/rowh)`, `v = (rb % rowh)/rowh`, `u` = pozycja w bloku
   (liczona od współrzędnej świata X, więc bez szwów między chunkami). Losowość bloku `j = hsh(bx,row)`.
4. **Kolor frontu:** gradient `(36,118,214)` → `(120,200,252)` po `tt = clip(rb/ICEH)^0.9`, plus ±11 jasności z `j`;
   faza krawędzi bloku: światło `(205,238,255)` po lewej/na górze (`hl`), cień `(20,88,185)` po prawej/na dole (`dk`),
   szew `(22,70,160)` szerokości ~4% bloku; smugi `noise(9, 0.035)` i połysk `sin(...)`.
5. **Pęknięcia i bąble** (na `ice`, blend 0.65): w ~30% bloków pęknięcie = łamana z 4–6 odcinków (random walk w dół,
   2–7 px w bok, 3–8 w dół), 30% odnóg (kolor `(185,230,255)`), cień pęknięcia `(35,100,200)` +1px, jasna linia
   `(195,236,255)` 1–2 px. W kolejnych ~20% bloków 2–4 bąble (r 1–2, `(210,242,255)` z obrysem `(60,140,225)`).
6. **Czapa:** `(252,254,255)`; cieniowanie wg normalnych z wysokości (EDT bryły, `1−exp(−d/26)`, światło
   `L=(−0.5,−0.6,0.65)`) w stronę `(188,214,242)`; cień pod nawisem `(172,205,240)` na 9 px; wgłębienie przy
   `rb = HH` `(205,226,248)`. Drobne grudki `noise(6, 0.012)`.
7. **Sople** z dolnej linii czapy (`|rb − (HH − capth)| < 0.7`): kępy 2–5 sopli co 7–13 px, przerwa z p=0.34
   (14–40 px) przed kępą, po kępie przerwa 20–60 px, sopel pomijany z p=0.25. Długość 10–24 px (+14–30 w 25% przypadków),
   szerokość u nasady `6–10 + L/9`, wypełnienie `(214,240,255)`, prawa połowa `(140,200,245)`, kontur `(40,92,170)`,
   biały refleks.
8. **Śnieg u podstawy:** grudki (elipsa `(9–17)×6`, `(250,253,255)` z cieniem `(176,208,240)`) co ≥26 px z p=0.4
   wzdłuż dolnej krawędzi (`1 < rb < 4`).
9. **Cień na ziemi:** `body` przesunięte (12 w dół, 10 w prawo), blur 10, siła 0.38, kolor `(105,135,185)`.
   **Kontur:** dylatacja `body` elipsą 9×9, kolor `(30,52,110)` pod bryłą.
10. **Kryształy lodu** (po złożeniu): kępy 2–4 odłamków (wysokość 22–46, szerokość 10–17, pochylenie ±0.35 rad),
    na czapie z p=0.011 na punkt siatki co 30 px (tylko wewnątrz, 16 px od brzegu) i u podstawy co ≥170 px z p=0.05.
    Odłamek: wielokąt 5-punktowy, jasne wypełnienie `(198,234,253)`, ciemniejsza prawa ściana `(128,194,236)`,
    kontur 2 px `(56,100,166)`, biały refleks. Rysowane na końcu, sortowane po y.
11. **Koniec planszy:** poza zamkniętym obrysem płaska mgła `(168,196,228)` (jak śnieżne).

## Kolizje i grubość
Jak przy ścianach śnieżnych: z maski. Zalecana grubość 1–2 komórki; grube bloki mają duży biały wierzch.

## Ograniczenia
- Wzór bloków jest regularny (cegła 56 px). Ukosy dziedziczą to z maski: bloki nie są obrócone, tylko „ścinane” przez
  kształt bryły. Przy ostrych ukosach linie szwów pozostają poziome — tak ma być w tym rzucie.
- Pęknięcia/bąble są losowane od pozycji bloku, więc deterministyczne, ale po przesunięciu ściany wzór się zmieni.
- Przejście lód ↔ śnieg w jednej ścianie nie jest zaprojektowane (osobne maski, styk bez wygładzania).

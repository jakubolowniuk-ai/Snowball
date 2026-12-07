# Las i krzaki: specyfikacja (paczka „las i lód”, 7.12)

> **W grze (kroki L2–L3, 7.12):** znaki `1`..`7` w `mapa.sciany.wiersze` (kolejność rodzajów z tabeli niżej), rysowanie w `las.js`, dane w `dane/las.js` (przepisany `forest.json`), sprite'y w `assets/las/` (WebP zmniejszone do rozmiaru rysowania w grze: 9,3 MB → 1,2 MB). Różnice od specyfikacji: maska lasu liczona co 2 jednostki; podkład i zasłanianie postaci z przybliżonego kształtu sprite'a (elipsa), bo gra nie czyta pikseli obrazków (działa też po otwarciu z dysku); jasność sprite'a przez drugie rysowanie (jaśniej) albo czarną sylwetkę (ciemniej); kolizja z kratek mapy (jak ściany), bez pomniejszania o 12 px. Las jest w warstwie ścian i zasłania postać stojącą za nim tak jak ściana. Obrazy wzorcowe: `docs/terrain-reference/las-*.jpg`.

# Snowball — las i krzaki (gęsty pas = koniec planszy), 7 rodzajów, wysoki i niski

Uzupełnienie do `docs/terrain-renderer.md` i `docs/walls-renderer.md`. **Ta sama infrastruktura:** drobna siatka maski
(27 px = 1/4 komórki gry 108 px), blur + próg + wobble liczony od współrzędnych świata, chunki 512×512 z cache'em,
deterministyczne losowanie z hasha (pozycja chunku, seed mapy), pędzel w edytorze na pasku narzędzi.

Las **nie jest kafelkowany ani autotilowany**. Malujesz maskę, a renderer rozsiewa sprite'y. To zastępuje poprzednią
wersję tego dokumentu (format 1, 34 sprite'y, jeden rodzaj) — stare pliki można usunąć.

Obrazy referencyjne: `images/las-rodzaje.png` (wszystkie rodzaje obok siebie, z postaciami dla skali),
`images/las-wysokie-zblizenie.png`, `images/las-niskie-zblizenie.png`.
Referencyjny kod: `reference/forest_reference.py` (prototyp Pythona; liczy się algorytm i liczby, nie kod).

## 1. Rodzaje (wybierane w edytorze)

Rodzaj = zestaw pul sprite'ów z wagami + kolor podkładu. Wysokość („wysoki”/„niski”) wynika z rodzaju, nie z osobnego
ustawienia. Pełna definicja jest w `forest/forest.json` → `types`.

| id | nazwa w edytorze | wysokość | charakter |
|---|---|---|---|
| `sp` | Świerkowy gęsty | wysoki | zwarta ściana świerków, krzaki z przodu. Najlepszy na koniec planszy |
| `mix` | Mieszany | wysoki | świerki + dęby/brzozy + krzaki. Najbardziej naturalny |
| `air` | Rzadki | wysoki | drzewa z kępami koron i gołe krzewy, przeziernie, widać pnie |
| `dec` | Liściasty | wysoki | dęby, brzozy, topole, dużo śniegu |
| `lowE` | Niski świerkowy | niski | same krzaki i żywopłoty zimozielone |
| `lowD` | Niski liściasty | niski | krzewy liściaste i jagodowe, żywopłot liściasty |
| `lowM` | Niski mieszany | niski | mieszanka obu |

W siatce maski zapisuj **id rodzaju na komórkę** (0 = brak, 1..7 = rodzaje w kolejności z tabeli). Każdy rodzaj ma
własną maskę (`M_t = siatka == t`), z własnym blurem, EDT i rozsiewem. Dzięki temu pas „wysoki mieszany” stykający się
z „niskim świerkowym” liczy odległość od brzegu osobno i nie psuje się na styku.

**Zalecana grubość pasa (ważne, bo klasa sprite'a zależy od odległości od brzegu):**
- niski: **50–70 px** (2–3 komórki drobne 27 px). Wychodzą same krzaki; pas nie zasłania pola gry.
- wysoki: **min. 140 px**, najlepiej 200+. Poniżej ~110 px wysokie drzewa się nie pojawiają (same krzaki).
- Edytor: pokazuj podczas malowania grubość lokalną (EDT) albo ostrzeżenie „pas za cienki na wysoki rodzaj”.

## 2. Algorytm (rysowane raz do chunków, stała pamięć)

1. **Maska rodzaju** `M_t`: siatka → nearest do pikseli → blur (σ 12) → szum wobble (skale 28 i 9×0.4, amplituda 0.12,
   waga `4·v·(1−v)`) → próg 0.5 (jak przy ścianach, `soft2`). Od współrzędnych świata, żeby chunki się zszywały.
2. **EDT** = odległość od brzegu maski (w px). Klasa wagi: `d < 12` → `weights_edge`; `12 ≤ d < 34` → `weights_mid`;
   `d ≥ 34` → `weights_deep`. Rodzaje niskie mają jedną wagę `weights_all`. (progi: `forest.json → edt_classes`)
3. **Punkty rozsiewu:** siatka co `34×22 px` (`scatter.step_x/step_y`), losowe przesunięcie ±45% / ±40%,
   co drugi rząd przesunięty o pół kroku w X. Punkt tylko jeśli leży w masce. Seed = hash(chunk, seed mapy, id rodzaju).
   Punkty z sąsiednich chunków przy krawędzi chunku liczyć w obu (z marginesem ~300 px), rysować tylko własne piksele,
   żeby wysokie drzewa nie były ucinane na granicy chunków.
4. **Sprite:** losowanie puli wg wag klasy, potem losowy sprite z puli. Skala: wysokość = losowa z `target_height_px`
   puli. Wyjątek: pule `bush_e`, `bush_d`, `bush_b` — jeśli sprite jest wyższy niż szerszy ×1.15, wysokość × 1.15.
   Odbicie poziome 50%. Jasność ×U(0.94, 1.05) tylko na RGB.
5. **Kolejność rysowania:** sortowanie po y stopy (**razem z zawodnikami i pociskami**, jak przy ścianach).
   Kotwica sprite'a = dół środek, przesunięty **w górę o 4% wysokości** (podstawa to kopka śniegu).
6. **Podkład (underlay)** — żeby między drzewami nie było dziur: suma kanałów alfa sprite'ów danego rodzaju →
   próg 0.5 → domknięcie morfologiczne elipsą 31 px → blur 1.2 → wypełnienie kolorem `underlay_rgb` rodzaju
   **pod** sprite'ami. Kolory: świerkowy `(30,76,66)`, mieszany `(44,86,76)`, rzadki `(176,198,224)`, liściasty
   `(150,172,200)`. Rzadki i liściasty mają jasny podkład celowo (nie mają sprite'ów wypełniających).
7. **Cień na ziemi** (pod podkładem, tylko poza podkładem): maska przesunięta o (10 w dół, 8 w prawo), blur 9,
   siła 0.30, kolor `(105,135,165)`.
8. **Koniec planszy:** poza pasem płaska mgła `(168,196,228)` (jak przy ścianach), jeśli pas zamyka mapę.

## 3. Kolizje

Z **maski** pomniejszonej o ok. 12 px, nie z pni. Cała masa lasu = przeszkoda dla zawodników i pocisków, niezależnie
od rodzaju i wysokości. (Wysokie drzewa przy brzegu wystają **ponad** maskę — to tylko grafika.)

## 4. Pule sprite'ów (`forest.json → pools`, pliki w `forest/sprites/`)

Nazwa pliku = `<pula>_<arkusz>_<nr>.png`, PNG z kanałem alfa, obrys ciemnoniebieski już w sprite'ach.

| pula | szt. | wysokość docelowa px | co to |
|---|---|---|---|
| `spruce` | 12 | 210–290 | wysokie świerki |
| `airy` | 7 | 210–290 | rzadkie drzewa z koronami |
| `tuft` | 8 | 200–270 | kępy / rzadkie korony |
| `decid` | 8 | 210–290 | drzewa liściaste |
| `sapling` | 4 | 110–150 | młode drzewka |
| `fill` | 6 | 120–155 | zwarte wypełnienia (świerkowe) |
| `bush_e` | 10 | 72–105 | krzaki zimozielone |
| `hedge` | 6 | 58–76 | niskie żywopłoty zimozielone |
| `bush_b` | 13 | 80–112 | krzaki jagodowe / mieszane |
| `bush_d` | 9 | 80–115 | krzewy liściaste |
| `hedge_d` | 2 | 60–80 | żywopłot liściasty |

Razem 85 sprite'ów. Wysokości są dobrane do postaci ≈ 210 px (przy komórce gry 108 px); **przy innym rozmiarze
komórki skaluj liniowo** (`target_height × cell/108`).

## 5. Edytor

- Narzędzie „Las” na pasku, **lista 7 rodzajów** (nazwy z tabeli) + pędzel okrągły i linia (jak przy ścianach).
- Gumka usuwa id lasu. Malowanie rodzajem X zastępuje id w komórce.
- Podgląd na żywo tym samym rendererem co gra (chunki).
- Ostrzeżenie o zbyt cienkim pasie dla rodzaju wysokiego (patrz pkt 1).

## 6. Ograniczenia (znane, nie ukrywamy)

- **Powtarzalność:** 85 sprite'ów; wzór czasem się powtarza (np. ten sam krzak z jagodami w rzędzie). Gęstość, odbicie
  i zmiana skali to maskują, nie eliminują. Więcej sprite'ów = lepiej, tylko dorzucić do `pools` (nic w kodzie).
- **Rzadki i liściasty są mniej „ścienne”:** przeświecają pnie i gałęzie, granica z polem gry jest nierówna. Na koniec
  planszy lepsze `sp` i `mix`. `air`/`dec` raczej jako dekoracja.
- **Liściasty jest bardzo biały** i słabiej kontrastuje z podłożem.
- **Cienkie gałązki** w niskim liściastym z daleka tworzą brązowy szum. Najlepiej wyglądają krzewy z grubszymi gałęziami.
- **Wysokie drzewa zasłaniają pole gry nad pasem** (rysowane w górę od stopy). Pas wysoki przy dolnej krawędzi mapy
  zasłoni do ~290 px pola gry — ustaw go z marginesem albo użyj niskiego.
- Pominięte celowo: arkusze F3, F4 (inny styl), gołe żywopłoty G4 (nie pasują), sprite'y z cienkimi gałązkami.

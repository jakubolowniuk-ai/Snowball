> **Ustalenia z Jakubem (29.11.2026), ważniejsze niż tekst niżej:**
> - Edytor map już istnieje (`editor.html`, kroki E3–E7). Nie budujemy nowego: renderer terenu dokładamy do istniejącego edytora i gry. Układ edytora zostaje (narzędzia po lewej, paleta po prawej), dochodzi rozmiar pędzla.
> - Teren to na razie **tylko wygląd**: bez poślizgu na lodzie (dane mapy będą na to gotowe, poślizg później jako osobny krok). *Aktualizacja 2.12: poślizg na lodzie zrobiony (P3, `lod` w `config.js`).*
> - Siatka terenu jest **stała i drobna**: `rozmiarKratkiTerenu` w `config.js` (12,5 jednostki = 1/4 kratki 50). Zamiast ustawiania kratki w edytorze jest rozmiar pędzla.
> - **Śnieg = zwykłe tło** (gumka); materiały to lód i udeptany (u nas „ubity”). Dane mapy zostają w formacie wierszy znaków (`.` śnieg, `l` lód, `u` udeptany), nie liczb.
> - Kolejność prac w naszym planie: kroki T1–T6 w `docs/PLAN_WDROZENIA.md`.
> - Obrazy referencyjne są w `docs/terrain-reference/` (zrzuty z telefonu Jakuba, 30.11).
> - Parametry z tabeli niżej są w pikselach prototypu; u nas są w jednostkach pola (`dane/teren.js`, pole `ksztalt`) i dostrojone na oko (T2): nasz szum ma mniejszy zakres, więc „falowanie” jest większe niż w tabeli.

# Snowball — renderer terenu (lód + udeptany śnieg) i edytor map

Plik dla agenta tworzącego edytor map. Obrazy referencyjne leżą w `docs/terrain-reference/`
(patrz sekcja "Obrazy"). Wartości liczbowe poniżej to parametry z działającego prototypu
(zrobionego na zrzucie ekranu 2520×1080; komórka gry ≈ 108 px).

## Cel
Gracz maluje w edytorze taflę lodu i udeptany śnieg w dowolnych kształtach. Renderer ma z samych
danych (siatki) wygenerować ładny, spójny wygląd z zachowaniem detali (pęknięcia lodu, ślady stóp).
Edytor ma być wygodny na telefonie (główna platforma użytkownika).

## Zasady nadrzędne
1. **Dane osobno, wygląd osobno.** Mapa zapisuje tylko siatkę typów terenu (+ seed). Żadnych
   wyrenderowanych obrazów w pliku mapy. Zmiana renderera nie może psuć starych map.
2. **Drobna siatka terenu.** Maska terenu w siatce 1/4 komórki gry (≈27 px przy komórce 108 px).
   Rozgrywka (poślizg na lodzie, kolizje) sprawdza maskę w punkcie, gdzie stoi gracz — nie liczy
   z wyrenderowanej grafiki.
3. **Tekstury w współrzędnych świata, nie kafla.** Lód i udeptany śnieg to płynnie powtarzalne
   (seamless) tekstury sampleowane po współrzędnych świata i wycinane maską. Dzięki temu pęknięcia
   lodu są ciągłe w całej tafli, niezależnie od kształtu.
4. **Obiekty zawsze na wierzchu** (domek, murek, postacie, kupki śnieżek). Teren jest pod nimi.
5. **Cache w chunkach.** Teren rysowany do ukrytych płócien 512×512 px; po edycji odświeżamy tylko
   dotknięte chunki + sąsiednie (rozmycie sięga poza krawędź). Nigdy nie liczyć rozmycia co klatkę.

## Dane
- `terrain[y][x]` w drobnej siatce: `0 = śnieg`, `1 = lód`, `2 = udeptany`.
- Priorytet przy styku: lód > udeptany > śnieg (lód rysowany na wierzchu; udeptany odsunięty o ~2 px
  od lodu).
- Plik mapy: siatka + `seed` (losowość dekorów deterministyczna: hash(pozycja, seed)).

## Algorytm kształtu (wspólny dla lodu i udeptanego)
1. Wejście: binarna maska typu terenu w drobnej siatce, powiększona do rozdzielczości ekranu
   (nearest).
2. `v = gaussian_blur(maska, sigma)`.
3. Dodaj szum "wobble" liczony **od współrzędnych świata** (żeby edycja jednej komórki nie zmieniała
   odległych krawędzi): `v += (noise(skala 30) + 0.4*noise(skala 9)) * amplituda * waga`,
   gdzie `waga = clip(4*v0*(1-v0), 0, 1)` (v0 = rozmyta maska) — szum działa tylko przy brzegu,
   inaczej powstają "wyspy" w pustych miejscach.
4. `alpha = clip((v - 0.5)/w + 0.5, 0, 1)` — `w` steruje miękkością brzegu.

### Parametry (px przy komórce gry ≈108 px — skalować proporcjonalnie do rozmiaru komórki)
| warstwa | sigma | w (miękkość) | amplituda wobble |
|---|---|---|---|
| lód | 12 | 0.16 | 0.06 |
| udeptany | 26 | 0.30 | 0.14 |

Lód: kształt = namalowana maska zmniejszona o ~2 px przed rozmyciem. **Bez kołnierza śnieżnego**
(użytkownik zdecydował: wygląda sztucznie; ścieżka z miękkim brzegiem wygląda najlepiej, lód ma
przypominać ten styl).

## Wygląd lodu
- Tekstura lodu seamless (docelowo osobny asset ~512×512, 2–3 warianty wybierane szumem o dużej
  skali, żeby nie było widać powtórzeń). W prototypie użyto wycinka ze zrzutu odbitego w lustrze —
  to tymczasowe.
- Cień wewnętrzny przy krawędzi: pas ~16 px, kolor `(70,135,190)`, siła 0.38 (malejąca ku środkowi,
  kwadratowo).
- Cienka jasna linia przy krawędzi (kolor `(110,170,215)`, siła ~0.55).
- Połyski: ~160 małych białych krzyżyków (linie 12 px) rozrzuconych losowo (seed), siła 0.55.
- Cień pod taflą: przesunięty o 6 px w dół, blur 12, siła 0.10, kolor `(110,140,190)`.

## Wygląd udeptanego śniegu
- Bazowy kolor `(203,213,232)` + drobny detal wzięty z tekstury śniegu (`tekstura - blur(tekstura, 25)`,
  mnożnik 0.8), żeby nie był płaski.
- Brzeg miękki (patrz parametry), **bez konturu**.
- Ślady stóp jako dekory: pary owali (osie ~6×11 px, odstęp ~26 px), losowy kąt, kolor `(176,188,212)`,
  siła ~0.6, rozmycie 1.4 px. Rozrzut: co ~34 px siatka próbek, prawdopodobieństwo 0.5, tylko
  wewnątrz ścieżki (odsunięcie od brzegu ≥ 20 px). Docelowo lepiej użyć kilku ładnych sprite'ów śladów.

## Edytor (UI, mobile-first)
- Pasek narzędzi na dole: Śnieg / Lód / Udeptany / Gumka, + rozmiar pędzla.
- Pędzel okrągły malujący komórki drobnej siatki; podgląd siatki półprzezroczysty podczas edycji,
  wynik renderera po puszczeniu palca.
- Podczas ciągnięcia palcem rysować tryb uproszczony (sama maska), pełny render po zakończeniu
  pociągnięcia (wydajność).
- Cofnij/Ponów (historia zmian siatki).

## Kolejność prac
1. Siatka terenu + pędzel (bez ładnej grafiki, same kolorowe komórki).
2. Maska → rozmycie → próg z wobble (kształty).
3. Tekstury świata (lód, udeptany).
4. Cień wewnętrzny, połyski, ślady (dekory).
5. Chunki z cache'em.
6. Zapis/odczyt mapy + test: wczytanie starej mapy po zmianie renderera.

## Obrazy (w `docs/terrain-reference/`)
- `editor.png` — widok edytora (siatka, pasek narzędzi)
- `render-1.png`, `render-2.png` — dwa układy terenu wyrenderowane z tych samych tekstur
- `original.png` — zrzut ekranu gry przed zmianami (stary, kanciasty teren)

W obrazach referencyjnych resztki starego podłoża pod obiektami to artefakt makiety — w grze
teren i obiekty są osobnymi warstwami, więc ich nie będzie.

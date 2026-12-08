# Prompty do brakujących grafik (8.12)

Grafiki, które gra dziś zastępuje (kształtem rysowanym kodem, emoji albo cudzym obrazkiem). Bez bossa Bartka i skrzyń (Jakub już je robi). Gdzie co wpiąć po zrobieniu: `docs/GRAFIKI.md`.

Prompty są po angielsku, bo generatory obrazków lepiej je rozumieją. Na początku każdego promptu wklej **wspólny styl**, a na końcu **wspólne wymagania**. Najlepiej dołączyć jako wzór jedną gotową grafikę z gry (np. `assets/bonusy/kakao.png` albo `assets/dekoracje/fort_1.png`).

**Wspólny styl:**
> Cartoon game asset for a winter snowball-fight mobile game, same style as the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, cute and readable at small size.

**Wspólne wymagania:**
> Transparent background, PNG, single object centered, no text, no drop shadow, no glow, no ground under the object.

Skala gry: 2 px obrazka = 1 jednostka pola. Rozmiary poniżej podaję w pikselach gotowego pliku (można wygenerować większy i zmniejszyć).

## 1. Ikona bonusu Kolega-cień
Plik `assets/bonusy/kolega_cien.png`, 128 × 128 px. Dziś: kula w kolorze.
> Icon of a dark, semi-transparent shadow silhouette of a kid in a winter jacket and beanie, standing protectively with one arm raised, slightly purple-grey (#4a4a5a) with lighter rim, ghostly but friendly. Fits a 128×128 square, object fills about 90%.

## 2. Moneta (łup)
Plik `assets/lupy/moneta.png`, 64 × 64 px. Dziś: złote kółko rysowane kodem.
> Gold coin seen slightly from above, with an embossed white snowflake in the center, thick rim, shiny highlight on the upper left. Fits a 64×64 square.

## 3. Stos śnieżek (stanowisko)
Plik `assets/stanowiska/stos_sniegu.png`, ok. 128 × 128 px. Dziś: białe kule rysowane kodem. Gra zmniejsza obrazek, gdy ubywa gałek.
> Neat pyramid pile of about ten round snowballs, view from slightly above (3/4 top-down), white with light blue shading, compact and wider than tall.

## 4. Armatka na śnieżki (stanowisko)
Plik `assets/stanowiska/armatka.png`, ok. 128 × 128 px. Dziś: szara armatka rysowana kodem. Są wersje z 27.11, ale na czarnym tle z poświatą: ten prompt daje czysty obrazek.
> Small wooden toy cannon on two wheels for shooting snowballs, barrel pointing up-left, light blue metal bands on the barrel, a few snowballs stacked next to the wheel, 3/4 top-down view.

## 5. Wieżyczka z bonusu (na planszy)
Dziś: rysowana kodem (podstawa, kopułka w kolorze drużyny, obracana lufa). Potrzebne **dwa pliki**, bo lufa kręci się osobno:
- `assets/wiezyczka/podstawa.png`, ok. 80 × 80 px:
> Small automatic snowball turret base: sturdy grey metal box on short legs with a round dome on top, a white neutral panel on the dome (the game tints it with the team color), 3/4 top-down view, no barrel.
- `assets/wiezyczka/lufa.png`, ok. 64 × 24 px:
> Short grey metal cannon barrel lying horizontally pointing right, round muzzle with a snowball inside, simple shapes. The barrel will be rotated by the game around its left end.

## 6. Meta „szkoła”
Plik `assets/cele/szkola.png`, 320 × 240 px. Dziś: złoty krąg z flagą. Kotwica: środek podstawy.
> Front entrance of a small snowy village school, brick walls with snow on the roof, double wooden door, a little bell tower, two small windows with warm light, snow piles at the steps, 3/4 top-down view, wider than tall.

## 7. Rzeczy do zebrania
Trzy pliki po 64 × 64 px: `assets/cele/zeszyt.png`, `assets/cele/piornik.png`, `assets/cele/rekawiczka.png`. Dziś: niebieski zeszyt rysowany kodem. Ten sam obrazek gra rysuje mniejszy nad głową przeciwnika, który niesie rzecz.
> Blue school notebook with a white label, lying slightly tilted.

> Red zippered pencil case with a pencil sticking out.

> Single green knitted winter mitten with a white snowflake pattern.

## 8. Przedmiot do zdobycia (plecak)
Plik `assets/cele/plecak.png`, 80 × 80 px. Dziś: pomarańczowy plecak rysowany kodem. Ten sam obrazek gracz niesie nad głową.
> Orange kid's school backpack with two straps, front pocket and a small snowflake keychain, standing upright.

## 9. Zaspy do rozbicia (luźny śnieg)
Dziś: obrazki zwykłych zasp, więc nie odróżnia się ich od twardych. Trzy pliki w `assets/dekoracje/zima/`, rozmiary jak zwykłe zaspy (gra przy trafieniach sama je zmniejsza i trzęsie):
- `zaspa_krucha_a.png`, 96 × 80 px (jak `zaspa_wysoka_a`)
- `zaspa_krucha_b.png`, 196 × 73 px (jak `zaspa_dluga_a`)
- `zaspa_krucha_c.png`, 140 × 92 px (jak `zaspa_sanki_a`)
> Loose, fluffy powder snow drift, clearly softer and crumblier than a packed snow drift: lumpy uneven surface, small loose clumps around the base, a few visible cracks, slightly sparkly, very light blue-white. Same outline and shading as the attached snow drift reference. Size: [rozmiar z listy], shape: [tall mound / long low drift / drift with a sled sticking out].

## 10. Ikony przedmiotów ekwipunku
Sześć plików po 128 × 128 px w `assets/przedmioty/`. Dziś: emoji. Rysowane w ekwipunku, sklepie, na ekranie wyniku i na planszy, gdy wypadną ze skrzyni. Kolory ubrań neutralne (skórki zmieniają tylko kurtkę postaci, nie te ikony).
- `czapka_welniana.png`
> Red knitted wool beanie with a white pompom and a folded brim.
- `rekawice_cieple.png`
> Pair of thick padded winter gloves, dark blue with fur cuffs.
- `szalik_dlugi.png`
> Long striped knitted scarf (red and white), loosely curled, fringe at the ends.
- `kurtka_puchowa.png`
> Puffy quilted down jacket with a hood and two big front pockets, teal color, shown from the front.
- `buty_zimowe.png`
> Pair of chunky winter boots with fur tops and grippy soles, brown.
- `spodnie_narciarskie.png`
> Padded ski trousers with suspenders, navy blue, reinforced knees.

## Brakuje, ale bez zastępstwa w grze
Z `docs/GRAFIKI.md`, gra dziś po prostu ich nie ma: mur ze śnieżnych bloków w stylu gry, ślady na śniegu, latarnia. Prompty dopiszę, gdy Jakub zdecyduje, że mają wejść do gry.

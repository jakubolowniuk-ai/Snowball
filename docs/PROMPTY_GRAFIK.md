# Prompty do brakujących grafik (8.12)

Grafiki, które gra dziś zastępuje (kształtem rysowanym kodem, emoji albo cudzym obrazkiem), plus skrzynie. Bez bossa Bartka. Prompty generują **zestawy** (arkusz z kilkoma grafikami w siatce); agent tnie arkusz na pliki i podpina je w grze (`docs/GRAFIKI.md`).

Prompty są po angielsku, bo generatory obrazków lepiej je rozumieją. Każdy jest kompletny (styl i wymagania w środku). Najlepiej dołączyć jako wzór gotową grafikę z gry (np. `assets/bonusy/kakao.png`, `assets/dekoracje/fort_1.png`, przy zaspach `assets/dekoracje/zima/zaspa_wysoka_a.png`).

Wspólny styl i wymagania (już wpisane w każdy prompt):
> cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, readable at small size. Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each object fully separated with wide empty space around it, nothing overlapping cell borders.

## Zestaw 1: ekwipunek (6 ikon)
Pliki `assets/przedmioty/<nazwa>.png`, po 128 × 128 px. Kolejność w siatce = kolejność plików: czapka_welniana, rekawice_cieple, szalik_dlugi, kurtka_puchowa, buty_zimowe, spodnie_narciarskie.

```
Sprite sheet of 6 winter clothing item icons for a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each icon centered in its own equal square cell, all icons at the same scale and viewed from the front. Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, readable at small size.
Row 1: (1) red knitted wool beanie with a white pompom and a folded brim; (2) pair of thick padded winter gloves, dark blue with fur cuffs; (3) long red-and-white striped knitted scarf, loosely curled, fringe at the ends.
Row 2: (4) puffy quilted teal down jacket with a hood and two big front pockets; (5) pair of chunky brown winter boots with fur tops and grippy soles; (6) navy padded ski trousers with suspenders and reinforced knees.
Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 2: łupy i cele zadań (6 grafik)
Kolejność: moneta (`assets/lupy/moneta.png`, 64 px), ikona bonusu Kolega-cień (`assets/bonusy/kolega_cien.png`, 128 px), zeszyt, piórnik, rękawiczka (`assets/cele/…`, 64 px), plecak (`assets/cele/plecak.png`, 80 px).

```
Sprite sheet of 6 small collectible game icons for a winter snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each icon centered in its own equal square cell, similar visual size. Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, readable at small size.
Row 1: (1) gold coin seen slightly from above with an embossed white snowflake in the center, thick rim, shine on the upper left; (2) power-up icon: dark semi-transparent shadow silhouette of a kid in a winter jacket and beanie, one arm raised protectively, purple-grey (#4a4a5a) with a lighter rim, ghostly but friendly; (3) blue school notebook with a white label, slightly tilted.
Row 2: (4) red zippered pencil case with a pencil sticking out; (5) single green knitted mitten with a white snowflake pattern; (6) orange kid's school backpack with two straps, a front pocket and a small snowflake keychain, standing upright.
Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 3: stanowiska i wieżyczka (4 grafiki)
Kolejność: stos (`assets/stanowiska/stos_sniegu.png`, ok. 128 px), armatka (`assets/stanowiska/armatka.png`, ok. 128 px), podstawa wieżyczki (`assets/wiezyczka/podstawa.png`, ok. 80 px), lufa wieżyczki (`assets/wiezyczka/lufa.png`, ok. 64 × 24 px).

```
Sprite sheet of 4 game objects for a winter snowball-fight mobile game, arranged in a grid of 2 columns and 2 rows, each object centered in its own equal square cell, 3/4 top-down view, consistent scale. Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, readable at small size.
Row 1: (1) neat pyramid pile of about ten round snowballs, white with light blue shading, wider than tall; (2) small wooden toy cannon on two wheels for shooting snowballs, barrel pointing up-left, light blue metal bands, a few snowballs next to the wheel.
Row 2: (3) base of a small automatic snowball turret WITHOUT a barrel: sturdy grey metal box on short legs with a round dome on top and a plain white panel on the dome; (4) the separate turret barrel alone: short grey metal barrel lying horizontally pointing right, a snowball visible in the round muzzle, about three times longer than wide.
Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 4: skrzynie (3 rodzaje)
Kolejność: mała, duża, wielka (`assets/skrzynie/mala.png`, `duza.png`, `wielka.png`, ok. 96, 112, 128 px). Na planszy rozbija się je śnieżkami, w sklepie się je kupuje.

```
Sprite sheet of 3 treasure chests for a winter snowball-fight mobile game, arranged in one row of 3 equal square cells, closed chests, 3/4 top-down view, each clearly bigger and richer than the previous one. Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, readable at small size.
(1) small chest: simple wooden crate-like chest with iron corners and a bit of snow on the lid; (2) big chest: larger wooden chest with gold metal bands, a gold lock and a red ribbon bow, snow on the lid; (3) huge chest: large ornate chest made of blue ice crystal and gold, glowing light blue gems on the front, icicles hanging from the lid, sparkles.
Transparent background, no text, no labels, no drop shadows, no glow outside the object, no ground. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 5: zaspy do rozbicia (3 grafiki)
Kolejność: `assets/dekoracje/zima/zaspa_krucha_a.png` (96 × 80 px), `zaspa_krucha_b.png` (196 × 73 px), `zaspa_krucha_c.png` (140 × 92 px). Dołącz jako wzór zwykłą zaspę.

```
Sprite sheet of 3 loose powder snow drifts for a winter snowball-fight mobile game, arranged in one row, 3/4 top-down view, same scale. They must look clearly softer and crumblier than the attached packed snow drift reference: lumpy uneven surface, small loose clumps around the base, a few visible cracks, slightly sparkly, very light blue-white. Same outline and shading style as the reference: bold dark navy outline (#14213d), clean cel shading.
(1) tall rounded mound, slightly taller than wide (about 6:5); (2) long low drift, about 2.7 times wider than tall; (3) medium drift with a small wooden sled sticking out of it, about 1.5 times wider than tall.
Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each object fully separated with wide empty space around it.
```

## Zestaw 6: sterowanie (5 grafik, 10.12)
Dziś rysowane kodem w `draw.js` (`rysujPad`, `rysujCelowanie`). Kolejność: podstawa joysticka (`assets/sterowanie/pad_podstawa.png`, 256 px), gałka (`pad_galka.png`, 128 px), ikona przeniesienia joysticka na drugą stronę (`pad_ikona.png`, 96 px), pierścień celu pod palcem (`cel_pierscien.png`, 128 px), pierścień siły rzutu (`cel_sila.png`, 128 px; tylko blade tło, kolorowy łuk siły dalej rysuje kod, bo wypełnia się w trakcie trzymania). W grze są półprzezroczyste, więc grafiki mają być jasne i proste.

```
Sprite sheet of 5 on-screen control elements (HUD) for a winter snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows (last cell empty), each element centered in its own equal square cell, viewed straight from above (flat, not 3/4). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft colors, very simple and readable at small size, light enough to look good at 50% opacity over a snowy background.
Row 1: (1) virtual joystick base: a flat round disc of packed snow and ice, pale blue (#2a6fd6 accents) with a slightly raised frosty rim, four tiny snowflake marks at top, bottom, left and right, the middle mostly empty and smooth; (2) joystick knob: one big round snowball with a soft blue shade, a red knitted band around it like a beanie cuff, glossy highlight, looks pleasant to press; (3) small round badge icon: a mini snowball joystick in the middle with two curved arrows around it pointing left and right (meaning "move to the other side"), white badge with a blue rim.
Row 2: (4) target ring: a thin clean circle made of a dashed frosty blue (#2a6fd6) line with four small snowflake-shaped ticks at top, bottom, left and right, completely empty in the middle; (5) power ring background: a plain thin pale grey-blue circle with a subtle icy texture, completely empty in the middle, no ticks.
Transparent background, no text, no labels, no drop shadows, no glow, no ground. Each element fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Pojedyncza grafika: meta „szkoła”
`assets/cele/szkola.png`, 320 × 240 px, kotwica: środek podstawy. Za duża do arkusza.

```
Single game object for a winter snowball-fight mobile game: front entrance of a small snowy village school, brick walls with snow on the roof, double wooden door, a little bell tower, two small windows with warm light, snow piles at the steps, 3/4 top-down view, wider than tall (4:3). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors. Transparent background, no text, no drop shadow, no glow, no ground.
```

## Brakuje, ale bez zastępstwa w grze
Z `docs/GRAFIKI.md`, gra dziś po prostu ich nie ma: mur ze śnieżnych bloków w stylu gry, ślady na śniegu, latarnia. Prompty dopiszę, gdy Jakub zdecyduje, że mają wejść do gry.

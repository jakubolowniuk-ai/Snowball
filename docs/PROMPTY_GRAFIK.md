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

## Zabudowania (10.12)
Zestawy budynków i obiektów do map. Jako wzór dołącz `assets/dekoracje/zima/dom_a.png` (dom 340 × 291 px). Agent tnie arkusz, liczy rozmiar w grze, kotwicę (środek podstawy) i kolizję i dopisuje je do `dane/dekoracje.js`.

## Zestaw 7: osiedle z bloków (mapy 1.2, 2.1)
Pliki `assets/dekoracje/budynki/osiedle_*.png`.

```
Sprite sheet of 6 buildings and objects for a winter housing-estate level of a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) small 3-storey apartment block, pale yellow plaster, one entrance with a little canopy and steps, rows of windows with warm light; (2) taller 5-storey apartment block, light blue plaster, small balconies with snow on them, one entrance; (3) neighbourhood corner shop, single storey, green-and-white striped awning, big shop window with jars and bread inside.
Row 2: (4) metal carpet-beating frame (trzepak): a low green painted pipe bar frame with snow on the top bar; (5) small brick shelter for rubbish bins with a flat roof and a wooden gate, two green bins visible inside; (6) wooden park bench next to an old street lamp with a warm glowing lantern.
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 8: garaże i zaplecze (mapy 2.4, 3.2, 3.4)
Pliki `assets/dekoracje/budynki/garaze_*.png`.

```
Sprite sheet of 6 buildings and objects for a winter back-alley garages level of a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) single corrugated metal garage with a closed rusty red door; (2) single corrugated metal garage with a closed teal door; (3) single corrugated metal garage with the door half open and a sled and boxes visible inside.
Row 2: (4) small grey concrete electrical transformer box with a lightning symbol plaque (no text); (5) old wooden construction trailer on blocks, one small window, a stove pipe on the roof; (6) group of three old metal barrels and two wooden crates covered with snow.
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 9: szkoła i boisko (mapy 1.4, 1.5)
Pliki `assets/dekoracje/budynki/szkola_*.png`.

```
Sprite sheet of 5 objects for a winter school-yard level of a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows (last cell empty), each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) small sports equipment container, red painted wood with a double door; (2) football goal with a white frame and a snow-covered net; (3) small wooden spectator stand with three rows of benches.
Row 2: (4) bicycle shelter with a curved transparent roof and two kids' bikes inside; (5) school side wing: one-storey brick building with big windows and a gutter, wider than tall.
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 10: rynek świąteczny (mapy 2.5)
Pliki `assets/dekoracje/budynki/rynek_*.png`.

```
Sprite sheet of 6 objects for a winter Christmas market level of a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) wooden Christmas market stall with a red roof, steaming pots of hot cocoa on the counter; (2) wooden market stall with a green roof selling gingerbread hearts hanging from the roof edge; (3) wooden market stall with a blue roof selling colourful glass baubles.
Row 2: (4) small wooden stage with a big decorated Christmas tree with lights and a star (tree on the stage); (5) Santa's red wooden sleigh full of wrapped gifts, no reindeer; (6) small round newspaper kiosk with a green dome roof and a little window.
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 11: kryjówka Geralda (mapy poziom 4)
Pliki `assets/dekoracje/budynki/gerald_*.png`.

```
Sprite sheet of 5 buildings and objects for a winter hideout level of a snowball-fight mobile game (a runaway elf hides here), arranged in a grid of 3 columns and 2 rows (last cell empty), each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) old greenhouse with a white metal frame, some glass panes cracked or missing, snow on the roof, dry plants inside, wider than tall; (2) small crooked elf workshop, dark green wooden walls, round window, curly brick chimney with smoke, a pointy roof; (3) snowed-in tool shed with a pickaxe and a shovel leaning on the wall.
Row 2: (4) pile of stolen wrapped Christmas gifts of different sizes under a torn tarp; (5) workbench with toy parts, a hammer and a half-built wooden toy train.
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Zestaw 12: park i stawy (mapy 1.4, 3.1)
Pliki `assets/dekoracje/budynki/park_*.png`.

```
Sprite sheet of 6 buildings and objects for a winter park and frozen ponds level of a snowball-fight mobile game, arranged in a grid of 3 columns and 2 rows, each object centered in its own equal square cell. 3/4 top-down view from the front-left like the attached reference house, all buildings at the same scale (a normal door is about the height of a 10-year-old kid). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors, thick soft snow caps on every roof and ledge, small snow piles at the base.
Row 1: (1) round wooden park gazebo with a pointed roof and benches inside; (2) small arched wooden footbridge with railings, wider than tall; (3) small wooden ice skate rental hut with a counter window and pairs of skates hanging on hooks.
Row 2: (4) short wooden pier going right, ending on ice; (5) small wooden lookout booth for a park keeper with a pointed roof and a lantern; (6) wooden notice board with a little roof and pinned papers (no readable text).
Transparent background, no text, no letters or signs with words, no drop shadows, no glow, no ground plane. Each object fully separated with wide empty space around it, nothing overlapping cell borders.
```

## Pojedyncza grafika: meta „szkoła”
`assets/cele/szkola.png`, 320 × 240 px, kotwica: środek podstawy. Za duża do arkusza.

```
Single game object for a winter snowball-fight mobile game: front entrance of a small snowy village school, brick walls with snow on the roof, double wooden door, a little bell tower, two small windows with warm light, snow piles at the steps, 3/4 top-down view, wider than tall (4:3). Cartoon style matching the attached reference: bold dark navy outline (#14213d), clean cel shading with 2–3 tones, small glossy white highlights, soft saturated colors. Transparent background, no text, no drop shadow, no glow, no ground.
```

## Brakuje, ale bez zastępstwa w grze
Z `docs/GRAFIKI.md`, gra dziś po prostu ich nie ma: mur ze śnieżnych bloków w stylu gry, ślady na śniegu, latarnia. Prompty dopiszę, gdy Jakub zdecyduje, że mają wejść do gry.

## 14.12: bossowie, kartka, worek
Bossowie mają dziś zastępcze atlasy (inny kolor kurtki). Generator nie zrobi 33 pasujących klatek animacji, więc prosimy o arkusz 12 kluczowych póz; brakujące klatki dobierzemy z najbliższych. Dołącz jako referencję atlas zawodnika (`assets/gracze/atlasy/czerwony.webp`) i twarz bossa z `assets/twarze/`.

```
Sprite sheet for a cute winter snowball-fight mobile game, same art style, outline thickness, shading
and proportions as the attached player sprite atlas (chibi kid, big head, thick dark outline, soft
cel shading). Character: [OPIS]. Keep the character identical in every pose (same outfit, colors,
face, size). 12 poses in a 4x3 grid, equal cells, each pose centered in its cell with feet on the
same baseline:
Row 1 (facing the viewer): standing; walking step left foot; walking step right foot; winding up a
throw with the arm raised behind the head.
Row 2 (facing the viewer): throwing (arm forward, released); hit and dizzy (stars or swirl); falling
backwards; lying on the snow defeated.
Row 3 (seen from behind): standing; walking step; winding up a throw; throwing.
The throwing hand is always the character's left hand (right side of the image when facing the viewer)
and holds no snowball. Plain flat pure white background, no shadows on the ground, no text,
no grid lines, no other objects.
```
- Bartek: `a big chubby teenage bully, a head taller than the other kids, dark navy winter jacket, navy beanie pulled low, smug grin, fingerless gloves`
- Mikołaj: `Santa Claus as a short chibi figure, red coat with white fur trim, big white beard, red hat with a pompom, black belt and boots, angry but comical expression`
- Jacek: `a confident teenage gang leader, orange winter jacket, navy baseball cap worn backwards, sly smirk, athletic build`

Kartka i worek (referencja np. `assets/sklep/skrzynia_mala.webp`):
```
Game item icon for a cute winter snowball-fight mobile game, same style as the attached icons
(thick dark navy outline, soft cel shading, bright colors). [OPIS]. Centered, filling about 80% of
a square 512x512 canvas, plain flat pure white background, no shadow, no text.
```
- Kartka: `A folded, slightly crumpled paper note with a few scribbled lines and a small torn corner, slightly tilted`
- Worek: `A big brown burlap sack tied with a red ribbon, bulging with wrapped presents peeking out of the top`

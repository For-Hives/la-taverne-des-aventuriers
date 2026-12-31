# Les objets des pièces

Planches dessinées avec `openai/gpt-image-2.5/flare/edit` (fal.ai) : `quality: high`, `background: transparent`, une image
par demande. La première planche (`p2-donjon`) a fixé le trait, les autres la prennent pour référence.

Refaire les images du site (Pillow et numpy) :

```bash
cd assets-dev/objets && python3 decouper.py   # un fichier par objet, dans sortie/
python3 exporter.py sortie ../../public/assets/objets catalogue.txt
```

`exporter.py` pose les petits objets sur leurs meubles, met tout à la même échelle (armure : 150 px) et écrit le catalogue à
recopier dans `OBJETS` (`src/components/site/objets.ts`). `sortie/` et `catalogue.txt` ne se gardent pas.

Règles du trait : pièces vues du sud et d'un peu haut, lumière en haut à gauche, ombre courte en bas à droite (donc jamais
d'objet retourné en miroir), encre #3e261a, papier #f3e6c8, aucun texte, aucun personnage existant.

## p2-donjon.webp

1536 × 1152. Références : `assets-dev/carte/taverne.png`, les verres de la carte (breuvage du sorcier), une capture des murs des pièces.

> A sprite sheet of 12 separate small props that furnish the rooms of a hand-drawn dungeon map, arranged in a strict grid of 4 columns and 3 rows, one prop centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. They must look drawn by the same artist, on the same day, with the same pen as the reference images: dark sepia brown ink (#3e261a), fine quill hatching and cross-hatching, slightly irregular hand-drawn contour, like the tavern and the walls. The third image shows the rooms where the props will stand. The inside of each prop is filled opaquely with pale parchment (#f3e6c8) and shaded only with ink hatching: no other colour, no grey wash, no gradients. Seen from slightly above, three-quarter view, light from the top left, a very short hatched ink shadow on the ground at the lower right. Witty, charming, full of character, never gory.
>
> The props, in reading order:
> Row 1: a skeleton sitting slumped on the floor, holding an empty beer mug; a full suit of plate armour standing with a halberd; an old round wooden shield with two crossed swords; a treasure chest that is a mimic: teeth, a long tongue and one eye peeking out.
> Row 2: an open treasure chest full of coins and gems; a small pile of three skulls with a lit candle melting on top; an iron ball and chain; a rat standing up and nibbling a piece of cheese.
> Row 3: a rat running, long tail; a spider hanging in a corner web; a flaming torch in an iron wall bracket; a dented horned warrior helmet.
>
> Transparent background. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

## p1-cave.webp

1536 × 1152. Références : `p2-donjon`, `assets-dev/carte/taverne.png`.

> A second sprite sheet from the same series as the first reference image: 12 separate small props that furnish the rooms of a hand-drawn dungeon map, in a strict grid of 4 columns and 3 rows, one prop centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow as the first reference image. No other colour. Do not repeat its props. Theme: the tavern cellar. Witty and charming.
>
> Row 1: one upright wooden barrel; a pyramid of three barrels lying down, the lower one with a tap dripping into a mug; a big foaming beer mug; a small crate of dusty wine bottles in straw.
> Row 2: a wooden board with cheese, ham and a knife; a round three-legged stool with a sleeping cat curled up on it; an iron storm lantern, lit; a bubbling cauldron on a small wood fire.
> Row 3: a bulging sack of coins, a few coins spilled; a mouse sitting inside a tipped-over beer mug; a small round tavern table with two tankards and scattered dice; a wine bottle with a candle stuck in its neck, wax dripping.
>
> Transparent background. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

## p3-magie.webp

1536 × 1152. Références : `p2-donjon`, `assets-dev/carte/taverne.png`.

> A second sprite sheet from the same series as the first reference image: 12 separate small props that furnish the rooms of a hand-drawn dungeon map, in a strict grid of 4 columns and 3 rows, one prop centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow as the first reference image. No other colour. Do not repeat its props. Theme: the wizard's study. Witty and charming.
>
> Row 1: three potion bottles of different shapes, one bubbling; a crystal ball on a clawed stand with a swirl of mist inside; an open spellbook with little sparks and stars rising from its pages; a crooked wizard hat with a patch.
> Row 2: a gnarled wizard staff leaning in a rack with a glowing crystal; three standing rune stones with simple abstract carved marks; a cluster of magic mushrooms with spotted caps; a cluster of tall crystals growing from the ground.
> Row 3: a cracked dragon egg in a nest of twigs, one eye peeking through the crack; an owl perched on a stack of old books; an inkwell with a long feather quill and a rolled parchment sealed with wax; a magic lamp with a curl of smoke.
>
> Transparent background. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

## p4-jeux.webp

1536 × 1152. Références : `p2-donjon`, `assets-dev/carte/taverne.png`.

> A second sprite sheet from the same series as the first reference image: 12 separate small props that furnish the rooms of a hand-drawn dungeon map, in a strict grid of 4 columns and 3 rows, one prop centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow as the first reference image. No other colour. Do not repeat its props. Theme: board games and tabletop role-playing. Witty and charming.
>
> Row 1: a large twenty-sided die (blank facets except simple small dots, no digits); a handful of polyhedral dice of several shapes, blank; a miniature hexagonal-tile board game with tiny houses, roads and trees in relief; a miniature chessboard in the middle of a game, a few pieces standing.
> Row 2: a fanned hand of five playing cards showing only simple suits and a tiny dragon, no letters or digits; a group of five wooden meeples, one lying down; an hourglass with sand running; a folded three-panel game master screen decorated with a dragon silhouette, two dice in front.
> Row 3: a painted knight miniature on a round base fighting a tiny troll miniature on its own base; a stack of old board game boxes tied with string, no text; a leaning house of cards; an unrolled treasure map with a cross, held down by a dagger and a compass.
>
> Transparent background. No text, no letters, no numbers, no labels, no frames, no grid lines, no floor, no wall.

## p5-pop.webp

1536 × 1152. Références : `p2-donjon`, `assets-dev/carte/taverne.png`.

> A second sprite sheet from the same series as the first reference image: 12 separate small props that furnish the rooms of a hand-drawn dungeon map, in a strict grid of 4 columns and 3 rows, one prop centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow as the first reference image. No other colour. Do not repeat its props. Theme: video games and geek culture seen by a medieval engraver. All designs are original and generic: no brand, no logo, no existing character. Witty and charming.
>
> Row 1: an old arcade cabinet with a joystick, a simple pixel monster on its screen; a retro two-button gamepad with its cable coiled; an old television set with rabbit-ear antennas showing a pixel heart, a small console on the floor in front; a chunky pixel-art sword stuck in the ground, built from cubes.
> Row 2: a big pixel heart made of small cubes, hovering; a wobbling slime monster with a silly smile; a round black bomb with a lit fuse and tiny feet; a sword planted in a stone, light rays around it.
> Row 3: a plain gold ring on a broken chain lying on a small cushion; a pair of round glasses resting on a wooden magic wand and a striped scarf; a small floating ghost with a cheeky face; a stack of old game cartridges, blank labels.
>
> Transparent background. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

## p6-monstres.webp

1536 × 1152. Références : `p2-donjon`, `assets-dev/carte/taverne.png`.

> A second sprite sheet from the same series as the first reference image: 12 separate small characters that live in the rooms of a hand-drawn dungeon map, in a strict grid of 4 columns and 3 rows, one centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow as the first reference image. No other colour. Do not repeat its props. Theme: little monsters and tavern regulars, funny and endearing, never frightening. Original generic fantasy creatures, no existing character.
>
> Row 1: a goblin tiptoeing with a stolen sack over its shoulder; a baby dragon asleep, curled up on a small heap of coins; a skeleton sitting cross-legged playing cards; a floating round monster with one big eye and little tentacles, looking puzzled.
> Row 2: a translucent jelly cube with a helmet, a bone and a boot floating inside; a frog wearing a small crown, sitting on a barrel lid; a walking mushroom creature with little arms carrying a tankard; two bats flying.
> Row 3: a small stone gargoyle sitting, bored, chin in its hand; a kobold with a lantern on a pole and an oversized helmet; a black cat arching its back with a witch hat; three small rats in a row, the first one holding a tiny flag.
>
> Transparent background. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

## borne.webp

Redessinée seule : sa première version, dans `p5-pop`, rappelait trop un jeu existant et en a été effacée.

1024 × 1024. Références : `p5-pop`.

> One single object, isolated and centred, filling 85% of the canvas: the old arcade cabinet from the top left of the reference sheet, same artist, same pen, same dark sepia ink hatching, same pale parchment fill, same three-quarter view, same short hatched ground shadow. Change two things only: (1) the screen now shows a simple chunky pixel-art beer tankard with foam, nothing else; (2) the side panel is plain wood planks with a small carved shield, no pixel monster. No alien, no creature, no text, no letters, no logo. Transparent background.

## p7-meubles.webp

1536 × 1024. Références : `p2-donjon`, `p1-cave`, une capture des murs.

> A new sprite sheet from the same series as the first two reference images: 8 separate pieces of EMPTY dungeon furniture, in a strict grid of 4 columns and 2 rows, one centred in each cell, with wide empty space between them: nothing touches or overlaps a neighbour or the edge of the sheet. Exactly the same artist, same pen, same dark sepia ink hatching, same pale parchment fill, light from the top left, short hatched ground shadow at the lower right. The third image shows the rooms they stand in, seen from the south and from above. Camera: looking down from the front at about 40 degrees, front view, so that every flat top is wide, clearly visible, horizontal and completely EMPTY: other small props will be placed on it later.
>
> Row 1: a round tavern table on one turned leg, empty round top; a long rectangular oak table with two trestles, empty top; an upright barrel used as a bar table, empty round lid; a carved stone pedestal, round empty top.
> Row 2: a closed wooden chest with a flat empty lid; a sawn tree stump with roots, empty top; two stacked wooden crates, empty flat top; a low bookcase full of old books, empty flat top.
>
> Transparent background. Nothing on the tops. No text, no letters, no labels, no frames, no grid lines, no floor, no wall.

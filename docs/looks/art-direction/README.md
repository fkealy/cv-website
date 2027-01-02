# Art direction: the farm and the firm

Agreed with Freddie, 1 January 2027. `1-audit.jpg` is the game before, sorted by who made each thing.

## The rule

Places are painted. Anything with words on is printed, or in the keeper's hand. If nobody in the game could have made it, it doesn't belong.

| | The farm | The firm |
|---|---|---|
| What | The meadow, the country, the comb, the shed, the field guide, the queens' wall and roll, the jars | Labels and prices over the meadow, midday, the raiders' posters, the night, the catalogue, posters, share cards, merch |
| Type | The keeper's hand (`Keeper`), with Archivo for small facts | Big Shoulders in capitals for 1 big thing, Archivo for the rest |
| Colour | Whatever's there, in the day's light | Black `#141013`, paper `#efeae0`, yellow `#f7c21b`, orange `#f0612a` |
| Made of | Paint, wood, wax, straw, ink and wash | Flat ink on paper: halftone, a little off register, square corners |

- Yellow is the thing to press, or news. Orange is trouble, and only trouble in the meadow.
- The jars and the frost need the dark, so the harvest and the winter are printed on black.
- Quote marks only go round a name.
- The fight is in the same meadow as the morning, painted. It changes energy with what's laid over it, never by changing how the meadow's drawn.
- The shed's signs and the apiary's name tags are kraft card the keeper wrote on, so they stay as they are.

## What's gone

Black glass, glowing amber, gradients, blur, pills, and the amber full stop after headings (the title keeps it: that's the game's name). On the share cards, the striped tape and "c/o", which were too near Off-White for something that might be sold. A printer's colour bar took the tape's place.

## Two volumes of the same print

Freddie asked for Kazumasa Nagai in the mix (1 January 2027), then for things people would be proud to hang at home or wear: tasteful, and able to last. Take the principles, not his pictures: face on, symmetrical, and modelled only by fine parallel lines.

- **Loud** is for the game and for sharing. Each raider has a small poster (`public/assets/hive/raid/`), and who's coming is pulled down from the label at the top at midday. Press 1 and it's bigger. They were full screen for 2 seconds as the afternoon started, and Freddie found that cut across the game, so nothing printed ever takes the whole meadow over. `7-loud-keeper.jpg` is the same idea for a campaign picture, and isn't used in the game.
  The night's slides and the ones at the end of a run have 4 of their own (`public/hive-app/card/`, 2 January 2027): `keeper-guard`, `keeper-comb`, `queen-puffer` and `queen-above`. They had `7-loud-keeper.jpg` as the reference. The first try had puffed shoulders and a ruff, and Freddie said it wasn't street enough. What works is clothes you'd see now: boxy, low dropped shoulders, big zips, webbing and a buckle, a puffer with a high collar. Ask for shoulders "natural and flat, NOT puffed, NOT padded", and for no text, logo, arrows or diagonal stripes, which are somebody else's. The comb on the honey slide is drawn in code, in the same rings as the one the keeper's holding.
- **Quiet** is for walls and clothes: 1 idea that's true about bees, black and 1 touch of yellow, and mostly empty paper (`3-print-cell.jpg`, `4-print-hills.jpg`). No name or logo on the front of it.

Everything's made with Higgsfield, `gpt_image_2_6`, high quality, 2k, 3:4 (2 credits each). The loud ones have the app icon as a reference, and the wasp and European hornet had the Asian hornet's picture, so they match. Don't put an artist's name in a prompt. The quiet ones are sketches: their lines have small smudges and breaks up close, so redraw them as vectors before printing.

## Where it is

`src/styles/hive/print.css` has the inks and says what stock each thing's on. The styles in `hive.astro` ask for them by name (`--stock`, `--tx`, `--tx2`, `--hot`, `--bad`, `--good`, `--sun`, `--orange`), so a new panel only needs adding to the list there.

Not done: bee sight turning the meadow to print for its few seconds. That was an idea, and it isn't agreed.

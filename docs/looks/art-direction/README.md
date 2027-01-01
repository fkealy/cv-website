# Art direction: the farm and the firm

Agreed with Freddie, 1 January 2027. `1-audit.jpg` is the game before, sorted by who made each thing.

## The rule

Places are painted. Anything with words on is printed, or in the keeper's hand. If nobody in the game could have made it, it doesn't belong.

| | The farm | The firm |
|---|---|---|
| What | The meadow, the country, the comb, the shed, the field guide, the queens' wall and roll, the jars | Labels and prices over the meadow, midday, the raid's poster, the night, the catalogue, posters, share cards, merch |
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

## Where it is

`src/styles/hive/print.css` has the inks and says what stock each thing's on. The styles in `hive.astro` ask for them by name (`--stock`, `--tx`, `--tx2`, `--hot`, `--bad`, `--good`, `--sun`, `--orange`), so a new panel only needs adding to the list there.

Not done: bee sight turning the meadow to print for its few seconds. That was an idea, and it isn't agreed.

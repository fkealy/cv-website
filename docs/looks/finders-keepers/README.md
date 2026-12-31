# Finders Keepers: the catalogue

31 December 2026. Freddie's agreed the name. The catalogue itself is `src/scripts/hive/finders.ts`, and these are cut down for it into `public/assets/hive/shop/`.

An old mail-order catalogue found in the hut, in the style of the share cards. Freddie's words for it: Virgil Abloh did a risograph beekeeping design, "our style meets Sears", and it should look dated. It's dated spring 1969 because a bob was real money until 1971.

## What Freddie wants from it

Cool enough that the brand could be used in the real world. So no jokes in the pictures: a couture version (huge shoulders, giant boots, type filling every page) was "too much", and carrying a hive as a handbag was a no. Set it like a real company: the name, 1 thing on a page, plain words, lots of room. Quote marks only ever go round the name.

## How the art's made

Higgsfield, model `gpt_image_2_6`, quality high, transparent background, with the app icon (`public/hive-app/icon-512.png`) as the reference picture. This is the same recipe as the share cards in `public/hive-app/card/` (5 December 2026). People are 4:5 at 2k (2 credits), objects 1:1 at 1k (1.25 credits). The default model with the same words came out stiff and like clip art.

People:

> Full-body fashion campaign figure of a beekeeper [what they're doing]. An oversized, beautifully cut white beekeeping suit worn like a luxury garment, crisp folds, wide-brimmed hat with a black mesh veil hiding the face completely, long gauntlet gloves. A few honeybees in the air. No jewellery. Minimal, confident, editorial. Real 3D volume, soft studio light. Vintage risograph print in exactly the style of the reference image: black ink linework, halftone dot shading, yellow #f7c21b and orange #f0612a inks slightly off-register, grain; the suit stays pale cream, not yellow. Isolated on a fully transparent background. No text.

Objects:

> [The object] presented like a luxury object in a designer catalogue. Three-quarter view from slightly below so it stands like a monument. Real 3D volume, strong sculptural studio light. Vintage risograph print in exactly the style of the reference image: heavy black ink linework, halftone dot shading, yellow #f7c21b and orange #f0612a inks slightly off-register, grain. One object, whole and centred. Fully transparent background. No bees, no hexagon, no text.

The suit (`suit.png`) is the objects recipe too, lit softly: an empty white suit on a wooden coat hanger, front on, with the hat and veil over the top, "presented like a product in a designer clothing catalogue", and "the suit stays pale cream, not yellow".

The words are never drawn by the model. They're real type: Big Shoulders in capitals for the name and headings, and Archivo for the rest. Inks: black #141013, paper #efeae0, yellow #f7c21b, orange #f0612a.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Website for fkealy, Freddie Kealy's brand, website and app practice (claim: brands, websites and apps for businesses that need them to earn; the person who designs it builds it; Bristol-based, UK-wide), built with Astro 5: selected work with expanding case panels, a concepts page, a blog, and a quiet /cv page. Dark, animation-heavy design (GSAP + three.js), deployed to Cloudflare Pages. Positioning and copy rules live in the brand-voice skill and auto-memory.

The home page (`src/pages/index.astro`) is the hive: one three.js canvas from Freddie's photo, down through a meadow and into a hive where the projects sit as big hexagons in a comb, laid out in 1 of 3 shapes (tall, square, wide) by the screen's aspect. Changing shape rebuilds the page and lands back in the same place. Clicking a project dives into `/projects/{slug}/`. A first visit opens behind a comb loader (`.jr-loader`, drawn by an inline script so it's up on the first paint): its middle cells fill with honey as the textures load, then it comes away cell by cell from the middle, and scrolling is held until it has. Returning visits (`?from=`, a hash, a rebuild) skip it. On a phone the business card is just Freddie's photo and the bee on the dark. Under the comb is the studio (services, process, about, writing, FAQ, contact), opened by clicking the strip along the bottom. The nav is `HexNav.astro`: comb cells that also map the scroll (an amber outline draws round the cell for where you are). The old home page lives at `/classic` (noindex), behind the quiet Hive / Classic switch (`ViewSwitch.astro`). Whichever home was visited last is saved in `localStorage` (`fk-view`), and the rest of the site's nav and links follow it. The paths are in `src/data/nav.ts`. `/lab/journey` redirects to `/` (`public/_redirects`).

Classic page order: hero (a statement in Big Shoulders capitals with a short paragraph beside it; its full stop is the theme switch) → work (a numbered index; each row links to its case study, or to the live site when there is none) → services (4, numbered) → process (4 fixed-price phases) → about (Freddie's photo, name and a link to /cv) → FAQ → contact (a "Send an email" mailto button that also copies the address, plus a copy-the-address button for webmail users; there is no form).

## Tech Stack

- **Astro 5**: Static site generator
- **Bun**: JavaScript runtime and package manager (use Bun, not npm/yarn)
- **GSAP** (ScrollTrigger) for scroll choreography, **three.js** for the WebGL particle-wave backdrop
- **TypeScript**: Strict mode enabled
- Styling is hand-rolled CSS in each page/layout (CSS custom properties, no Tailwind in the live pages)

## Development Commands

```bash
# Install dependencies
bun install

# Start dev server at http://localhost:4321
bun run dev

# Build for production
bun run build

# Preview production build locally
bun run preview

# Build and deploy to Cloudflare Pages
bun run deploy
```

## Architecture

### Content Collections

Blog posts are managed via Astro Content Collections:
- Schema defined in `src/content/config.ts` with Zod validation
- Posts stored as markdown in `src/content/blog/`
- Frontmatter fields: `title`, `description`, `pubDate`, `author`, `tags`, `draft`

### Layout & Pages

- `src/layouts/V2Layout.astro`: shared shell for every page — head/meta, fonts (Big Shoulders Display for big display type only, Archivo for everything else, JetBrains Mono kept to numeric indices, screenshot specs and code), WebGL canvas, grain overlay, custom cursor, auto-hiding topbar, design tokens (CSS custom properties) and base styles. Takes `title`, `description`, `waveAmp` (particle wave intensity), `nav` ('auto' follows the view, 'classic' is the top bar, 'none' leaves it to the page), `home` (set on the two home pages), `part` (which HexNav cell a page belongs to) and `noindex` props.
- `src/scripts/v2.ts`: shared client behavior — `initGL()` (three.js particle wave), `initCursor()`, `initTopbar()`, `splitChars()` for text reveals, and the `reduceMotion` flag.
- `src/scripts/theme.ts`: the dark/inverted theme switch. The full stops in the hero wordmark and the topbar logo are `<button data-theme-toggle>`s (the topbar one sits beside the logo link, not inside it). Clicking one grows a square out of that full stop via the View Transitions API and reveals the other theme; reduced motion swaps instantly. The choice is saved in `localStorage` (`fk-theme`) and an inline script in V2Layout's `<head>` applies it before first paint. The wave in `v2.ts` listens for the `fk:theme` event.
- `src/scripts/work-preview.ts`: the work previews, drawn on three.js planes in the same dot language as the particle wave. Front-page thumbnails (`initWorkThumbs`) and case study shots (`initCaseShots`) assemble out of dots on a wave that damps to still the first time they scroll into view, then rest as the real picture so the work can be scanned. Hovering a work row stills the background wave behind it (`holdWave` in `v2.ts`). Clicking through uses a cross-document view transition: the thumbnail grows into the case study's first shot and the name moves into its title (`view-transition-name` shot-{slug} / title-{slug}). Nothing moves when idle; no glitch/static vocabulary (it contradicts "built to keep working"). The `<img>` tags stay as the no-WebGL / reduced-motion fallback.
- Pages (`index.astro`, `classic.astro`, `blog/index.astro`, `blog/[...slug].astro`) hold their own section markup, page styles, and GSAP animation scripts.
- Hold the hive (`src/pages/hive.astro`, `src/scripts/hive-game.ts`) keeps its parts in `src/scripts/hive/`: `views.ts` is the only thing that knows where the player is (apiary, meadow or inside a hive, and the sheet on top) and the only way to move them; `night.ts` is what a day came to (`settleNight` fills it in, the screen only reads it); `night-comb.ts` is the inside of the hive in 3D, at night and for "Look inside": it lays out the comb, walks the bees about, tells the night in it (`BEATS` are the times the words use too) and puts an invisible, focusable mark over every bee; the page's own renderer draws it in place of the meadow. `hive-models.ts` is the wax, honey, brood and bees it's made of; the close-up of one bee (`bee-view.ts`) uses the same bee with `fine` on, dressed by `nightComb.coat`, so change her there and both change. `grass.ts` is the meadow's grass (tufts of fine painted strands that follow the camera, bend in the wind, are combed into pale swathes (`swathe`), stay short by the hive and the rings, and thin out if frames get slow; `TURF` is the colour of the ground and of the foot of the grass, so change them there together, and `pools` is the flowers' colour lying on it), `flower-art.ts` and `bee-art.ts` are the shapes the flowers and bees are made from; new art uses its own random numbers, never the game's. A full hive (`crowdAt`) builds a queen cell you can see on the comb (`cell`: 1 being built, 2 she's out), and the night after it's the player's choice, never dice: keep her, split the hive or go with the swarm (`settleQueen`; nothing happens until they go on from the step). If they go, they follow a scout to a place next door, or now and then one far off. In a skep nobody sees the cell. `comb.ts` is what there is to say about each bee. `saves.ts`, `catalogue.ts` (breeds, hives, costs), `guide.ts` and `share.ts` are what they sound like. `bun run test` plays seeded days with a bot and compares them with snapshots, so a change that shouldn't affect play must leave them alone. After a balance change on purpose, update them with `bun test tests -u`. `family.ts` works out who each queen is to the one before her, for the thread between their portraits in the queens' book. `deeds.ts` is what each queen did (written down every night), the records and who holds them, and her reign as a story; records always belong to a queen, and days from before it was written down are left out, never guessed. A second hive is started by splitting one (`splitHTML`, and `from` in `beginDays`): a spare queen and half the workers leave, and her bees keep their breed. Only the first hive, or the first after losing them all, is free. Hives in the same place share its flowers: each brings in 1/√n of what it would alone (`shareOf`), played or away. `wildflowers.ts` is each queen's own flower, which spreads every day she reigns and partly stays after her (which one, and whose are here: `flowerOf` and `bedsAt` in `family.ts`), `low-sun.ts` is the sun on the horizon, the light through petals and grass (`THROUGH`, on anything `windy` with a glow), the shafts and the pollen, and `first-flight.ts` is the camera out of the door on a queen's first morning in a place (the clock waits, any press skips it, never with reduced motion). `evening.ts` is the evening between the last wave and the night (`evening()`, phase `evening`): fireflies, the last foragers and its own light, with no clock. The day is settled and saved before it starts, so nothing in it may change the day; `goIn` ends it. `settle.ts` is the swarm at rest: stop anywhere with flowers (`perches`, every flower there is) and each bee takes one, tidies up and nods off, with the view down beside them; fly them to the door and they walk in, which ends it too. `evening-talk.ts` is what they say, only ever things that happened that day or are true of that bee. `visitors.ts` is who else is about: 1 of 5 each evening, worked out from the day, all 5 in any 5 evenings, with a hint of where; finding one puts it in the guide (kind `dusk`, whose pictures are renders of these models). The lamps come on in order (`lit` in `evening.ts`): the hive's door, the cottage a window at a time, then the one on the arch, which hangs on a crook in places with no arch. Something new for the field guide, or a flower's new level, flies into the Guide button (`intoGuide`), which counts it as it lands; levels are words and a bar (`levelBar`), never dots. A flower's page: `flora.ts` is its Latin name, months, tip and the line under its map (each belongs to a `chapter`, only Europe so far), its bars are the game's own numbers (`barsOf` on `SPECIES`), and `world.ts` is the map, a honeycomb of botanical regions with each flower's range from Kew's checklist. The map comes at level 2. Check anything new there at source. `ending.ts` is the end of a hive: the view goes from the broken hive to a branch where whoever got out has gathered, then one line, one button (Follow them) and a small share icon. There's no going back to that day: `settleFall` settles and saves all of it the moment it happens, before anything's shown, so never add a way to undo it. The bees who got out join the smallest other hive, or, if there isn't one, start again from day 1 with her daughter (`after` on her). At 30% health with no spare queen, Leave with the queen (L) keeps her and half the bees and loses the hive and defences (`askLeave`; the fight waits for the answer). The day's numbers go on her page (`fell`), and the empty hive (`save.ruins`) stays in that place with her flower round it, in the meadow (`standRuins`) and at the apiary. `harvest.ts` is the end of a season (every 7th day of a hive's own days, `isHarvest`): that night you fill a jar from what the hive made (`season` on the run), winter eats 8 honey a bee from the bank, and too little loses the oldest bees. It's sums, never dice, and the screen says what a choice costs before it's made (`afterWinter`). `due` is saved, so a page closed on the harvest opens on it (`lateHarvest`). A hive you weren't at gets a new season and no jar. Jars are for keeps (`save.jars`), on the shelf in with the queens. `weather.ts` gives each day over the meadow its own weather (looks only, worked out from the day, never `Math.random`), `homestead.ts` is the cottage, arch, fence and planted flowers, `farm.ts` is the windmill and fields past the hedge (the crops go from ploughed to baled over the 7-day season, `seasonDay`). `surface.ts` is what things are made of: wood, straw, leaf, plain and soil, each a small picture made from noise at the start (slope, roughness and hollows in one), put on a material with `surfaced`, which also does the sun's rim light and the light through thin things (`lit` is only those two). `pond.ts` is the pond, a real mirror with a net of light on the bottom, where flower patches never grow. It only reflects what's on the `MIRROR` layer, so put anything new that stands in the meadow through `solidly`, which does its shadow too. `mist.ts` is the mist, a pass the page puts straight after the scene, which needs the scene's depth. The sun's shadows follow the view (`castFrom`); on phones and slow machines they and the reflection are drawn every other frame, and the mist goes when the grass is under half. The view stands further back in the morning and evening (`ROAM`), but never in a fight: the bees only sting what's on the screen (`inView`), so moving that camera changes the balance. The title sits over the live apiary: its button goes straight to today at the hive you were last at, and a touch anywhere else lifts it off (`titleGo`, `titleLook`). On a phone the afternoon's fight has no boxes (`is-fight`): a small sun comes down for the waves, the hive's health is at its foot once it's hurt, markers are an arrow and a number, and the words come back when it's paused. Midday on a phone (`is-mid`) keeps the meadow clear: what there is to spend and who's coming (faces, `[data-who]`) along the top, 2 things to buy and Afternoon along the bottom, and one sheet at a time (`openMid`) over the shop. The first tap only says what a thing does; the button on the sheet buys it, and the clock waits. On a phone, words in flight go in one place, under the clock (`oneSlot`): news, or else the flowers you're at. The music is Flight of the Bumblebee, in `src/scripts/hive/music/`: `score.ts` is only notes and numbers (his notes, our chords, and 2 whole arrangements, easy R&B and storybook, with a part for each part of the day), `voices.ts` makes every instrument in code (no `Math.random`) except the piano, which is 30 small recordings in `public/assets/hive/piano/` (Salamander Grand Piano, CC BY 3.0, so its credit in the guide's Credits has to stay; they're fetched when the music starts and a made piano stands in until then) and `player.ts` plays it, loosely (`feel`), changing part on the next beat. `musicFor` in `hive-game.ts` says which part it is, asked every frame. In the morning and evening the tune comes up as the swarm flies; in the afternoon it fills out as things get worse. Instruments are tried at `/lab/hive-music` (noindex), which saves to the browser and the game there plays it; its Copy button gives what to write into `score.ts`. After changing any screen, run `bun tests/phone.ts` with the dev server up: it opens every screen in Chrome at 393x653, 375x548 and 320x460 (a phone, less its browser bars) and lists anything cut off, covered, on top of something else, crowded, under 40px or under 12px text. Add new screens to `tests/phone-flows.json`; `SHOTS=dir` saves pictures and `SIZE=1280x800` looks at a desktop.
- Case studies live in `src/pages/work/{slug}.astro` and pass their copy (facts, the 4 phases, brand swatches, extra shots, and the `build` strip of label/value pairs: only facts you can verify, such as hosting from the live site's response headers) to `src/components/CaseStudy.astro`. Its top is two columns: the facts and build strip stay put on the left while every screenshot runs down the right (phone shots two or three to a row), then the 4 phases, a "Next project" link and the CTA. A project's `caseStudy` path in `src/data/projects.ts` makes its front-page row link there; `kind` and `role` fill the row's description. Extra shots go in `public/assets/work/{slug}/`.

### Themes

- Dark is the default and the brand. The inverted theme (`<html data-theme="inverted">`) only reuses the dark theme's colours: the amber becomes the page, black the text, the off-white the highlight. Don't add new colours to it.
- Style with the tokens on `:root` so both themes work. Use `--accent` for big highlights and `--accent-text` for small highlighted text (eyebrows, dates, link hovers, focus rings): it is amber on dark and black when inverted, because off-white on amber is too faint at small sizes.
- The particle wave uses additive blending on dark and normal blending when inverted (additive washes out over amber).

### Animation conventions

- All animation honors `prefers-reduced-motion`; appending `?static` to any URL takes the same no-animation path (useful for testing/screenshots).
- Intro timelines have a `setTimeout` fallback that jumps them to completion if `requestAnimationFrame` stalls — keep this when adding new intros so content never stays hidden.
- Scroll reveals use the `data-reveal` / `data-row` attributes; hover targets that should enlarge the custom cursor use `data-hover`; magnetic elements use `data-magnetic`.

### Static Assets

Located in `public/`:
- `files/`: PDF versions of the CV (named `files/`, not `CV/` — Cloudflare Pages matches paths case-insensitively, so a `CV/` directory shadows the `/cv` route)
- `flappy-bee/`: HTML5 game
- `assets/`: Images and other static resources
- `bee-favicon.svg`: Site favicon

## Deployment

Deploys to Cloudflare Pages via Wrangler:
- Config in `wrangler.toml`
- Build output: `dist/` directory
- `src/pages/404.astro` has to stay: without it Cloudflare answers a missing file with the home page and a 200, and that has been cached in place of a script mid-deploy, twice, leaving `/hive` black. After a push that touches the game, open the live `/hive` in a clean browser
- Deploy command: `bun run deploy` (builds then runs `npx wrangler pages deploy dist`)

## Important Notes

- Always use `bun` for package management, not npm or yarn
- Blog posts must match the Zod schema in `src/content/config.ts`
- Cloudflare analytics token is embedded in V2Layout (token: 35fae063ae114a9cb2bee51bb088071c)

IMPORTANT: everytime you write some content - Make sure you use the humanizer skill in cv-website/.claude/skills/humanizer

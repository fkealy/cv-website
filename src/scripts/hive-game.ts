// Hold the hive: a game at /hive/, out the back of the journey's hive.
//
// Two ways to play.
//
// Days. Each level is a day in the life of the hive, the way it goes for real
// bees with Asian hornets about:
//   morning    the hornets aren't out yet. The swarm flies out over the meadow
//              to the flower patches for nectar, and a forager's waggle dance
//              shows where the next patch is. It's the quiet part of the day:
//              nothing hunts the swarm, there's just the odd drift of spray,
//              and one rich patch that some wasps guard if you want it
//   midday     back at the hive, the nectar's made into honey, which is kept
//              for the harvest, and pollen buys defences on the rings round it
//   afternoon  the hornets come, from down the meadow, and the swarm keeps a
//              half circle in front of the hive and stings whatever comes
//   night      the tally. The queen lays 1, and pollen raises more. Every one
//              of them has to be fed through the winter out of the honey
// Lose the hive and it's gone: whoever got out joins another, or starts again.
//
// Some hornets glow and carry something: bring one down and the hive keeps it.
// Honey charges the heat ball: the swarm balls up and shivers until it's too
// hot for anything near it, which is what real honeybees do to hornets.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Bee } from './bee';
import { openBeeView } from './bee-view';
import { SPOTS, createApiary3D, type ApHive, type ApMark } from './hive-apiary3d';
import { queenStill, DOTS } from './hive-queen-still';
import { LAST, RARE, type Breed, BREED_PICKS, BEE_COST, breedOf, BREEDS, BUILD_DAY, cleanName, escHTML, EURO_DAY, HIVE_PICKS, type HiveKind, hiveOf, HIVES, HORNET_DAY, type Keeper, KEEPER0, kindLine, NAMES, NUMERALS, QUEEN_NAMES, REDUCER_COST, SLOTS, STARTER, type TowerKind, TOWERS, TRAITS, UPGRADES, VENOM0, VENOM_FILL, VENOM_UP, WBC_NO_RING } from './hive/catalogue';
import { beePages } from './hive/comb';
import { beeArt as flyingBee, drawBands, furry } from './hive/bee-art';
import { bedsAt, familyOf, FLOWERS as OWN, flowerOf } from './hive/family';
import { bell, bloom, eye, leaf, place as placeParts, type Petal } from './hive/flower-art';
import { type Card, cardGeo, cardMat } from './hive/cards';
import { nationalFrom, thinned, type Models } from './hive/models';
import { createGrass, pathAt, seeded } from './hive/grass';
import { createFirstFlight } from './hive/first-flight';
import { type Line, linesFor, strokeSay } from './hive/evening-talk';
import { createHomestead } from './hive/homestead';
import { createSettle, type Perch } from './hive/settle';
import { createVisitors, HINT, MET, visitorOn } from './hive/visitors';
import { createFarm, onFarm, SEASON, seasonDay } from './hive/farm';
import { createLowSun, lowSun, THROUGH } from './hive/low-sun';
import { createMist } from './hive/mist';
import { createPond, inPond, MIRROR, POND } from './hive/pond';
import { lit as litThrough, surfaced } from './hive/surface';
import { BEATS as END, createEnding, crumbs, type Ending, goFor, lean, lineFor, restFor, wreck } from './hive/ending';
import { createEvening } from './hive/evening';
import { WEATHER, type WeatherKey, weatherOf } from './hive/weather';
import { fateOf, FULL, sayOf, tagOf, thenOf } from './hive/fate';
import { type Gift, giftsFor, GIFTS, type GiftKey } from './hive/gifts';
import { usualOf, USUAL } from './hive/course';
import { carryOf, GOOD, homeSay, isFull, LOAD_HTML, REFILL, runsOf, saidHome } from './hive/runs';
import { painting } from './hive/paintings';
import { createFrost } from './hive/frost';
import { coldOf, fedOf, jarPic, outlook } from './hive/winter';
import { haul, inJars, JAR, jarNow, jarsIn, lootOf, sizeOf, SIZES } from './hive/honey';
import { createPostEffects } from './hive/post-effects';
import { BALL_COOK, BALL_EVERY, BALL_GIANT, BALL_R, BITE, FED, FOCUS, FORAGE_RATE, holdsOf, mendOf, reachOfPost, SHRUG, SORTIE, type Form, FORM_KEYS, FORMS, postName, STING, WORTH } from './hive/posts';
import { afterWinter, biggest, harvestDay, isHarvest, mostOf, nightsTo, PER_BEE, season0, seasonOf, startAt, STEP, stepOf } from './hive/harvest';
import { giantOn, raidOf } from './hive/raids';
import { createSight } from './hive/sight';
import { createLoads, POLLEN } from './hive/loads';
import { createFlock, hum, steerSwarm, type Steer } from './hive/flight';
import { collection, honeyCol, honeyOf, HONEYS, mixBar, mixSay, NAMED, pct, plain, PURE, pureJars, pureSoFar, worthOf } from './hive/mix';
import { fillingJar, jarHTML, jarsOf, loadJars, paintJars } from './hive/jars';
import { createMusic } from './hive/music/player';
import type { PartKey } from './hive/music/score';
import { LANDS } from './hive/music/loops';
import { createSong } from './hive/music/song';
import { createWildflowers } from './hive/wildflowers';
import { basketFill, type Entry, GUIDE, LEG_PIC, photo } from './hive/guide';
import { barsOf, FLORA } from './hive/flora';
import { mapSVG as worldSVG } from './hive/world';
import { type Gone, LOST, listOf, type NightReport, plural, WHO } from './hive/night';
import { type NightSlide, slidesOf } from './hive/wrapped';
import { addColony, type Away, type Jar, load, loadRun, loadWorld, newId, peekSlot, type Queen, type Royal, type Ruin, type Run, SAVE_SLOTS, slot, slotEmpty, type Season, type Stats, store, storeRun, storeWorld, tally0, useShelf, useSlot, wipeSlot, type Worker } from './hive/saves';
import { addDay, deeds0, knownFor, newRecord, queenOf, recordsOf, type Reigned, reignStory } from './hive/deeds';
import { createNightComb } from './hive/night-comb';
import { COVER_PICKS, createShare } from './hive/share';
import { createShed, shedHTML } from './hive/shed';
import { bob, createFinders, ON_BENCH, goodOf, GOODS, type GoodKey, isHive, JAR_BOB, PURE_BOB } from './hive/finders';
import { createNotebook } from './hive/notebook';
import type { NoteDeps, NotePage, Page, FindersDeps, PostDeps, ShelfDeps, TreeDeps, TreeQueen } from './hive/pages';
import { createPost, postFor } from './hive/post';
import { createQueensWall } from './hive/queens-wall';
import { createPoster, editionAt, editionOf } from './hive/poster';
import { createShelf } from './hive/shelf';
import { createTree } from './hive/tree';
import { arrivalHTML, createArrival } from './hive/arrival';
import { createFoley } from './hive/foley';
import { createViews, type Sheet as SheetName, type Spot } from './hive/views';

type Opts = {
  bee: Bee;
  env: THREE.Texture;
  texLoader: THREE.TextureLoader;
  root: HTMLElement; // the HUD goes in here
  reduceMotion: boolean;
  exitLabel: string;
  onExit: () => void;
  /** the things made in Blender. Without them it's the plainer ones made here */
  models?: Models;
  /** nectar runs instead of a timed morning, on trial (`runs.ts`) */
  runs?: boolean;
  /** someone else's score, from a shared link: days held */
  beatDays?: number;
  /** who sent it: their queen, the place they ended in, bees at the biggest */
  from?: { q?: string; p?: number; b?: number; k?: string };
};

type Prize = { label: string; apply: () => void };
type Enemy = {
  kind: 'hornet' | 'scout' | 'giant' | 'prize' | 'euro' | 'wasp';
  x: number; z: number; t: number; v: number; weave: number;
  hp: number; hpMax: number; r: number; scale: number; hit: number; alive: boolean;
  hx: number; hz: number; // heading, for drawing
  sick?: number; // seconds of looking sprayed left
  vx?: number; vz?: number; // how fast it's really going, slowed down or not, for the posts to aim ahead of it
  held?: number; // seconds of being sat on by the heat ballers left
  balled?: boolean; // in the swarm's own heat ball: stopped where it is till the chord lands
  prize?: Prize; tag?: THREE.Sprite; glow?: THREE.Sprite;
  guard?: number; ga?: number; // on guard over a patch in the morning: which, and where round it
};
type Shot = { x: number; z: number; vx: number; vz: number; dmg: number; life: number; by?: Tower };
type Drop = { x: number; z: number; y: number; vx: number; vz: number; spin: number };
type Cloud = { x: number; z: number; tx: number; tz: number; r: number; hold: number; sprites: THREE.Sprite[]; tick: number; fade: number; mark: THREE.Mesh; tag: HTMLElement; warned: boolean; wall: boolean; ang: number; half: number; side: number };
type Spark = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; col: THREE.Color; g?: number };
type Tower = { slot: number; kind: TowerKind; lvl: number; cd: number; caught: number; obj: THREE.Object3D; fill?: THREE.Mesh; form?: Form; q?: string; /** who they're cooking, and for how long */ ball?: { e: Enemy; t: number }; /** a queen's own swarm: where it is, and how long it's been out (or home, under 0) */ out?: { x: number; z: number; t: number; hit: number }; /** nectar its foragers brought home today */ load?: number; /** stopped today, and before today */ kills?: number; k?: number; /** the patch its foragers are on */ on?: number; look?: number; /** what its guards are flying at, and how long since they set off */ dart?: { x: number; z: number; t: number }; /** how much more it can take today (`holdsOf`), and whether it's been torn down */ hp: number; broke?: boolean };

const MAX_SWARM = 60;
const MAX_GUARDS = 110; // guard bees round the posts, drawn with the swarm
const MAX_ENEMY = 160;
const SLACK = 0.15; // seconds a heat ball can land early or late, to be with its chord
const MAX_SHOT = 900;
const MAX_DROP = 160;
const MAX_SPARK = 1400;
const FLY = 0.7; // how high everything flies
const ARC = 3.3; // the swarm's half circle round the hive
const SWEEP = 1.4; // how far round it goes each way, in radians (about 80°): well past where anything comes from, so you can meet the edge of an attack head on
const CAM_TURN = 0.5; // how much of the swarm's turn the view follows, round the hive
const COME = 0.85; // how far round the hornets come from, each way (about 50°): not from the sides, where there's no time to see them
const HIVE_HP = FULL;
const HIVE_CELLS = 10; // the hive's health shown as comb cells, 2 each
const FORAGE_T = 40;
const SICK = new THREE.Color('#9fcf6a');
const SPRAY_DMG = 1.2; // hit points a second, to anything flying through spray
const BUILD_T = 30;
const FIELD = 44; // how far out the swarm can forage

export function createHiveGame(o: Opts) {
  const { bee } = o;
  const scene = new THREE.Scene();
  const HAZE = new THREE.Color('#2f2622');
  scene.fog = new THREE.Fog(HAZE, 30, 330); // out to near the ground's far edge, so it fades into the hills with no strip
  scene.environment = o.env;
  scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  const hemi = new THREE.HemisphereLight('#ffe1b8', '#2a1c10', 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc48a', 2.4);
  // which way the sun is. The light itself goes along with the view, so its
  // shadows are sharp enough wherever the swarm's got to
  const toSun = new THREE.Vector3(-3, 8, -6);
  sun.position.copy(toSun);
  const slowPhone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, SHADE = slowPhone ? 15 : 20;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(slowPhone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -SHADE, right: SHADE, top: SHADE, bottom: -SHADE, near: 1, far: 90 });
  sun.shadow.radius = slowPhone ? 2 : 3.2; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.intensity = 0.85;
  sun.shadow.autoUpdate = false; // asked for each frame it's wanted, in castFrom
  scene.add(sun, sun.target);
  const sunX = new THREE.Vector3(), sunY = new THREE.Vector3(), sunZ = new THREE.Vector3();
  let shadeN = 0;
  /** puts the light over a spot in the meadow. slow: every other frame will do */
  const castFrom = (x: number, z: number, slow: boolean) => {
    if (shadeN++ % (slow ? 2 : 1)) return;
    // in whole dots of the shadow's picture, or its edges crawl as the view moves
    sunZ.copy(toSun).normalize(); sunX.set(0, 1, 0).cross(sunZ).normalize(); sunY.crossVectors(sunZ, sunX);
    const dot = (SHADE * 2) / sun.shadow.mapSize.x, at = sun.target.position.set(x, 0, z);
    const a = Math.round(at.dot(sunX) / dot) * dot, b = Math.round(at.dot(sunY) / dot) * dot, c = at.dot(sunZ);
    at.set(0, 0, 0).addScaledVector(sunX, a).addScaledVector(sunY, b).addScaledVector(sunZ, c);
    sun.position.copy(at).addScaledVector(sunZ, 45);
    sun.shadow.needsUpdate = true;
  };
  // what throws a shadow also shows in the pond. takes: has shadows fall on it
  const solidly = <T extends THREE.Object3D>(x: T, casts = true, takes = true) => {
    x.traverse((m: THREE.Object3D) => { if (!(m instanceof THREE.Mesh)) return; m.castShadow = casts; m.receiveShadow = takes; m.layers.enable(MIRROR); });
    return x;
  };
  for (const l of [hemi, sun]) l.layers.enable(MIRROR);

  // ---------------- the sky: morning, sunset and night, crossfaded ----------------
  const skyPlane = (name: string, order: number, opaque: boolean) => {
    const t = o.texLoader.load(`/assets/journey/${name}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false, transparent: !opaque, opacity: opaque ? 1 : 0 }));
    m.position.z = -390;
    m.renderOrder = order;
    m.layers.enable(MIRROR);
    scene.add(m);
    return m;
  };
  const sky = skyPlane('sky', -10, true); // sunset, underneath the others
  const skyAm = skyPlane('sky-morning', -9, false);
  const skyPm = skyPlane('sky-night', -8, false);
  // haze standing on the horizon, in front of the sky and behind the trees
  const veil = (() => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 8), p = g.attributes.position, a = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) a.set([1, 1, 1, 1 - THREE.MathUtils.smoothstep(p.getY(i), -0.15, 0.42)], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(a, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, transparent: true, opacity: 0 }));
    m.position.z = -388;
    m.renderOrder = -7;
    m.layers.enable(MIRROR);
    scene.add(m);
    return m;
  })();
  const skies: THREE.Mesh[] = [sky, skyAm, skyPm, veil];

  // ---------------- the meadow ----------------
  const groundTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#6a7840';
    g.fillRect(0, 0, 1024, 1024);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * 1024, y = rnd() * 1024;
      g.strokeStyle = `hsla(${66 + rnd() * 20}, ${26 + rnd() * 10}%, ${33 + rnd() * 7}%, 0.5)`;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 14);
      g.stroke();
    }
    const petals = ['#f4f0e6', '#e9a6c4', '#b98ad8', '#f2c94c', '#f6e7a8', '#e7798f'];
    for (let i = 0; i < 160; i++) {
      g.fillStyle = petals[Math.floor(rnd() * petals.length)];
      g.globalAlpha = 0.3 + rnd() * 0.35;
      g.beginPath();
      g.arc(rnd() * 1024, rnd() * 1024, 1 + rnd() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 26);
    t.anisotropy = 8;
    return t;
  })();
  // broad light and dark drifts across it, so the grass texture doesn't read as tiles
  const groundGeo = new THREE.PlaneGeometry(400, 400, 160, 160);
  {
    const p = groundGeo.attributes.position as THREE.BufferAttribute;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = -p.getY(i) - 180;
      const n = 0.5 + 0.22 * Math.sin(x * 0.085 + Math.sin(z * 0.05) * 2) + 0.18 * Math.sin(z * 0.11 + x * 0.03) + 0.1 * Math.sin((x + z) * 0.23);
      c.set([0.78 + n * 0.45, 0.8 + n * 0.38, 0.72 + n * 0.25], i * 3);
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -180);
  scene.add(ground);
  const paintGeo = (g: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const m4 = new THREE.Matrix4();
  const m4b = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
  const col2 = new THREE.Color();
  // everything that grows moves in the same breeze, in the shader, so none of
  // it costs anything per frame. Taller things sway more, from the ground up.
  const wind = { value: 0 };
  const gust = { value: 1 };
  const cloud = { value: 1 }; // how strong the cloud shadows are: none at night
  // Cloud shadows drift across the meadow: broad soft patches of shade,
  // the same on the grass, the flowers, the hedge and the trees.
  const CLOUDS = `
    uniform float uWind;
    uniform float uCloud;
    varying vec2 vGround;
    float cloudShade(vec2 p) {
      p += vec2(uWind * 1.1, uWind * 0.35);
      float n = sin(p.x * 0.045 + sin(p.y * 0.03) * 1.7) + sin(p.y * 0.052 - p.x * 0.021 + 1.3) + 0.6 * sin((p.x + p.y) * 0.09 + 2.1);
      return mix(1.0, 0.6, smoothstep(0.3, 1.3, n) * uCloud);
    }
  `;
  // glow: how much light comes through, for petals with the low sun behind them.
  // soft: lit the same from both sides, so no petal has a dark back
  const windy = <M extends THREE.Material>(mat: M, k = 1, glow = 0, soft = false) => {
    mat.onBeforeCompile = (sh: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
      sh.uniforms.uWind = wind;
      sh.uniforms.uCloud = cloud;
      if (glow) { sh.uniforms.uLow = lowSun.low; sh.uniforms.uSunTo = lowSun.to; }
      sh.vertexShader = 'uniform float uWind;\nvarying vec2 vGround;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', k ? `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 wp = instanceMatrix[3].xyz;
          #else
            vec3 wp = vec3(0.0);
          #endif
          float sway = sin(uWind * 1.3 + wp.x * 0.31 + wp.z * 0.23) + 0.45 * sin(uWind * 2.7 + wp.x * 0.83 - wp.z * 0.4);
          float hh = max(position.y, 0.0);
          transformed.x += sway * ${(0.06 * k).toFixed(3)} * hh * hh;
          transformed.z += sway * ${(0.035 * k).toFixed(3)} * hh * hh;` : '#include <begin_vertex>')
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vGround = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;
          #else
            vGround = (modelMatrix * vec4(transformed, 1.0)).xz;
          #endif`);
      sh.fragmentShader = CLOUDS + (glow ? THROUGH : '') + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.5); // a sliver of a petal can read its colour from off its edge\n  diffuseColor.rgb *= cloudShade(vGround);')
        .replace('#include <emissivemap_fragment>', glow ? `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (${glow.toFixed(2)} + through(-vViewPosition) * mix(0.9, 0.08, clamp(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) * 1.25, 0.0, 1.0)));` : '#include <emissivemap_fragment>');
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(max(outgoingLight, 0.0), 3.0); // no glints: one broken pixel flashes the whole screen on a phone\n#include <opaque_fragment>');
      if (soft) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    mat.customProgramCacheKey = () => `meadow-${k}-${glow}-${soft}`;
    return glow ? litThrough(mat, { through: 0.8, flesh: '#fff0c8' }) : mat; // anything that glows is thin enough for the sun to come through
  };
  windy(ground.material as THREE.Material, 0);
  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const nearRing = (x: number, z: number, r = 2.2) => SLOTS.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < r);
  // lumpy, the same way at the same point, so shared corners stay joined
  const jitter = (g: THREE.BufferGeometry, k: number) => {
    const p = g.attributes.position as THREE.BufferAttribute, seed = rand(0, 100);
    const n = (x: number, y: number, z: number, o: number) => { const s = Math.sin((x * 12.99 + y * 78.23 + z * 37.72) * 3.1 + seed + o) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + n(x, y, z, 0) * k;
      p.setXYZ(i, x * f, y * f, z * f);
    }
    return g;
  };
  const solid = (parts: THREE.BufferGeometry[]) => {
    return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!; // each part keeps its own smooth shading
  };
  // ---- the grass: tufts of blades, thick everywhere the camera goes ----
  const TUFTS = 4000;
  const tuftGeo = (() => {
    // tall stalks that stand up out of the grass, each arching over, with seed at the end
    const pos: number[] = [], cols: number[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rand(-0.4, 0.4);
      const lean = rand(0.15, 0.4), h = rand(0.6, 1), cx = Math.cos(a), cz = Math.sin(a), N = 4;
      const at = (t: number, side: number) => { const w = 0.011 * (1 - t * 0.55) + (t > 0.7 ? 0.014 * Math.sin((t - 0.7) * 10.4) : 0), out = lean * 1.5 * t * t; return [cx * out - cz * w * side, h * t * (1 - lean * 0.35 * t), cz * out + cx * w * side]; };
      const tint = (t: number) => [0.2 + t * 0.55, 0.26 + t * 0.44, 0.1 + t * 0.26];
      for (let n = 0; n < N; n++) for (const [t, side] of [[n, -1], [n, 1], [n + 1, -1], [n, 1], [n + 1, 1], [n + 1, -1]]) { pos.push(...at(t / N, side)); cols.push(...tint(t / N)); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  })();
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.8, 0.15), TUFTS);
  tuftMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TUFTS * 3), 3);
  for (let i = 0; i < TUFTS; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 10; k++) {
      x = rand(-46, 46); z = rand(-50, 7);
      if (Math.hypot(x, z) > 1.6 && !nearRing(x, z, 1.4)) break;
    }
    const near = Math.hypot(x, z) < ARC + 1.5;
    q.setFromAxisAngle(UP, rand(0, 6.3));
    const w = rand(0.5, 0.9) * (near ? 0.3 : 0.45); // upright, so they don't lie there like stars
    // they stand together where the grass has gone to seed, and hardly anywhere else
    const n = Math.sin(x * 0.13 + 1.8 * Math.sin(z * 0.07 + 0.6)) + Math.sin(z * 0.17 - x * 0.05 + 2.2) + 0.35 * Math.sin(x * 0.41 + z * 0.33);
    const stand = near ? 0 : 1.5 * THREE.MathUtils.smoothstep(n, 0.5, 1.3);
    m4.compose(v3.set(x, 0, z), q, s3.set(w, (near ? rand(0.07, 0.14) : rand(0.16, 0.42)) * stand, w));
    if (inPond(x, z)) m4.scale(s3.setScalar(0));
    tuftMesh.setMatrixAt(i, m4);
    tuftMesh.setColorAt(i, col.setHSL(rand(0.17, 0.25), rand(0.35, 0.6), rand(0.32, 0.55)));
  }
  tuftMesh.frustumCulled = false;
  const light = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  tuftMesh.receiveShadow = true;
  tuftMesh.count = light ? TUFTS * 0.08 : TUFTS * 0.6; // too fine to see on a phone, but for the odd one close by
  scene.add(tuftMesh);
  const grass = createGrass({ wind, gust, cloud, clouds: CLOUDS, rings: SLOTS, pond: POND, light });
  scene.add(grass.group);
  grass.ground(ground.material as THREE.Material);
  surfaced(ground.material as THREE.MeshStandardMaterial, 'soil', { scale: 0.35, bump: 0.5, ao: 0.5, shade: 0.75 });
  ground.receiveShadow = true;
  // anything drawn on the ground shows through the grass, not under it: it's
  // drawn as if it were a bit nearer, which still leaves it behind the bees
  const onGrass = <T extends THREE.Object3D>(x: T) => {
    x.traverse((m: { material?: unknown }) => { const mat = (m as THREE.Mesh).material as THREE.Material | undefined; if (mat) { mat.polygonOffset = true; mat.polygonOffsetUnits = -9000; } });
    return x;
  };

  // ---- flowers. Any you come across are either worth working or your queen's own ----
  const petalHead = (r: number, n: number, y: number, petal: string, eyeCol: string) => {
    // darker towards the middle: the mark that shows a bee the way in
    const deep = '#' + new THREE.Color(petal).lerp(new THREE.Color(eyeCol), 0.4).multiplyScalar(0.72).getHexString();
    const many = n > 9, one: Petal = { long: r * 1.2, wide: r * (many ? 0.38 : 6.6 / n), tip: petal, base: deep, lift: 0.28, curl: 0.42, segs: many ? [3, 2] : [4, 2] };
    const ps = bloom(n, one);
    if (many) ps.push(...bloom(n - 3, { ...one, long: r * 0.95, lift: 0.5 }, 0.5, 2));
    ps.push(...placeParts([eye(r * 0.3, eyeCol, '#' + new THREE.Color(eyeCol).multiplyScalar(0.45).getHexString())], 0, r * 0.05, 0));
    ps.forEach((g) => g.translate(0, y, 0));
    return ps;
  };
  const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 10, r, 5);
  const stemGeo = (h: number, lean = 0, r = 0.016) => {
    const s = new THREE.CylinderGeometry(r * 0.8, r, h, 4);
    s.translate(0, h / 2, 0);
    s.rotateZ(lean);
    return paintGeo(s, '#4f6a2a');
  };
  // 340 loose flowers used to be scattered over the meadow. They had nothing in
  // them, so they went. Their dice are still thrown, or every day after changes
  for (let i = 0; i < 340; i++) {
    for (let k = 0; k < 20; k++) {
      const a = (Math.random() * 2 - 1) * 1.9, d = 2.2 + Math.pow(Math.random(), 0.7) * 50;
      if (!nearRing(Math.sin(a) * d, -Math.cos(a) * d)) break;
    }
    Math.random(); Math.random(); // how tall, and which way round
  }

  // ---- the hedge round the meadow, and trees in and behind it ----
  // Foliage: soft round lumps, welded so they shade smooth, coloured by
  // height and by which way they face: shadowed underneath, sunlit on top.
  const lumps = (n: number, spread: number, rad: number, y: number, detail: number) => Array.from({ length: n }, (_, k) => {
    const b = jitter(new THREE.IcosahedronGeometry(rad * (k ? rand(0.65, 0.95) : 1), detail), 0.1);
    if (k) b.translate(rand(-spread, spread), y + rand(-0.2, 0.35) * rad, rand(-spread, spread) * 0.7);
    else b.translate(0, y, 0);
    return b;
  });
  const leafy = (parts: THREE.BufferGeometry[], dark: string, light: string) => {
    const g = mergeVertices(mergeGeometries(parts.map((p) => { for (const a of Object.keys(p.attributes)) if (a !== 'position') p.deleteAttribute(a); return p.index ? p.toNonIndexed() : p; }))!, 1e-4);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
    const c = new Float32Array(pos.count * 3), a = new THREE.Color(dark), b = new THREE.Color(light);
    for (let i = 0; i < pos.count; i++) {
      const h = (pos.getY(i) - min.y) / (max.y - min.y || 1);
      const lit = THREE.MathUtils.clamp(nor.getY(i) * 0.5 + 0.5 + nor.getZ(i) * 0.15, 0, 1);
      const k = THREE.MathUtils.clamp(h * 0.55 + lit * 0.55 - 0.1, 0, 1);
      col.copy(a).lerp(b, k * k);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g.toNonIndexed();
  };
  const bushGeo = leafy(lumps(5, 0.55, 0.55, 0.42, 1), '#16260d', '#8aa046');
  const treeGeo = (() => {
    const crown = leafy(lumps(7, 0.75, 0.7, 1.95, 2), '#142209', '#9db054');
    const trunk = new THREE.CylinderGeometry(0.09, 0.17, 1.6, 7);
    trunk.translate(0, 0.8, 0);
    trunk.deleteAttribute('uv');
    paintGeo(trunk, '#3b2a1c');
    return mergeGeometries([crown, trunk.toNonIndexed()])!;
  })();
  // a leaf's seen from both sides, and lit the same on each
  const leafMat = surfaced(windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: o.models ? THREE.DoubleSide : THREE.FrontSide }), 0.12, 0, !!o.models), 'leaf', { scale: 0.42, bump: 0.75, ao: 0.8, rim: 0.32, through: 0.5, flesh: '#e6f58a' });
  const HEDGE_R = FIELD + 4.5; // the hedge is the edge of the meadow: the swarm goes no further
  // Each place has its own edge and its own things growing in and past it.
  // These are the same few meshes moved about: the meadow's hedge and trees,
  // a pale tree for orchard blossom, and low scrub (heather, gorse, bracken)
  // in a near-white green that each bush gets its own colour over.
  const paleGeo = (() => {
    const crown = leafy(lumps(7, 0.8, 0.62, 1.55, 2), '#5a4a4e', '#fff7f4');
    const trunk = new THREE.CylinderGeometry(0.08, 0.15, 1.3, 7);
    trunk.translate(0, 0.65, 0);
    trunk.deleteAttribute('uv');
    paintGeo(trunk, '#4a3324');
    return mergeGeometries([crown, trunk.toNonIndexed()])!;
  })();
  const scrubGeo = leafy(lumps(5, 0.5, 0.45, 0.28, 1), '#26261e', '#f4f1e4');
  // the ones made in Blender, when they've come: an oak and a lime for the
  // trees, an apple for the orchard. A phone gets fewer leaves on each
  const made = o.models, few = light ? 0.6 : 1;
  const hedgeGeo = made ? thinned(made.hedge, few) : bushGeo, oakGeo = made ? thinned(made.oak, few) : treeGeo, limeGeo = made ? thinned(made.lime, few) : treeGeo, appleGeo = made ? thinned(made.apple, few) : paleGeo;
  const HEDGE = 200, TREES = 120, PALE = 90, SCRUB = 260;
  // and out here they're cards: the same trees painted, 2 triangles each (the models are still what you see from above, in the apiary)
  const cards = made?.cards, cardsMat = cards && cardMat(cards, CLOUDS, cloud, wind);
  const grown = (name: Card, geo: THREE.BufferGeometry, n: number) => (cardsMat ? new THREE.InstancedMesh(cardGeo(name), cardsMat, n) : new THREE.InstancedMesh(geo, leafMat, n));
  const hedgeMesh = grown('hedge', hedgeGeo, HEDGE);
  const treeMesh = grown('oak', oakGeo, TREES);
  // only made if it's wanted: making anything in three.js uses up dice
  const limeMesh = made && grown('lime', limeGeo, TREES);
  const paleMesh = grown('apple', appleGeo, PALE);
  const scrubMesh = new THREE.InstancedMesh(scrubGeo, leafMat, SCRUB);
  scrubMesh.name = 'scrub';
  const growing = () => [hedgeMesh, treeMesh, ...(limeMesh ? [limeMesh] : []), paleMesh, scrubMesh];
  for (const m of growing()) {
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3);
    m.frustumCulled = false;
    solidly(m, !light); // a phone has enough to draw
    scene.add(m);
  }
  const at = (a: number, r: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const;
  const put = (m: THREE.InstancedMesh, x: number, z: number, sx: number, sy: number, c: string) => {
    if (m.count >= m.instanceMatrix.count) return;
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(x, 0, z), q, s3.set(sx, sy, sx));
    m.setMatrixAt(m.count, m4);
    m.setColorAt(m.count, col.set(c));
    m.count++;
  };
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
  // the edge of the field: a hedge, with trees standing in it
  const hedgeRing = (tint: string, tall: number) => {
    for (let i = 0; i < HEDGE; i++) {
      const a = -1.8 + (i / HEDGE) * 3.6, r = HEDGE_R + Math.sin(a * 3.1) * 1.2 + rand(-0.5, 0.5);
      const w = rand(1.6, 2.4);
      put(hedgeMesh, ...at(a, r), w, w * rand(0.75, 1.05) * tall, tint);
    }
    for (let i = 0; i < 9; i++) {
      const a = -1.6 + (i / 8) * 3.2 + rand(-0.12, 0.12), s = rand(2.4, 3.6);
      put(treeMesh, ...at(a, HEDGE_R + 1 + Math.sin(a * 3.1) * 1.2), s, s, tint);
    }
  };
  // Nothing grows out in the field but the patches: a bush in there looks like somewhere to fly to.
  // The dice are still thrown for the ones left out, so the days fall the same
  const onEdge = (r: number) => (r > HEDGE_R - 3.5 ? 1 : 0);
  const sceneryFor = (p: number) => {
    for (const m of growing()) m.count = 0;
    if (p === 1) {
      // the heath: open moor, no hedge. Heather and gorse low along the edge, and a few wind-bent pines a long way off
      for (let i = 0; i < 70; i++) {
        const a = rand(-1.85, 1.85), r = HEDGE_R + rand(-2.5, 3), w = rand(1.1, 2);
        put(scrubMesh, ...at(a, r), w, w * rand(0.6, 0.95), Math.random() < 0.4 ? '#f2c21d' : pick(['#b45ea8', '#9c4d93', '#c879b8']));
      }
      for (let i = 0; i < 110; i++) {
        const a = rand(-1.6, 1.6), r = rand(ARC + 5, HEDGE_R - 2), w = rand(0.5, 1.05) * onEdge(r);
        put(scrubMesh, ...at(a, r), w, w * rand(0.5, 0.8), Math.random() < 0.25 ? '#e8b81a' : pick(['#b45ea8', '#9c4d93', '#c879b8', '#a8628f']));
      }
      for (let i = 0; i < 70; i++) {
        const a = rand(-1.8, 1.8), r = rand(HEDGE_R + 4, 110), w = rand(1.4, 3);
        put(scrubMesh, ...at(a, r), w, w * 0.6, pick(['#9c4d93', '#7d4a74', '#b45ea8', '#c9a23a']));
      }
      for (let i = 0; i < 7; i++) {
        const s = rand(2.6, 3.6);
        put(treeMesh, ...at(rand(-1.5, 1.5), rand(70, 125)), s * 0.55, s * 1.5, '#7c8c6a');
      }
    } else if (p === 2) {
      // the orchard: the hedge, and past it apple trees in rows, in blossom
      hedgeRing('#e8f0d0', 0.85);
      for (let x = -84; x <= 84; x += 8) {
        for (let z = -112; z <= 30; z += 8) {
          const r = Math.hypot(x, z), a = Math.atan2(x, -z);
          if (r < HEDGE_R + 4 || r > 95 || Math.abs(a) > 1.75) continue;
          const s = rand(1.7, 2.2);
          put(paleMesh, x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), s, s, pick(['#ffffff', '#fbe3ea', '#f6d0dc', '#fff4f6']));
        }
      }
      for (let i = 0; i < 10; i++) { const s = rand(3, 4.4); put(treeMesh, ...at(rand(-1.75, 1.75), rand(100, 140)), s, s, '#ffffff'); }
    } else if (p === 3) {
      // the wood's edge: a tall dark hedge with the wood right behind it,
      // close and thick, and bracken coming out into the field
      hedgeRing('#9aa88a', 1.25);
      for (let i = 0; i < TREES - 9; i++) {
        // thickest on the far side, thinning towards the sides
        const a = rand(-1.8, 1.8) * Math.sqrt(Math.random()), r = HEDGE_R + 2.5 + Math.pow(Math.random(), 1.6) * 55;
        const s = rand(3.6, 5.8);
        put(treeMesh, ...at(a, r), s * rand(0.85, 1.1), s, pick(['#6f8466', '#5d7258', '#82946e', '#58684f']));
      }
      for (let i = 0; i < 90; i++) {
        const a = rand(-1.7, 1.7), r = HEDGE_R - Math.pow(Math.random(), 2) * 14, w = rand(0.7, 1.4) * onEdge(r);
        put(scrubMesh, ...at(a, r), w, w * rand(0.55, 0.85), pick(['#6f8a3a', '#869b45', '#a0763a', '#7a8f3c']));
      }
    } else {
      // the meadow: a hedge all round, trees in it, more trees far off
      hedgeRing('#ffffff', 1);
      for (let i = 0; i < 25; i++) {
        const s = rand(3, 4.6), [x, z] = at(rand(-1.75, 1.75), rand(75, 135)), k = onFarm(x, z) ? 0 : s; // none in the fields
        put(treeMesh, x, z, k, k, '#ffffff');
      }
    }
    // every third tree's a lime, and all of the heath's
    if (limeMesh) {
      const all = treeMesh.count;
      treeMesh.count = 0;
      for (let i = 0; i < all; i++) {
        const to = p === 1 || i % 3 === 1 ? limeMesh : treeMesh;
        treeMesh.getMatrixAt(i, m4); treeMesh.getColorAt(i, col);
        to.setMatrixAt(to.count, m4); to.setColorAt(to.count, col);
        to.count++;
      }
    }
    for (const m of growing()) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  };
  sceneryFor(0);

  const puffTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const homestead = createHomestead({ windy, puff: puffTex, bush: hedgeGeo }); // the meadow's
  scene.add(solidly(homestead.group));
  const farm = createFarm({ windy, bush: cardsMat ? cardGeo('hedge') : hedgeGeo, bushMat: cardsMat });
  farm.grow(1);
  scene.add(solidly(farm.group, false, false)); // too far off for a shadow
  const pond = createPond({ windy, wind, cloud, clouds: CLOUDS, light }); // the meadow's too
  scene.add(pond.group);
  pond.group.traverse((m: THREE.Object3D) => { if (m.castShadow) m.layers.enable(MIRROR); });
  const mist = createMist({ wind, cloud, clouds: CLOUDS, light });
  const wildflowers = createWildflowers({ windy, rings: SLOTS }); // the queen's own, round the foot of the hive
  scene.add(wildflowers.group);
  let ending: Ending | null = null; // made the first time a hive falls
  const sunlight = createLowSun({ sky, puff: puffTex, wind, light });
  scene.add(sunlight.group);
  const eve = createEvening({ puff: puffTex, light });
  scene.add(eve.group, eve.sky, eve.behind);
  skies.push(eve.sky);
  const settle = createSettle({ still: o.reduceMotion }), visitors = createVisitors({ puff: puffTex, still: o.reduceMotion });
  scene.add(visitors.group);
  const firstFlight = createFirstFlight();
  // the swarm's shadow on the grass, so it reads as up in the air
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffTex, color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  scene.add(onGrass(shadow));

  // ---- the flower patches: where the nectar is. New ones each morning ----
  type Species = { key: string; name: string; geo: THREE.BufferGeometry; h: [number, number]; mote: string; head?: number; per?: number; nectar: number; sip: number; pollen: number; pb?: number; refill?: boolean; fade?: boolean };
  // petals and leaves take the light as if the whole bunch were one round thing,
  // so it's soft all over and there's no hard dark side to any of it
  const softly = (g: THREE.BufferGeometry, k = 1.5) => {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v3.set(p.getX(i) * 1.4, 0.75, p.getZ(i) * 1.4).normalize().multiplyScalar(k).add(s3.set(n.getX(i), Math.abs(n.getY(i)), n.getZ(i))).normalize();
      n.setXYZ(i, v3.x, v3.y, v3.z);
    }
    return g;
  };
  const clump = (n: number, make: (k: number) => THREE.BufferGeometry[]) => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, d = k ? 0.13 : 0, h = k ? rand(0.75, 0.95) : 1;
      // a loose bunch: the outer stems lean away from the middle
      make(k).forEach((g) => { g.scale(1, h, 1); if (k) { g.rotateY(a); g.rotateZ(-0.2); g.rotateY(-a); } g.translate(Math.cos(a) * d, 0, Math.sin(a) * d); parts.push(g); });
    }
    // and a cushion of leaves at the foot of it
    for (let i = 0; i < 9; i++) parts.push(leaf(0.26 + (i % 3) * 0.06, 0.1, i * 2.4, 0.75 + (i % 3) * 0.28).scale(1, 1.1, 1));
    return softly(solid(parts));
  };
  // Real flowers, doing what they really do. Nectar's how much is in a patch,
  // sip how fast bees can drink it, pollen the share that's pollen (it feeds
  // the young: more bees). Borage refills; apple blossom goes over on its own.
  const NORMAL = { nectar: 1, sip: 1, pollen: 0 };
  const SPECIES: Species[] = [
    { key: 'lavender', name: 'lavender', h: [0.8, 1.1], mote: '#c9b6ff', ...NORMAL, pb: 0.11, geo: clump(4, (k) => {
      const lean = (k - 1.5) * 0.08;
      const parts = [stemGeo(0.62, lean, 0.012)];
      for (let i = 0; i < 9; i++) {
        const z = 1 - i / 13, ring = bloom(5, { long: 0.062 * z, wide: 0.05 * z, tip: i % 2 ? '#b09af2' : '#977fe6', base: '#4c3a94', lift: 0.95, curl: 0.5, segs: [2, 2] }, i * 0.5, i);
        placeParts(ring, 0, 0.58 + i * 0.05, 0).forEach((g) => { g.rotateZ(lean); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'foxgloves', name: 'foxgloves', h: [1.2, 1.6], mote: '#ffb3d1', head: 0.72, ...NORMAL, pb: 0.14, sip: 0.45, geo: clump(2, () => {
      const parts = [stemGeo(1, 0, 0.018)];
      for (let i = 0; i < 8; i++) {
        const z = 1 - i * 0.075, b = bell(0.06 * z, 0.17 * z, i % 3 ? '#cf5a94' : '#bd4a84', '#f8d3e4');
        b.rotateZ(0.85);
        b.translate(0.025, 0.46 + i * 0.07, 0);
        b.rotateY(i * 2.4);
        parts.push(b);
      }
      const bud = new THREE.ConeGeometry(0.025, 0.1, 5);
      bud.translate(0, 1.02, 0);
      parts.push(paintGeo(bud, '#6b8a3a'));
      return parts;
    }) },
    { key: 'knapweed', name: 'knapweed', h: [0.6, 0.9], mote: '#e7a3ff', ...NORMAL, pb: 0.18, nectar: 1.35, geo: clump(4, (k) => {
      const lean = Math.sin(k * 2.1) * 0.15;
      const head = jitter(new THREE.IcosahedronGeometry(0.075, 1), 0.15);
      head.translate(0, 1, 0);
      head.rotateZ(lean);
      const cup = new THREE.SphereGeometry(0.05, 6, 4);
      cup.translate(0, 0.95, 0);
      cup.rotateZ(lean);
      return [stemGeo(0.95, lean, 0.012), paintGeo(head.scale(0.55, 0.55, 0.55).translate(Math.sin(-lean) * 0.45, 0.45 * Math.cos(lean), 0), '#7d2f78'), paintGeo(cup, '#3e5422'),
        ...[...bloom(13, { long: 0.15, wide: 0.034, tip: '#d873c6', base: '#8a3186', lift: 0.5, curl: 0.35, point: 1, segs: [3, 1] }, 0, k), ...bloom(9, { long: 0.1, wide: 0.03, tip: '#c45ab4', base: '#7d2f78', lift: 1.05, curl: 0.3, point: 1, segs: [2, 1] }, 0.5, k + 5)].map((g) => g.translate(0, 0.99, 0).rotateZ(lean))];
    }) },
    { key: 'daisies', name: 'ox-eye daisies', h: [0.55, 0.8], mote: '#fff1b0', ...NORMAL, pb: 0.22, nectar: 0.8, sip: 1.6, geo: clump(5, (k) => {
      const lean = Math.sin(k * 1.7) * 0.14;
      const ps = [stemGeo(1, lean, 0.012), ...petalHead(0.19, 13, 1, '#f3eee0', '#f2b42c')];
      ps.slice(1).forEach((g) => g.rotateZ(lean));
      return ps;
    }) },
    { key: 'poppies', name: 'poppies', h: [0.6, 0.85], mote: '#ffc2a0', ...NORMAL, nectar: 0.6, pollen: 1, geo: clump(3, (k) => {
      const lean = Math.sin(k * 2.3) * 0.18;
      const silk: Petal = { long: 0.2, wide: 0.27, tip: '#ea4a2c', base: '#2a0d0c', line: '#b52a1a', lines: 0.25, lift: 0.75, curl: 0.55, reach: 0.22, crumple: 0.03, segs: [4, 4] };
      const cup = [...bloom(3, silk, 0, k), ...bloom(3, { ...silk, long: 0.17, lift: 0.95, tip: '#f25c38' }, 0.5, k + 4), eye(0.045, '#8f9a5a', '#17100e', 0.9)];
      placeParts(cup, 0, 0.96, 0).forEach((g) => g.rotateZ(lean));
      return [stemGeo(0.96, lean, 0.01), leaf(0.3, 0.07, k * 2.1, 1), ...cup];
    }) },
    { key: 'clover', name: 'white clover', h: [0.3, 0.42], mote: '#f3e9f0', ...NORMAL, pb: 0.14, nectar: 1.4, geo: clump(6, (k) => {
      const lean = Math.sin(k * 1.9) * 0.2;
      const head = jitter(new THREE.IcosahedronGeometry(0.075, 1), 0.12);
      head.translate(0, 1, 0);
      head.rotateZ(lean);
      const parts = [stemGeo(0.95, lean, 0.014), paintGeo(head.scale(0.8, 0.8, 0.8).translate(-Math.sin(lean) * 0.2, 0.2 * Math.cos(lean), 0), '#d9cdbb')];
      for (let ring = 0; ring < 4; ring++) placeParts(bloom(9 - ring, { long: 0.085, wide: 0.04, tip: k % 2 ? '#fbf7ee' : '#f7dfe8', base: '#d8b7c0', lift: 0.15 + ring * 0.42, curl: 0.35, segs: [2, 1] }, ring * 0.5, ring + k), 0, 0.985 + ring * 0.012, 0).forEach((g) => { g.rotateZ(lean); parts.push(g); });
      for (let i = 0; i < 3; i++) {
        const leaf = new THREE.CircleGeometry(0.07, 6);
        leaf.translate(0, 0.06, 0);
        leaf.rotateX(-Math.PI / 2);
        leaf.rotateY((i / 3) * Math.PI * 2 + k);
        leaf.translate(0, 0.3, 0);
        parts.push(paintGeo(leaf, '#4e7a2e'));
      }
      return parts;
    }) },
    { key: 'heather', name: 'heather', h: [0.55, 0.8], mote: '#e6a6e0', ...NORMAL, pb: 0.14, nectar: 1.7, sip: 0.6, geo: clump(1, () => {
      const base = jitter(new THREE.IcosahedronGeometry(0.42, 1), 0.2);
      base.scale(1.2, 0.55, 1.2);
      base.translate(0, 0.3, 0);
      const parts = [paintGeo(base, '#3d4a28')];
      for (let s = 0; s < 9; s++) {
        const a = s * 2.4, r = 0.12 + (s % 3) * 0.13, lean = (s % 2 ? 1 : -1) * 0.25;
        for (let i = 0; i < 6; i++) {
          const b = new THREE.SphereGeometry(0.035, 5, 4);
          b.translate(Math.cos(a) * r + Math.sin(lean) * i * 0.04, 0.55 + i * 0.075, Math.sin(a) * r);
          parts.push(paintGeo(b, (i + s) % 2 ? '#b45ea8' : '#c97bbb'));
        }
      }
      return parts;
    }) },
    { key: 'gorse', name: 'gorse', h: [0.85, 1.15], mote: '#ffe066', ...NORMAL, nectar: 0.9, pollen: 0.6, geo: clump(1, () => {
      const bush = jitter(new THREE.IcosahedronGeometry(0.5, 2), 0.18);
      bush.scale(1, 0.85, 1);
      bush.translate(0, 0.45, 0);
      const parts = [paintGeo(bush, '#3a5524')];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, y = 0.2 + (i / 26) * 0.75, r = Math.sqrt(Math.max(0, 1 - ((y - 0.45) / 0.45) ** 2)) * 0.5 + 0.01;
        const b = new THREE.SphereGeometry(0.045, 5, 4);
        b.translate(Math.cos(a) * r, y, Math.sin(a) * r);
        parts.push(paintGeo(b, i % 3 ? '#f4c41c' : '#f8d84a'));
      }
      return parts;
    }) },
    { key: 'willowherb', name: 'rosebay willowherb', h: [1.2, 1.55], mote: '#ff9fd0', head: 0.8, ...NORMAL, pb: 0.25, nectar: 1.15, geo: clump(3, (k) => {
      const lean = (k - 1) * 0.06;
      const parts = [stemGeo(1, lean, 0.016)];
      for (let i = 0; i < 11; i++) {
        if (i > 8) { const bud = new THREE.SphereGeometry(0.024, 5, 4); bud.scale(1, 1.8, 1); bud.translate(Math.cos(i * 2.4) * 0.03, 0.6 + i * 0.045, Math.sin(i * 2.4) * 0.03); bud.rotateZ(lean); parts.push(paintGeo(bud, '#a5406e')); continue; }
        const f = bloom(4, { long: 0.085 * (1 - i / 18), wide: 0.075, tip: i % 2 ? '#ea78b6' : '#f08fc4', base: '#a33672', lift: 0.3, curl: 0.4, segs: [2, 2] }, 0, i);
        placeParts(f, 0, 0, 0, -0.95).forEach((g) => { g.translate(0.035, 0.52 + i * 0.05, 0); g.rotateY(i * 2.4); g.rotateZ(lean); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'borage', name: 'borage', h: [0.6, 0.85], mote: '#a8c0ff', ...NORMAL, pb: 0.14, refill: true, geo: clump(3, (k) => {
      const lean = Math.sin(k * 2.1) * 0.15;
      const parts = [stemGeo(0.95, lean, 0.02)];
      for (let i = 0; i < 4; i++) {
        const head = petalHead(0.1, 5, 0, '#5b7fe2', '#25233a');
        head.forEach((g) => { g.rotateX(0.9 + i * 0.2); g.rotateY(i * 1.7); g.translate(Math.cos(i * 1.7) * 0.08, 0.85 + (i % 2) * 0.1, Math.sin(i * 1.7) * 0.08); g.rotateZ(lean); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'dandelions', name: 'dandelions', h: [0.35, 0.55], mote: '#ffe14a', ...NORMAL, nectar: 0.9, pollen: 0.35, geo: clump(4, (k) => {
      const lean = Math.sin(k * 1.3) * 0.22;
      const ps = [stemGeo(1, lean, 0.014), ...petalHead(0.13, 16, 1, '#f5c418', '#e8a50f')];
      ps.slice(1).forEach((g) => g.rotateZ(lean));
      const leaf = new THREE.CircleGeometry(0.1, 5);
      leaf.scale(0.5, 2.2, 1);
      leaf.rotateX(-Math.PI / 2 + 0.2);
      leaf.translate(0, 0.02, 0.12);
      leaf.rotateY(k * 1.6);
      ps.push(paintGeo(leaf, '#4b6f2a'));
      return ps;
    }) },
    { key: 'rape', name: 'oilseed rape', h: [1.1, 1.4], mote: '#fff06a', ...NORMAL, pb: 0.22, nectar: 1.5, geo: clump(3, (k) => {
      const lean = (k - 1) * 0.07;
      const parts = [stemGeo(0.9, lean, 0.016)];
      for (let i = 0; i < 12; i++) {
        const r = 0.03 + (i % 4) * 0.026;
        const f = bloom(4, { long: 0.055, wide: 0.05, tip: i % 2 ? '#f8de2c' : '#fcec5a', base: '#b99a12', lift: 0.35, curl: 0.4, segs: [2, 2] }, 0, i);
        placeParts(f, r, 0.88 + Math.floor(i / 4) * 0.06, 0, -0.5).forEach((g) => { g.rotateY(i * 2.4); g.rotateZ(lean); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'apple', name: 'apple blossom', h: [1.5, 1.9], mote: '#ffe0ea', head: 0.85, per: 7, ...NORMAL, pb: 0.22, nectar: 1.3, fade: true, geo: clump(1, () => {
      const trunk = new THREE.CylinderGeometry(0.04, 0.07, 0.8, 6);
      trunk.translate(0, 0.4, 0);
      const parts = [paintGeo(trunk, '#4a3424')];
      lumps(6, 0.35, 0.26, 0.85, 1).forEach((b, i) => { b.scale(1, 0.75, 1); parts.push(paintGeo(b, i % 3 === 2 ? '#7d9a4e' : i % 2 ? '#f3e2e7' : '#eec9d4')); });
      for (let i = 0; i < 34; i++) {
        const a = i * 2.39996, y = 1 - (i / 34) * 1.25, out = Math.sqrt(1 - Math.min(1, y * y));
        placeParts(bloom(5, { long: 0.085, wide: 0.085, tip: i % 3 ? '#fff4f6' : '#fbdbe5', base: '#e58aa8', lift: 0.3, curl: 0.4, segs: [2, 2] }, 0, i), 0, 0, 0, -Math.acos(y)).forEach((g) => { g.rotateY(a); g.translate(Math.cos(a) * out * 0.5, 0.86 + y * 0.3, -Math.sin(a) * out * 0.5); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'bramble', name: 'bramble', h: [0.7, 1], mote: '#ffd6e6', ...NORMAL, pb: 0.18, nectar: 1.25, geo: clump(3, (k) => {
      const s = k % 2 ? 1 : -1;
      const parts = [paintGeo(tube([[0, 0, 0], [0.1 * s, 0.7, 0.05], [0.35 * s, 0.85, 0.1], [0.55 * s, 0.45, 0.12]], 0.018), '#5b3b34')];
      for (let i = 0; i < 4; i++) {
        const head = petalHead(0.09, 5, 0, '#f3dde6', '#e6d27a');
        const at = [[0.12 * s, 0.78], [0.3 * s, 0.9], [0.45 * s, 0.75], [0.2 * s, 0.6]][i];
        head.forEach((g) => { g.translate(at[0], at[1], 0.08); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'ivy', name: 'ivy', h: [0.8, 1.1], mote: '#e4f08a', ...NORMAL, pb: 0.14, nectar: 1.4, geo: clump(1, () => {
      const parts = lumps(4, 0.35, 0.28, 0.4, 1).map((b) => paintGeo(b, '#1f3a1a'));
      for (let u = 0; u < 7; u++) {
        const a = u * 0.9, r = 0.1 + (u % 3) * 0.12;
        for (let i = 0; i < 5; i++) {
          const b = new THREE.SphereGeometry(0.03, 5, 4);
          b.translate(Math.cos(a) * r + Math.cos(i * 1.26) * 0.05, 0.78 + Math.sin(i * 1.7) * 0.02, Math.sin(a) * r + Math.sin(i * 1.26) * 0.05);
          parts.push(paintGeo(b, '#c3cc62'));
        }
      }
      return parts;
    }) },
  ];
  // the bramble from Blender goes in after the one above is made, not instead of
  // it: that one has used up its dice by now, so the day's the same either way
  if (o.models) SPECIES.find((s) => s.key === 'bramble')!.geo = softly(o.models.bramble, 0.5);
  const PATCHES = 6;
  const workedIn = new Float32Array(SPECIES.length);
  const PER = 22; // clumps in a patch
  // drawn bigger than the bees by enough to look like something to land on. The tall ones are over their heads already
  const bloomSize = (s: Species) => (s.h[1] > 1.2 ? 1.12 : 1.28);
  const patchMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 1, 0.12, true);
  const speciesMesh = SPECIES.map((s) => {
    const m = new THREE.InstancedMesh(s.geo, patchMat, PER * 2);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PER * 2 * 3).fill(1), 3);
    m.count = 0;
    m.frustumCulled = false;
    scene.add(solidly(m));
    return m;
  });
  // ---- places: where the hive is. A swarm moves it on to the next ----
  type Foe = 'hornet' | 'euro' | 'wasp';
  // grass: hue from, hue to, saturation from, to, then lightness from, to. air: a tint over the light and the haze
  type Place = { name: string; short: string; flowers: string[]; foes: Partial<Record<Foe, number>>; ground: string; grass: [number, number, number, number, number, number]; leaf: string; wild: string[]; air: string };
  const PLACES: Place[] = [
    { name: 'the meadow', short: 'Meadow', flowers: ['lavender', 'knapweed', 'daisies', 'poppies', 'clover', 'foxgloves'], foes: { hornet: 1 }, ground: '#ffffff', grass: [0.2, 0.25, 0.34, 0.48, 0.42, 0.54], leaf: '#fff6e0', wild: ['#f4f0e6', '#f6d6e4', '#d9c4f0', '#f7e08a', '#f2a7b6', '#ffffff'], air: '#ffffff' },
    { name: 'the heath', short: 'Heath', flowers: ['heather', 'gorse', 'willowherb', 'foxgloves', 'clover'], foes: { hornet: 0.6, euro: 0.4 }, ground: '#b98c86', grass: [0.07, 0.13, 0.25, 0.45, 0.28, 0.46], leaf: '#ffffff', wild: ['#c879b8', '#b45ea8', '#f2c21d', '#c879b8', '#d35a9c', '#b45ea8'], air: '#f2e6f4' },
    { name: 'the orchard', short: 'Orchard', flowers: ['apple', 'dandelions', 'borage', 'rape', 'clover'], foes: { hornet: 0.5, wasp: 0.5 }, ground: '#f4ffd0', grass: [0.2, 0.27, 0.45, 0.7, 0.4, 0.6], leaf: '#ffffff', wild: ['#f5c418', '#ffffff', '#f5c418', '#f5c418', '#f3e2e7', '#ffffff'], air: '#fff6ee' },
    { name: "the wood's edge", short: "Wood's edge", flowers: ['bramble', 'ivy', 'willowherb', 'foxgloves', 'knapweed'], foes: { hornet: 0.4, euro: 0.3, wasp: 0.3 }, ground: '#8a9478', grass: [0.22, 0.32, 0.3, 0.5, 0.24, 0.42], leaf: '#ffffff', wild: ['#f3dde6', '#e070ad', '#c3cc62', '#ffffff', '#d8679c', '#f3dde6'], air: '#dfe9d8' },
  ];
  // where the places sit on the map: next door to two, a long way from one
  const NEAR = [[1, 2], [0, 3], [0, 3], [1, 2]];
  const FAR = [3, 2, 1, 0];
  const MAP_AT = [[112, 196], [116, 74], [296, 200], [292, 78]];
  // The map is comb. Each place is a cluster of cells with its own ground:
  // flowers in the meadow, heather on the heath, blossom trees in rows in the
  // orchard, dark trees along the wood's edge. What the colony hasn't seen is
  // empty comb fading into the dark, so there's no telling how far it goes.
  // choose: places you can pick; sel: the one picked; wind: gusts heading off
  // into the fog; fly: the swarm flying from one place to another, and the
  // new place filling in cell by cell as it lands
  let mapN = 0;
  const dirTo = (a: number, b: number) => {
    const dx = MAP_AT[b][0] - MAP_AT[a][0], dy = MAP_AT[b][1] - MAP_AT[a][1];
    return `${dy < -40 ? 'north' : dy > 40 ? 'south' : ''}${Math.abs(dx) > 40 && Math.abs(dy) > 40 ? '-' : ''}${dx > 40 ? 'east' : dx < -40 ? 'west' : ''}`;
  };
  const HR = 8.5, HW = HR * Math.sqrt(3); // cell radius and width
  const hexPts = (r: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k + Math.PI / 6; return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`; }).join(' ');
  const HEX_IN = hexPts(HR * 0.9), HEX_OUT = hexPts(HR * 0.94);
  const mrnd = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
  // every cell in the world, and which place it belongs to (worked out once)
  type Cell = { x: number; y: number; k: number; own: number; d: number[] };
  const CELLS: Cell[] = (() => {
    const out: Cell[] = [];
    for (let r = -14; r < 52; r++) for (let q = -26; q < 46; q++) {
      const x = HW * (q + r / 2), y = HR * 1.5 * r;
      if (x < -140 || x > 560 || y < -120 || y > 420) continue;
      const k = (q + 100) * 1000 + r + 100;
      // how far into each place, 1 at its edge, wobbled so the edges aren't round
      const d = MAP_AT.map(([cx, cy]) => Math.hypot((x - cx) / 74, (y - cy) / 50) - (mrnd(k * 3.1 + cx) - 0.5) * 0.28);
      const best = d.indexOf(Math.min(...d));
      out.push({ x, y, k, own: d[best] < 1 ? best : -1, d });
    }
    return out;
  })();
  // what grows where: ground colour, how many trees, what the trees look like
  const LOOK = [
    { ground: ['#5c8c3a', '#6a9a42', '#527f33'], trees: 0.04, tree: '#3f6a2a', bloom: '' },
    { ground: ['#6e4f6c', '#7d5a78', '#5f445e'], trees: 0.02, tree: '#4d3a3c', bloom: '' },
    { ground: ['#7a9e48', '#86aa52', '#6e9240'], trees: 0.3, tree: '#55803a', bloom: '#f6e3ea' },
    { ground: ['#4a6e3e', '#557a46', '#405f36'], trees: 0.5, tree: '#1f3a1c', bloom: '' },
  ];
  const mapFrame = (vis: number[]) => {
    const xs = vis.map((i) => MAP_AT[i][0]), ys = vis.map((i) => MAP_AT[i][1]);
    const x0 = Math.min(...xs) - 112, x1 = Math.max(...xs) + 112, y0 = Math.min(...ys) - 78, y1 = Math.max(...ys) + 84;
    // keep it from getting too tall and thin, or too wide and flat
    const w = Math.max(x1 - x0, (y1 - y0) * 1.25), h = Math.max(y1 - y0, w / 1.75);
    return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  };
  const mapSVG = (opt: { choose?: number[]; sel?: number; wind?: boolean; fly?: [number, number] } = {}) => {
    const w = loadWorld();
    const id = `m${++mapN}`;
    const still = o.reduceMotion;
    const known = (i: number) => save.places.includes(i);
    const fly = opt.fly, to = fly?.[1];
    const arriving = (i: number) => i === to && !known(i) && !still;
    const lit = (i: number) => known(i) || i === to || (!!fly && i === fly[0]);
    const choice = (i: number) => !!opt.choose?.includes(i) && !lit(i);
    const vis = PLACES.map((_, i) => i).filter((i) => lit(i) || choice(i) || (opt.choose?.includes(i) ?? false));
    const [fx, fy, fw, fh] = mapFrame(vis);
    const T0 = 1.7; // when the swarm gets there
    let ground = '', fog = '', trees = '';
    for (const c of CELLS) {
      if (c.x < fx - HW || c.x > fx + fw + HW || c.y < fy - HR * 2 || c.y > fy + fh + HR * 2) continue;
      const tr = `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`;
      if (c.own >= 0 && lit(c.own)) {
        const L = LOOK[c.own], pl = PLACES[c.own], v = mrnd(c.k);
        // a new place fills in from the middle out, as the swarm lands
        const anim = arriving(c.own) ? ` class="hg-hx-in" style="animation-delay:${(T0 + c.d[c.own] * 0.9).toFixed(2)}s"` : '';
        let deco = '';
        const tv = mrnd(c.k + 7);
        // trees: the wood's are thick on its far side, the orchard's in rows
        const treeHere = c.own === 2 ? Math.round(c.y / (HR * 1.5)) % 2 === 0 && tv < 0.55 : c.own === 3 ? tv < L.trees + (c.y < MAP_AT[3][1] ? 0.35 : -0.25) : tv < L.trees;
        if (treeHere) {
          deco = `<ellipse rx="${(HR * 0.6).toFixed(1)}" ry="${(HR * 0.3).toFixed(1)}" cy="3" fill="#000" opacity=".3"/><circle r="${(HR * 0.66).toFixed(1)}" cy="-1" fill="${L.tree}" stroke="#0d1a0b" stroke-width=".6"/><circle r="${(HR * 0.32).toFixed(1)}" cx="-1.8" cy="-3" fill="#fff" opacity=".18"/>${L.bloom ? [0, 1, 2].map((n) => `<circle r="1" cx="${((mrnd(c.k + n) - 0.5) * 8).toFixed(1)}" cy="${((mrnd(c.k + n + 4) - 0.5) * 7 - 1).toFixed(1)}" fill="${L.bloom}"/>`).join('') : ''}`;
          trees += `<g transform="${tr}"><g${anim}>${deco}</g></g>`;
          deco = '';
        } else {
          const n = c.own === 1 ? 4 : 1 + Math.floor(mrnd(c.k + 2) * 3);
          deco = Array.from({ length: n }, (_, m) => `<circle r="${(c.own === 1 ? 1.1 : 1.3 + mrnd(c.k + m) * 0.6).toFixed(1)}" cx="${((mrnd(c.k + m + 11) - 0.5) * 10).toFixed(1)}" cy="${((mrnd(c.k + m + 17) - 0.5) * 9).toFixed(1)}" fill="${pl.wild[Math.floor(mrnd(c.k + m + 23) * pl.wild.length)]}"/>`).join('');
        }
        ground += `<g transform="${tr}"><g${anim}><polygon points="${HEX_IN}" fill="${L.ground[Math.floor(v * 3)]}"/>${deco}</g></g>`;
        // under the new place, the empty comb it was before
        if (arriving(c.own)) fog += `<polygon class="hg-hx-fog hg-hx-out" style="animation-delay:${(T0 + c.d[c.own] * 0.9).toFixed(2)}s" transform="${tr}" points="${HEX_OUT}" opacity=".5"/>`;
        continue;
      }
      // a place you could swarm to: its cells outlined, waiting
      if (c.own >= 0 && choice(c.own)) {
        fog += `<polygon class="hg-hx-choice${opt.sel === c.own ? ' is-sel' : ''}" data-cell-of="${c.own}" transform="${tr}" points="${HEX_OUT}"/>`;
        continue;
      }
      // empty comb, fading out the further it is from anything the colony knows
      const near = Math.min(...vis.map((i) => c.d[i]));
      const fade = 1 - (near - 1) / 0.85;
      if (fade > 0.05) fog += `<polygon class="hg-hx-fog" transform="${tr}" points="${HEX_OUT}" opacity="${(Math.min(1, fade) ** 1.6 * 0.45).toFixed(2)}"/>`;
    }
    // flight lines between places the colony knows, and trails off into the fog
    const ROUTES = [[0, 1], [0, 2], [1, 3], [2, 3]];
    const routes = ROUTES.map(([a, b]) => {
      const [ax, ay] = MAP_AT[a], [bx, by] = MAP_AT[b];
      if (lit(a) && lit(b) && !arriving(a) && !arriving(b)) return `<path class="hg-route" d="M${ax} ${ay} L${bx} ${by}"/>`;
      // a trail of dots heading off, getting fainter
      const [sx, sy, ex, ey] = lit(a) && !arriving(a) ? [ax, ay, bx, by] : lit(b) && !arriving(b) ? [bx, by, ax, ay] : [0, 0, 0, 0];
      if (!sx && !sy) return '';
      return Array.from({ length: 7 }, (_, k) => { const t = 0.36 + k * 0.06; return `<circle class="hg-trail" cx="${(sx + (ex - sx) * t).toFixed(1)}" cy="${(sy + (ey - sy) * t).toFixed(1)}" r="1.5" opacity="${(0.6 - k * 0.08).toFixed(2)}"/>`; }).join('');
    }).join('');
    // the names, on labels, and the colonies' skeps
    const pins = vis.map((i) => {
      const [x, y] = MAP_AT[i], pl = PLACES[i];
      const cols = lit(i) ? w.cols.filter((c) => (c.place ?? 0) === i) : [];
      const name = lit(i) ? pl.short : `To the ${dirTo(place, i)}`;
      const sub = lit(i) && !arriving(i) ? (cols.length ? cols.map((c) => `Queen ${c.queen?.n ?? ''}`.trim()).slice(0, 2).join(', ') + (cols.length > 2 ? ` +${cols.length - 2}` : '') : '') : !lit(i) ? (known(i) ? '' : 'Not been yet') : '';
      const nw = name.length * 6.4 + 20;
      const skeps = cols.map((c, k) => `<g class="hg-skep${c.id === w.active ? ' is-active' : ''}" transform="translate(${x - (cols.length - 1) * 14 + k * 28} ${y - 4})">${c.id === w.active ? '<circle class="hg-skep-ring" r="13"/>' : ''}<path d="M-10 7a10 10 0 0 1 20 0z" fill="${c.id === w.active ? '#f5b942' : '#d9a04a'}" stroke="#1a1208" stroke-width="1"/><path d="M-8 3h16M-5.5-1h11" stroke="#8a5a1c" stroke-width="1.3"/><circle cy="5" r="1.8" fill="#1a1208"/></g>`).join('');
      const pinAnim = arriving(i) ? ` class="hg-hx-in" style="animation-delay:${(T0 + 0.8).toFixed(2)}s"` : '';
      return `<g class="hg-pin${choice(i) ? ' is-choice' : ''}${opt.sel === i ? ' is-sel' : ''}"${choice(i) || (opt.choose?.includes(i) ?? false) ? ` data-place="${i}" tabindex="0" role="button" aria-label="${lit(i) ? pl.short : `The place to the ${dirTo(place, i)}`}"` : ''}>
        ${choice(i) ? `<ellipse cx="${x}" cy="${y}" rx="80" ry="54" fill="transparent"/><text class="hg-pin-q" x="${x}" y="${y + 6}">?</text>` : ''}
        ${skeps}
        <g transform="translate(${x} ${y + 26})"><g${pinAnim}><rect x="${-nw / 2}" y="-10" width="${nw}" height="20" rx="10"/><text class="hg-pin-name" y="4.6">${name}</text>${sub ? `<text class="hg-pin-sub" y="21">${sub}</text>` : ''}</g></g>
      </g>`;
    }).join('');
    // the swarm on the wing: a cloud of bees, strung out a little, landing at the new place
    const swarmGo = fly ? (() => {
      const [ax, ay] = MAP_AT[fly[0]], [bx, by] = MAP_AT[fly[1]];
      const len = Math.hypot(bx - ax, by - ay), bend = opt.wind ? 80 : 30;
      const path = `M${ax} ${ay - 6} Q${(ax + bx) / 2 - ((by - ay) / len) * bend} ${(ay + by) / 2 + ((bx - ax) / len) * bend - 6} ${bx} ${by - 6}`;
      const bees = Array.from({ length: 22 }, (_, k) => {
        const ox = (mrnd(k + 900) - 0.5) * 20, oy = (mrnd(k + 950) - 0.5) * 13, lag = 0.1 + mrnd(k + 990) * 0.14;
        if (still) return `<circle cx="${bx + ox}" cy="${by + oy - 6}" r="1.8"/>`;
        return `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)})"><circle r="1.8"><animateMotion dur="${T0 + 0.5}s" fill="freeze" path="${path}" keyPoints="0;0;1" keyTimes="0;${lag.toFixed(2)};1" calcMode="spline" keySplines="0 0 1 1;.45 0 .25 1"/><animate attributeName="r" values="1.8;1.2;1.8" dur="${(0.16 + mrnd(k) * 0.12).toFixed(2)}s" repeatCount="indefinite"/></circle></g>`;
      }).join('');
      return `<path class="hg-flightpath${still ? '' : ' is-drawing'}" d="${path}" pathLength="1"/><g class="hg-flyswarm">${bees}</g>`;
    })() : '';
    const vig = `<defs><radialGradient id="${id}v" gradientUnits="userSpaceOnUse" cx="${(fx + fw / 2).toFixed(1)}" cy="${(fy + fh / 2).toFixed(1)}" r="${(Math.max(fw, fh) * 0.62).toFixed(1)}"><stop offset=".55" stop-color="#0d0c10" stop-opacity="0"/><stop offset="1" stop-color="#0d0c10" stop-opacity=".95"/></radialGradient></defs>`;
    const pad = 200;
    return `<svg class="hg-world-map" viewBox="${fx.toFixed(1)} ${fy.toFixed(1)} ${fw.toFixed(1)} ${fh.toFixed(1)}" data-frame="${[fx, fy, fw, fh].map((n) => n.toFixed(1)).join(' ')}" role="img" aria-label="Map">${vig}
      <rect x="${fx - pad}" y="${fy - pad}" width="${fw + pad * 2}" height="${fh + pad * 2}" fill="#100f14"/>
      <g class="hg-fogcells">${fog}</g><g>${ground}</g>${routes}<g>${trees}</g>${swarmGo}${pins}
      <rect class="hg-vig" x="${fx - pad}" y="${fy - pad}" width="${fw + pad * 2}" height="${fh + pad * 2}" fill="url(#${id}v)"/>
      <g class="hg-compass" transform="translate(${(fx + fw - 18).toFixed(1)} ${(fy + 20).toFixed(1)})"><path d="M0 -9 L3 1 L0 -1 L-3 1z"/><text y="11">N</text></g>
    </svg>`;
  };
  let place = 0;
  grass.dress(PLACES[0].grass); // the first game starts in the meadow without being sent there
  const spIndex = (key: string) => SPECIES.findIndex((sp) => sp.key === key);
  // dress the ground, the grass, the wild flowers and the hedge for a place
  const dressPlace = () => {
    const pl = PLACES[place];
    (ground.material as THREE.MeshStandardMaterial).color.set(pl.ground);
    leafMat.color.set(pl.leaf); cardsMat?.color.set(pl.leaf);
    for (let i = 0; i < TUFTS; i++) tuftMesh.setColorAt(i, col.setHSL(rand(pl.grass[0], pl.grass[1]), rand(pl.grass[2], pl.grass[3]), rand(pl.grass[4], pl.grass[5])));
    tuftMesh.instanceColor!.needsUpdate = true;
    grass.dress(pl.grass);
    sceneryFor(place);
    homestead.group.visible = farm.group.visible = pond.group.visible = place === 0;
    grass.pond(place === 0);
    air.set(pl.air);
    setTod(todShown);
    mapCv.setAttribute('aria-label', `Map of ${pl.name}`);
  };
  // watch: how many wasps or hornets are guarding it. danced: you read a dance for it, so the bees know the way in and drink it faster
  type Patch = { x: number; z: number; r: number; sp: number; n: number; max: number; known: boolean; seen: number; at: Flower[]; shown: number; watch: number; danced: boolean; /** the bees have been to it themselves, and it's earned them a dance */ tasted?: boolean; /** more in it than it looks: only bee sight shows it */ flow: boolean };
  // one clump in a patch: its own nectar, and where a bee lands on it
  type Flower = { m: number; i: number; mat: THREE.Matrix4; x: number; z: number; hy: number; n: number; max: number; shown: number; on: number };
  const patches: Patch[] = [];
  const MOTES = 18; // pollen rising off each patch
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(PATCHES * MOTES * 3);
  const moteCol = new Float32Array(PATCHES * MOTES * 3);
  const moteSeed = Array.from({ length: PATCHES * MOTES }, () => ({ a: rand(0, 6.3), d: Math.sqrt(Math.random()), ph: Math.random() }));
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
  const motePts = new THREE.Points(moteGeo, new THREE.PointsMaterial({ size: 0.16, map: puffTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  motePts.frustumCulled = false;
  scene.add(motePts);
  // bee sight comes with the first harvest, and every queen after has it. The jar's how you know
  const sighted = () => save.jars.length > 0;
  const sight = createSight(PATCHES * (PER + 1) + MAX_ENEMY);
  scene.add(sight.points);
  let seeing = false;
  // and in a fight, once it's come back: the raiders slow down and light up, and every post goes for whoever's picked out
  let sharpEye = 0.5, focusT = 0, mark: Enemy | null = null, picked = false; // picked: by hand, not by where the swarm's pointing
  const growPatches = () => {
    speciesMesh.forEach((m) => (m.count = 0));
    patches.length = 0;
    const order = PLACES[place].flowers.map(spIndex).sort(() => Math.random() - 0.5);
    for (let p = 0; p < PATCHES; p++) {
      let x = 0, z = 0;
      for (let k = 0; k < 60; k++) {
        // the first one near enough to find, the rest further out, richer the further
        const d = p === 0 ? rand(12.5, 15) : rand(15, FIELD - 3), a = rand(-1.2, 1.2);
        x = Math.sin(a) * d; z = -Math.cos(a) * d;
        if (!patches.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 9 * 9)) break;
      }
      const d = Math.hypot(x, z);
      const sp = order[p % order.length];
      const max = Math.round((7 + d * 0.3 + rand(0, 4)) * SPECIES[sp].nectar);
      const pt: Patch = { x, z, r: rand(2.2, 2.9), sp, n: max, max, known: false, seen: 0, at: [], shown: 1, watch: 0, danced: false, flow: false };
      const sm = speciesMesh[sp], s = SPECIES[sp];
      for (let i = 0; i < (s.per ?? PER) && sm.count < PER * 2; i++) {
        const a = rand(0, 6.3), rr = pt.r * Math.sqrt(Math.random()) * (i ? 1 : 0);
        q.setFromAxisAngle(UP, rand(0, 6.3));
        const big = bloomSize(s), w = rand(0.85, 1.2) * big;
        const fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr, h = rand(s.h[0], s.h[1]) * (1 - (rr / pt.r) * 0.3) * big;
        const mat = new THREE.Matrix4().compose(v3.set(fx, 0, fz), q, s3.set(w, h, w));
        sm.setMatrixAt(sm.count, mat);
        sm.setColorAt(sm.count, col.setRGB(1, 1, 1));
        pt.at.push({ m: sp, i: sm.count, mat, x: fx, z: fz, hy: h * (s.head ?? 1), n: 0, max: 0, shown: 1, on: 0 });
        sm.count++;
      }
      patches.push(pt);
    }
    // From day 2 the furthest patch is guarded, and worth it: more nectar
    // than anywhere else, if the swarm wants to take it off them. Only the
    // one: the morning's meant to be the calm part of the day
    const far = patches.filter((pt) => Math.hypot(pt.x, pt.z) > 24).sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));
    far.slice(0, day >= 2 ? 1 : 0).forEach((pt) => {
      pt.watch = Math.min(4, 2 + Math.floor(day / 4));
      pt.max = pt.n = Math.round(pt.max * 1.6);
    });
    // with bee sight there's one a day in full flow. Which one goes by the day, not by dice
    if (sighted()) {
      const could = patches.filter((pt) => !pt.watch), pt = could[(day * 5 + 3) % could.length];
      if (pt) { pt.flow = true; pt.max = pt.n = Math.round(pt.max * 1.5); }
    }
    // other hives of yours in the same place have been at them too
    const share = shareOf(hivesAt(place));
    if (share < 1) patches.forEach((pt) => { pt.max = pt.n = Math.max(1, Math.round(pt.max * share)); });
    // a bigger colony gets more out of every flower
    const more = haul(Math.max(swarm.length, base)) * (has('super') ? 1.25 : 1);
    patches.forEach((pt) => { pt.max = pt.n = Math.max(1, Math.round(pt.max * more)); });
    // the patch's nectar, shared out over its flowers
    patches.forEach((pt) => pt.at.forEach((f) => { f.n = f.max = pt.max / pt.at.length; }));
    speciesMesh.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; });
  };
  // a flower that's been drunk goes over: browner, and droops
  const wilt = (a: Flower, k: number) => {
    {
      const m = speciesMesh[a.m];
      m.setColorAt(a.i, col.setRGB(1, 1, 1).lerp(col2.setRGB(0.55, 0.42, 0.3), k));
      m4.copy(a.mat);
      m4.scale(s3.set(1, 1 - k * 0.25, 1));
      m.setMatrixAt(a.i, m4);
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  };

  /** the highest blossom within reach of (x, z), as the flowers stand now: for sitting on */
  const topOf = (x: number, z: number, ok: (x: number, z: number) => boolean) => {
    let best: { x: number; y: number; z: number } | null = null;
    for (const pt of patches) for (const f of pt.at) {
      if (Math.hypot(f.x - x, f.z - z) > 1.6 || SPECIES[f.m].head) continue; // the ones with a head to aim for are sat on part way up
      const m = speciesMesh[f.m], p = m.geometry.attributes.position;
      m.getMatrixAt(f.i, m4);
      for (let i = 0; i < p.count; i++) {
        v3.fromBufferAttribute(p, i).applyMatrix4(m4);
        if (v3.y > (best?.y ?? 0) && Math.hypot(v3.x - x, v3.z - z) < 0.42 && ok(v3.x, v3.z)) best = { x: v3.x, y: v3.y, z: v3.z };
      }
    }
    if (best) best.y += 0.05; // on her feet, not her belly
    return best;
  };

  // ---- the air: pollen and dust in the sun, and butterflies ----
  const AIR = 110;
  const airGeo = new THREE.BufferGeometry();
  const airPos = new Float32Array(AIR * 3);
  const airSeed = Array.from({ length: AIR }, () => ({ x: rand(-18, 18), y: rand(1, 4.5), z: rand(-24, 6), ph: rand(0, 6.3) }));
  airGeo.setAttribute('position', new THREE.BufferAttribute(airPos, 3));
  const airMat = new THREE.PointsMaterial({ size: 0.05, map: puffTex, color: new THREE.Color(1.6, 1.4, 0.9), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const airPts = new THREE.Points(airGeo, airMat);
  airPts.frustumCulled = false;
  scene.add(airPts);
  const wingGeoB = new THREE.CircleGeometry(0.16, 8);
  wingGeoB.scale(1, 0.8, 1);
  wingGeoB.translate(0.15, 0, 0);
  wingGeoB.rotateX(-Math.PI / 2);
  const butterflies = ['#cfc9b8', '#cfc9b8', '#cfc9b8', '#e98a2a', '#e98a2a', '#8fb0ea', '#f2d74e'].map((c) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide });
    const wings = [1, -1].map((s) => { const w = new THREE.Mesh(wingGeoB, mat); w.scale.x = s; g.add(w); return w; });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 2, 4), new THREE.MeshStandardMaterial({ color: '#1c1610' }));
    body.rotation.x = Math.PI / 2;
    g.add(body);
    scene.add(g);
    return { g, wings, x: rand(-14, 14), z: rand(-22, 2), ph: rand(0, 6.3) };
  });

  // ---------------- the hive: a straw skep on a board ----------------
  const strawMat = surfaced(new THREE.MeshStandardMaterial({ color: '#c79a52', roughness: 0.95 }), 'straw', { wrap: [14, 1], bump: 1, ao: 0.9, foot: 0.3, rim: 0.5 });
  const skep = (k = 1) => {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const f = i / 9;
      const r = 0.8 * Math.cos(f * Math.PI * 0.5) + 0.05;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.1, 8, 36), strawMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.13 + Math.sin(f * Math.PI * 0.5) * 0.9;
      ring.scale.z = 1.25;
      g.add(ring);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), strawMat);
    cap.position.y = 1.06;
    g.add(cap);
    const board = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 0.1, 32), new THREE.MeshStandardMaterial({ color: '#5a3c22', roughness: 0.8 }));
    g.add(board);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#120a05' }));
    door.position.set(0, 0.06, -0.9);
    door.rotation.y = Math.PI;
    g.add(door);
    g.scale.setScalar(k);
    return g;
  };
  // the other hives you can pick for a new colony. Each keeps its door
  // facing the meadow, about where the skep's is
  const mat = (color: string, roughness = 0.8) => surfaced(new THREE.MeshStandardMaterial({ color, roughness }), roughness > 0.5 && roughness < 0.9 ? 'wood' : 'plain', { scale: 1.3, bump: 0.24, foot: 0.45, rim: 0.45 });
  const box = (g: THREE.Group, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    g.add(b);
    return b;
  };
  const legs = (g: THREE.Group, w: number, d: number, h: number, m: THREE.Material) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.09, h, 0.09, m, sx * w, h / 2, sz * d);
  };
  const doorMat = new THREE.MeshBasicMaterial({ color: '#120a05' });
  const hiveModels: Record<HiveKind, () => { g: THREE.Group; door: [number, number] }> = {
    skep: () => ({ g: skep(), door: [0.12, -0.95] }),
    national: () => {
      if (o.models) return { g: nationalFrom(o.models.hive, doorMat), door: [0.37, -0.68] };
      const g = new THREE.Group(), cedar = mat('#b5793f'), cedar2 = mat('#c58a4c'), dark = mat('#4b3320');
      legs(g, 0.55, 0.55, 0.24, dark);
      box(g, 1.3, 0.08, 1.3, dark, 0, 0.28, 0);
      box(g, 1.24, 0.52, 1.24, cedar, 0, 0.58, 0);
      box(g, 1.24, 0.32, 1.24, cedar2, 0, 1.0, 0);
      box(g, 1.42, 0.16, 1.42, mat('#8f949a', 0.45), 0, 1.24, 0);
      box(g, 0.6, 0.07, 0.04, doorMat, 0, 0.36, -0.63);
      box(g, 0.7, 0.04, 0.22, dark, 0, 0.3, -0.75);
      return { g, door: [0.37, -0.68] };
    },
    wbc: () => {
      const g = new THREE.Group(), white = mat('#a9a79f', 0.95), dark = mat('#4b3320');
      legs(g, 0.48, 0.48, 0.22, dark);
      box(g, 1.2, 0.1, 1.2, white, 0, 0.27, 0);
      // the lifts, each one flared at the bottom
      [0.32, 0.62, 0.92].forEach((y, i) => {
        box(g, 1.18 - i * 0.02, 0.28, 1.18 - i * 0.02, white, 0, y + 0.1, 0);
        box(g, 1.3 - i * 0.02, 0.06, 1.3 - i * 0.02, white, 0, y, 0);
      });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.5, 4), white);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.43;
      g.add(roof);
      box(g, 0.08, 0.14, 0.08, white, 0, 1.72, 0);
      box(g, 0.5, 0.07, 0.04, doorMat, 0, 0.36, -0.66);
      box(g, 0.66, 0.04, 0.24, white, 0, 0.3, -0.76);
      return { g, door: [0.37, -0.7] };
    },
    topbar: () => {
      const g = new THREE.Group(), wood = mat('#a8743f'), dark = mat('#4b3320');
      legs(g, 0.85, 0.32, 0.42, dark);
      box(g, 2.0, 0.5, 0.9, wood, 0, 0.67, 0);
      // a long ridge roof: a 3-sided cylinder laid on its side, ridge up
      const roofGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.12, 3);
      roofGeo.rotateY(Math.PI / 2);
      const roof = new THREE.Mesh(roofGeo, mat('#6f7b5a', 0.6));
      roof.rotation.z = Math.PI / 2;
      roof.scale.set(0.5, 1, 1);
      roof.position.y = 1.08;
      g.add(roof);
      [-0.3, 0, 0.3].forEach((x) => {
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), doorMat);
        hole.position.set(x, 0.56, -0.46);
        hole.rotation.y = Math.PI;
        g.add(hole);
      });
      return { g, door: [0.56, -0.5] };
    },
  };
  const hive = new THREE.Group();
  scene.add(hive);
  // the entrance reducer, when there is one: a strip of wood across the door
  const reducerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.1), new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.7 }));
  reducerMesh.position.set(0, 0.12, -0.95);
  reducerMesh.visible = false;
  scene.add(reducerMesh);
  const postFx = createPostEffects();
  scene.add(postFx.group);
  let hiveShown: HiveKind | '' = '';
  const doorAt = { y: 0.12, z: -0.95 }; // the way in
  const setHiveLook = (k: HiveKind) => {
    if (k === hiveShown) return;
    hiveShown = k;
    hive.children.slice().forEach((c: THREE.Object3D) => { hive.remove(c); c.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); });
    const { g, door } = hiveModels[k]();
    // the boxes are bigger than a skep: a bit smaller, so they don't fill the view
    const sc = k === 'skep' ? 1 : 0.78;
    g.scale.multiplyScalar(sc);
    hive.add(solidly(g));
    reducerMesh.position.set(0, door[0] * sc, door[1] * sc - 0.02);
    reducerMesh.scale.setScalar(sc);
    doorAt.y = door[0] * sc; doorAt.z = door[1] * sc;
  };
  setHiveLook('skep');
  // ---- the hives that fell here: still standing, just, with her flower coming up round them ----
  const RUIN_AT = [[-8, -9.5], [8.5, -9], [-11.5, -6.5], [12, -7], [-6, -17], [7, -17], [-14, -13], [14, -13]];
  const ruinSet = new THREE.Group();
  scene.add(ruinSet);
  let ruins: { r: Ruin; x: number; z: number; said: boolean }[] = [];
  const standRuins = (here: Ruin[], free: (x: number, z: number) => boolean) => {
    ruinSet.clear();
    const spots = RUIN_AT.filter(([x, z]) => free(x, z));
    ruins = here.slice(0, 2).flatMap((r, i) => {
      const at = spots.find(([x, z]) => !i || Math.hypot(x - spots[0][0], z - spots[0][1]) > 8);
      if (!at) return [];
      const g = wreck((hiveModels[r.kind] ?? hiveModels.skep)().g), out = new THREE.Group();
      if (r.kind !== 'skep') g.scale.multiplyScalar(0.78);
      lean(g, 1);
      out.add(g, crumbs(r.id));
      out.rotation.y = at[0] > 0 ? 0.5 : -0.4;
      out.position.set(at[0], 0, at[1]);
      ruinSet.add(out);
      return [{ r, x: at[0], z: at[1], said: false }];
    });
    return ruins.map((x) => ({ x: x.x, z: x.z, id: x.r.id, flower: flowerOf(save.line, x.r.id), days: x.r.days }));
  };

  // ---------------- rings, where defences go ----------------
  const ringGeo = new THREE.RingGeometry(0.85, 1, 6);
  ringGeo.rotateX(-Math.PI / 2);
  const rings = SLOTS.map((s) => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    m.position.set(s.x, 0.04, s.z);
    m.rotation.y = Math.PI / 6;
    scene.add(onGrass(m));
    return m;
  });
  // what a guard post has left, as an arc round its foot: only up once something's been at it
  const holds = SLOTS.map((s) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(1, 1.13, 48, 1, Math.PI / 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, fog: false }));
    m.position.set(s.x, 0.06, s.z);
    m.visible = false;
    scene.add(onGrass(m));
    return m;
  });
  // at midday an empty ring is a socket of comb with a + in it, so it reads as
  // somewhere to build before you've touched anything
  const socketGeo = new THREE.CircleGeometry(0.85, 6);
  socketGeo.rotateX(-Math.PI / 2);
  const plusTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(28, 12, 8, 40);
    g.fillRect(12, 28, 40, 8);
    return new THREE.CanvasTexture(c);
  })();
  const plusGeo = new THREE.PlaneGeometry(0.9, 0.9);
  plusGeo.rotateX(-Math.PI / 2);
  const sockets = SLOTS.map((s) => {
    const fill = new THREE.Mesh(socketGeo, new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    fill.position.set(s.x, 0.035, s.z);
    fill.rotation.y = Math.PI / 6;
    const plus = new THREE.Mesh(plusGeo, new THREE.MeshBasicMaterial({ map: plusTex, color: new THREE.Color(2, 1.5, 0.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    plus.position.set(s.x, 0.05, s.z);
    scene.add(onGrass(fill), onGrass(plus));
    return { fill, plus };
  });
  // how far the defence you're looking at reaches, drawn round its ring
  const reach = new THREE.Group();
  const reachLine = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.45), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, fog: false }));
  const reachFill = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false, fog: false }));
  reachLine.rotation.x = reachFill.rotation.x = -Math.PI / 2;
  reachLine.position.y = 0.07; reachFill.position.y = 0.06;
  reach.add(reachFill, reachLine);
  reach.visible = false;
  scene.add(onGrass(reach));

  // ---------------- insects, instanced ----------------
  const stripes = (bands: string[]) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 16;
    const x = c.getContext('2d')!;
    bands.forEach((b, i) => { x.fillStyle = b; x.fillRect((i * 256) / bands.length, 0, 256 / bands.length + 1, 16); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // stripes run along the abdomen from the tail (u = 0) to the waist (u = 1)
  const stripeUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), 0.5);
    return g;
  };
  // wings: clear, veined, with a faint rainbow sheen, fading out at the edges
  const wingUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
    return g;
  };
  const wingTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d')!;
    const gr = x.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(255,250,235,0.8)');
    gr.addColorStop(0.5, 'rgba(214,240,255,0.62)');
    gr.addColorStop(0.8, 'rgba(255,214,240,0.58)');
    gr.addColorStop(1, 'rgba(255,250,225,0.5)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 128);
    x.strokeStyle = 'rgba(150,120,80,0.7)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(32, 128); x.bezierCurveTo(26, 80, 22, 40, 26, 6); // the leading vein
    x.moveTo(32, 128); x.bezierCurveTo(40, 90, 44, 60, 40, 30);
    x.moveTo(26, 70); x.lineTo(40, 58);
    x.moveTo(24, 40); x.lineTo(40, 34);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = 'rgba(190,160,110,0.55)';
    x.beginPath(); x.ellipse(32, 64, 30, 62, 0, 0, Math.PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  // a warm rim of light round the edges, as if the sun's behind them: lifts
  // them off the grass at any size
  const rimmed = <M extends THREE.MeshStandardMaterial>(m: M, rim: string, k: number) => {
    const rc = new THREE.Color(rim);
    m.onBeforeCompile = (sh: { fragmentShader: string }) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.5);').replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(8.0)); // the sun in something shiny\n#include <opaque_fragment>').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
        totalEmissiveRadiance += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * rimF * ${k.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => `rim-${rim}-${k}`;
    return m;
  };
  type Geo = { ab: THREE.BufferGeometry; front: THREE.BufferGeometry; wing: THREE.BufferGeometry; eyes?: THREE.BufferGeometry; fur?: THREE.BufferGeometry };
  // the Asian hornet, the one after British bees, and nothing cuddly about
  // it: a long tapered body that ends in a sting, a hunched black thorax, a
  // wide orange face with big eyes, splayed jaws, elbowed feelers and long
  // yellow legs trailing under it. Nose to +x, about 1.1 units long.
  type HornetLook = { head: string; thorax: string; jaw: string; legs: string; bulk: number };
  const ASIAN: HornetLook = { head: '#c0681f', thorax: '#1b110b', jaw: '#e0902e', legs: '#d9a838', bulk: 1 };
  // Britain's own hornet: bigger and heavier, chestnut-red up front, mostly yellow behind
  const EURO: HornetLook = { head: '#c25a26', thorax: '#6e2a12', jaw: '#e8b040', legs: '#8a3a18', bulk: 1.18 };
  const hornetGeo = (look: HornetLook = ASIAN): Geo => {
    const prof = [[0, -0.66], [0.04, -0.62], [0.1, -0.54], [0.16, -0.42], [0.2, -0.28], [0.2, -0.14], [0.16, -0.04], [0.08, 0.03], [0.03, 0.05], [0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(look.bulk, 1, 0.88 * look.bulk);
    ab.rotateZ(-Math.PI / 2); // along +x
    ab.translate(-0.12, -0.04, 0);
    stripeUV(ab);
    const parts: THREE.BufferGeometry[] = [];
    const th = new THREE.SphereGeometry(0.17, 14, 10);
    th.scale(1.15 * look.bulk, 1.1 * look.bulk, 0.95 * look.bulk);
    th.translate(0.06, 0.03, 0);
    parts.push(paintGeo(th, look.thorax));
    const hd = new THREE.SphereGeometry(0.14, 14, 10);
    hd.scale(0.75, 0.95, 1.2);
    hd.translate(0.3, 0.0, 0);
    parts.push(paintGeo(hd, look.head));
    const sting = new THREE.ConeGeometry(0.022, 0.16, 6);
    sting.rotateZ(Math.PI / 2); // point -x
    sting.translate(-0.84, -0.05, 0);
    parts.push(paintGeo(sting, '#120a06'));
    const eyes: THREE.BufferGeometry[] = [];
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.07, 12, 8);
      eye.scale(0.75, 1.4, 0.7);
      eye.translate(0.33, 0.04, 0.115 * k);
      eyes.push(eye);
      // jaws: curved, open, pointing in
      parts.push(paintGeo(tube([[0.38, -0.07, 0.07 * k], [0.47, -0.1, 0.08 * k], [0.5, -0.1, 0.01 * k]], 0.022), look.jaw));
      parts.push(paintGeo(tube([[0.37, 0.09, 0.04 * k], [0.43, 0.25, 0.08 * k], [0.62, 0.3, 0.2 * k]], 0.013), '#140c08'));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.13 - l * 0.08;
        parts.push(paintGeo(tube([[x0, -0.1, 0.06 * k], [x0 - 0.04, -0.2, 0.17 * k], [x0 - 0.2 - l * 0.1, -0.36, 0.17 * k], [x0 - 0.34 - l * 0.14, -0.44, 0.12 * k]], 0.017), look.legs)); // trailing back under the body
      }
    });
    const front = mergeGeometries(parts)!;
    const s = new THREE.Shape();
    s.absellipse(0, 0.42, 0.12, 0.46, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(s, 12));
    wing.rotateZ(1.0); // laid well back
    wing.rotateX(Math.PI / 2);
    wing.translate(0.06, 0.15, 0);
    return { ab, front, wing, eyes: mergeGeometries(eyes)! };
  };
  // the common wasp: smaller and slimmer than either hornet, hard and shiny
  // rather than furry, lemon yellow and black in sharp bands, with the pinched
  // waist, a yellow face with a black anchor mark on it, yellow legs and
  // smoky wings folded lengthwise. Nose to +x, about 0.9 units long
  const waspGeo = (): Geo => {
    const prof = [[0, -0.5], [0.05, -0.46], [0.11, -0.38], [0.155, -0.26], [0.165, -0.14], [0.14, -0.05], [0.08, 0.01], [0.03, 0.035], [0, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(1, 1, 0.9);
    ab.rotateZ(-Math.PI / 2);
    ab.translate(-0.17, -0.03, 0);
    stripeUV(ab);
    const Y = '#f2cc10', K = '#120c04';
    const parts: THREE.BufferGeometry[] = [];
    const waist = new THREE.CylinderGeometry(0.025, 0.03, 0.09, 8);
    waist.rotateZ(Math.PI / 2);
    waist.translate(-0.12, -0.02, 0);
    parts.push(paintGeo(waist, K));
    const th = new THREE.SphereGeometry(0.13, 14, 10);
    th.scale(1.15, 1, 0.95);
    th.translate(0.02, 0.02, 0);
    parts.push(paintGeo(th, K));
    // the yellow marks on its back
    [-1, 1].forEach((k) => { const m = new THREE.SphereGeometry(0.035, 8, 6); m.scale(1.6, 0.5, 0.8); m.translate(0.04, 0.13, 0.06 * k); parts.push(paintGeo(m, Y)); });
    const hd = new THREE.SphereGeometry(0.11, 14, 10);
    hd.scale(0.7, 0.95, 1.15);
    hd.translate(0.22, 0, 0);
    parts.push(paintGeo(hd, Y));
    const anchor = new THREE.SphereGeometry(0.035, 8, 6);
    anchor.scale(0.4, 1.3, 0.8);
    anchor.translate(0.295, 0.01, 0);
    parts.push(paintGeo(anchor, K));
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.055, 10, 8);
      eye.scale(0.7, 1.35, 0.6);
      eye.translate(0.24, 0.03, 0.085 * k);
      parts.push(paintGeo(eye, '#0a0705'));
      parts.push(paintGeo(tube([[0.28, 0.07, 0.03 * k], [0.34, 0.2, 0.07 * k], [0.5, 0.22, 0.16 * k]], 0.011), K));
      parts.push(paintGeo(tube([[0.3, -0.06, 0.05 * k], [0.35, -0.08, 0.02 * k]], 0.016), K));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.08 - l * 0.07;
        parts.push(paintGeo(tube([[x0, -0.08, 0.05 * k], [x0 - 0.03, -0.17, 0.14 * k], [x0 - 0.14 - l * 0.06, -0.3, 0.14 * k]], 0.013), '#e8c020'));
      }
    });
    const front = mergeGeometries(parts)!;
    const sh = new THREE.Shape();
    sh.absellipse(0, 0.36, 0.08, 0.38, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(sh, 12));
    wing.rotateZ(1.15); // folded right back along the body
    wing.rotateX(Math.PI / 2);
    wing.translate(0.04, 0.12, 0);
    return { ab, front, wing };
  };
  const insectSet = (geo: Geo, abdoTex: THREE.Texture, cap: number, wingTint: string, wingOpacity: number, rim: string, rimK: number, glossy = false) => {
    // bees are furry; a wasp is hard and shiny
    const skin = glossy ? { roughness: 0.28, sheen: 0, clearcoat: 0.8, clearcoatRoughness: 0.2 } : { roughness: 0.6, sheen: 1, sheenRoughness: 0.45 };
    const fuzz = (opts: THREE.MeshPhysicalMaterialParameters) => rimmed(new THREE.MeshPhysicalMaterial({ ...skin, sheenColor: new THREE.Color(rim), ...opts }), rim, rimK);
    const ab = new THREE.InstancedMesh(geo.ab, fuzz({ map: abdoTex, ...(geo.fur ? { emissive: new THREE.Color('#ffffff'), emissiveMap: abdoTex, emissiveIntensity: 0.3 } : {}) }), cap);
    const front = new THREE.InstancedMesh(geo.front, fuzz({ vertexColors: true }), cap);
    const wings = new THREE.InstancedMesh(geo.wing, new THREE.MeshBasicMaterial({ map: wingTex, color: wingTint, transparent: true, opacity: wingOpacity, side: THREE.DoubleSide, depthWrite: false }), cap * 2);
    // a glint of red in the eyes: they read as eyes, and as unfriendly, even small
    const eyes = geo.eyes ? new THREE.InstancedMesh(geo.eyes, new THREE.MeshStandardMaterial({ color: '#1a0402', emissive: new THREE.Color('#ff2a0c'), emissiveIntensity: 0.2, roughness: 0.4 }), cap) : null;
    const fur = geo.fur ? new THREE.InstancedMesh(geo.fur, furry(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), cap) : null;
    for (const m of [ab, front, wings, eyes, fur]) { if (!m) continue; m.count = 0; m.frustumCulled = false; scene.add(m); m.layers.enable(MIRROR); }
    for (const m of [ab, front]) m.castShadow = true;
    return { ab, front, wings, eyes, fur };
  };
  const swarmTex = stripes(['#1a1208', '#e9a21a', '#1a1208', '#f0b02a', '#1a1208', '#e09a18', '#1a1208', '#e9a21a']);
  const swarmMesh = insectSet(flyingBee(), swarmTex, MAX_SWARM + MAX_GUARDS + 1, '#ffffff', 0.85, '#ffc865', 0.4); // + 1 for the dancer
  // what each of them's carrying: her baskets and her belly fill as she works
  const loads = createLoads(MAX_SWARM + MAX_GUARDS + 1);
  scene.add(loads.mesh);
  loads.mesh.layers.enable(MIRROR);
  swarmMesh.ab.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((MAX_SWARM + MAX_GUARDS + 1) * 3).fill(1), 3);
  // the swarm wears the colours of the bees picked for the colony: a black bee
  // colony really is dark, an Italian one golden. A local mix is the old amber
  const strewn: number[] = [], flock = createFlock(); // how far each is on the wing, rather than at her place in the swarm, and how she's flying
  const HUNG = 0.4; // on the branch, where the view's closer in
  const BEE = 0.62; // how big she's drawn. It's only looks
  const paintSwarm = (b: Breed) => {
    const B = BREEDS[b], c = swarmTex.image as HTMLCanvasElement;
    const lift = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
    const bands = b === 'local'
      ? ['#4a2e18', '#f4bf52', '#f4bf52', '#4a2e18', '#f8cb66', '#f8cb66', '#4a2e18', '#f6c558', '#f6c558']
      : (() => { const c = '#' + new THREE.Color(B.col).lerp(new THREE.Color('#f2c26a'), b === 'amm' ? 0.22 : 0.3).getHexString(); return [B.band, c, c, B.band, lift(c, 1.1), lift(c, 1.1), B.band, c, c]; })(); // warmer than life, to show up on the grass
    if (c.height < 64) c.height = 64;
    drawBands(c, bands);
    swarmMesh.fur!.material.color.set(b === 'local' ? '#f0b850' : B.col).lerp(col.set('#ffdf9a'), b === 'amm' ? 0.35 : 0.6);
    swarmTex.needsUpdate = true;
  };
  // tail to waist: a dark tip, the wide orange band, then black with thin yellow edges
  const enemyMesh = insectSet(hornetGeo(), stripes(['#160c06', '#d97f24', '#e8902c', '#e8902c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06']), MAX_ENEMY, '#d9a66a', 1, '#ff6a2a', 0.45);
  // the common wasp: even yellow and black bands, black at the very tip
  const waspMesh = insectSet(waspGeo(), stripes(['#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#f5d000', '#120c04']), MAX_ENEMY, '#a8946a', 0.95, '#ffe25a', 0.35, true);
  // the European hornet: yellow behind with brown bands, chestnut where it meets the waist
  const euroMesh = insectSet(hornetGeo(EURO), stripes(['#e8c020', '#e8c020', '#3a1c0a', '#e8c020', '#3a1c0a', '#e8c020', '#3a1c0a', '#e8c020', '#6b2a12', '#6b2a12']), MAX_ENEMY, '#c98a5a', 1, '#ff7a3a', 0.4);
  const foeSets = [enemyMesh, waspMesh, euroMesh];
  foeSets.forEach((m) => (m.ab.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ENEMY * 3).fill(1), 3)));

  // the yaw that points a model (nose down -z at 0) along (dx, dz)
  const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
  // one insect, heading `yaw`, banked by `bank`, nose lifted by `pitch`, wings beating
  const foldM = new THREE.Matrix4();
  const putInsect = (set: typeof swarmMesh, i: number, x: number, y: number, z: number, scale: number, yaw: number, bank: number, flap: number, pitch = 0, fold = 0) => { // fold: the wings laid back along her, in radians
    e3.set(bank, yaw + Math.PI / 2, pitch, 'YXZ'); // the model's nose is +x; +π/2 turns it to -z
    q.setFromEuler(e3);
    m4.compose(v3.set(x, y, z), q, s3.setScalar(scale));
    set.ab.setMatrixAt(i, m4);
    set.front.setMatrixAt(i, m4);
    set.eyes?.setMatrixAt(i, m4);
    set.fur?.setMatrixAt(i, m4);
    const a = 0.15 + (flap * 0.5 + 0.5) * 0.9;
    m4b.makeRotationX(-a);
    if (fold) m4b.premultiply(foldM.makeRotationY(-fold));
    set.wings.setMatrixAt(i * 2, m4b.premultiply(m4));
    m4b.makeRotationX(Math.PI + a);
    if (fold) m4b.premultiply(foldM.makeRotationY(fold));
    set.wings.setMatrixAt(i * 2 + 1, m4b.premultiply(m4));
  };

  // ---------------- stings, honey, sparks ----------------
  const shotGeo = new THREE.ConeGeometry(0.04, 0.45, 6);
  shotGeo.rotateX(-Math.PI / 2); // point down -z
  const shotMesh = new THREE.InstancedMesh(shotGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.7), toneMapped: false, fog: false }), MAX_SHOT);
  shotMesh.count = 0;
  shotMesh.frustumCulled = false;
  scene.add(shotMesh);
  const dropGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.07, 6);
  dropGeo.rotateX(Math.PI / 2);
  const dropMesh = new THREE.InstancedMesh(dropGeo, new THREE.MeshStandardMaterial({ color: '#f0a92a', roughness: 0.4, metalness: 0.1, emissive: new THREE.Color('#7a4300'), emissiveIntensity: 0.8 }), MAX_DROP);
  dropMesh.count = 0;
  dropMesh.frustumCulled = false;
  scene.add(dropMesh);
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(MAX_SPARK * 3);
  const sparkCol = new Float32Array(MAX_SPARK * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  sparkPts.frustumCulled = false;
  scene.add(sparkPts);
  // the heat ball: a hot ring out across the meadow from the swarm
  const heatGeo = new THREE.RingGeometry(0.88, 1, 96);
  heatGeo.rotateX(-Math.PI / 2);
  const heatMesh = new THREE.Mesh(heatGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.4, 0.3), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scene.add(heatMesh);
  // the venom ring: a faint full ring, and over it the venom left, drawn by segments from the front
  const VENOM_SEG = 48, VENOM_ON = new THREE.Color(0.96, 0.66, 0.18), VENOM_DRY = new THREE.Color(1, 0.36, 0.28);
  const venomGeo = new THREE.RingGeometry(0.86, 1, VENOM_SEG, 1, Math.PI / 2, Math.PI * 2);
  venomGeo.rotateX(-Math.PI / 2);
  const venomMat = new THREE.MeshBasicMaterial({ color: VENOM_ON.clone(), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const venomRing = new THREE.Mesh(venomGeo, venomMat);
  const venomBack = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, VENOM_SEG).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2efe8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  venomRing.renderOrder = venomBack.renderOrder = 2;
  venomRing.visible = venomBack.visible = false;
  scene.add(onGrass(venomBack), onGrass(venomRing));
  let venomShow = 0;
  // the aim: a faint wedge on the grass the width of the cone, fading out
  // with distance, and a ring under whatever it's locked on to
  const fadeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const AIM_HALF = THREE.MathUtils.degToRad(18);
  const aimGeo = new THREE.CircleGeometry(1, 20, Math.PI / 2 - AIM_HALF, AIM_HALF * 2);
  aimGeo.rotateX(-Math.PI / 2);
  const aimMat = new THREE.MeshBasicMaterial({ color: '#f5b942', alphaMap: fadeTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const aimMesh = new THREE.Mesh(aimGeo, aimMat);
  const lockGeo = new THREE.RingGeometry(0.42, 0.54, 32);
  lockGeo.rotateX(-Math.PI / 2);
  const lockMat = new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const lockMesh = new THREE.Mesh(lockGeo, lockMat);
  aimMesh.renderOrder = lockMesh.renderOrder = 2;
  aimMesh.visible = lockMesh.visible = false;
  onGrass(aimMesh); onGrass(lockMesh);
  scene.add(aimMesh, lockMesh);
  let aimShow = 0, lockShow = 0;

  // ---------------- the view ----------------
  // Behind the hive and above it, looking out over the meadow: the hive near
  // the bottom, the whole half circle across the screen, the horizon near the
  // top. In the morning it follows the swarm out over the meadow.
  let aspect = 1, viewW = 1, viewH = 1;
  const camBase = new THREE.Vector3();
  const camQ = new THREE.Quaternion(), qYaw = new THREE.Quaternion();
  // at midday on a narrow screen the outer rings are off the sides, so the view
  // swings round the hive to them, the way it does in a fight: drag, or press an
  // arrow at the edge. panMax is how far that goes, 0 when every ring fits
  let panMax = 0, panTo = 0;
  const panBy = (d: number) => { panTo = THREE.MathUtils.clamp(panTo + d, -panMax, panMax); };
  // swing round far enough to have a ring, and room for its menu, on the screen
  const panToRing = (i: number) => { if (panMax) panTo = THREE.MathUtils.clamp(SLOTS[i].a, -panMax, panMax); };
  let swung = 0, tipped = 0; // and its lean into a turn, when they're flown by hand
  let camYaw = 0; // the view's turn round the hive, following the swarm in a fight
  const camTurn = () => (o.reduceMotion ? 0 : CAM_TURN);
  // With a mouse the view can't follow the swarm: the swarm follows the pointer,
  // so each would chase the other. It holds still while you point at the middle
  // of the screen, and looks round as you push towards an edge
  const LOOK_FROM = 0.3, LOOK_MAX = 0.42;
  const mouseLook = () => {
    const r = o.root.getBoundingClientRect(), x = ((ptr.cx - r.left) / Math.max(1, r.width)) * 2 - 1;
    return Math.sign(x) * THREE.MathUtils.clamp((Math.abs(x) - LOOK_FROM) / (0.95 - LOOK_FROM), 0, 1) * LOOK_MAX * (camTurn() / CAM_TURN);
  };
  const camOff = new THREE.Vector3();
  // at midday the view pulls back along its own line until every ring fits, whatever the screen's shape
  // out over the meadow the view stands further back and looks up a little, so there's more
  // of the meadow ahead and the sky's in it. Never in a fight: the bees only sting what's
  // on the screen, so seeing further there would make them stronger
  const ROAM = { back: 3.2, up: 0.9, tilt: 0.07 };
  let roamK = 0;
  const buildPull = new THREE.Vector3(), camPull = new THREE.Vector3(), v0 = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => v3.set(x, y, z).project(camera);
  const aim = (dist: number, tz: number, pitch: number) => {
    camera.position.set(0, Math.sin(pitch) * dist, -tz + Math.cos(pitch) * dist);
    camera.lookAt(0, 0, -tz);
    camera.updateMatrixWorld();
  };
  let baseFov = 48; // the dance's trail widens it a little, for the rush
  const resize = (w: number, h: number) => {
    viewW = w; viewH = h;
    if (apOn()) apFit();
    nightComb.resize();
    aspect = w / h;
    camera.aspect = aspect;
    camera.fov = baseFov = aspect < 0.8 ? 64 : 48;
    camera.updateProjectionMatrix();
    const pitch = THREE.MathUtils.degToRad(camera.fov / 2) * 0.82; // the horizon a little under the top edge
    // the nearest camera that keeps the arc's ends on screen, with the hive low
    for (let dist = 6; dist < 60; dist += 0.25) {
      let lo = -6, hi = Math.cos(pitch) * dist - 1; // never so far on that the hive is behind the camera
      for (let k = 0; k < 24; k++) {
        const tz = (lo + hi) / 2;
        aim(dist, tz, pitch);
        if (project(0, 0, 0).y > -0.8) lo = tz; else hi = tz;
      }
      aim(dist, (lo + hi) / 2, pitch);
      // framed as it always was, for the old 60° each way, and no closer: the
      // view turns to follow the swarm past that, so the ends stay well inside
      const ea = Math.max(1.05, SWEEP * (1 - camTurn())), ex = Math.sin(ea) * (ARC + 0.5), ez = -Math.cos(ea) * (ARC + 0.5);
      if (Math.abs(project(ex, FLY, ez).x) < 0.94 && Math.abs(project(-ex, FLY, ez).x) < 0.94) break;
    }
    camBase.copy(camera.position);
    const back = camera.getWorldDirection(new THREE.Vector3()).negate();
    let pull = 0;
    const narrow = aspect < 0.8; // the flanks are a drag away instead: closer in, and bigger to tap
    panMax = narrow ? Math.max(...SLOTS.map((sl) => Math.abs(sl.a))) : 0;
    panBy(0);
    // every ring above the strip along the bottom (and a build menu's height
    // clear of it), and under the clock along the top
    const yLo = Math.min(0.2, -1 + (2 * ((w < 520 ? 92 : 100) + 64)) / h), yHi = Math.max(yLo + 0.4, 1 - (2 * 96) / h);
    for (; pull < 30; pull += 0.25) {
      camera.position.copy(camBase).addScaledVector(back, pull);
      camera.updateMatrixWorld();
      if (SLOTS.every((sl) => { const q = project(sl.x, 0, sl.z); return (Math.abs(q.x) < 0.9 || (narrow && Math.abs(sl.a) > 0.5)) && q.y > yLo && q.y < yHi; })) break;
    }
    buildPull.copy(back).multiplyScalar(pull);
    camera.position.copy(camBase);
    camQ.copy(camera.quaternion);
    camera.updateMatrixWorld();
    // the skies, wide enough for the view at their distance, with the hills
    // in the photos (62% of the way down) on the meadow's horizon
    const d = camera.position.z - sky.position.z;
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const ww = Math.max(vh * aspect * 1.6, vh * 1.6 * (16 / 9));
    const H = ww / (16 / 9);
    for (const s of skies) {
      s.scale.set(ww, H, 1);
      s.position.y = camera.position.y + H * 0.12;
    }
    sunlight.fit(aspect, baseFov, h, ww, H);
    eve.fit(h, baseFov);
  };

  // ---------------- time of day ----------------
  // 0 morning, 0.5 midday, 1 sundown, 1.4 night
  const LIGHT = {
    am: { hemi: new THREE.Color('#eef2ff'), ground: new THREE.Color('#3a3420'), hemiI: 1.7, sun: new THREE.Color('#fff1da'), sunI: 2.6, haze: new THREE.Color('#9fb0b4') },
    pm: { hemi: new THREE.Color('#ffe1b8'), ground: new THREE.Color('#2a1c10'), hemiI: 1.5, sun: new THREE.Color('#ffc48a'), sunI: 2.4, haze: new THREE.Color('#2f2622') },
    nt: { hemi: new THREE.Color('#7f90c8'), ground: new THREE.Color('#10121c'), hemiI: 0.55, sun: new THREE.Color('#a8b8ff'), sunI: 0.5, haze: new THREE.Color('#0c0f1a') },
  };
  let tod = 0.8, todShown = 0.8;
  const air = new THREE.Color('#ffffff'); // the place's own light: the heath's a little purple, the wood a little green
  // the day's weather, over the meadow for now. Everywhere else is fair
  let weather: WeatherKey = 'fair', weatherSet: WeatherKey | null = null, windNow = 1, cloudNow = 1;
  const wa = new THREE.Color(), wb = new THREE.Color(), wc = new THREE.Color();
  let lowNow = 0;
  const setTod = (k: number) => {
    const am = THREE.MathUtils.clamp(1 - k / 0.6, 0, 1); // morning photo, gone by early afternoon
    const nt = THREE.MathUtils.clamp((k - 1.05) / 0.3, 0, 1); // night photo, after sundown
    (skyAm.material as THREE.MeshBasicMaterial).opacity = am;
    (skyPm.material as THREE.MeshBasicMaterial).opacity = nt;
    const a = nt > 0 ? LIGHT.pm : LIGHT.am, b = nt > 0 ? LIGHT.nt : LIGHT.pm, f = nt > 0 ? nt : 1 - am;
    hemi.color.copy(a.hemi).lerp(b.hemi, f);
    hemi.groundColor.copy(a.ground).lerp(b.ground, f);
    hemi.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, f);
    sun.color.copy(a.sun).lerp(b.sun, f);
    sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, f);
    (scene.fog as THREE.Fog).color.copy(a.haze).lerp(b.haze, f).multiply(air);
    hemi.color.multiply(air);
    // and the weather over all of it, gone by night
    const w = WEATHER[weather], pmK = 1 - am, day = 1 - nt;
    const num = (n: 'hemiI' | 'sunI' | 'high' | 'hazeK' | 'near' | 'far' | 'veil' | 'cloud' | 'wind' | 'gust' | 'low', none: number) => THREE.MathUtils.lerp(none, THREE.MathUtils.lerp(w.am[n], w.pm[n], pmK), day);
    const tone = (n: 'sky' | 'hemi' | 'sun' | 'haze' | 'grass') => wa.set(w.am[n]).lerp(wb.set(w.pm[n]), pmK);
    const white = (n: 'sky' | 'hemi' | 'sun' | 'grass') => tone(n).lerp(wb.set('#ffffff'), nt);
    for (const s of [sky, skyAm]) (s.material as THREE.MeshBasicMaterial).color.copy(white('sky'));
    hemi.color.multiply(white('hemi')); hemi.intensity *= num('hemiI', 1);
    sun.color.multiply(white('sun')); sun.intensity *= num('sunI', 1);
    const fog = scene.fog as THREE.Fog;
    fog.color.lerp(tone('haze'), num('hazeK', 0)); fog.near = num('near', 30); fog.far = num('far', 330);
    const vm = veil.material as THREE.MeshBasicMaterial;
    vm.color.copy(fog.color); vm.opacity = num('veil', 0); veil.visible = vm.opacity > 0.01;
    grass.tint.copy(white('grass'));
    gust.value = num('gust', 1); windNow = num('wind', 1); cloudNow = num('cloud', 1);
    // low first thing and at the end of the afternoon, whatever the weather lets through. On a golden day, all day
    const { smoothstep } = THREE.MathUtils, dawn = 1 - smoothstep(k, 0.05, 0.24), dusk = smoothstep(k, 0.5, 0.85) * (1 - smoothstep(k, 1.04, 1.22));
    lowNow = num('low', 0) * (1 - 0.85 * eve.warm * eve.late1) * Math.max(dawn, dusk, weather === 'golden' ? 0.7 * day : 0, firstFlight.glow);
    grass.tint.multiplyScalar(1 - 0.2 * lowNow); hemi.intensity *= 1 - 0.22 * lowNow; // darker underneath, so what's lit shows
    toSun.set(-3, (8 - Math.min(1, k) * 4) * num('high', 1), -6);
    // the evening's own light over the lot: gold, then a blue dusk with the gold left along the hedge
    const e = eve.warm;
    if (e > 0) {
      const l = eve.late1, mix = (c: THREE.Color, gold: string, blue: string, k: number) => c.lerp(wa.set(gold).lerp(wb.set(blue), l), k);
      wc.set('#ffeed8').lerp(wb.set('#b9a4d0'), l);
      for (const s of [sky, skyAm]) (s.material as THREE.MeshBasicMaterial).color.lerp(wc, e);
      mix(hemi.color, '#ffcfae', '#a2a4dc', e); hemi.intensity *= 1 - e * (0.12 - 0.1 * l);
      mix(sun.color, '#ffb27c', '#f79a86', e); sun.intensity *= 1 + e * (0.35 - 0.75 * l); toSun.y *= 1 - 0.55 * e;
      mix(fog.color, '#d79c86', '#6a5a80', e * 0.85); fog.near = THREE.MathUtils.lerp(fog.near, 12, e); fog.far = THREE.MathUtils.lerp(fog.far, 150, e);
      wc.set('#f2d6ac').lerp(wb.set('#a6acc8'), l); grass.tint.lerp(wc.multiply(grass.tint), e);
    }
  };

  // ---------------- state ----------------
  if (o.runs) useShelf('runs-');
  const save = load();
  // the heat ball is for hornets: it isn't mentioned until you've met one
  const metHornets = () => save.guide.includes('hornet') || save.guide.includes('euro');
  type Phase = 'menu' | 'forage' | 'home' | 'build' | 'defend' | 'evening' | 'night' | 'over';
  let phase: Phase = 'menu';
  // out over the meadow, going where they're flown
  const roam = () => phase === 'forage' || phase === 'evening';
  // the evening comes after the day's been counted, so it's still the day before
  const playing = () => phase === 'forage' || phase === 'home' || phase === 'build' || phase === 'defend';
  const today1 = () => (phase === 'evening' ? day - 1 : day);
  let active = false;
  // the swarm's centre and the way it faces (a: 0 = down the meadow). On the
  // arc in the afternoon, anywhere over the meadow in the morning
  const P = { a: 0, ta: 0, va: 0, inv: 0, x: 0, z: -ARC, tx: 0, tz: -ARC, vx: 0, vz: 0, /** how fast the swarm's coming round, when it's flown by hand */ turn: 0 };
  // each bee: where it is, its slot in the swarm, and, over flowers, the one it's working
  type SwarmBee = { x: number; z: number; y: number; ox: number; oz: number; ph: number; yaw: number; f: Flower | null; hop: number; landed: boolean; w: Worker };
  let swarm: SwarmBee[] = [];
  const enemies: Enemy[] = [];
  const shots: Shot[] = [];
  const drops: Drop[] = [];
  const clouds: Cloud[] = [];
  const sparks: Spark[] = [];
  const towers: Tower[] = [];
  let venom = VENOM0, venomBonus = 0, venomFill = VENOM_FILL, venomIdle = 0, dry = false, honey = 0, heat = 0, time = 0, volleyT = 0, fireEvery = 0.4, dmg = 1, wave = 0, peak = 1, hiveHp = HIVE_HP, base = 5;
  let nextWave = 1.5, nextPrize = 9, nextCloud = 34, nextBoss = 60, nextBee = 3;
  let shake = 0, landT = 0, balling = false, heatT = -1, slow = 1, hiveHit = 0;
  // the last kill of the afternoon: a beat of slow motion to see it go, before the night
  let finale = -1, lastX = 0, lastZ = 0;
  // days
  let day = 1, stageT = 0, nectar = 0, reducer = false, waggles = 1, waves = 0, wavesDone = 0;
  // spare queens (lives), swarms so far, pollen gathered today, and whether
  // tonight's roll sent the swarm somewhere new
  // pollen: this morning's. larder: what's come in today less what's been spent, which goes in save.pol at night
  let queens = 0, moves = 0, larder = 0, pollen = 0, moveNext = false;
  let season: Season = season0(1), due = false; // this hive's season so far, and whether its harvest is waiting
  let cell: 0 | 1 | 2 = 0; // the queen cell: none, being built, or she's out of it
  // what the swarm's getting from the patch it's on: for the label over it and the numbers that pop up
  // the patch you're drinking from, and what it's given that hasn't been drawn flying home yet
  let tagPatch: Patch | null = null, tagT = 0, dotN = 0, dotP = 0;
  // varroa: how badly the colony has mites, 0 to 100. And how far the swarm flew this morning
  let mites = 4, flown = 0, treated = false;
  // the colony's kind of bee, its hive, and its beekeeper (who looks exactly like every other beekeeper)
  let breed: Breed = 'local', hiveKind: HiveKind = 'skep', keeper: Keeper = { ...KEEPER0 };
  // the beekeeper by name if they've got one, in HTML-safe form
  const who = () => escHTML(cleanName(keeper.name)) || 'the beekeeper';
  // a hive's ups and downs only count if it was picked: colonies from before the choice just look like a skep
  let hiveChosen = false;
  const trait = (k: HiveKind) => hiveChosen && hiveKind === k;
  /** what the family's harvests have got it */
  const has = (k: GiftKey) => save.gifts.includes(k);
  const perBee = () => (has('stores') ? 12 : PER_BEE);
  /** what a defence costs. lvl: the one it has now, 0 for a new one. Caucasians make their own propolis */
  const priceOf = (k: TowerKind, lvl = 0, b: Breed = breed) => (k === 'trap' && !lvl && save.traps > today.traps ? 0 : Math.round(TOWERS[k].cost[lvl] * (k === 'patch' && b === 'caucasica' ? 0.5 : 1)));
  const mendCost = (t: { kind: TowerKind; lvl: number; form?: Form }, b: Breed = breed) => mendOf(t.form ? FORMS[t.form].cost : priceOf(t.kind, t.lvl - 1, b));
  /** as far as it goes for now: the last level of some waits for a harvest */
  const topOfKind = (k: TowerKind) => (LAST[k] && !sighted() ? LAST[k]!.lvl - 1 : TOWERS[k].cost.length);
  const blind = () => trait('skep'); // no looking inside a skep
  // the black bee's out on cool mornings when others stay in: a longer morning
  // ---- nectar runs: how much they've got on them, which run it is, and how many there are today
  let load1 = 0, loadP = 0, runNo = 1, runsToday = 1, doorK = 0, emptyT = 0, awayK = false;
  const room = () => carryOf(swarm.length, (breed === 'amm' ? 1 : 0) + (has('early') ? 1 : 0));
  const full = () => !!o.runs && isFull(load1, room());
  const forageT = () => FORAGE_T + (breed === 'amm' ? 5 : 0) + (has('early') ? 5 : 0);
  const TREAT_COST = 6;
  // a forager's wings last for roughly 800 km of flying; here, this far is a day's worth of wear
  const WEAR_DAY = 100;
  const CROWD = 16; // bees, queen included, before the hive raises a new queen
  // (and, for the night's story, the flowers worked, what was built, who came, who got in)
  const today = { down: 0, lost: 0, gathered: 0, honey0: 0, made: 0, spent: 0, stolen: 0, gift: 0, flowers: [] as string[], built: 0, cost: 0, loot: 0, came: {} as Record<string, number>, downPM: 0, inside: 0, /** ones out of the catalogue that have been put out */ traps: 0, /** guard posts torn down */ broke: 0 };
  // who did it, if the hive falls
  let lastFoe = 'hornets';
  const keys = { l: false, r: false, u: false, d: false };
  // Where the stings go. With a mouse, at the pointer; with a finger or the
  // keys, the way the swarm faces (out from the hive in the afternoon, the way
  // it's flying in the morning). Only something inside the cone gets stung
  const AIM_COS = Math.cos(THREE.MathUtils.degToRad(18));
  const mouseAt = { x: 0, z: -10, on: false };
  // the mouse itself, on the screen. The view moves under it, so where it is in
  // the meadow is worked out again every frame, not only when it's moved
  const ptr = { cx: 0, cy: 0, on: false, ui: false };
  let drinkK = 0, edgeT = 0, focusY = 0.3;

  // each bee's slot round the swarm's centre: across, and back behind it
  const slotOf = (i: number) => {
    const a = i * 2.39996;
    const r = 0.34 * Math.sqrt(i + 1);
    return { ox: Math.sin(a) * r * 1.4, oz: Math.abs(Math.cos(a)) * r * 0.55 + 0.25 };
  };
  const reslot = () => swarm.forEach((s, j) => Object.assign(s, slotOf(j)));
  // round the hive the swarm sits on the arc and the queen hangs back behind
  // it, by the hive. She never forages: the rest of the day she sits on the
  // hive, with the workers round her
  // and the workers go out without her. Either way the swarm is centred on
  const venomCap = () => VENOM0 + save.up.stings * VENOM_UP + venomBonus;
  // short enough in the afternoon that you see what's coming before it's stung
  const REACH = () => (phase === 'forage' ? 14 : 15);
  const AIM_OFF = 1.1;
  // the way the stings go, as a unit vector: to the pointer, or the way the swarm faces
  const aimV0 = { x: 0, z: -1 };
  const aimDir = (ux: number, uz: number) => {
    const dx = mouseAt.x - P.x, dz = mouseAt.z - P.z, d = Math.hypot(dx, dz);
    if (mouseAt.on && d > 1.2 && phase === 'defend') {
      // out from the hive only: up to 63° either side of straight out from where the
      // swarm is, easing back to straight out as the pointer goes round behind it, so
      // it never cuts through the hive. And no further round than the swarm itself goes
      const off = Math.atan2(dx, -dz) - P.a, d0 = Math.atan2(Math.sin(off), Math.cos(off)), k = Math.abs(d0);
      const a = THREE.MathUtils.clamp(P.a + (k <= AIM_OFF ? d0 : (Math.sign(d0) * AIM_OFF * (Math.PI - k)) / (Math.PI - AIM_OFF)), -SWEEP, SWEEP);
      aimV0.x = Math.sin(a); aimV0.z = -Math.cos(a);
    } else if (mouseAt.on && d > 1.2) { aimV0.x = dx / d; aimV0.z = dz / d; } else { aimV0.x = ux; aimV0.z = uz; }
    return aimV0;
  };
  let aimLock: Enemy | null = null;
  const inView = (e: Enemy) => { const p = project(e.x, FLY, e.z); return p.z < 1 && Math.abs(p.x) < 0.95; };
  const aimTarget = (): Enemy | null => {
    let tgt: Enemy | null = null, score = -Infinity;
    const reach = REACH();
    for (const e of enemies) {
      if (!e.alive || e.balled) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      const c = (dx * aimV0.x + dz * aimV0.z) / d;
      if (d > reach || c < AIM_COS) continue;
      if (phase === 'defend' && !inView(e)) continue; // never sting what you can't see
      const sc = c - d * 0.004; // nearest the line, and nearer breaks a tie
      if (sc > score) { score = sc; tgt = e; }
    }
    return tgt;
  };
  // where it's steered
  const QBACK = 1.5;
  const qBack = QBACK;
  let qEase = 1; // eases up after she lifts off the hive, so she flies to her place rather than jumping
  const slotPos = (b: { ox: number; oz: number }) => {
    const ux = Math.sin(P.a), uz = -Math.cos(P.a); // the way it faces
    const oz = b.oz - (qBack / QBACK) * 0.5;
    return { x: P.x + Math.cos(P.a) * b.ox - ux * oz, z: P.z + Math.sin(P.a) * b.ox - uz * oz };
  };

  // ---------------- HUD ----------------
  const GUIDE_ART = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 12c-3-2.4-7-3-12-2.6v18c5-.4 9 .2 12 2.6 3-2.4 7-3 12-2.6v-18c-5-.4-9 .2-12 2.6zM20 12v18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  const ICON = {
    line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16l1-10-5 3.5L12 5l-4 6.5L3 8z"/></svg>',
    jar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3.5H7zM7.5 6.5C5.5 8 5 9 5 10.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8.5c0-1.5-.5-2.5-2.5-4"/><path d="M5 13h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
    comb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5l4 2.3v4.6l-4 2.3-4-2.3V5.8zM16 3.5l4 2.3v4.6l-4 2.3-4-2.3V5.8zM12 10.5l4 2.3v4.6l-4 2.3-4-2.3v-4.6z"/></svg>',
    guide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/></svg>',
    fresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 8.5v7M8.5 12h7"/></svg>',
    split: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-6M12 15c0-4-6-3-6-9M12 15c0-4 6-3 6-9M3 9l3-3.5L9 9M15 9l3-3.5L21 9"/></svg>',
    saves: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8.5 4v5h6V4M8.5 20v-6h7v6"/></svg>',
  };
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = matchMedia('(max-width: 759px)'); // a phone: one thing at a time, along the bottom
  const hud = document.createElement('div');
  hud.className = 'hg';
  // a score someone sent: the title says so
  // a name off the list, maybe with a number after it: Cecily, or Cecily II
  const fromQ = o.from?.q && /^[A-Za-z]+( [IVXLC]{1,6})?$/.test(o.from.q) && QUEEN_NAMES.includes(o.from.q.split(' ')[0]) ? o.from.q : '';
  const fromP = o.from?.p != null && PLACES[o.from.p] ? o.from.p : -1;
  const fromK = escHTML(cleanName(o.from?.k));
  function challengeHTML() {
    const n = o.beatDays;
    if (!n) return '';
    const at = fromP >= 0 ? `${['In', 'On', 'In', 'At'][fromP]} ${PLACES[fromP].name}` : '';
    const sub = [at, o.from?.b ? `${o.from.b} bees at the biggest` : ''].filter(Boolean).join(', ');
    return `<div class="hg-challenge">
      <p class="hg-challenge-from">${fromQ ? `From Queen ${fromQ}'s colony` : 'Someone sent you this'}${fromK ? `, kept by ${fromK}` : ''}</p>
      <p class="hg-challenge-n"><b>${n.toLocaleString('en-GB')}</b><span>${n === 1 ? 'day with the hive held' : 'days with the hive held'}</span></p>
      <p class="hg-challenge-sub">${sub ? `${sub}. ` : ''}Beat it.</p>
    </div>`;
  }
  hud.innerHTML = `
    <div class="hg-hurt" data-hurt aria-hidden="true"></div>
    <div class="hg-frost" data-frost aria-hidden="true"><canvas></canvas></div>
    <p class="hg-jarsay" data-jarsay></p>
    <div class="hg-world" aria-hidden="true">
      <div class="hg-hivebar" data-hivebar>
        <div class="hg-hp"><span>Hive <b data-hivebar-num>${HIVE_HP}</b>/${HIVE_HP}</span><i class="hg-cells">${'<s><u></u><em></em></s>'.repeat(HIVE_CELLS)}</i></div>
      </div>
      <div class="hg-patchtag" data-patchtag><b data-pt-name></b><span data-pt-note></span><em data-pt-risk></em><i class="hg-pt-bar"><s data-pt-bar></s></i></div>
    </div>
    <div class="hg-bar">
      <span class="hg-stat hg-honeyp" title="Honey: feeds the bees through the winter, and the rest goes in jars. In the morning, the nectar coming home sits beside it"><i class="hg-hex"></i><span class="hg-lbl">Honey</span> <b data-honey>0</b><span class="hg-nec" data-nec-stat hidden><i class="hg-drop"></i><b>+<span data-nec>0</span></b><span class="hg-lbl">nectar</span></span></span>
      ${o.runs ? LOAD_HTML : ''}<span class="hg-stat hg-pol" data-pol hidden title="Pollen, carried home in the baskets on their back legs. It pays for defences, and 3 raises a bee">${LEG_PIC}<b><span data-pol-plus>+</span><span data-pol-n>0</span></b><span class="hg-lbl">pollen</span></span>
      <span class="hg-stat hg-hive">Hive <b data-hive>${HIVE_HP}</b></span>
      <span class="hg-stat hg-beestat" title="Bees in the swarm"><i class="hg-beeic"></i><span class="hg-lbl">Bees</span> <b data-bees>1</b></span>
      <span class="hg-stat hg-queens" data-queens hidden title="Spare queens: if the hive falls, one takes over. Or split the hive and she starts another"><svg class="hg-crown" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z"/></svg><span class="hg-lbl">Spare queens</span> <b>0</b></span>
      <button class="hg-x hg-menub" type="button" data-pause-open aria-keyshortcuts="Escape" aria-label="Pause"><i aria-hidden="true"></i><span>Pause</span></button>
    </div>
    <div class="hg-time" data-time><span aria-hidden="true"></span><p class="hg-clock" data-clock></p></div>
    <div class="hg-sun" data-sun aria-hidden="true"><svg viewBox="0 0 80 30"><path d="M5 26A35 22 0 0 1 75 26"/><path d="M1 26H79"/></svg><i></i></div>
    <p class="hg-count" data-count aria-live="polite"></p>
    <p class="hg-hint" data-hint></p>
    <div class="hg-coach" data-coach hidden aria-live="polite"><ol class="hg-coach-pips" data-coach-pips aria-hidden="true"></ol><p class="hg-coach-kick" data-coach-kick></p><h3 class="hg-coach-t" data-coach-t></h3><p class="hg-coach-s" data-coach-s></p><div class="hg-coach-do" data-coach-do></div><button type="button" class="hg-coach-skip" data-coach-skip>Skip the tips</button></div>
    <div class="hg-speed" data-speed aria-hidden="true"></div>
    <div class="hg-arrow" data-arrow aria-hidden="true"><i></i><span></span></div>
    <div class="hg-stick" data-stick aria-hidden="true"><i></i></div>
    ${coarse
      ? '<button class="hg-heat" type="button" data-heat aria-label="Heat ball"><span class="hg-heat-fill"></span><span class="hg-heat-label">Heat ball</span></button>'
      : '<div class="hg-heatbar" data-heat aria-hidden="true"><span class="hg-heat-label">Heat ball</span><span class="hg-heatbar-track"><span class="hg-heat-fill"></span></span><kbd>Space</kbd></div>'}
    <button class="hg-leaveb" type="button" data-leave hidden${coarse ? '' : ' aria-keyshortcuts="L"'}><svg class="hg-crown" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.2 3.4L10 4 6.2 9.4 2 6z" fill="currentColor"/></svg>Leave with the queen${coarse ? '' : ' <kbd>L</kbd>'}</button>
    <button class="hg-call hg-see" type="button" data-see hidden aria-pressed="false"${coarse ? '' : ' aria-keyshortcuts="V"'}><span class="hg-call-hex"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 20c5-7 10-10 15-10s10 3 15 10c-5 7-10 10-15 10S10 27 5 20z"/><path d="M20 14.5l4.8 2.7v5.6L20 25.5l-4.8-2.7v-5.6z"/></svg></span>${coarse ? '' : '<kbd>V</kbd>'}<span class="hg-call-txt">Bee sight</span></button>
    <button class="hg-guideb" type="button" data-guide-open${coarse ? '' : ' aria-keyshortcuts="G"'}><span class="hg-guideb-hex">${GUIDE_ART}</span><em data-guide-n hidden></em>${coarse ? '' : '<kbd>G</kbd>'}<span class="hg-call-txt">Guide</span></button>
    <p class="hg-toast" data-toast></p>
    <aside class="hg-card" data-card aria-live="polite" hidden></aside>
    <aside class="hg-foes" data-foes aria-live="polite" hidden></aside>
    <button type="button" class="hg-who" data-who hidden></button>
    <div class="hg-mid" data-mid hidden role="dialog" aria-label="Midday"></div>
    <div class="hg-shop" data-buildbar hidden>
      <div class="hg-shop-head">
        <div class="hg-purse">
          <p class="hg-purse-n"><i class="hg-gr"></i><b data-allow-n>0</b><span class="hg-purse-after" data-purse-after></span></p>
          <p class="hg-purse-say" data-allow></p>
          <span class="hg-purse-bar" aria-hidden="true"><s data-purse-fill></s><u data-purse-cost></u></span>
        </div>
        <div class="hg-shop-items" data-shop role="group" aria-label="For the hive"></div>
        <button type="button" class="hg-ready" data-done>
          <span class="hg-ready-fill" data-go-fill aria-hidden="true"></span>
          <svg class="hg-ready-sun" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="19" r="6.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M16 5.5v3.2M6.5 9.5l2.2 2.2M25.5 9.5l-2.2 2.2M3 19h3.2M25.8 19H29"/></g><path d="M2 27h28" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
          <span class="hg-ready-txt"><b>Afternoon</b><small data-go-t></small></span>
          ${coarse ? '' : '<kbd>Enter</kbd>'}
        </button>
      </div>
      <p class="hg-shop-tip" data-shop-tip aria-live="polite" hidden></p>
      <div class="hg-nudge" data-nudge hidden role="note"><p data-nudge-text></p><button type="button" data-nudge-ok>Got it</button></div>
    </div>
    ${o.runs ? `<button type="button" class="hg-takehome" data-take-home hidden><span></span>${coarse ? '' : ' <kbd>Enter</kbd>'}</button>` : ''}<div class="hg-dusk" data-dusk hidden><p data-dusk-say aria-live="polite"></p><button type="button" data-go-in>Go in for the night${coarse ? '' : ' <kbd>Enter</kbd>'}</button></div>
    <div class="hg-pop" data-pop hidden></div>
    <button type="button" class="hg-pan is-left" data-pan="-1" aria-label="Look left" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button type="button" class="hg-pan is-right" data-pan="1" aria-label="Look right" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <div class="hg-radial" data-radial role="group" aria-label="Build on this ring" hidden></div>
    <div class="hg-title" data-menu>
      <button type="button" class="hg-ap3-back" data-title-saves aria-label="Settings and saves">${ICON.gear}</button>
      <button type="button" class="hg-ap3-back hg-soundb" data-music></button>
      <div class="hg-title-name" data-title-name><p>A game about keeping bees</p><h1>Hold the hive<span class="dot">.</span></h1></div>
      <div class="hg-title-go" data-title-go>
        ${challengeHTML()}
        <button type="button" class="hg-primary hg-big hg-start" data-start><b data-start-t></b>${coarse ? '' : '<kbd>Enter</kbd>'}</button>
        <button type="button" class="hg-title-look" data-title-look></button>
      </div>
    </div>
    <div class="hg-panel hg-setup" data-setup hidden role="dialog" aria-labelledby="hg-setup-h">
      <p class="hg-setup-kick" data-setup-kick></p>
      <h2 id="hg-setup-h" data-setup-title></h2>
      <p class="hg-setup-sub" data-setup-sub></p>
      <div class="hg-setup-body" data-setup-body></div>
      <div class="hg-actions"><button type="button" data-setup-next>Next</button><button type="button" data-setup-back>Back</button></div>
    </div>
    <div class="hg-panel hg-worldp hg-saves" data-saves hidden role="dialog" aria-labelledby="hg-saves-h">
      <h2 id="hg-saves-h" data-saves-title>Saves<span class="dot">.</span></h2>
      <p class="hg-small">${SAVE_SLOTS} games, kept apart. They save themselves as you play.</p>
      <ul class="hg-cols" data-saves-list></ul>
      <div class="hg-menu-more" data-saves-leave><button type="button" data-music></button><button type="button" data-saves-menu>Title screen</button><button type="button" data-saves-exit>${o.exitLabel}</button></div>
      <div class="hg-actions"><button type="button" data-saves-back>Back</button></div>
    </div>
    <div class="hg-panel hg-shed" data-pause hidden role="dialog" aria-labelledby="hg-pause-h">
      ${shedHTML()}
      <div class="hg-shed-top"><h2 id="hg-pause-h">Your shed<span class="dot">.</span></h2><p data-pause-when></p><div class="hg-menu-more"><button type="button" data-pause-saves>Saves</button><button type="button" data-pause-leave>${o.exitLabel}</button></div></div>
      <div class="hg-shed-foot"><p data-shed-say hidden role="status"></p><button type="button" class="hg-ap3-go hg-resume" data-resume></button></div>
      <div class="hg-map is-big" data-map hidden><canvas role="img" aria-label="Map of the meadow"></canvas><p data-map-say></p><button type="button" data-map-shut>Back</button></div>
    </div>
    <div class="hg-arrive" data-arrive hidden role="dialog" aria-label="The beekeeper's hut">${arrivalHTML()}</div>
    <div class="hg-panel hg-colony" data-colony hidden role="dialog" aria-label="In the shed">
      <div class="hg-page is-tree" data-page="line" hidden></div>
      <div class="hg-page is-shelf" data-page="jars" hidden></div>
      <div class="hg-page is-notebook" data-page="guide" hidden></div>
      <div class="hg-page is-post" data-page="post" hidden></div>
      <div class="hg-page is-tree is-hang" data-page="pics" hidden></div>
      <div class="hg-page is-poster" data-page="poster" hidden></div>
      <div class="hg-page is-finders" data-page="shop" hidden></div>
      <button type="button" class="hg-page-back" data-colony-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button>
    </div>
    <div class="hg-ap3" data-ap3 hidden>
      <div class="hg-ap3-layer" data-ap3-layer></div>
      <div class="hg-ap3-top">
        <button type="button" class="hg-ap3-back" data-ap3-saves aria-label="Settings and saves">${ICON.gear}</button><button type="button" class="hg-ap3-back" data-ap3-back aria-label="Back to the map" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Map</span></button>
        <div><h2>The apiary<span class="dot">.</span></h2><p data-ap3-strip></p></div>
        <span class="hg-ap3-bank" data-ap3-bank title="Honey banked"></span>
      </div>
      <button type="button" class="hg-ap3-next is-l" data-ap3-next="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hg-ap3-next" data-ap3-next="1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      <div class="hg-ap3-sheet" data-ap3-sheet></div>
    </div>
    <div class="hg-nightin" data-night hidden>
      <div class="hg-ncomb-wrap" data-night-comb></div>
      <div class="hg-snow" aria-hidden="true"></div>
      <button type="button" class="hg-ap3-back hg-look-back" data-look-back aria-label="Back" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="hg-nsay" data-night-say>
        <div class="hg-nsay-in">
          <h2 data-night-title>Day 1 held<span class="dot">.</span></h2>
          <section data-step="look" hidden><div data-look-say></div></section>
          <section data-step="tally"><div data-night-tally></div></section>
          <section data-step="queen" hidden>
            <p data-queen-say></p>
            <div class="hg-qdo" data-queen-pick role="group" aria-label="What to do with her"></div>
          </section>
          <section data-step="scouts" hidden>
            <p>Each scout's dancing for a place she found. The longer the dance, the further it is.</p>
            <div class="hg-scouts" data-scouts role="group" aria-label="Which scout to follow"></div>
            <div class="hg-rollmap" data-scoutmap></div>
          </section>
          <section data-step="harvest" hidden>
            <p class="hg-hv-lead" data-hv-lead></p>
            <div class="hg-hv">
              <div class="hg-jar" data-hv-jar></div>
              <dl class="hg-hv-sums"><div class="is-jar"><dt data-hv-size>In the jar</dt><dd data-hv-n></dd></div><div><dt>Survive winter</dt><dd data-hv-eat></dd></div><div><dt>Left in the hive</dt><dd data-hv-left></dd></div></dl>
            </div>
            <p class="hg-hv-full" data-hv-full aria-hidden="true"></p>
            <p class="hg-hv-mix" data-hv-mix></p>
            <input type="range" class="hg-hv-take" min="0" step="${STEP}" data-hv-take aria-label="Honey for the jar">
            <p class="hg-hv-gets" data-hv-gets></p>
            <p class="hg-hv-say" data-hv-say aria-live="polite"></p>
          </section>
          <section data-step="winter" hidden>
            <p data-winter-say></p>
            <ul class="hg-shelf is-short" data-winter-shelf></ul>
            <p class="hg-small" data-winter-jar></p>
          </section>
          <section data-step="gift" hidden>
            <p data-gift-say></p>
            <div class="hg-qdo" data-gifts role="group" aria-label="What the jar gets you"></div>
          </section>
          <section data-step="finds" hidden>
            <p class="hg-small">It's gone in the field guide. ${coarse ? 'Tap' : 'Click'} one to read its page.</p>
            <div class="hg-finds" data-night-finds></div>
          </section>
          <section data-step="flight" hidden>
            <div class="hg-flightmap" data-flightmap></div>
            <p data-flight-text></p>
          </section>
          <section data-step="spend" hidden>
            <p class="hg-bank"><i class="hg-gr"></i><span>Pollen</span> <b data-bank>0</b></p>
            <ul class="hg-jobs" data-jobs></ul>
            <div class="hg-job-is" data-job-is aria-live="polite"></div>
          </section>
        </div>
        <div class="hg-actions hg-night-actions"><button type="button" class="hg-primary hg-night-go" data-morning><span data-morning-t>Next</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${coarse ? '' : '<kbd>Enter</kbd>'}</button><button type="button" class="hg-look-buy" data-look-buy hidden>Spend pollen</button><ol class="hg-stepdots" data-night-dots aria-hidden="true"></ol></div>
      </div>
    </div>
    <div class="hg-door" data-door aria-hidden="true"></div>
    <div class="hg-panel hg-pause hg-leave" data-leave-ask hidden role="dialog" aria-labelledby="hg-leave-h">
      <p class="hg-menu-kick" data-leave-when></p>
      <h2 id="hg-leave-h">Leave the hive?</h2>
      <p data-leave-say></p>
      <div class="hg-actions"><button type="button" data-leave-go>Leave with her</button><button type="button" data-leave-stay>Stay and fight</button></div>
    </div>
    <div class="hg-over" data-over hidden>
      <div aria-live="polite"><p class="hg-over-line" data-over-line></p><p class="hg-over-rest" data-over-rest></p></div>
      <div class="hg-over-go" data-over-go><button type="button" class="hg-primary" data-follow></button><button type="button" class="hg-over-share" data-over-share aria-label="Share her run" title="Share her run"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m-4 4 4-4 4 4M6 12v7h12v-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    </div>
    <div class="hg-sheet" data-sheet hidden role="dialog" aria-modal="true" aria-labelledby="hg-sheet-h">
      <div class="hg-sheet-box">
        <button type="button" class="hg-card-close hg-sheet-x" data-sheet-close aria-label="Close">✕</button>
        <div class="hg-sheet-left">
          <div class="hg-sheet-pic" data-sheet-pic><img data-sheet-img alt="" width="1080" height="1350"></div>
          <div class="hg-covers" role="group" aria-label="Pick a cover">${COVER_PICKS.map((c) => `<button type="button" data-cover="${c.key}" aria-pressed="false"><span class="hg-cover-pic" style="background:${c.paper}"><img data-cover-thumb src="${c.art}" alt="" loading="lazy" decoding="async"></span><span class="hg-cover-name">${c.label}</span></button>`).join('')}</div>
        </div>
        <div class="hg-sheet-side">
          <h2 id="hg-sheet-h">Pass it on<span class="dot">.</span></h2>
          <p class="hg-sheet-msg" data-sheet-msg></p>
          <p class="hg-sheet-url" data-sheet-url></p>
          <div class="hg-sheet-btns">
            <button type="button" class="hg-primary" data-sheet-share hidden>Share</button>
            <button type="button" data-sheet-copy>Copy link</button>
            <a data-sheet-save download>Save picture</a>
          </div>
          <p class="hg-small">The link opens the game with your score to beat.</p>
        </div>
      </div>
    </div>
    <div class="hg-wrap" data-wrap hidden role="dialog" aria-modal="true" aria-label="Your run">
      <div class="hg-wrap-deck" data-wrap-deck>
        <div class="hg-wrap-bars" data-wrap-bars aria-hidden="true"></div>
        <div class="hg-wrap-stage" data-wrap-stage aria-live="polite"></div>
        <button type="button" class="hg-wrap-tap hg-wrap-prev" data-wrap-prev aria-label="Back"></button>
        <button type="button" class="hg-wrap-tap hg-wrap-next" data-wrap-next aria-label="Next"></button>
        <button type="button" class="hg-card-close hg-wrap-x" data-wrap-close aria-label="Close">✕</button>
      </div>
    </div>`;
  o.root.appendChild(hud);
  const $ = <T extends HTMLElement>(s: string) => hud.querySelector<T>(s)!;
  const elTag = $('[data-patchtag]'), elTagName = $('[data-pt-name]'), elTagNote = $('[data-pt-note]'), elTagBar = $('[data-pt-bar]'), elTagRisk = $('[data-pt-risk]');
  const elNecStat = $('[data-nec-stat]'), elNec = $('[data-nec]'), elPol = $('[data-pol]'), elPolLeg = $('[data-pol-leg]'), elPolFill = $('[data-pol-fill]'), elPolN = $('[data-pol-n]'), elPolPlus = $('[data-pol-plus]');
  // what the bees drink flies home as dots: amber nectar into the nectar count, yellow pollen into
  // the basket on the bee's leg, which holds 3 and then empties: enough to raise a bee. The counts only go up as the dots land, so you can see what each flower is worth
  type Dot = { el: HTMLElement; k: 'n' | 'p'; amt: number; sx: number; sy: number; cx: number; cy: number; t: number; dur: number };
  const dots: Dot[] = [];
  let flyN = 0, flyP = 0, broodWas = 0, fedAt = { n: 0, p: 0 };
  const elHurt = $('[data-hurt]'), elWorld = $('.hg-world'), elFrost = $('[data-frost]'), elNsay = $('.hg-nsay'), frost = createFrost(elFrost), elHiveBar = $('[data-hivebar]'), elHiveNum = $('[data-hivebar-num]');
  const elHiveCells = [...elHiveBar.querySelectorAll<HTMLElement>('.hg-cells s')].map((c) => ({ c, fill: c.querySelector('em')!, lag: c.querySelector('u')! }));
  // numbers that float up from where something happened: a hit on the hive,
  // a bee lost or gained. Anchored in the world, so they ride with the camera
  type Float = { el: HTMLElement; x: number; y: number; z: number; t: number; px?: { x: number; y: number } };
  const floats: Float[] = [];
  const float = (text: string, x: number, y: number, z: number, cls: string, px?: { x: number; y: number }) => {
    if (floats.length > 24) { floats[0].el.remove(); floats.shift(); }
    const el = document.createElement('span');
    el.className = `hg-float ${cls}`;
    el.textContent = text;
    elWorld.appendChild(el);
    floats.push({ el, x, y, z, t: 0, px });
  };
  const bump = (el: HTMLElement, up: boolean) => {
    el.classList.remove('is-up', 'is-down');
    void el.offsetWidth;
    el.classList.add(up ? 'is-up' : 'is-down');
    clearTimeout(bumpT.get(el));
    bumpT.set(el, window.setTimeout(() => el.classList.remove('is-up', 'is-down'), 700));
  };
  const bumpT = new WeakMap<HTMLElement, number>();
  // Spending honey you can see: a "−N" coin leaves what you bought and flies
  // into the honey count, which then ticks down. lastTap is the button the
  // purchase came from (caught before its own click handler runs)
  let lastTap: DOMRect | null = null;
  const rollNum = (el: Element, from: number, to: number) => {
    if (o.reduceMotion || from === to) { el.textContent = String(to); return; }
    const t0 = performance.now(), dur = 550;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      if (!el.isConnected) return;
      el.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = String(from);
    requestAnimationFrame(step);
  };
  const grains = (n: number) => Math.floor(n + 1e-6);
  const spendFx = (cost: number, bankFrom?: number) => {
    if (cost <= 0) return;
    try { navigator.vibrate?.(15); } catch { /* not on this phone */ }
    const root = o.root.getBoundingClientRect();
    // fly to the banked count on the panel you're in, if one's showing, else the pollen at the top
    const banks = Array.from(hud.querySelectorAll<HTMLElement>('[data-bank]')).filter((b) => b.offsetParent !== null);
    const goal = banks[0] ?? elPolN;
    const pill = goal === elPolN ? elPol : goal.closest<HTMLElement>('.hg-bank') ?? goal;
    const from = lastTap, to = goal.getBoundingClientRect();
    // bought with the keyboard: there's nowhere for it to fly from, and it would only sit on the count
    if (!from) {
      bump(pill, false);
      if (bankFrom !== undefined && goal !== elPolN) rollNum(goal, bankFrom, bankFrom - cost);
      return;
    }
    const coin = document.createElement('span');
    coin.className = 'hg-spend';
    coin.innerHTML = `<i class="hg-gr"></i>−${cost}`;
    hud.appendChild(coin);
    const x0 = from.left + from.width / 2 - root.left, y0 = from.top + from.height / 2 - root.top;
    const x1 = to.left + to.width / 2 - root.left, y1 = to.top + to.height / 2 - root.top;
    const land = () => {
      coin.remove();
      bump(pill, false);
      if (bankFrom !== undefined && goal !== elPolN) rollNum(goal, bankFrom, bankFrom - cost);
    };
    if (o.reduceMotion) {
      coin.style.transform = `translate(${x0}px, ${y0}px) translate(-50%, -50%)`;
      coin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 }).onfinish = land;
      return;
    }
    // up off the button first, then a curve into the count
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 60;
    coin.animate([
      { transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(0.6)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0 - 28}px) translate(-50%, -50%) scale(1.15)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${mx}px, ${my}px) translate(-50%, -50%) scale(1)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(0.55)`, opacity: 0.9 },
    ], { duration: 820, easing: 'cubic-bezier(.45,0,.3,1)' }).onfinish = land;
  };
  const num = (n: number) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
  let lastHp = HIVE_HP, lagHp = HIVE_HP, lastBees = 1, hurtT = 0;
  const elHoney = $('[data-honey]'), elBees = $('[data-bees]'), elHive = $('[data-hive]'), elClock = $('[data-clock]');
  const elSun = $('[data-sun]').querySelector('i')!;
  const elTime = $('[data-time]'), elTimeFill = elTime.firstElementChild as HTMLElement, elCount = $('[data-count]');
  let countShown = -1;
  const elHeat = $<HTMLElement>('[data-heat]'), elHeatFill = $('.hg-heat-fill'), elToast = $('[data-toast]');
  const elMenu = $('[data-menu]'), elOver = $('[data-over]'), elNight = $('[data-night]'), elBuild = $('[data-buildbar]'), elPop = $('[data-pop]'), elRadial = $('[data-radial]');
  // the ring the build menu is open on, and (on a touch screen) the option tapped once to see it
  let radialSlot = -1, radialPick: TowerKind | null = null;
  // the reach of the defence being looked at, drawn on the ground round its ring
  let reachOf: { slot: number; r: number } | null = null;
  function closeRadial() { elRadial.hidden = true; radialSlot = -1; radialPick = null; reachOf = null; }
  // the apiary in 3D: its own little scene, shown in place of the meadow
  const elAp3 = $('[data-ap3]'), elAp3Sheet = $('[data-ap3-sheet]');
  let apPick: (id: string) => void = () => {};
  const ap3 = createApiary3D({
    yard: {
      turf: (short, tones) => {
        // as many short places as the meadow has rings, so it's the same shader
        const g = createGrass({ wind, gust, cloud, clouds: CLOUDS, rings: SLOTS.map((_, i) => short[i] ?? { x: 0, z: 400 }), pond: POND, light, mown: 0.55 }), mat = new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 1 });
        g.pond(false);
        g.dress(tones);
        windy(mat, 0);
        g.ground(mat);
        surfaced(mat, 'soil', { scale: 0.35, bump: 0.5, ao: 0.5, shade: 0.75 });
        return { grass: g.group, ground: mat, follow: g.update, done: () => { g.dispose(); mat.dispose(); } };
      },
      grown: (name, n) => {
        const geo = ({ hedge: hedgeGeo, oak: oakGeo, lime: limeGeo, apple: appleGeo } as Record<string, THREE.BufferGeometry>)[name], sp = SPECIES.find((s) => s.key === name);
        if (name === 'scrub') return new THREE.InstancedMesh(scrubGeo, leafMat, n);
        return geo ? grown(name as Card, geo, n) : sp && new THREE.InstancedMesh(sp.geo, patchMat, n);
      },
      wood: mat('#8a7458'),
    },
    models: hiveModels, tree: oakGeo, lime: limeGeo, pale: appleGeo, light, leafMat, env: o.env,
    layer: $('[data-ap3-layer]'), reduceMotion: o.reduceMotion,
    onPick: (id) => apPick(id),
    onSwipe: (dir) => goNext(dir),
    onSocket: (i) => apSocket(i),
  });
  let apSocket: (i: number) => void = () => {};
  // the country fits between the top bar and the sheet
  const apFit = () => {
    const top = elAp3.getBoundingClientRect().top;
    // on the title, between the name and the button
    if (views.at.sheet === 'menu') ap3.resize(viewW, viewH, $('[data-title-name]').getBoundingClientRect().bottom - top, top + viewH - $('[data-title-go]').getBoundingClientRect().top);
    else ap3.resize(viewW, viewH, $('.hg-ap3-top').getBoundingClientRect().bottom - top + 8, elAp3Sheet.offsetHeight + 12);
  };
  const elSetup = $('[data-setup]'), elSaves = $('[data-saves]'), elPause = $('[data-pause]');
  // where the player is, and the only way to move them (see hive/views.ts)
  const SHEETS: Record<SheetName, HTMLElement> = { menu: elMenu, setup: elSetup, saves: elSaves, pause: elPause, book: $('[data-colony]'), night: elNight, look: elNight, over: elOver, leave: $('[data-leave-ask]'), arrive: $('[data-arrive]') };
  const elDoor = $('[data-door]');
  const views = createViews((now, was) => arrive(now, was));
  const apOn = () => views.behind === 'apiary';
  // the shed's window looks out on the meadow, wherever you came in from
  const inShed = () => views.at.sheet === 'pause' || views.at.sheet === 'arrive' || (views.at.sheet === 'book' && views.from?.sheet === 'pause');
  const apSeen = () => apOn() && !inShed(); // it's the country from up high that's drawn
  let apWas = false;
  // down to the hive's door at sundown, and up out of it in the morning. The
  // dark is the seam: it closes over the meadow before the comb shows
  let dive = 0, diveTo = 0;
  const diveAt = new THREE.Vector3(), diveQ = new THREE.Quaternion(), diveM = new THREE.Matrix4();
  const HIVE_MID = new THREE.Vector3(0, 0.55, 0), HIVE_NEAR = new THREE.Vector3(0, 0.95, 1.5);
  // Every move between two scenes goes through here: the way out plays on what
  // you're leaving, the dark closes over its end, and the next scene opens out
  // of it. Nothing answers on the way. It's a timer, not the frame loop, so a
  // stalled page still gets there. still: only if you haven't left meanwhile
  let going = false;
  const seam = (el: HTMLElement, cls: string, ms: number, still: () => boolean, then: () => void, dark = true) => {
    if (going) return;
    if (o.reduceMotion) { then(); return; }
    going = true;
    el.classList.add(cls);
    el.inert = true;
    elDoor.classList.remove('is-opening');
    if (dark) { elDoor.style.setProperty('--wait', `${Math.max(0, ms - 400)}ms`); elDoor.classList.add('is-closing'); }
    setTimeout(() => {
      going = false;
      el.classList.remove(cls);
      el.inert = false;
      elDoor.classList.remove('is-closing');
      if (!active || !still()) return;
      then();
      if (dark) elDoor.classList.add('is-opening');
    }, ms);
  };
  const arrive = (now: Spot, was: Spot) => {
    for (const el of new Set(Object.values(SHEETS))) el.hidden = !now.sheet || el !== SHEETS[now.sheet];
    elAp3.hidden = now.height !== 'apiary';
    if (was.sheet === 'arrive' && now.sheet !== 'arrive') { arrival.stop(); newcomer = null; }
    if (now.sheet === 'pause') shedDraw();
    if (apWas && !apOn()) ap3.clear();
    apWas = apOn();
    if (phase === 'night') diveTo = 1;
    else {
      diveTo = 0;
      if (now.sheet || o.reduceMotion) dive = 0;
      else if (was.height === 'apiary' && now.height === 'meadow') dive = 1; // down from the apiary: come up out of this hive
    }
    if ((was.sheet === 'night' || was.sheet === 'look') && now.sheet !== was.sheet) { nightComb.clear(); look = null; }
    elAp3.classList.remove('is-rising');
    hud.classList.toggle('is-ap3', now.height === 'apiary');
    hud.classList.toggle('has-sheet', !!now.sheet);
    elAp3.inert = !!now.sheet;
    if (now.height === 'apiary') { if (was.height !== 'apiary') apArrive(was.hive); else { apFit(); if (!inShed()) apMove(); } }
    if (now.sheet || now.height !== 'meadow') { elCard.classList.remove('is-on'); cardT = 0; }
    elBuild.hidden = true;
    elPop.hidden = true;
    closeRadial();
    hideFoes();
  };
  // A list that runs past the bottom of the screen says so: a "More" pill just
  // above the buttons (a tap scrolls on), and the list itself fades out at the
  // bottom edge. Both go once you've reached the end
  const moreCue = (scroller: HTMLElement, anchor: HTMLElement, fade: boolean) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'hg-more';
    pill.tabIndex = -1;
    pill.setAttribute('aria-hidden', 'true');
    pill.textContent = 'More';
    anchor.appendChild(pill);
    const check = () => {
      const more = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 12;
      pill.classList.toggle('is-on', more);
      if (fade) scroller.classList.toggle('is-more', more);
    };
    pill.addEventListener('click', (e) => { e.stopPropagation(); scroller.scrollBy({ top: scroller.clientHeight * 0.7, behavior: o.reduceMotion ? 'auto' : 'smooth' }); });
    scroller.addEventListener('scroll', check, { passive: true });
    new ResizeObserver(check).observe(scroller);
    new MutationObserver(() => requestAnimationFrame(check)).observe(scroller, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    requestAnimationFrame(check);
  };
  moreCue(elNight.querySelector<HTMLElement>('.hg-nsay-in')!, elNight.querySelector<HTMLElement>('.hg-night-actions')!, true);
  moreCue(elSetup.querySelector<HTMLElement>('[data-setup-body]')!, elSetup.querySelector<HTMLElement>(':scope > .hg-actions')!, true);
  let closeMid = () => {}; // the sheet along the bottom at midday, on a phone
  const elShop = $('[data-shop]'), elShopTip = $('[data-shop-tip]'), elNudge = $('[data-nudge]');
  const elGo = $('[data-done]'), elGoFill = $('[data-go-fill]'), elGoT = $('[data-go-t]');
  let peek: 'reducer' | TowerKind | null = null; // the shop item under the mouse or the keyboard
  let allow0 = 1; // what there was to spend when midday began: the honey meter's full width
  const elSee = $<HTMLButtonElement>('[data-see]');
  const elHint = $('[data-hint]'), elMap = $('[data-map]'), elArrow = $('[data-arrow]'), elStick = $('[data-stick]');
  const elMapSay = $('[data-map-say]'), mapCv = elMap.querySelector('canvas')!, slateCv = $<HTMLCanvasElement>('[data-shed-small]');
  const elArrowName = elArrow.querySelector('span')!;
  const elCoach = $('[data-coach]'), elCoachPips = $('[data-coach-pips]'), elCoachKick = $('[data-coach-kick]'), elCoachT = $('[data-coach-t]'), elCoachS = $('[data-coach-s]'), elCoachDo = $('[data-coach-do]'), elSpeed = $('[data-speed]');
  let toastT = 0;
  // Everything the game tells you goes in one slot under the clock, one at a time,
  // and fades on its own. Only the day's big moments get the big caption mid-screen
  const msgQ: { m: string; d: number }[] = [];
  let msgText = '', msgT = 0, msgOn = 0;
  const toast = (msg: string, long = false, big = false) => {
    if (big) { elToast.textContent = msg; elToast.classList.toggle('is-long', msg.length > 34); elToast.classList.add('is-on'); toastT = long ? 3.2 : 1.8; return; }
    const d = long ? 3.6 : 2.4;
    if (msgT > 0 && msgText === msg) { msgT = Math.max(msgT, d); return; }
    if (msgQ.some((q) => q.m === msg)) return;
    msgQ.push({ m: msg, d });
    if (msgQ.length > 3) msgQ.shift(); // old news goes first
  };
  // tips you only need until you've done the thing once, kept with the save
  const learned = (k: string) => save.tips.includes(k);
  const learn = (k: string) => { if (!learned(k)) { save.tips.push(k); store(save); } };
  const elQueens = $('[data-queens]'), elCard = $('[data-card]'), elColony = $('[data-colony]');
  const elMorningBtn = $<HTMLButtonElement>('[data-morning]');
  // ---- the field guide ----
  const KIND = { flower: 'Flower', foe: 'Enemy', bee: 'Bees', dusk: 'Evening visitor' } as const;
  // Flowers have 3 levels: found, then a second and a third fact as the
  // swarm works more of them, over every run. By the third the foragers know
  // it well and drink it faster (real bees stick to one flower and get quicker).
  const TIER = [12, 40]; // nectar and pollen worked, for levels 2 and 3
  const tierOf = (key: string) => {
    if (!save.guide.includes(key)) return 0;
    const g = GUIDE.find((e) => e.key === key);
    if (!g?.more) return 1;
    const w = save.worked[key] || 0;
    return 1 + (w >= TIER[0] ? 1 : 0) + (w >= TIER[1] ? 1 : 0);
  };
  const where = (g: Entry) => {
    const at = PLACES.filter((pl, i) => save.places.includes(i) && (g.kind === 'flower' ? pl.flowers.includes(g.key) : g.kind === 'foe' ? g.key in pl.foes : false)).map((pl) => pl.short);
    return at.length ? `Found in: ${at.join(', ')}` : g.kind === 'bee' ? 'Keep playing' : g.kind === 'dusk' ? 'Stay out of an evening' : "Somewhere you haven't been";
  };

  // On a phone there's one place for words in the air, under the clock: news, or else the
  // flowers you're at. Nothing pops up over the meadow, so the bees are never covered
  const oneSlot = matchMedia('(max-width: 760px), (pointer: coarse)');
  const cardQ: string[] = [];
  let cardT = 0, cardGap = 0;
  // Some cards pay for reading, once per save, and the gift follows from the
  // fact: read about wasps and you fit the narrow entrance it talks about
  const gift = (key: string): Prize | null => {
    if (save.read.includes(key)) return null;
    switch (key) {
      case 'wasp': return reducer ? { label: '+20 honey', apply: () => { honey += 20; } } : { label: 'a free entrance reducer', apply: () => { reducer = true; reducerMesh.visible = true; drawShop(); } };
      case 'hornet': return { label: 'more venom', apply: () => { venomBonus += VENOM_UP; venom += VENOM_UP; } };
      case 'venom': return { label: 'quicker venom', apply: () => { venomFill *= 1.3; } };
      case 'dance': return { label: '+3 bees', apply: () => setSwarm(swarm.length + 3) };
      case 'swarm': return { label: '+5 bees', apply: () => setSwarm(swarm.length + 5) };
      case 'heat': return { label: 'heat +50%', apply: () => { heat = Math.min(1, heat + 0.5); } };
      case 'varroa': return { label: 'mites halved', apply: () => { mites *= 0.5; } };
      case 'queen': return { label: 'hive +2', apply: () => { hiveHp = Math.min(HIVE_HP, hiveHp + 2); } };
      case 'clover': case 'borage': case 'ivy': return { label: '+20 honey', apply: () => { honey += 20; } };
      default: return null;
    }
  };
  // finds not looked at yet, for the number on the Guide button
  const unread = () => save.guide.filter((k) => !save.opened.includes(k));
  const elGuideB = $<HTMLButtonElement>('[data-guide-open]'), elGuideN = $('[data-guide-n]');
  const elPauseB = $('[data-pause-open]'), elPauseN = $('[data-pause-n]');
  let bookT = 0; // how long the Guide button's up for. The guide's in the pause menu, and this comes out to catch what's new
  const bookOut = (secs: number) => { bookT = Math.max(bookT, secs); elGuideB.classList.add('is-here'); };
  const drawUnread = () => {
    const n = unread().length;
    elPauseB.classList.toggle('has-new', n > 0);
    elPauseN.hidden = !n; elPauseN.textContent = String(n);
    elGuideN.hidden = !n;
    elGuideN.textContent = String(n);
    elGuideB.classList.toggle('is-ask', n > 0);
    elGuideB.setAttribute('aria-label', n ? `Field guide: ${n} new` : 'Field guide');
  };
  // Something for the guide: its picture lifts off the flowers the bees are on
  // and goes into the Guide button, which jumps and counts it as it lands. A new
  // level does the same, with the level on it. One at a time, and never in a fight
  const goes: string[] = [];
  let going1 = false;
  const landed = (t: number) => {
    drawUnread();
    elGuideB.querySelector('.hg-guideb-lvl')?.remove();
    if (t > 1) elGuideB.insertAdjacentHTML('beforeend', `<span class="hg-guideb-lvl" aria-hidden="true">Level ${t}</span>`);
    elGuideB.classList.remove('is-got');
    void elGuideB.offsetWidth;
    elGuideB.classList.add('is-got');
  };
  const nextGo = () => {
    const key = goes.shift(), g = key && GUIDE.find((e) => e.key === key);
    if (!g) { going1 = false; return; }
    going1 = true;
    if (phase === 'forage' && !paused && !firstFlight.on) bookOut(7);
    if (firstFlight.on) { goes.unshift(g.key); setTimeout(nextGo, 500); return; } // not over the bees' first way out
    const t = tierOf(g.key), to = elGuideB.querySelector('.hg-guideb-hex')!.getBoundingClientRect(), r = o.root.getBoundingClientRect();
    const done = (ms: number) => setTimeout(nextGo, ms);
    if (!to.width || !elGuideB.checkVisibility?.({ visibilityProperty: true }) || phase !== 'forage' || paused || document.hidden) { drawUnread(); done(0); return; }
    const p = project(P.x, FLY, P.z), x0 = ((p.x + 1) / 2) * r.width, y0 = Math.max(90, ((1 - p.y) / 2) * r.height - 70), x1 = to.left - r.left + to.width / 2, y1 = to.top - r.top + to.height / 2;
    const el = document.createElement('div');
    el.className = `hg-togo${t > 1 ? ' is-up' : ''}`;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span>${photo(g)}</span><b>${t > 1 ? `Level ${t}` : 'New'}</b>`;
    elWorld.appendChild(el);
    const at = (x: number, y: number, s: number) => `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) scale(${s})`;
    // up, a moment to see what it is, then over and in
    el.animate([
      { transform: at(x0, y0 + 40, 0.2), opacity: 0, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' },
      { transform: at(x0, y0, 1), opacity: 1, offset: 0.2 },
      { transform: at(x0, y0 - 6, 1), opacity: 1, offset: 0.6, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' },
      { transform: at((x0 + x1) / 2, Math.min(y0, y1) - 30, 0.8), opacity: 1, offset: 0.8, easing: 'cubic-bezier(0.3, 0.4, 0.8, 0.9)' },
      { transform: at(x1, y1, 0.35), opacity: 1 },
    ], { duration: 1700, fill: 'both' });
    setTimeout(() => { el.remove(); landed(t); done(700); }, 1700);
  };
  const intoGuide = (key: string) => {
    if (o.reduceMotion || phase !== 'forage') { drawUnread(); if (phase === 'forage') bookOut(5); return; }
    if (goes.includes(key)) return;
    goes.push(key);
    if (!going1) nextGo();
  };
  // a small note by the Guide button that something's gone in it
  const showCard = (key: string) => {
    const g = GUIDE.find((e) => e.key === key);
    if (!g) return;
    const t = tierOf(key), gf = gift(key);
    elCard.innerHTML = `${photo(g)}<div><p class="hg-card-kick">${t > 1 ? `Level ${t} in the guide` : 'New in the guide'}</p><h3>${g.name}</h3>${gf ? `<p class="hg-card-gift">Read it for ${gf.label}</p>` : ''}</div><button type="button" class="hg-card-more">${coarse ? 'Read' : 'Read <kbd>G</kbd>'}</button><button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
    elCard.querySelector('.hg-card-more')!.addEventListener('click', (e) => { e.stopPropagation(); openGuide(key); });
    elCard.querySelector('.hg-dismiss')!.addEventListener('click', (e) => { e.stopPropagation(); cardT = 0.01; }); // it's in the guide either way
    elCard.hidden = false;
    requestAnimationFrame(() => elCard.classList.add('is-on'));
    cardT = coarse ? 4.5 : 6;
  };
  // A morning's finds each get a small card, one at a time with a breath
  // between them. Up to 3 wait their turn. Anything past that, or found in a
  // fight, goes quietly in the guide: the button counts it and the night lists it
  const todayNew: string[] = [];
  const nameList = (keys: string[]) => {
    const ns = keys.map((k) => GUIDE.find((e) => e.key === k)!.name);
    return ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0];
  };
  // tonight's finds, as small cards you can open in the guide
  const renderNew = () => {
    const el = hud.querySelector<HTMLElement>('[data-night-finds]');
    if (!el) return;
    el.innerHTML = todayNew.map((k) => { const g = GUIDE.find((e) => e.key === k)!, t = tierOf(k); return `<button type="button" class="hg-find" data-find="${k}">${painting(k)}<b>${g.name}</b><small>${g.more && t > 1 ? `Level ${t} of 3` : ({ flower: 'New flower', foe: 'New enemy', bee: 'New in the hive', dusk: 'Out tonight' } as const)[g.kind]}</small></button>`; }).join('');
    const n = todayNew.length;
    el.style.setProperty('--n', String(n === 4 ? 2 : Math.min(3, n))); // how many across
    el.querySelectorAll<HTMLElement>('[data-find]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openBook('guide', b.dataset.find!); }));
    if (phase === 'night') drawDots();
  };
  const found = (key: string) => {
    if (!GUIDE.some((e) => e.key === key) || save.guide.includes(key)) return;
    save.guide.push(key);
    store(save);
    todayNew.push(key);
    note(key);
  };
  // a flower worked up a level
  const levelUp = (key: string) => {
    save.opened = save.opened.filter((k) => k !== key); // there's more to read
    store(save);
    if (!todayNew.includes(key)) todayNew.push(key);
    note(key);
  };
  const note = (key: string) => {
    if (phase === 'forage' && oneSlot.matches) { const t = tierOf(key), name = GUIDE.find((e) => e.key === key)?.name; if (name) toast(`${name}: ${t > 1 ? `level ${t}` : 'new'} in the guide`); }
    else if (phase === 'forage' && !cardQ.includes(key) && cardQ.length < 3) cardQ.push(key);
    intoGuide(key);
    renderNew();
  };
  const guideCount = () => `${GUIDE.filter((g) => save.guide.includes(g.key)).length} of ${GUIDE.length}`;
  // ---- the field guide: a notebook on the shed's bench, drawn by hive/notebook.ts ----
  const NOTES: Entry['kind'][] = ['flower', 'foe', 'bee', 'dusk'];
  const noteDeps: NoteDeps = {
    still: o.reduceMotion,
    count: guideCount,
    entries: () => NOTES.flatMap((k) => GUIDE.filter((g) => g.kind === k)).map((g) => {
      const got = save.guide.includes(g.key);
      return { key: g.key, name: g.name, kind: g.kind, found: got, fresh: got && !save.opened.includes(g.key), level: g.more ? tierOf(g.key) : 0, hint: where(g).replace('Found in: ', '') };
    }),
    read: (key) => {
      const g = GUIDE.find((e) => e.key === key)!, t = tierOf(key), f = FLORA[key];
      const facts = [g.fact, ...(g.more?.[0] && t >= 2 ? [g.more[0]] : []), ...(g.more && t >= 3 ? [g.more[1]] : []), ...(key === 'queen' ? QUEEN_FACTS : [])];
      // the gifts are for the day you're in the middle of, bar the mites, which are treated at night
      const due = gift(key), gf = paused || (phase === 'night' && key === 'varroa') ? due : null;
      if (gf) { gf.apply(); save.read.push(key); }
      if (cardQ.includes(key)) cardQ.splice(cardQ.indexOf(key), 1); // no need to mention it now
      // one with a gift still to come stays new until it's been given
      if (!save.opened.includes(key) && (gf || !due)) save.opened.push(key);
      store(save);
      drawUnread();
      const page: NotePage = {
        key, name: g.name, kick: todayNew.includes(key) ? 'New today' : KIND[g.kind], latin: f?.latin ?? '', col: g.col, pollen: f ? POLLEN[key] : '', honey: f ? honeyCol(key) : '', facts, tip: f?.tip ?? g.does ?? '',
        gift: gf ? `For reading it: ${gf.label}.` : due ? `Read it out in the meadow for ${due.label}.` : '', bars: [], next: '', where: '', when: '', months: '',
      };
      if (!f) return page;
      const w = save.worked[key] || 0, from = t > 1 ? TIER[t - 2] : 0, to = TIER[t - 1];
      const here = PLACES.filter((pl) => pl.flowers.includes(key)), been = here.filter((pl) => save.places.includes(PLACES.indexOf(pl))).map((pl) => pl.short), not = here.length - been.length;
      return {
        ...page,
        level: { at: t, k: to ? Math.min(1, Math.max(0, (w - from) / (to - from))) : 1, say: to ? `${Math.max(1, Math.ceil(to - w))} more to level ${t + 1}` : 'They know it by heart' },
        bars: barsOf(SPECIES[spIndex(key)]),
        next: t >= 3 ? 'Known well: your bees drink it 25% faster.' : `${t < 2 ? "Level 2: where in the world it's from. " : ''}Level 3: your bees drink it 25% faster.`,
        where: [...been, ...(not ? [been.length ? `${not} more to find` : "Somewhere you haven't been"] : [])].join(', '),
        when: f.when, months: f.months,
        ...(t >= 2 ? { map: { svg: worldSVG(key, `Map of the world. ${f.from}`), from: f.from, native: key !== 'rape', taken: key !== 'willowherb' } } : {}),
      };
    },
    credits: () => `<p>The music: you make it as you fly. The night and the apiary are Flight of the Bumblebee by Nikolai Rimsky-Korsakov, arranged for the game. The viola, violins and clarinet: <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noopener">VSCO 2 Community Edition</a> by Versilian Studios and Ivy Audio. The cello: <a href="https://github.com/sfzinstruments/karoryfer-bigcat.cello" target="_blank" rel="noopener">Karoryfer and bigcat</a>, played by Kamila Borowiak. Both <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>. The piano: <a href="https://github.com/sfzinstruments/SalamanderGrandPiano" target="_blank" rel="noopener">Salamander Grand Piano</a> by Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, trimmed and compressed.</p><p>Where flowers grow: World Checklist of Vascular Plants, Royal Botanic Gardens, Kew, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, through <a href="https://doi.org/10.15468/6h8ucr" target="_blank" rel="noopener">GBIF</a>.</p><p>The handwriting: <a href="https://github.com/googlefonts/caveat" target="_blank" rel="noopener">Caveat</a> by Impallari Type, SIL Open Font Licence.</p>`,
  };
  // ---- a new queen: a full hive starts a queen cell, and the night after she's
  // out of it and it's up to you. Nothing's settled until you go on from the step
  type QueenDo = 'keep' | 'split' | 'swarm';
  let queenDo: QueenDo | '' = '', queenOut = false, splitNext = false, scouts: number[] = [];
  const crowdAt = () => (blind() ? CROWD - 3 : CROWD); // a skep's small, so it fills up sooner
  const drawQueenDo = () => {
    const full = queens >= 3, room = splitPlaces(place).length > 0;
    const all: [QueenDo, string, string, boolean][] = [
      ['keep', full ? 'Let her go' : 'Keep her in a nuc', full ? "You've no nuc for a 4th queen. She flies off with 3 bees." : 'She waits in a nuc, a small box by the hive, with 3 bees. If it falls, she takes over.', true],
      ['split', 'Split the hive', room ? 'She starts a hive somewhere new with half the bees. You stay here.' : `Everywhere she could go has a hive already.${full ? '' : ' A nuc will do for now.'}`, room],
      ['swarm', 'Go with the swarm', `You leave with the old queen and half the bees. Your defences stay behind${blind() ? '' : ', and so do most of the mites'}.`, true],
    ];
    $('[data-queen-pick]').innerHTML = all.map(([k, name, what, can]) => `<button type="button" data-queen-do="${k}" aria-pressed="${queenDo === k}"${can ? '' : ' disabled'}><b>${name}</b><small>${what}</small></button>`).join('');
  };
  $('[data-queen-pick]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-queen-do]');
    if (!b || b.disabled) return;
    e.stopPropagation();
    queenDo = b.dataset.queenDo as QueenDo;
    drawQueenDo();
    drawDots();
    hud.querySelector<HTMLElement>(`[data-queen-do="${queenDo}"]`)?.focus({ preventScroll: true });
  });
  // on from the choice: now it happens
  const settleQueen = () => {
    cell = 0;
    if (queenDo === 'swarm') {
      moveNext = true;
      moveTo = scouts[0];
      return;
    }
    splitNext = queenDo === 'split'; // a 4th is all right if she's off in the morning
    if (queens < 3 || splitNext) { queens++; found('nuc'); }
    base = Math.max(4, base - 3);
    setSwarm(swarm.length - 3);
    nightComb.redraw({ ws: inside().ws, raised: 0, gone: [], cell: 0 }); // three of them go with her
  };
  // the scouts: one for each place next door, and now and then one from far off
  const drawScouts = () => {
    const known = (i: number) => save.places.includes(i), far = (i: number) => i === FAR[place];
    $('[data-scoutmap]').innerHTML = mapSVG({ choose: scouts, sel: moveTo });
    $('[data-scouts]').innerHTML = scouts.map((i) => `<button type="button" data-scout="${i}" aria-pressed="${i === moveTo}"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="${far(i) ? 'M2 8q2-7 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0' : 'M12 8q2-7 4 0t4 0 4 0 4 0'}"/></svg><b>${known(i) ? PLACES[i].short : `To the ${dirTo(place, i)}`}</b><small>${far(i) ? 'A long way off' : 'Close by'}${known(i) ? '' : ', and new'}</small></button>`).join('');
  };
  const pickScout = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement | SVGElement>('[data-scout], [data-place], [data-cell-of]');
    if (!b) return;
    e.stopPropagation();
    moveTo = Number(b.dataset.scout ?? b.dataset.place ?? b.dataset.cellOf);
    drawScouts();
    hud.querySelector<HTMLElement>(`[data-scout="${moveTo}"]`)?.focus({ preventScroll: true });
  };
  $('[data-scouts]').addEventListener('click', pickScout);
  $('[data-scoutmap]').addEventListener('click', pickScout);
  // the upgrades on show (the heat ball's is for hornets: no use before you've met one), and how many you can buy now
  const upsShown = () => UPGRADES.filter((u) => u.key !== 'floor' && (u.key !== 'heat' || metHornets()));
  // hives you haven't got yet, bought once for every colony after (finders.ts). There's always the one you started with
  const hiveLocked = (k: HiveKind) => !save.hives.includes(k) && (save.hives.length > 0 || k !== 'national');
  const hivePrice = (k: HiveKind) => goodOf(k)!.price;
  /** the day's settled, so the ones put out today are gone from the shed */
  const usedTraps = () => { save.traps = Math.max(0, save.traps - today.traps); today.traps = 0; };
  const unlockHive = (k: HiveKind) => {
    if (!hiveLocked(k) || save.bob < hivePrice(k)) return false;
    save.bob -= hivePrice(k);
    save.hives.push(k);
    if (save.sent) save.sent.keys = save.sent.keys.filter((x) => x !== k);
    store(save);
    toast(`${HIVES[k].name} hive: yours for every new colony`, true);
    return true;
  };
  // ---------------- the colony ----------------
  let bookTab = 'guide';
  // ---- the apiary: every colony at a glance, as cells of comb ----
  // ---- the forecast: how a colony's afternoon goes if the keeper isn't there ----
  // The afternoon itself is worked out the way the game works it out (how many
  // waves, how big, how tough on this day, this place's mix, the giant, what
  // each kind does to the hive). What stops them is an estimate: guard posts
  // and the swarm sting a share of the time they could, traps fill up, and
  // bees on the hive trade themselves for what they hit. FC holds the shares,
  // to be tuned by playing
  const FC = { guard: 0.35, swarm: 0.08, contact: 0.5, trapShare: 0.3, patch: 0.15, };
  type FKind = Foe | 'scout' | 'giant';
  const FC_HP: Record<FKind, number> = { wasp: 1.5, hornet: 3, euro: 7, scout: 1, giant: 90 };
  const FC_HARM: Record<FKind, number> = { wasp: 0.6, hornet: 1, euro: 1.5, scout: 1, giant: 4 };
  type Forecast = { harm: number; stolen: number; foes: number; giant: boolean; waves: number };
  // foeMix() for any day and place
  const mixOn = (d: number, pl: number): Partial<Record<Foe, number>> => {
    if (d < HORNET_DAY) return { wasp: 1 };
    const m: Partial<Record<Foe, number>> = { ...PLACES[pl].foes };
    if (d < EURO_DAY) delete m.euro;
    else m.euro = Math.max(m.euro ?? 0, 0.25);
    m.wasp = Math.max(m.wasp ?? 0, 0.3);
    const sum = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
    for (const k of Object.keys(m) as Foe[]) m[k] = m[k]! / sum;
    return m;
  };
  const forecastOf = (r: Run): Forecast => {
    const d = r.day, rd = raidOf(d), many = Math.round(rd), dd = Math.max(1, rd - (r.moves ?? 0) * 2), late = Math.max(0, dd - 4), out = d >= HORNET_DAY;
    const waves = 2 + many, T = waves * Math.max(3, 8 - rd * 0.45) + 8;
    const tg = 1 + (dd - 1) * 0.25 + late ** 2 * 0.08 + T / 2 / 240; // as tough() is halfway through
    const hp = (k: FKind) => (k === 'wasp' || k === 'scout' ? Math.max(1, Math.round(FC_HP[k] * tg)) : Math.round(FC_HP[k] * tg));
    const mix = mixOn(d, r.place ?? 0);
    const n: Record<FKind, number> = { wasp: 0, hornet: 0, euro: 0, scout: 0, giant: 0 };
    const small: FKind = out ? 'scout' : 'wasp';
    for (let w = 0; w < waves; w++) {
      const k = Math.min(30, 1 + many + Math.floor(late * 1.5) + w * 2);
      // after the first, about one wave in four is scouts, three more of them
      const sc = w === 0 ? 0 : 0.26;
      for (const f of Object.keys(mix) as Foe[]) n[f] += k * (1 - sc) * mix[f]!;
      n[small] += sc * (k + 3);
      if (many >= 5) n[small] += many - 3; // the ones that slip in round the edges
    }
    const giant = giantOn(d);
    if (giant) n.giant = 1;
    const kinds = Object.keys(n) as FKind[];
    const foes = kinds.reduce((a, k) => a + n[k], 0);
    // what stops them
    const bees = r.bees?.length ?? r.base;
    const patch = 1 + FC.patch * r.towers.filter((t) => t.kind === 'patch').reduce((a, t) => a + t.lvl, 0);
    let budget = r.towers.filter((t) => t.kind === 'guard' && !t.broke).reduce((a, t) => a + (((1 + t.lvl) * (1 + 0.35 * (t.lvl - 1))) / 0.7) * STING[t.lvl - 1] * (t.form ? WORTH[t.form] : 1), 0) * T * FC.guard * (has('guards') ? 1.25 : 1);
    budget += (((bees + 1) * (r.dmg ?? 1)) / (r.fireEvery || 0.4)) * T * FC.swarm;
    budget *= patch;
    // traps and bees on the hive take out whole ones, not hit points
    const caught = Math.min(r.towers.filter((t) => t.kind === 'trap').reduce((a, t) => a + (3 + (t.lvl - 1) * 2) * (t.lvl > 2 ? waves : 1), 0), (foes - n.giant) * FC.trapShare) + bees * FC.contact;
    const left = Math.max(0, 1 - caught / Math.max(1, foes - n.giant));
    const totalHp = kinds.reduce((a, k) => a + n[k] * (k === 'giant' ? 1 : left) * hp(k), 0);
    const through = 1 - Math.min(1, budget / Math.max(1, totalHp));
    const shell = hiveOf(r) === 'wbc' ? 0.85 : 1;
    const red = (k: FKind) => (r.reducer ? (k === 'wasp' ? 0.2 : 0.5) : 1);
    const harm = kinds.reduce((a, k) => a + n[k] * (k === 'giant' ? 1 : left) * through * FC_HARM[k] * red(k) * shell, 0);
    const stolen = n.wasp * left * through * (r.reducer ? 1 : 3);
    return { harm, stolen, foes, giant, waves };
  };
  // what today does to a hive the keeper isn't at, and how bad that is on the board
  const fateFor = (r: Run) => fateOf(forecastOf(r).harm, r.bees?.length ?? r.base, !!r.weak, r.queens ?? 0);
  const levelOf = (r: Run) => Math.max(fateFor(r).lvl, (r.mites ?? 4) >= 40 ? 1 : 0) as 0 | 1 | 2;
  // ---- one visit a day: the colonies the keeper didn't go to have their day without them ----
  // The morning brings in about half what you'd bring home yourself (your own
  // average, so it keeps up as you get better). The afternoon goes as the
  // forecast says. A hive that's overrun isn't lost straight away: it's
  // weakened, loses bees, and only falls if it's overrun again while it's
  // weak. Then the night, as at home: the queen lays, old bees go, mites grow
  const AWAY_HONEY = 0.5;
  // hives in the same place work the same flowers: 2 of them bring in about 40%
  // more than 1 would between them, not twice as much
  const hivesAt = (at: number, w = loadWorld()) => w.cols.filter((c) => (c.place ?? 0) === at).length;
  const shareOf = (n: number) => 1 / Math.sqrt(Math.max(1, n));
  // written on her page for good: how it ended, how long she had, how many she raised
  const reignOver = (q: Queen | undefined | null, how: string, d: number) => {
    const l = q && save.line.find((x) => x.id === q.id);
    if (l) Object.assign(l, { end: how, endDay: d, days: Math.max(1, d - q.since + 1), raised: q.raised });
  };
  const wroteDay = (q: Queen | undefined | null, d: Parameters<typeof addDay>[1]) => { const l = q && save.line.find((x) => x.id === q.id); if (l) addDay(l, d); };
  // days she had the hive where it stands: since she came, or since the swarm last moved
  const daysHere = (q: Queen, d: number) => { const l = save.line.find((x) => x.id === q.id); return Math.max(1, d - Math.max(q.since, l?.moved?.at(-1)?.[0] ?? 0) + 1); };
  const leaveRuin = (q: Queen, at: number, kind: HiveKind, d: number) => { save.ruins.push({ id: q.id ?? '', n: q.n, at, kind, days: daysHere(q, d), day: d }); save.ruins = save.ruins.slice(-24); };
  const ruinsAt = (at: number) => save.ruins.filter((r) => r.at === at).reverse();
  const awayDay = (c: Run, share: number): Away & { gone: boolean } => {
    const fc = forecastOf(c), d = c.day, qn = `Queen ${c.queen?.n ?? 'unknown'}`;
    const bees = [...(c.bees ?? [])], bees0 = bees.length;
    // your average as it would be with the flowers to yourself, so sharing isn't counted twice
    const avg = save.stats.days ? (save.stats.alone ?? save.stats.honey) / save.stats.days : 20;
    const made = Math.max(0, Math.round(avg * AWAY_HONEY * share * (breedOf(c) === 'ligustica' ? 1.1 : 1) + c.towers.filter((t) => t.form === 'forage' && !t.broke).length * 8 * share));
    const stolen = Math.min(Math.round(fc.stolen), save.bank + made);
    save.bank = Math.max(0, save.bank + made - stolen);
    const fate = fateOf(fc.harm, bees0, !!c.weak, c.queens ?? 0);
    const fall = (n: number, how: string) => {
      for (let i = 0; i < n && bees.length; i++) {
        const w = bees.splice(Math.floor(Math.random() * bees.length), 1)[0];
        save.fallen.unshift({ n: w.n, age: Math.max(0, d - w.born), day: d, how, at: c.place ?? 0, col: c.id, q: c.queen?.id });
      }
      save.fallen.length = Math.min(save.fallen.length, 500);
    };
    const honeyBit = `${made > 0 ? ` ${plural(made, 'honey', 'honey')} banked` : ''}${stolen > 0 ? `${made > 0 ? ',' : ''} ${stolen} taken by wasps` : ''}`;
    if (fate.k === 'spare' || fate.k === 'falls') {
      // overrun twice: a spare queen takes the hive on, or it's lost
      if (fate.k === 'spare' && c.queen) {
        reignOver(c.queen, 'Her hive fell while the keeper was away', d);
        const q = newQueen(d, c.queen.id ?? null);
        q.since = d;
        enrol(q, c.id!, c.place ?? 0);
        c.queen = q; c.queens = (c.queens ?? 1) - 1;
        fall(fate.lost, LOST);
        c.weak = false;
        c.bees = bees; c.day = d + 1;
        return { id: c.id!, q: `Queen ${q.n}`, lvl: 2, say: `${qn}'s hive fell. Queen ${q.n}, a spare, has taken it on with the bees that were left.`, gone: false };
      }
      reignOver(c.queen, 'Her hive fell while the keeper was away', d);
      if (c.queen) save.reigns.unshift({ n: c.queen.n, days: Math.max(1, d - c.queen.since + 1), raised: c.queen.raised, how: 'Fell while the keeper was away' });
      save.reigns.length = Math.min(save.reigns.length, 12);
      fall(bees.length, 'Lost when the hive fell');
      if (c.queen) leaveRuin(c.queen, c.place ?? 0, hiveOf(c), d);
      return { id: c.id!, q: qn, lvl: 3, say: `${qn}'s hive fell while you were away.`, gone: true };
    }
    const n = fate.lost, lvl = fate.lvl;
    fall(n, LOST);
    c.weak = fate.weak;
    const say = `${fate.k === 'overrun' ? `${qn}'s hive was overrun. ${plural(n, 'bee')} lost. Another day like that and it falls.` : `${qn}'s hive held${lvl ? ', just' : ''}.${n ? ` ${plural(n, 'bee')} lost.` : ''}`}${honeyBit ? `${honeyBit}.` : ''}`;
    // while a harvest waits for the keeper, that season's over and done
    if (!c.due) {
      const s = (c.season ??= season0(d)), here = PLACES[c.place ?? 0].flowers;
      s.honey += made;
      s.days = [...(s.days ?? []), [d, made, bees.length]];
      here.forEach((f) => { s.flowers[f] = (s.flowers[f] ?? 0) + made / here.length; });
    }
    wroteDay(c.queen, { day: d, honey: made, stopped: 0, lost: bees0 - bees.length, away: true });
    // the night: one more bee (two in a top bar), the old ones go, mites grow
    const taken = new Set(bees.map((b) => b.n));
    const mt = c.mites ?? 4;
    const born = 1 + (hiveOf(c) === 'topbar' ? 1 : 0) + (breedOf(c) === 'siciliana' ? 1 : 0) + c.towers.filter((t) => t.form === 'queen' && !t.broke).length;
    for (let i = 0; i < born; i++) {
      const free = NAMES.filter((x) => !taken.has(x));
      const nm = free.length ? pick(free) : `${pick(NAMES)} ${['II', 'III', 'IV'][Math.floor(Math.random() * 3)]}`;
      taken.add(nm);
      bees.push({ n: nm, t: Math.floor(Math.random() * TRAITS.length), born: d + 1, life: Math.round((32 + Math.random() * 14) * (1 - mt / 250)), held: 0 });
    }
    bees.forEach((b) => { b.worn = (b.worn ?? 0) + mt / 100; });
    const old = bees.filter((b) => d - b.born + (b.worn ?? 0) >= b.life);
    if (old.length) {
      old.forEach((b) => save.fallen.unshift({ n: b.n, age: Math.max(0, d - b.born), day: d, how: mt >= 40 ? 'Mites and worn wings' : 'Old age', at: c.place ?? 0, col: c.id, q: c.queen?.id }));
      save.fallen.length = Math.min(save.fallen.length, 500);
    }
    const miteK = breedOf(c) === 'buckfast' ? 0.75 : 1;
    c.mites = Math.round(Math.min(100, mt * (1 + 0.16 * (1 - 0.3 * save.up.floor) * miteK) + 1.2 * miteK) * 10) / 10;
    c.bees = bees.filter((b) => !old.includes(b));
    c.base = Math.max(c.base, c.bees.length);
    if (c.queen) c.queen.raised += born;
    c.day = d + 1;
    return { id: c.id!, q: qn, lvl, say, gone: false };
  };
  // every colony but the one you were at has its day
  const awayDays = () => {
    const w = loadWorld();
    const away: Away[] = [], shares = new Map(w.cols.map((c) => [c.id, shareOf(hivesAt(c.place ?? 0, w))]));
    w.cols = w.cols.filter((c) => {
      if (c.id === w.active) return true;
      const d = c.day, r = awayDay(c, shares.get(c.id)!);
      // the harvest waits until somebody's there to take it
      if (!r.gone && isHarvest(d) && !c.due) { c.due = true; r.say += ' Their harvest is ready.'; }
      away.push(r);
      return !r.gone;
    });
    w.away = away.sort((a, b) => b.lvl - a.lvl);
    storeWorld(w);
    store(save);
  };
  let stockRing = -1; // the ring you're choosing a defence for
  // mites as a row of 10 cells, one per 10%
  const stockBuy = (id: string, act: string, kind: TowerKind) => {
    const w = loadWorld();
    const c = w.cols.find((x) => x.id === id);
    if (!c) return;
    const t = c.towers.find((tw) => tw.slot === stockRing);
    const cost = act === 'reducer' ? REDUCER_COST : act === 'mend' && t ? mendCost(t, breedOf(c)) : act === 'up' && t ? priceOf(t.kind, t.lvl, breedOf(c)) : priceOf(kind, 0, breedOf(c));
    if (cost > grains(save.pol)) return;
    if (act === 'reducer') { if (c.reducer) return; c.reducer = true; }
    else if (act === 'mend' && t?.broke) delete t.broke;
    else if (act === 'up' && t && !t.broke && t.lvl < topOfKind(t.kind)) t.lvl++;
    else if (stockRing >= 0 && !t) { c.towers.push({ slot: stockRing, kind, lvl: 1 }); if (kind === 'trap' && !cost) save.traps--; }
    else return;
    save.pol -= cost;
    storeWorld(w);
    store(save);
    toast(act === 'reducer' ? 'Reducer sent over' : act === 'mend' ? 'Guard post mended' : act === 'up' ? `${TOWERS[kind].name} upgraded` : `${TOWERS[kind].name} sent over`);
  };
  // who's coming today, in a few words
  const raidersOf = (r: Run) => {
    const fc = forecastOf(r), n = Math.round(fc.foes / 5) * 5 || Math.round(fc.foes);
    return `${plural(fc.waves, 'wave')}, about ${n}${fc.giant ? ' and a giant hornet' : ''}.${r.day === HORNET_DAY - 1 ? ' Hornets from tomorrow.' : ''}`;
  };
  const herName = (r: Run) => `Queen ${r.queen?.n ?? 'unknown'}`;
  // the season as 7 cells of comb and a jar, filled up to today
  const seasonSay = (r: Run) => { const n = nightsTo(r.day); return r.due ? 'Harvest ready' : n ? `Harvest in ${plural(n, 'night')}` : 'Harvest tonight'; };
  const seasonHTML = (r: Run) => {
    const at = r.due ? SEASON : seasonDay(r.day) + 1;
    return `<span class="hg-season${r.due || isHarvest(r.day) ? ' is-ripe' : ''}"><span aria-hidden="true">${Array.from({ length: SEASON }, (_, i) => `<i${i < at ? ' class="on"' : ''}></i>`).join('')}${ICON.jar}</span>${seasonSay(r)}</span>`;
  };
  // ---- the 3D apiary's sheet: where to today, or what's picked ----
  let apSel = '', apAsk = false; // apAsk: giving up the picked hive, and asked if they're sure
  const apHives = (): ApHive[] => {
    const w = loadWorld();
    return w.cols.map((c): ApHive => ({
      id: c.id!, place: c.place ?? 0, kind: hiveOf(c), lvl: levelOf(c), name: herName(c), say: tagOf(fateFor(c)), active: c.id === w.active, bees: (c.bees?.length ?? c.base) + 1, spares: c.queens ?? 0,
      flags: [...(c.weak && fateFor(c).lvl < 2 ? [{ k: 'weak', say: 'Weakened' }] : []), ...((c.mites ?? 4) >= 40 ? [{ k: 'weak', say: 'Bad with mites' }] : []), ...(c.due || isHarvest(c.day) ? [{ k: 'ripe', say: seasonSay(c) }] : [])],
    }));
  };
  // the hives that fell, the places nobody's reached, and the ones with nobody in them
  const apMarks = (): ApMark[] => {
    const w = loadWorld(), lived = new Set(w.cols.map((c) => c.place ?? 0));
    return [
      ...save.ruins.map((r, i): ApMark => ({ id: `r:${i}`, place: r.at, kind: r.kind, what: 'ruin', name: `Queen ${r.n}`, say: `Fell on day ${r.day}` })).reverse(),
      ...PLACES.flatMap((pl, i): ApMark[] => (lived.has(i) ? [] : save.places.includes(i) ? [{ id: `p:${i}`, place: i, kind: '', what: 'empty', name: pl.short, say: 'Nobody here now' }] : [{ id: `p:${i}`, place: i, kind: '', what: 'dark', name: 'Unexplored', say: '' }])),
      { id: 'shed', place: 0, kind: '', what: 'shed', name: 'Your shed', say: shedSay() },
    ];
  };
  /** where you're stood: beside the hive that's picked, or the one the title's for. -1 is up over the map */
  const apWhere = (id = apSel, title = views.at.sheet === 'menu') => {
    const w = loadWorld(), on = title ? w.cols.find((c) => c.id === w.active) ?? w.cols[0] : w.cols.find((c) => c.id === id);
    if (on || title) return on?.place ?? 0;
    const at = id.startsWith('r:') ? save.ruins[Number(id.slice(2))]?.at : id.startsWith('p:') ? Number(id.slice(2)) : -1;
    return at !== undefined && (id.startsWith('r:') || save.places.includes(at)) ? at : -1;
  };
  const apShow = () => { ap3.view(apWhere()); ap3.show(apHives(), save.places, apSel, apMarks()); };
  /** the same, if it's somewhere else from where the view is now */
  const apMove = () => { if (ap3.view(apWhere())) { apFit(); ap3.show(apHives(), save.places, apSel, apMarks()); } };
  // ---- splitting a hive: a spare queen and half the bees go off to start another ----
  let apSplit = false, splitTo = 0;
  /** a hive with no room left, and a spare queen to lead half of them off: the only time it can be split */
  const tooFull = (c: Run) => (c.queens ?? 0) > 0 && (c.bees?.length ?? c.base) + 1 >= CROWD - (hiveOf(c) === 'skep' ? 3 : 0);
  /** where half of a hive could go: next door to it or anywhere you've been, but never where there's a hive already. (Some old games have 2 in 1 place, and those stay) */
  const splitPlaces = (at: number) => { const w = loadWorld(), near = (p: number) => NEAR[at].includes(p); return [...new Set([...save.places, ...NEAR[at]])].filter((p) => !hivesAt(p, w)).sort((a, b) => Number(near(b)) - Number(near(a)) || a - b); };
  const splitHTML = (c: Run) => {
    const n = c.bees?.length ?? c.base, to = splitPlaces(c.place ?? 0), q = `Queen ${c.queen?.n ?? 'unknown'}`;
    const head = `<div class="hg-ap3-head"><div><small>Split the hive</small><h3>${q}</h3></div></div>`;
    if (!to.length) return `${head}<p class="hg-ap3-fc">Everywhere they could go has a hive in it already.</p><button type="button" class="hg-ap3-go" data-ap3-split="no">Back</button>`;
    const go = Math.floor(n / 2);
    return `${head}<p class="hg-ap3-fc">A spare queen leaves with ${go} of the ${n} workers and starts a hive of her own. ${q} keeps the rest, and the defences.</p>
      <div class="hg-ap3-to" role="group" aria-label="Where the new hive goes">${to.map((p) => { const been = save.places.includes(p); return `<button type="button" data-ap3-split="to" data-at="${p}" aria-pressed="${p === splitTo}"><b>${been ? PLACES[p].short : `To the ${dirTo(c.place ?? 0, p)}`}</b><small>${been ? 'No hive there now' : 'Somewhere new'}</small></button>`; }).join('')}</div>
      <div class="hg-ap3-two"><button type="button" class="hg-ap3-go" data-ap3-split="go">Split the hive</button><button type="button" class="hg-ap3-not" data-ap3-split="no">Not now</button></div>`;
  };
  const apSheetHTML = () => {
    const w = loadWorld();
    const sel = w.cols.find((c) => c.id === apSel);
    const ruin = apSel.startsWith('r:') ? save.ruins[Number(apSel.slice(2))] : undefined;
    if (ruin) {
      const l = save.line.find((x) => x.id === ruin.id);
      return `<div class="hg-ap3-head"><p>She had it for ${plural(ruin.days, 'day')}.${l ? ` Her ${OWN[flowerOf(save.line, ruin.id)].name} still grow round it.` : ''}</p></div>
        ${l ? `<button type="button" class="hg-ap3-go" data-ap3-line="${ruin.id}">Her story</button>` : ''}`;
    }
    if (apLook) return `<p>You're with Queen ${w.cols.find((c) => c.id === w.active)?.queen?.n ?? 'unknown'} today.</p><button type="button" class="hg-ap3-go" data-ap3-in-shed>Back to the shed</button>`;
    const at = apSel.startsWith('p:') ? Number(apSel.slice(2)) : -1;
    if (at >= 0 && save.places.includes(at)) return `<div class="hg-ap3-head"><p>All these flowers and no hive. A full one can split, and send a queen here.</p></div>`;
    if (at >= 0) {
      const full = [...w.cols].map((c) => ({ c, n: (c.bees?.length ?? c.base) + 1, of: CROWD - (hiveOf(c) === 'skep' ? 3 : 0) })).sort((a, b) => b.n / b.of - a.n / a.of)[0];
      return `<div class="hg-ap3-head"><p>Nobody's been here yet. When a hive gets too full, some of its bees can move here.</p></div>
        ${full ? `<div class="hg-ap3-full"><p>${herName(full.c)}: <b>${Math.min(full.n, full.of)} of ${full.of}</b> bees</p><span><s style="width:${Math.min(100, (full.n / full.of) * 100)}%"></s></span></div>` : ''}`;
    }
    if (!sel) {
      // where to go today: the choice, the hive that needs it most, and what that leaves
      const news = (w.away ?? []).filter((a) => a.lvl > 1).map((a) => `<p class="hg-ap3-fell">${a.lvl === 3 || !w.cols.some((c) => c.id === a.id && c.weak) ? a.say : `Last night ${a.q}'s hive was overrun.`}</p>`).slice(0, 2).join('');
      const need = (c: Run) => ['fine', 'bees', 'overrun', 'spare', 'falls'].indexOf(fateFor(c).k) * 2 + (c.due || isHarvest(c.day) ? 3 : 0);
      const [worst, ...rest] = [...w.cols].sort((a, b) => need(b) - need(a) || Number(a.id === w.active) - Number(b.id === w.active));
      const chev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
      if (!worst) return `${news}<div class="hg-ap3-brief"><p>An empty apiary. Nothing to look after, and no honey either.</p><button type="button" class="hg-ap3-goto" data-ap3-new>Start a colony${chev}</button></div>`;
      // with one hive there's nothing to choose between, so it's straight to its day
      if (!rest.length) return `${news}<div class="hg-ap3-brief"><div>${seasonHTML(worst)}</div><button type="button" class="hg-ap3-goto" data-play="${worst.id}">${worst.due ? 'Take the harvest' : `Start day ${worst.day}`}${chev}</button></div>`;
      return `${news}<div class="hg-ap3-brief"><p>You can only be at 1 hive a day.</p>
        <button type="button" class="hg-ap3-goto" data-ap3-pick="${worst.id}">Go to ${herName(worst)}${chev}</button></div>`;
    }
    if (apSplit) return splitHTML(sel);
    if (apAsk) return `<div class="hg-ap3-ask"><p>Give up Queen ${sel.queen?.n ?? 'unknown'}'s hive? The bees and their defences go for good.</p><button type="button" data-ap3-give="yes">Give it up</button><button type="button" data-ap3-give="no">Keep it</button></div>`;
    // No table: how it'll do without you, a harvest and mites are on its tag, the bees are
    // round it, who's coming is at midday, and the rest is inside
    const can = upsShown().filter((u) => save.up[u.key] < u.max && save.pol >= u.cost(save.up[u.key])).length;
    // sending help and splitting only turn up when there's a reason to
    const now = [
      ...(sel.id !== w.active && fateFor(sel).lvl === 2 ? [`<button type="button" data-ap3-def>${iconOf('guard')}<b>Send defences</b></button>`] : []),
      ...(tooFull(sel) && splitPlaces(sel.place ?? 0).length ? [`<button type="button" data-ap3-split="ask">${ICON.split}<b>Too full: split it</b></button>`] : []),
    ];
    return `${now.length ? `<div class="hg-ap3-now">${now.join('')}</div>` : ''}<div class="hg-ap3-day">
        ${sel.queen ? `<button type="button" class="hg-ap3-in" data-ap3-in aria-label="Look inside${can ? `: ${plural(can, 'upgrade')} you can afford` : ''}">${ICON.comb}${can ? `<em>${can}</em>` : ''}</button>` : '<button type="button" class="hg-ap3-link" data-ap3-give="ask">Give up</button>'}
        <button type="button" class="hg-ap3-go" data-play="${sel.id}">${sel.due ? 'Take the harvest' : `Start day ${sel.day} here`}</button></div>`;
  };
  // what's new in the guide, on the shed it's kept in
  const shedSay = () => (orderIn() ? 'Your order\'s here' : unread().length ? `${unread().length} new` : 'Jars and guide');
  const guideNew = () => {
    const t = elAp3.querySelector('.hg-ap3-tag.is-shed small');
    if (t) t.textContent = shedSay();
  };
  let apOffer = '';
  // on to the next place along, left or right, without going back out to the map
  const elNext = [...elAp3.querySelectorAll<HTMLElement>('[data-ap3-next]')];
  const nextUp = () => elNext.forEach((b) => {
    const to = apSel && !apSplit && !apAsk && !apDef ? ap3.beside(Number(b.dataset.ap3Next)) : null;
    b.hidden = !to;
    if (to) b.setAttribute('aria-label', `On to ${to.name === 'Unexplored' ? 'somewhere unexplored' : to.name === 'Your shed' ? 'your shed' : to.name}`);
  });
  const goNext = (dir: number) => { if (apDef || apSplit || apAsk || going) return; const to = ap3.beside(dir); if (to) apPick(to.id); };
  elNext.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); goNext(Number(b.dataset.ap3Next)); }));
  // ---- the shed: where a pause is spent, and in off the map ----
  const shed = createShed(elPause, o.reduceMotion);
  const elShedSay = $('[data-shed-say]');
  let apLook = false; // out through the map mid-day: only to look, as today's already somewhere
  let shedT = 0;
  const shedDraw = () => {
    finders.warm();
    const w = loadWorld(), up = views.at.height === 'apiary', out = !up && (phase === 'forage' || phase === 'home');
    const r = w.cols.find((c) => c.id === (up ? apOffer : '')) ?? w.cols.find((c) => c.id === w.active) ?? w.cols[0];
    const spares = w.cols.reduce((n, c) => n + (!up && c.id === w.active ? queens : c.queens ?? 0), 0);
    const today = up ? r?.day ?? 1 : today1();
    shed.draw({
      jars: save.jars.reduce((n, j) => n + (j.n ? leftOf(j) : 0), 0), spares, near: out, first: arrival.on, dusty: save.stats.days < 2, covered: !save.radio, suit: save.suit, order: orderIn(), poster: save.poster > 0 || (arrival.on && arrival.pinned),
      post: ((all) => [all.length, all.filter((l) => l.fresh).length] as [number, number])(postDeps.letters()),
      far: (what, box) => pages[what].far?.(box),
      chalk: r ? [`Day ${today}`, up ? `${r.queen?.n ?? 'Your hive'}: ${seasonSay(r).toLowerCase()}` : nightsTo(today) ? `Harvest in ${plural(nightsTo(today), 'night')}` : 'Harvest tonight'] : ['', ''],
    });
    elShedSay.hidden = elMap.hidden = true;
    $('[data-pause-when]').textContent = up ? '' : `Day ${today}, ${PAUSE_WHEN[phase]}`;
    $('[data-resume]').innerHTML = up ? 'Back to the map' : `Carry on${coarse ? '' : ' <kbd>Esc</kbd>'}`;
    elPause.querySelector<HTMLElement>('.hg-menu-more')!.hidden = up;
    elPause.classList.toggle('is-far', up);
  };
  const shedSpeak = (say: string) => { elShedSay.textContent = say; elShedSay.hidden = false; clearTimeout(shedT); shedT = window.setTimeout(() => (elShedSay.hidden = true), 6000); };
  // ---- the catalogue, and what's been sent for: it comes the next morning ----
  const orderIn = () => !!save.sent && save.stats.days > save.sent.day;
  const unpack = (keys: string[]) => keys.forEach((k) => {
    if (isHive(k)) { if (!save.hives.includes(k)) save.hives.push(k); } else if (k === 'floor') save.up.floor = Math.min(2, save.up.floor + 1); else if (k === 'trap') save.traps++; else if (k === 'suit') save.suit = true;
  });
  const openOrder = () => {
    if (!save.sent || !orderIn()) return;
    const keys = save.sent.keys;
    unpack(keys); delete save.sent; store(save);
    shedDraw();
    shedSpeak(`${listOf(keys.map((k) => `a ${goodOf(k)?.full ?? k}`).map((x) => x.replace(/^a (National|WBC|Straw|Top|Mesh|Hornet|Bee)/, (m) => (/National|WBC/.test(m) ? m : m.toLowerCase())))).replace(/^a/, 'A')}.${keys.includes('trap') ? ' Put the trap out at midday.' : ''}${keys.some(isHive) ? ' The hive\'s for your next colony.' : ''}`);
    $('[data-shed-out]').focus({ preventScroll: true });
  };
  const goShed = () => {
    if (going) return;
    shedDraw(); shed.load();
    if (!o.reduceMotion) ap3.drop('shed', 0.9);
    seam(elAp3, 'is-diving', 850, apOn, () => {
      apSel = '';
      apDraw();
      views.open({ height: 'apiary', sheet: 'pause' });
      ap3.select('', true); // the whole country's out of the window
      shed.open(orderIn() ? 'door' : 'bench');
      $('[data-resume]').focus({ preventScroll: true });
    });
  };
  /** out of the shed: back to the day, or out to the map */
  const outShed = () => {
    if (!elMap.hidden) { mapShut(); return; }
    if (views.at.height !== 'apiary') { unpause(); return; }
    seam(elPause, 'is-out', 380, () => views.at.sheet === 'pause', () => { views.back(); apFocus(); });
  };
  const mapShut = () => { elMap.hidden = true; $('[data-shed-slate]').focus({ preventScroll: true }); };
  /** the drawing on the wall opens out into the country it's of */
  const outMap = () => {
    const there = shed.face('door', 420); // it's pinned to the door
    if (shed.facing === 'door') throughMap(); else void there.then(() => { if (views.at.sheet === 'pause') throughMap(); });
  };
  const throughMap = () => {
    shed.aim();
    seam(elPause, 'is-map', 620, () => views.at.sheet === 'pause', () => {
      if (views.at.height === 'apiary') { views.back(); apFocus(); return; }
      apLook = true;
      views.open({ height: 'apiary' });
    });
  };
  const backIn = () => seam(elAp3, 'is-diving', 380, apOn, () => { apLook = false; views.back(); $('[data-resume]').focus({ preventScroll: true }); });
  const spareSay = () => {
    const has = loadWorld().cols.map((c) => ({ n: c.queen?.n, q: views.at.height !== 'apiary' && c.id === loadWorld().active ? queens : c.queens ?? 0 })).filter((c) => c.q);
    return `${has.map((c) => `Queen ${c.n} has ${c.q}`).join(', ')}. A spare takes over if she dies, or leads half the bees off when the hive's full.`;
  };
  const sel0 = () => loadWorld().cols.find((c) => c.id === apSel);
  const apDraw = () => {
    const w = loadWorld();
    elAp3.querySelector('[data-ap3-strip]')!.textContent = `${plural(w.cols.length, 'hive')} · ${save.places.length} of ${PLACES.length} places reached`;
    elAp3.querySelector('[data-ap3-bank]')!.innerHTML = `<i class="hg-hex"></i>${save.bank.toLocaleString('en-GB')}`;
    elAp3Sheet.innerHTML = apSheetHTML();
    guideNew();
    // the light on the map goes by the hive the button's for
    const go = elAp3Sheet.querySelector<HTMLElement>('.hg-ap3-goto');
    apOffer = go?.dataset.ap3Pick ?? go?.dataset.play ?? '';
    elAp3Sheet.classList.toggle('is-hive', !!apSel);
    elAp3Sheet.classList.toggle('is-dock', !!sel0() && !apSplit && !apAsk);
    nextUp();
    elAp3.classList.toggle('is-close', !!apSel); // the name and the buttons along the top make way for her
    elAp3.classList.remove('is-spend');
    const sh = elAp3Sheet;
    sh.querySelectorAll<HTMLElement>('[data-ap3-pick]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); apPick(b.dataset.ap3Pick!); }));
    sh.querySelectorAll<HTMLElement>('[data-play]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      visit(b.dataset.play!);
    }));
    sh.querySelector('[data-ap3-new]')?.addEventListener('click', (e) => { e.stopPropagation(); seam(elAp3, 'is-diving', 420, apOn, newColony); });
    sh.querySelectorAll<HTMLElement>('[data-ap3-split]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = b.dataset.ap3Split;
      if (a === 'go') { const from = { id: apSel, place: splitTo }; seam(elAp3, 'is-diving', 420, apOn, () => openSetup((c) => beginDays(true, true, c, from), 1)); return; }
      apSplit = a === 'ask' || a === 'to';
      if (a === 'ask') splitTo = splitPlaces(loadWorld().cols.find((x) => x.id === apSel)?.place ?? 0)[0] ?? 0;
      if (a === 'to') splitTo = Number(b.dataset.at);
      apRedraw(a === 'to' ? `[data-ap3-split="to"][data-at="${splitTo}"]` : a === 'ask' ? '[data-ap3-split="go"], [data-ap3-split="no"]' : '[data-ap3-split="ask"]');
    }));
    elAp3.querySelector<HTMLElement>('[data-ap3-back]')!.hidden = !apSel;
    elAp3.querySelector<HTMLElement>('.hg-ap3-top [data-ap3-saves]')!.hidden = !!apSel || apLook;
    sh.querySelector('[data-ap3-in-shed]')?.addEventListener('click', (e) => { e.stopPropagation(); backIn(); });
    sh.querySelector<HTMLElement>('[data-ap3-def]')?.addEventListener('click', (e) => { e.stopPropagation(); apDef = true; stockRing = -1; apDefDraw(); });
    sh.querySelector<HTMLElement>('[data-ap3-line]')?.addEventListener('click', (e) => { e.stopPropagation(); openBook('line', (e.currentTarget as HTMLElement).dataset.ap3Line ?? ''); });
    sh.querySelectorAll<HTMLElement>('[data-ap3-give]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = b.dataset.ap3Give;
      apAsk = a === 'ask';
      if (a === 'yes') giveUp(apSel); else apRedraw(apAsk ? '[data-ap3-give="no"]' : '[data-ap3-give="ask"]');
    }));
    sh.querySelector('[data-ap3-in]')?.addEventListener('click', (e) => { e.stopPropagation(); goInside(apSel); });
    sh.querySelectorAll<HTMLElement>('[data-ring]').forEach((g) => {
      const go = (e: Event) => { e.stopPropagation(); const i = Number(g.dataset.ring); stockRing = stockRing === i ? -1 : i; apRedraw(`[data-ring="${i}"]`); };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
    });
    sh.querySelectorAll<HTMLElement>('[data-stock]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      stockBuy(apSel, b.dataset.stock!, (b.dataset.kind ?? 'guard') as TowerKind);
      apShow(); // its ring may change colour
      apRedraw(stockRing >= 0 ? `[data-ring="${stockRing}"]` : '');
    }));
  };
  // drawn again in place: the sheet keeps where it was scrolled to
  const apRedraw = (focus = '') => {
    const top = elAp3Sheet.scrollTop;
    apDraw();
    elAp3Sheet.scrollTop = top;
    if (focus) elAp3Sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    apFit();
    ap3.select(apSel);
  };
  apPick = (id: string) => {
    if (id === apSel || apLook || going) return;
    if (id === 'shed') { goShed(); return; }
    const go = () => {
      if (apDef) { apDef = false; ap3.sockets(apSel, null); }
      apSel = id;
      apAsk = apSplit = false;
      stockRing = -1;
      apDraw();
      elAp3Sheet.scrollTop = 0;
      apFit();
      apMove();
      ap3.select(id);
      nextUp();
    };
    // down to stand beside it, or back up over the map: the dark's between the 2
    if (!views.at.sheet && apWhere(id) !== apWhere()) { if (id && !apSel) ap3.dive(id); seam(elAp3, 'is-diving', id && !apSel ? 620 : 380, apOn, go); } else go();
  };
  const giveUp = (id: string) => {
    const w = loadWorld(), c = w.cols.find((x) => x.id === id);
    if (!c) return;
    if (!save.line.find((x) => x.id === c.queen?.id)?.end) reignOver(c.queen, 'Her hive was given up', c.day);
    save.keeper ??= c.keeper;
    store(save);
    w.cols = w.cols.filter((x) => x !== c);
    if (w.active === id) w.active = w.cols[0]?.id ?? '';
    storeWorld(w);
    apArrive('', true);
  };
  // ---- sending defences, down on the hive's own rings ----
  let apDef = false;
  const RING_K = 0.22; // the game's rings, brought down to the model's size
  const apSockets = (c: Run) => {
    const wbc = hiveOf(c) === 'wbc';
    return SLOTS.flatMap((sl, i) => {
      if (wbc && i === WBC_NO_RING) return [];
      const t = c.towers.find((tw) => tw.slot === i);
      const pips = t ? `<span class="hg-sock-pips">${Array.from({ length: topOfKind(t.kind) }, (_, k) => `<i class="${k < t.lvl ? 'on' : ''}"></i>`).join('')}</span>` : '';
      // the hive at the apiary faces the other way to the one in the meadow
      return [{ i, dx: -sl.x * RING_K, dz: -sl.z * RING_K, cls: `${t ? 'is-built' : ''}${t?.broke ? ' is-broke' : ''}${t?.form ? ' is-grown' : ''}${stockRing === i ? ' is-sel' : ''}`,
        html: t ? `${iconOf(t.kind)}${pips}` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v10M7 12h10"/></svg>',
        label: t ? (t.form ? postName(t.form, t.q) : `${TOWERS[t.kind].name}, level ${t.lvl}`) + (t.broke ? ', broken' : '') : 'Empty ring' }];
    });
  };
  const apDefHTML = (c: Run) => {
    const left = grains(save.pol), fate = fateFor(c);
    const t = stockRing >= 0 ? c.towers.find((tw) => tw.slot === stockRing) : undefined;
    const btn = (k: TowerKind, cost: number, label: string, act: string) => `<button type="button" class="hg-st-buy" data-stock="${act}" data-kind="${k}"${cost > left ? ' disabled' : ''}>${iconOf(k)}<span>${label}</span><b><i class="hg-gr"></i>${cost}</b></button>`;
    let pick = `<p class="hg-small">Tap a ring in front of the hive to build on it, or one with a defence to upgrade it.</p>`;
    if (stockRing >= 0 && !t) pick = `<div class="hg-st-opts">${builds().map((k) => btn(k, priceOf(k, 0, breedOf(c)), TOWERS[k].name, 'build')).join('')}</div>`;
    else if (t?.broke) pick = `<div class="hg-st-opts">${btn(t.kind, mendCost(t, breedOf(c)), 'Mend it', 'mend')}</div>`;
    else if (t && t.lvl < topOfKind(t.kind)) pick = `<div class="hg-st-opts">${btn(t.kind, priceOf(t.kind, t.lvl, breedOf(c)), `${TOWERS[t.kind].name} to level ${t.lvl + 1}`, 'up')}</div>`;
    else if (t) pick = `<p class="hg-small">${t.form ? `${postName(t.form, t.q)}. ${FORMS[t.form].what}.` : t.kind === 'guard' && sighted() ? 'It can grow into something better. Go to the hive and do it at midday.' : `That ${TOWERS[t.kind].name.toLowerCase()} is fully upgraded.`}</p>`;
    const reducer = c.reducer ? '' : `<button type="button" class="hg-st-buy is-reducer" data-stock="reducer"${REDUCER_COST > left ? ' disabled' : ''}>${iconOf('reducer')}<span>Entrance reducer<small>Fitted once</small></span><b><i class="hg-gr"></i>${REDUCER_COST}</b></button>`;
    return `<div class="hg-ap3-head"><div><small>Send defences · Queen ${c.queen?.n ?? 'unknown'}</small><h3>${t ? TOWERS[t.kind].name : stockRing >= 0 ? 'An empty ring' : 'Pick a ring'}</h3>
        <p>You've ${left} pollen to spend.</p></div>
        <button type="button" class="hg-ap3-x" data-ap3-done aria-label="Done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button></div>
      <p class="hg-ap3-fc is-${fate.lvl}"><b>Without you:</b> ${sayOf(fate, !!c.weak)} <em>Raiders: ${raidersOf(c)}</em></p>
      ${pick}${reducer}`;
  };
  const apDefDraw = (focus = '') => {
    const c = loadWorld().cols.find((x) => x.id === apSel);
    if (!c) { apDef = false; return; }
    elAp3Sheet.innerHTML = apDefHTML(c);
    elAp3Sheet.classList.add('is-hive');
    elAp3Sheet.classList.remove('is-dock');
    nextUp();
    elAp3.classList.add('is-spend'); // what there is to spend is worth knowing here
    elAp3Sheet.querySelector('[data-ap3-done]')?.addEventListener('click', (e) => { e.stopPropagation(); apDefEnd(); });
    elAp3Sheet.querySelectorAll<HTMLElement>('[data-stock]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      stockBuy(apSel, b.dataset.stock!, (b.dataset.kind ?? 'guard') as TowerKind);
      ap3.restyle(apHives());
      apDefDraw(stockRing >= 0 ? `ring` : '');
    }));
    apFit();
    ap3.sockets(apSel, apSockets(c));
    if (focus) d3Focus();
  };
  // after a buy, keyboard focus back on the ring it went on
  const d3Focus = () => elAp3.querySelector<HTMLElement>('.hg-ap3-sock.is-sel')?.focus({ preventScroll: true });
  const apDefEnd = () => {
    apDef = false;
    stockRing = -1;
    ap3.sockets(apSel, null);
    apDraw();
    apFit();
    ap3.select(apSel);
    elAp3Sheet.querySelector<HTMLElement>('[data-ap3-def]')?.focus({ preventScroll: true });
  };
  apSocket = (i: number) => { stockRing = stockRing === i ? -1 : i; apDefDraw(); d3Focus(); };
  const apBack = () => { if (apLook) backIn(); else if (apDef) apDefEnd(); else if (apSel) apPick(''); else menu(); };
  const goInside = (id: string) => {
    if (going) return;
    ap3.dive(id);
    seam(elAp3, 'is-looking', 650, apOn, () => openLook(id), false);
  };
  // The same comb as at night, with nothing happening in it: whose hive it is,
  // her daughters to meet, and the upgrades round the queen when you ask
  let look: Run | null = null;
  let giving = false; // asked for from inside it: the question's put outside, by the hive
  const openLook = (id: string) => {
    const c = loadWorld().cols.find((x) => x.id === id);
    if (!c?.queen) return;
    look = c;
    views.open({ height: 'inside', sheet: 'look', hive: id });
    elNight.classList.toggle('is-arriving', !o.reduceMotion);
    const n = c.bees?.length ?? 0, skep = hiveOf(c) === 'skep', m = Math.round(c.mites ?? 4);
    $('[data-look-say]').innerHTML = `<p>${plural(n, 'daughter')} at home, the oldest out by the door. ${skep ? 'No telling about mites, in a skep.' : `Mites at ${m}%.`}</p><p class="hg-nmeet">${coarse ? 'Tap' : 'Click'} a bee to meet her. Drag to look round.</p>`;
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(grains(save.pol))));
    nightComb.show({ ...dress(c.breed ?? 'local', c.queen.id), settled: true, ws: inside().ws, q: c.queen, d: c.day, gone: [], raised: 0, bank: save.bank, banked: 0, mites: skep ? null : m, cell: skep ? 0 : c.cell ?? 0 });
    $('[data-look-say]').insertAdjacentHTML('beforeend', '<button type="button" class="hg-ap3-link" data-look-give>Give up this hive</button>');
    $('[data-look-give]').addEventListener('click', (e) => { e.stopPropagation(); giving = true; closeLook(); });
    showStep('look');
  };
  const closeLook = () => { if (step === 'spend') showStep('look'); else seam(elNight, 'is-leaving', 420, () => views.at.sheet === 'look', () => views.back()); };
  // off to spend the day at a hive: down to its door, and up out of it into its meadow
  const visit = (id: string) => {
    if (going) return;
    ap3.drop(id, 1.1);
    seam(elAp3, 'is-diving', 1050, apOn, () => {
      const w = loadWorld();
      w.active = id;
      storeWorld(w);
      beginDays(false, false, null);
    });
  };
  // the country drawn afresh. In from the meadow, up from the hive you're on;
  // out of a hive, back up from its door. still: the camera's here already
  const apArrive = (at = '', still = false) => {
    apDef = apSplit = false;
    apSel = at && loadWorld().cols.some((c) => c.id === at) ? at : '';
    apAsk = giving && !!apSel;
    giving = false;
    stockRing = -1;
    apDraw();
    apFit();
    apShow();
    nextUp();
    if (!still) { if (apSel) ap3.leave(apSel); else ap3.enter(); }
    apFocus();
  };
  const apFocus = () => { if (!views.at.sheet) elAp3Sheet.querySelector<HTMLElement>('[data-play], .hg-ap3-goto')?.focus({ preventScroll: true }); };
  // ---- the queen line: every queen there's been, as the family tree on the shed's wall ----
  // Each queen is a still of the 3D queen in her breed's colours, with her
  // paint dot in the beekeepers' colour for her generation.
  const QUEEN_FACTS = [
    "Beekeepers paint a dot on her so she's easy to find, in a colour for the year she was born: white, yellow, red, green, blue, then round again. Here each generation takes the next.",
    'A queen mates once in her life, on a few flights in her first couple of weeks, with a dozen or more drones. She keeps what she gets for the rest of her life.',
    'Any worker egg could have been a queen. The bees make one by feeding the larva royal jelly the whole time it grows.',
    'A new queen pipes when she comes out of her cell: a high, sharp sound you can hear through the side of the hive.',
    'A queen can live for several years. A summer worker lives about six weeks.',
    'The first new queen out usually stings her unhatched rivals in their cells. A queen can sting again and again; her sting is smooth.',
  ];
  const lineOf = (): Royal[] => {
    const line = [...save.line];
    // a queen reigning now belongs in it, even from a save from before the tree
    for (const c of loadWorld().cols) {
      const q = c.queen;
      if (q && !line.some((l) => l.id === qKey(c))) line.push({ id: qKey(c), n: q.n, mum: q.mum ?? null, at: c.place ?? 0, day: q.since, col: c.id ?? '', br: breedOf(c) });
    }
    return line;
  };
  // her breed: as written down, or her mother's, or her colony's
  const breedOfRoyal = (l: Royal, line: Royal[]): Breed => {
    for (let r: Royal | undefined = l, k = 0; r && k < 50; r = line.find((x) => x.id === r!.mum), k++) if (r.br) return r.br;
    const c = loadWorld().cols.find((x) => x.id === l.col);
    return c ? breedOf(c) : 'local';
  };
  const depthOf = (l: Royal, line: Royal[]) => { let d = 0; for (let r = line.find((x) => x.id === l.mum); r && d < 50; r = line.find((x) => x.id === r!.mum)) d++; return d; };
  const stillOf = (l: Royal, line: Royal[]) => queenStill(BREEDS[breedOfRoyal(l, line)].col, DOTS[depthOf(l, line) % DOTS.length].col);
  const qKey = (c: Run) => c.queen?.id ?? `q-${c.id}`; // her place in the tree
  const reigningIn = () => new Map(loadWorld().cols.map((c) => [qKey(c), c] as const));
  // every queen, in the order she came, with what's known of her. at: leave that hive's run to the caller
  const reignsOf = (at = ''): Reigned[] => {
    const line = at ? save.line : lineOf(), alive = reigningIn();
    return line.map((l) => {
      const c = alive.get(l.id), q = c?.queen, old = save.reigns.find((r) => r.n === l.n);
      return { l, days: c && q ? Math.max(1, c.day - q.since + 1) : l.days ?? old?.days, raised: q?.raised ?? l.raised ?? old?.raised };
    });
  };
  const inPlace = (at: number) => `${at === 3 ? 'at' : at === 1 ? 'on' : 'in'} ${PLACES[at]?.name ?? 'the meadow'}`;
  /** the first queen, on the wall before there's a day for her to reign: only while the game's starting */
  let newcomer: Royal | null = null;
  /** the family, for the tree */
  const treeQueens = (): TreeQueen[] => {
    const line = newcomer ? [newcomer] : lineOf(), alive = reigningIn(), all: Reigned[] = newcomer ? [{ l: newcomer, days: undefined, raised: undefined }] : reignsOf(), of = new Map(all.map((r) => [r.l.id, r] as const));
    return familyOf(line).map(({ l, gen, root, kin }) => {
      const c = alive.get(l.id), r = of.get(l.id)!, known = knownFor(r, all, !!c), mum = line.find((x) => x.id === l.mum);
      const facts = [r.days && !known.includes('eign') ? `${c ? 'Reigning' : 'Reigned'} ${plural(r.days, 'day')}` : c ? 'Reigning now' : '', mum ? `daughter of Queen ${mum.n}` : ''].filter(Boolean).join(', ');
      return {
        id: l.id, n: l.n, mum: mum?.id ?? null, gen, root: root.id, kin, now: !!c, breed: BREEDS[breedOfRoyal(l, line)].name, dot: DOTS[gen % DOTS.length].col, face: stillOf(l, line), known,
        facts: facts ? `${facts[0].toUpperCase()}${facts.slice(1)}.` : '', days: r.days, flower: OWN[flowerOf(line, l.id)], hung: save.hung.includes(l.id),
      };
    });
  };
  const treeDeps: TreeDeps = {
    still: o.reduceMotion,
    queens: treeQueens,
    records: () => recordsOf(reignsOf()).map((b) => ({ name: b.name, say: b.say, id: b.l.id })),
    totals: () => { const st = save.stats; return `In all: ${plural(st.days, 'day')} held, ${st.honey.toLocaleString('en-GB')} honey, ${plural(st.down, 'raider')} stopped, ${plural(st.raised, 'bee')} raised and ${st.lost.toLocaleString('en-GB')} lost.`; },
    story: (id) => {
      const line = lineOf(), all = reignsOf(), r = all.find((x) => x.l.id === id), hers = save.fallen.filter((f) => queenOf(f, line) === id);
      return { moments: r ? reignStory(r, all, inPlace, hers) : [], bees: hers.map((f) => ({ n: f.n, say: `${plural(f.age, 'day')} old, day ${f.day}. ${f.how}.` })) };
    },
    hang: (id, up) => { save.hung = [...save.hung.filter((x) => x !== id), ...(up ? [id] : [])]; store(save); },
  };
  // ---- the shelf ----
  const shelfDeps: ShelfDeps = {
    still: o.reduceMotion,
    jars: () => save.jars.map((j) => {
      const [saw, of] = j.home;
      return {
        left: leftOf(j), worth: jarsIn(j.n) > (j.sold ?? 0) ? (j.pure ? PURE_BOB : JAR_BOB) : 0,
        look: lookOf(j), name: j.name, say: j.say, pure: !!j.pure, bar: j.mix ? mixBar(j.mix) : '', flowers: j.mix ? mixSay(j.mix, 4) : '',
        honey: j.n ? `${jarsIn(j.n) ? `${inJars(j.n)}, ` : ''}${j.n}g${save.jars.length > 1 && biggest(save.jars) === j ? ', your biggest harvest' : ''}${j.sold ? `. ${j.sold} sold` : ''}` : 'None',
        by: `Queen ${j.q}'s bees, ${inPlace(j.at)}`, taken: `Day ${j.day}`, winter: saw === of ? `All ${of} bees survived winter` : `${saw} of ${of} bees survived winter`,
      };
    }),
    // whose harvest is next, so there's always something to look forward to
    soon: () => [...loadWorld().cols].sort((a, b) => Number(!!b.due) - Number(!!a.due) || nightsTo(a.day) - nightsTo(b.day)).slice(0, 4).map((c) => ({ name: herName(c), say: seasonSay(c), ripe: !!c.due || isHarvest(c.day) })),
    summary: () => {
      const all = save.jars, top = biggest(all);
      return `${all.length ? `${plural(all.length, 'harvest')}, ${all.reduce((a, j) => a + j.n, 0).toLocaleString('en-GB')}g of honey.${top && all.length > 1 ? ` The biggest was ${inJars(top.n)}, under Queen ${top.q}.` : ''}`
        : "Nothing on the shelf yet. Every hive has a harvest after 7 days, and a jar to fill. If you're at another hive that night, it waits for you."}${save.gifts.length ? ` They've got the family ${listOf(GIFTS.filter((g) => has(g.key)).map((g) => g.name.toLowerCase().replace(/^(caucasian|sicilian)/, (m) => m[0].toUpperCase() + m.slice(1))))}.` : ''}`;
    },
    // the 15 there are to collect, and where to look for the rest
    pure: () => collection(save.jars).map((c) => {
      const known = save.guide.includes(c.key), at = PLACES.filter((pl, i) => save.places.includes(i) && pl.flowers.includes(c.key)).map((pl) => pl.short), nm = plain(c.key);
      return { name: known || c.pure ? nm[0].toUpperCase() + nm.slice(1) : 'Not found yet', col: c.col, got: c.pure, say: c.pure ? 'Pure' : c.best ? `Best ${pct(c.best)}%` : at.length ? at.join(', ') : 'Somewhere new' };
    }),
    sell: (i) => {
      const j = save.jars[i];
      if (!j || jarsIn(j.n) <= (j.sold ?? 0)) return;
      j.sold = (j.sold ?? 0) + 1; save.bob += j.pure ? PURE_BOB : JAR_BOB;
      store(save);
      toast(`Sold. You have ${save.bob} bob`);
    },
    pureSay: () => ({ count: `${pureSoFar(save.jars)} of ${HONEYS.length}`, how: `Get ${PURE * 100}% of a season's honey from one flower and fill a jar. It's worth more at the harvest.` }),
  };
  // ---- the post ----
  /** the newest from Finders Keepers: 1 for every 7 days played */
  const edition = () => editionAt(save.stats.days, SEASON);
  const postDeps: PostDeps = {
    still: o.reduceMotion,
    letters: () => [
      ...postFor({ jars: save.jars.length, ruins: save.ruins.length }).map((l) => ({ ...l, fresh: !save.post.includes(l.key) })),
      ...(edition() > save.poster ? [{ key: 'poster', from: 'Finders Keepers', sign: '', text: [], fresh: true, poster: edition() }] : []),
    ],
    pin: (n) => {
      save.poster = n; store(save);
      closeBook(); shedDraw();
      // once you're back from the bench, round to where it's gone up
      setTimeout(() => { if (views.at.sheet === 'pause') void shed.see('[data-shed-poster]').then(() => foley.pin()); }, o.reduceMotion ? 0 : 520);
    },
    read: (key) => { if (key !== 'poster' && !save.post.includes(key)) { save.post.push(key); store(save); } },
  };
  // Up close to 1 of them. From the shed you move in to it, and back out again (`near` in shed.ts)
  const pageEl = (tab: string) => $(`[data-page="${tab}"]`);
  // ---- “Finders Keepers” ----
  const foley = createFoley(() => (music.on ? song.ctx : null));
  const shopDeps: FindersDeps = {
    when: () => editionOf(save.poster || 1).when, still: o.reduceMotion, foley, bob: () => save.bob,
    goods: () => Object.fromEntries(GOODS.map((g) => {
      const sent = save.sent?.keys.includes(g.key) ? (orderIn() ? 'It\'s at the door' : 'On its way') : '', f = save.up.floor;
      return [g.key, { has: sent || (isHive(g.key) ? (hiveLocked(g.key) ? '' : "You've got one") : g.key === 'floor' && f > 1 ? "You've got the best" : g.key === 'suit' && save.suit ? "You've got one" : ''),
        ...(g.key === 'floor' && f === 1 ? { price: 10, say: 'A finer mesh than the one you\'ve got. Mites build up 60% slower with it, in every hive you have.' } : {}) }];
    })),
    waiting: () => (!save.sent ? '' : orderIn() ? "Your last order's here. It's by the door." : 'Your order comes tomorrow morning.'),
    send: (keys) => {
      const goods = shopDeps.goods(), cost = keys.reduce((n, k) => n + (goods[k]?.price ?? goodOf(k)!.price), 0);
      if (cost > save.bob) return;
      if (save.sent && orderIn()) { unpack(save.sent.keys); delete save.sent; } // it's yours already
      save.bob -= cost;
      save.sent = { keys: [...(save.sent?.keys ?? []), ...keys], day: save.stats.days };
      store(save);
    },
  };
  const finders = createFinders(pageEl('shop'), shopDeps);
  const pages: Record<string, Page> = { shop: finders, pics: createQueensWall(pageEl('pics'), treeDeps), line: createTree(pageEl('line'), treeDeps), jars: createShelf(pageEl('jars'), shelfDeps), guide: createNotebook(pageEl('guide'), noteDeps), post: createPost(pageEl('post'), postDeps), poster: createPoster(pageEl('poster'), { up: () => save.poster || (arrival.on && arrival.pinned ? 1 : 0) }) };
  const SHED_ITS: Record<string, string> = { pics: '[data-far="pics"]', line: '[data-far="line"]', jars: '[data-far="jars"]', guide: '[data-pause-guide]', post: '[data-shed-post]', poster: '[data-shed-poster]', shop: '[data-shed-shop]' };
  // ---- the start of the game (hive/arrival.ts) ----
  let meadowN = 0;
  const arrival = createArrival(SHEETS.arrive, {
    still: o.reduceMotion, room: elPause, shed: { ...shed, draw: shedDraw }, hive: setHiveLook, foley, drawn: () => meadowN,
    hang: (n) => { newcomer = { id: 'new', n, mum: null, at: 0, day: 1, col: '', br: 'buckfast' }; for (const k of ['pics', 'line']) pages[k].far?.($(`[data-far="${k}"]`)); },
  });
  let nearing = false; // on the way up to something, or back from it
  /** the catalogue's in your hands, with the shed behind it */
  const inHand = (yes: boolean) => { elColony.classList.toggle('is-held', yes); elPause.classList.toggle('is-near', yes); elPause.inert = yes; shed.lend('catalogue', yes); };
  const openBook = (tab: string, at = '') => {
    if (nearing) return;
    bookTab = tab;
    const it = SHED_ITS[tab], fromShed = views.at.sheet === 'pause';
    for (const t of Object.keys(pages)) pageEl(t).hidden = t !== tab;
    views.open({ height: views.at.height, sheet: 'book' });
    $('[data-colony-back] span').textContent = views.from?.sheet === 'pause' ? 'Shed' : 'Back';
    // a flower you've just found opens at its page. Otherwise it's the contents
    pages[tab].open(at);
    if (tab === 'shop' && fromShed) { // that's picked up off the bench, so the shed stays where it is
      const from = shed.corners('catalogue', ON_BENCH); // before it's gone
      inHand(true);
      const up = finders.lift(from);
      if (up) { nearing = true; void up.then(() => { nearing = false; }); }
      return;
    }
    if (fromShed) foley.lift();
    if (fromShed && !o.reduceMotion) { nearing = true; elColony.classList.add('is-moving'); void shed.near($(it), pageEl(tab), pages[tab].spot?.() ?? null).then(() => { nearing = false; elColony.classList.remove('is-moving'); }); }
  };
  // out of the book, the apiary or a hive, a step at a time, the way you came
  const closeBook = () => {
    if (nearing || pages[bookTab].back()) return;
    if (elColony.classList.contains('is-held')) {
      const down = () => { nearing = false; inHand(false); views.back(); $('[data-resume]').focus({ preventScroll: true }); };
      const gone = finders.lift(shed.corners('catalogue', ON_BENCH), true);
      if (gone) { nearing = true; void gone.then(down); } else down();
      return;
    }
    const spot = pages[bookTab].spot?.() ?? null, page = pageEl(bookTab), to = views.back();
    if (to.sheet === 'pause') {
      foley.drop();
      $('[data-resume]').focus({ preventScroll: true });
      if (!o.reduceMotion) { nearing = true; elColony.classList.add('is-moving'); void shed.near($(SHED_ITS[bookTab]), page, spot, true).then(() => { nearing = false; elColony.classList.remove('is-moving'); }); }
    }
    else if (to.height === 'apiary') { guideNew(); apFocus(); }
    else if (paused && !to.sheet) unpause(); // opened from the meadow with the Guide button: straight back to it
  };
  // the guide, from anywhere in the day: everything stops while you read
  const openGuide = (key = '') => {
    if (paused || !canPause()) return;
    halt();
    openBook('guide', key || (unread().at(-1) ?? '')); // straight to the newest thing
  };

  const { share, shareRun } = createShare({ hud, reduceMotion: o.reduceMotion, places: PLACES, run: () => ({ day, queen, place, peak, keeper, breed, hiveKind, tally, lastFoe, colId, save }) });

  // ---------------- prizes: what a glowing hornet carries ----------------
  const prizes = (): Prize[] => [
    { label: '+3 bees', apply: () => setSwarm(swarm.length + 3) },
    { label: '+5 bees', apply: () => setSwarm(swarm.length + 5) },
    { label: 'More venom', apply: () => { venomBonus += VENOM_UP; venom = venomCap(); dry = false; } },
    { label: 'Quicker venom', apply: () => { venomFill *= 1.3; } },
    { label: 'Faster stings', apply: () => { fireEvery = Math.max(0.15, fireEvery * 0.85); } },
    { label: 'Sharper stings', apply: () => { dmg *= 1.3; } },
    { label: 'Heat +50%', apply: () => { heat = Math.min(1, heat + 0.5); } },
    { label: 'Hive +2', apply: () => { hiveHp = Math.min(HIVE_HP, hiveHp + 2); } },
  ];
  const pickPrize = (): Prize => {
    const all = prizes();
    if (hiveHp <= 6 && Math.random() < 0.4) return all[7];
    return all[Math.floor(Math.random() * (hornetsOut() ? 7 : 6))]; // heat is no use until the hornets come
  };
  const tagSprite = (label: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(20, 12, 4, 0.72)';
    g.beginPath();
    g.roundRect(6, 14, 500, 100, 50);
    g.fill();
    g.strokeStyle = 'rgba(255, 206, 110, 0.95)';
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = '#ffe2a0';
    g.font = '800 70px "Big Shoulders Display", Archivo, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label.toUpperCase(), 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    s.scale.set(2.2, 0.55, 1);
    s.renderOrder = 20;
    scene.add(s);
    return s;
  };
  const glowSprite = () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: new THREE.Color(2.2, 1.5, 0.5), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    s.scale.setScalar(2.2);
    scene.add(s);
    return s;
  };
  const dropSprites = (e: Enemy) => {
    for (const s of [e.tag, e.glow]) {
      if (!s) continue;
      scene.remove(s);
      if (s.material.map !== puffTex) s.material.map?.dispose();
      s.material.dispose();
    }
    e.tag = e.glow = undefined;
  };

  // ---------------- enemies ----------------
  // they come in from angle `a` (0 = straight down the meadow), from far off:
  // furthest straight ahead, where the meadow runs to the horizon
  const spawnDist = (a: number) => 24 + 18 * Math.cos(Math.min(Math.abs(a), 1.5));
  // gentle for the first few days, then it bites, up to the harvest. Every
  // spring it eases off, and builds to a harder harvest (`raidOf`)
  // a swarm to a new place costs half the bees and every defence, so the
  // hornets there ease off a little to match
  const dd = () => Math.max(1, raidOf(day) - moves * 2);
  const late = () => Math.max(0, dd() - 4);
  const tough = () => 1 + (dd() - 1) * 0.25 + late() ** 2 * 0.08 + time / 240;
  const pace = () => 1 + Math.min(0.9, (dd() - 1) * 0.08);
  const makeEnemy = (kind: Enemy['kind'], x: number, z: number, extra: Partial<Enemy> = {}) => {
    if (enemies.length >= MAX_ENEMY) return null;
    const tg = tough(), pc = pace();
    const b = kind === 'giant'
      ? { hp: Math.round(90 * tg), r: 1.0, scale: 2.4, v: 2.2 }
      : kind === 'scout'
        ? { hp: Math.max(1, Math.round(tg)), r: 0.34, scale: 0.75, v: 5 * pc }
        : kind === 'prize'
          ? { hp: Math.round(10 * tg), r: 0.5, scale: 1.25, v: 2.4 * pc }
          : kind === 'wasp'
            ? { hp: Math.max(1, Math.round(1.5 * tg)), r: 0.32, scale: 0.6, v: (3.8 + Math.random() * 0.8) * pc }
            : kind === 'euro'
              ? { hp: Math.round(7 * tg), r: 0.58, scale: 1.3, v: (2.3 + Math.random() * 0.4) * pc }
          : { hp: Math.round(3 * tg), r: 0.45, scale: 1, v: (3.2 + Math.random() * 0.8) * pc };
    const e: Enemy = { kind, x, z, t: Math.random() * 6, weave: kind === 'scout' ? 1 : kind === 'prize' ? 0.6 : 0, hit: 0, alive: true, hpMax: b.hp, hx: 0, hz: 1, ...b, ...extra };
    if (kind === 'prize') {
      e.prize = pickPrize();
      e.tag = tagSprite(e.prize.label);
      e.glow = glowSprite();
    }
    enemies.push(e);
    if (phase === 'defend' && kind !== 'prize') { const k = kind === 'scout' ? 'hornet' : kind; today.came[k] = (today.came[k] ?? 0) + 1; }
    if (kind === 'hornet' || kind === 'euro' || kind === 'wasp') found(kind);
    return e;
  };
  const spawn = (kind: Enemy['kind'], a: number, extraDist = 0, extra: Partial<Enemy> = {}) => {
    const d = spawnDist(a) + extraDist;
    return makeEnemy(kind, Math.sin(a) * d, -Math.cos(a) * d, extra);
  };
  const randA = (k = 1) => (Math.random() * 2 - 1) * COME * k;
  // what comes, in the days: the place's own mix
  // what comes, in the days: wasps alone at first, then the place's own mix,
  // always with some wasps in it, and the European hornet only from EURO_DAY
  const hornetsOut = () => day >= HORNET_DAY;
  const foeMix = (): Partial<Record<Foe, number>> => {
    if (day < HORNET_DAY) return { wasp: 1 };
    const m: Partial<Record<Foe, number>> = { ...PLACES[place].foes };
    if (day < EURO_DAY) delete m.euro;
    else m.euro = Math.max(m.euro ?? 0, 0.25);
    m.wasp = Math.max(m.wasp ?? 0, 0.3);
    const sum = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
    for (const k of Object.keys(m) as Foe[]) m[k] = m[k]! / sum;
    return m;
  };
  // today's, most first
  const foesToday = () => { const m = foeMix(); return (Object.keys(m) as Foe[]).sort((a, b) => m[b]! - m[a]!); };
  const foe = (): Enemy['kind'] => {
    const mix = foeMix();
    let r = Math.random();
    for (const k of Object.keys(mix) as Foe[]) if ((r -= mix[k]!) <= 0) return k;
    return 'wasp';
  };
  // small, fast, weaving ones: hornet scouts once the hornets are out, wasps before
  const scout = (a: number, extraDist = 0) => (hornetsOut() ? spawn('scout', a, extraDist) : spawn('wasp', a, extraDist, { weave: 0.8 }));
  // a giant every third day once the hornets are out, then every day from day 7
  // the heat ball is the bees' answer to hornets, so it turns up with them, and only for the afternoon
  const heatOn = () => phase === 'defend' && hornetsOut();
  const bossToday = () => giantOn(day);
  // each wave says what it is and where it's coming from, and a marker rides
  // over its front runner (or sits at the screen's edge, pointing) until it's close
  let waveMsg = '', waveMsgT = 0;
  let sunAt = 0, fightT = 0; // how far down the little sun is, and how long this fight's been on
  type Incoming = { e: Enemy; el: HTMLElement; w: number; h: number; meet?: Enemy[] }; // meet: a new kind's first wave, so its name stays with it all the way in
  const incoming: Incoming[] = [];
  const tagged = new Set<Enemy['kind']>(); // kinds that have had their 'after the honey' line this afternoon
  const AFTER_TAG: Partial<Record<Enemy['kind'], string>> = { wasp: 'After the honey', hornet: 'After your bees', euro: 'After your guard posts' };
  const dropIncoming = (i: number) => { incoming[i].el.remove(); incoming.splice(i, 1); };
  const callWave = (es: Enemy[], where: string, leads: number[], meet = false) => {
    if (!es.length) return;
    const count = new Map<Enemy['kind'], number>();
    es.forEach((e) => count.set(e.kind, (count.get(e.kind) ?? 0) + 1));
    const parts = [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${WHO[k][n === 1 ? 0 : 1]}`);
    const what = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
    waveMsg = `Wave ${wavesDone + 1} of ${waves}: ${what}, ${where}`;
    waveMsgT = 4;
    const top = [...count].sort((a, b) => b[1] - a[1])[0][0];
    for (const i of leads) {
      const e = es[i];
      if (!e) continue;
      const el = document.createElement('div');
      el.className = `hg-incoming is-${top}`;
      const g = !tagged.has(top) && (meet || !oneSlot.matches) && AFTER_TAG[top] ? GUIDE.find((x) => x.key === top) : undefined;
      el.innerHTML = `<span>${g ? photo(g) : ''}<b>${meet && g ? g.name : `${count.get(top)} ${WHO[top][count.get(top) === 1 ? 0 : 1]}`}${g ? `<small>${AFTER_TAG[top]}</small>` : ''}</b></span><i></i>`;
      if (g) el.classList.add('is-rich');
      // on a phone it's only which way and how many, once you've met them
      const brief = !meet && oneSlot.matches;
      if (brief) { el.classList.add('is-brief'); el.querySelector('b')!.textContent = String(count.get(top)); }
      elWorld.appendChild(el);
      const sp = el.firstElementChild as HTMLElement;
      // its page in the guide's a tap away
      const page = top === 'scout' ? 'hornet' : top;
      if (!brief && GUIDE.some((x) => x.key === page)) {
        sp.classList.add('is-link');
        sp.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        sp.addEventListener('click', (ev) => { ev.stopPropagation(); found(page); openGuide(page); });
      }
      incoming.push({ e, el, w: sp.offsetWidth, h: sp.offsetHeight, meet: meet ? es : undefined });
    }
    if (leads.length) tagged.add(top);
  };
  // a kind you've not faced before (going by the days you've held, in any
  // colony) leads its first afternoon: one file near the middle, slow, by name
  const FIRST_DAY: Record<Foe, number> = { wasp: 1, hornet: HORNET_DAY, euro: EURO_DAY };
  const MEET_PACE = 0.6;
  const newFoe = () => foesToday().find((k) => save.bestDay < FIRST_DAY[k] && !tagged.has(k));
  const formation = () => {
    wave++;
    const meet = newFoe();
    const n0 = enemies.length;
    let where = '', leads: number[] = [];
    const many = Math.round(raidOf(day)), n = Math.min(30, 1 + many + Math.floor(late() * 1.5) + wavesDone * 2);
    const kind = Math.random();
    if (meet || kind < 0.3 || wave < 2) {
      // a file down one line
      const a = randA(meet ? 0.4 : 1);
      const f = meet ?? foe();
      for (let i = 0; i < n; i++) { const e = spawn(f, a + (Math.random() - 0.5) * 0.06, i * 1.5); if (meet && e) e.v *= MEET_PACE; }
      where = Math.abs(a) < 0.2 ? 'straight down the meadow' : a < 0 ? 'from the left' : 'from the right';
      leads = [0];
    } else if (kind < 0.52) {
      // from both sides at once
      const a = 0.35 + Math.random() * (COME - 0.35);
      const f = foe();
      for (let i = 0; i < n; i++) spawn(f, (i % 2 ? a : -a) + (Math.random() - 0.5) * 0.06, Math.floor(i / 2) * 1.5);
      where = 'from both sides';
      leads = n > 1 ? [0, 1] : [0];
    } else if (kind < 0.74) {
      // a line right across
      for (let i = 0; i < n; i++) spawn(foe(), -COME + (i / Math.max(1, n - 1)) * COME * 2, (i % 3) * 1.2);
      where = 'in a line right across';
      leads = [Math.floor(n / 2)];
    } else {
      // scouts: small, fast, weaving, from all over
      for (let i = 0; i < n + 3; i++) scout(randA(), Math.random() * 8);
      where = 'from all over';
    }
    callWave(enemies.slice(n0), where, leads, !!meet);
    // later days, scouts slip in round the edges while the swarm's busy
    if (many >= 5) for (let i = 0; i < many - 3; i++) scout((i % 2 ? 1 : -1) * COME * (0.7 + Math.random() * 0.3), 3 + Math.random() * 6);
    return !!meet;
  };

  // ---------------- effects ----------------
  const burst = (x: number, y: number, z: number, n: number, hex: string, sp = 3) => {
    col.set(hex);
    for (let i = 0; i < n && sparks.length < MAX_SPARK; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, s = sp * (0.3 + Math.random());
      sparks.push({ x, y, z, vx: Math.cos(a) * Math.cos(b) * s, vy: Math.sin(b) * s + 1, vz: Math.sin(a) * Math.cos(b) * s, life: 0, max: 0.4 + Math.random() * 0.4, col: col.clone() });
    }
  };
  // the colony's names: a newborn gets one nobody in the swarm has
  const newWorker = (born = day): Worker => {
    const taken = new Set(swarm.map((b) => b.w.n));
    const free = NAMES.filter((x) => !taken.has(x));
    return { n: free.length ? pick(free) : `${pick(NAMES)} ${['II', 'III', 'IV'][Math.floor(Math.random() * 3)]}`, t: Math.floor(Math.random() * TRAITS.length), born, life: Math.round((32 + Math.random() * 14) * (1 - mites / 250)), held: 0 };
  };
  // queens are named like royals: a name that's been used before gets a numeral
  const newQueen = (born: number, mum: string | null = null): Queen => {
    const used = (x: string) => save.line.filter((l) => l.n === x || l.n.startsWith(`${x} `)).length;
    const least = Math.min(...QUEEN_NAMES.map(used));
    const nm = pick(QUEEN_NAMES.filter((x) => used(x) <= least + 1));
    const k = used(nm);
    return { n: nm + (NUMERALS[k] ?? ` ${k + 1}`), born, since: day, raised: 0, id: newId(), mum };
  };
  // into the family tree, once she's really reigning somewhere
  const enrol = (q: Queen, col: string, at = place, on = day) => {
    if (!q.id || save.line.some((l) => l.id === q.id)) return;
    save.line.push({ id: q.id, n: q.n, mum: q.mum ?? null, at, day: on, col, br: breed, deeds: deeds0(on, true) });
  };
  let colId = '', moveTo = 0;
  let tally = tally0();
  // a day's numbers into this run's tally
  const addTally = (x: Partial<Stats>) => {
    Object.entries(x).forEach(([k, v]) => { tally[k as Exclude<keyof Stats, 'alone'>] += v ?? 0; });
    Object.entries(today.came).forEach(([k, n]) => { tally.came[k] = (tally.came[k] ?? 0) + n; });
  };
  let queen: Queen = null as unknown as Queen;
  let reserve: Worker[] = []; // a saved roster, waiting to fly again
  const remember = (w: Worker, how: string) => {
    save.fallen.unshift({ n: w.n, age: Math.max(0, day - w.born), day, how, at: place, col: colId, q: queen?.id });
    save.fallen.length = Math.min(save.fallen.length, 500);
  };
  const endReign = (how: string) => {
    if (!queen) return;
    save.reigns.unshift({ n: queen.n, days: Math.max(1, day - queen.since + 1), raised: queen.raised, how });
    save.reigns.length = Math.min(save.reigns.length, 12);
    reignOver(queen, how, day);
  };
  const setSwarm = (n: number, how = '') => {
    n = Math.max(0, Math.min(MAX_SWARM, Math.round(n)));
    while (swarm.length < n) {
      // new bees come out of the hive
      swarm.push({ x: (Math.random() - 0.5) * 0.4, z: -0.9, y: 0.4, ...slotOf(swarm.length), ph: Math.random() * 6, yaw: 0, f: null, hop: 0, landed: false, w: reserve.shift() ?? newWorker() });
    }
    while (swarm.length > n) {
      const b = swarm.pop()!;
      burst(b.x, FLY, b.z, 10, '#e9a21a');
      if (how) remember(b.w, how);
    }
    peak = Math.max(peak, swarm.length + 1);
  };
  const stopped = () => { today.down++; if (phase === 'defend') { today.downPM++; if (sighted() && focusT <= 0) sharpEye = Math.min(1, sharpEye + 0.004); } };
  /** by: the outpost that did it, if it wasn't the swarm */
  const kill = (e: Enemy, by?: Tower) => {
    if (by && phase === 'defend') by.kills = (by.kills ?? 0) + 1;
    if (e === mark) mark = null;
    e.alive = false;
    lastX = e.x; lastZ = e.z;
    song.down(e.kind, e.x, by?.kind === 'trap');
    stopped();
    const big = e.kind === 'giant';
    burst(e.x, FLY, e.z, big ? 70 : e.kind === 'prize' ? 40 : 14, e.kind === 'prize' ? '#ffd27a' : '#f1c040', big ? 7 : 3);
    const n = big ? 18 : e.kind === 'prize' ? 5 : e.kind === 'scout' ? (Math.random() < 0.4 ? 1 : 0) : 1;
    for (let i = 0; i < n && drops.length < MAX_DROP; i++) drops.push({ x: e.x, z: e.z, y: FLY, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, spin: Math.random() * 6 });
    heat = Math.min(1, heat + (big ? 0.3 : 0.01) * (1 + save.up.heat * 0.2));
    if (big) { shake = 0.6; toast('Giant hornet down', false, true); }
    if (e.prize) { e.prize.apply(); toast(e.prize.label); }
    dropSprites(e);
  };
  const lose = (x: number, z: number) => {
    if (P.inv > 0) return;
    if (swarm.length === 0) { P.inv = 0.8; shake = Math.max(shake, 0.25); return; } // the lead bee is knocked about, but carries on
    let bi = 0, bd = 1e9;
    swarm.forEach((b, i) => { const d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < bd) { bd = d; bi = i; } });
    const b = swarm.splice(bi, 1)[0];
    reslot();
    today.lost++;
    remember(b.w, LOST);
    burst(b.x, FLY, b.z, 12, '#e9a21a');
    P.inv = 0.3;
    shake = Math.max(shake, 0.2);
  };
  const hitHive = (e: Enemy) => {
    const harm = e.kind === 'giant' ? 4 : e.kind === 'wasp' ? 0.6 : e.kind === 'euro' ? 1.5 : 1;
    hiveHp = Math.max(0, hiveHp - harm * (reducer ? (e.kind === 'wasp' ? 0.2 : 0.5) : 1) * (trait('wbc') ? 0.85 : 1)); // a WBC's double walls
    lastFoe = e.kind === 'wasp' ? 'wasps' : 'hornets';
    today.inside++;
    // a wasp is after the honey: each one that gets in takes some, fewer past a narrow entrance
    if (e.kind === 'wasp') {
      const take = Math.min(reducer ? 1 : 3, Math.max(0, purse()));
      if (take > 0) {
        honey -= take;
        today.stolen += take;
        if (!oneSlot.matches) float(`-${take} honey`, 0, 1.6, 0, 'is-bad'); // on a phone the count up top flashes instead
        bump(elHoney.parentElement!, false);
      }
    }
    song.inside();
    hiveHit = 0.5;
    shake = Math.max(shake, 0.45);
    burst(e.x, 0.9, e.z, 24, '#f0a92a', 3);
    e.alive = false;
    dropSprites(e);
    if (hiveHp <= 0 && queens > 0 && phase === 'defend') {
      // the hive's lost, but there's a spare queen in the nuc: her bees carry on
      queens--;
      endReign(`The ${lastFoe} took the hive`);
      queen = newQueen(day - 4 - Math.floor(Math.random() * 10), queen.id ?? null);
      enrol(queen, colId);
      hiveHp = HIVE_HP * 0.5;
      for (const o2 of enemies) if (o2.alive && Math.hypot(o2.x, o2.z) < 6) { o2.alive = false; stopped(); burst(o2.x, FLY, o2.z, 8, '#f1c040'); }
      shake = 0.7;
      toast(`The hive fell. Queen ${queen.n} takes over`, true, true);
    } else if (hiveHp <= 0) gameOver();
  };

  // ---------------- defences ----------------
  // a post that's grown up looks it: embers round the ballers, a long board for the
  // foragers to come and go from, and a second storey and a gold crown for a queen
  const growPost = (g: THREE.Group, form: Form) => {
    const hoop = (r: number, y: number, m: THREE.Material, w = 0.045) => { const h = new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 40), m); h.rotation.x = Math.PI / 2; h.position.y = y; g.add(h); };
    if (form === 'heat') {
      const ember = new THREE.MeshStandardMaterial({ color: '#c8431a', roughness: 0.5, emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 1.1 });
      hoop(0.53, 0.2, ember); hoop(0.45, 0.36, ember); hoop(0.3, 0.5, ember);
    } else if (form === 'forage') {
      const wood = new THREE.MeshStandardMaterial({ color: '#e8dfc8', roughness: 0.7 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.62), wood);
      board.position.set(0, 0.1, -0.72);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.36, 4), new THREE.MeshStandardMaterial({ color: '#6f8f9c', roughness: 0.75 }));
      roof.position.y = 0.76; roof.rotation.y = Math.PI / 4;
      g.add(board, roof);
    } else {
      const top = skep(0.38), gold = new THREE.MeshStandardMaterial({ color: '#f5b942', roughness: 0.25, metalness: 0.85, emissive: new THREE.Color('#5a3a06') });
      top.position.y = 0.55;
      g.add(top);
      hoop(0.6, 0.12, gold); hoop(0.2, 0.98, gold, 0.035);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.17, 8), gold); p.position.set(Math.cos(a) * 0.2, 1.07, Math.sin(a) * 0.2); g.add(p); }
    }
  };
  const patchR = (lvl: number) => 1.4 + (lvl - 1) * 0.5 + (lvl > 2 ? 0.4 : 0);
  const towerObj = (kind: TowerKind, lvl: number, form?: Form) => {
    const g = new THREE.Group();
    if (kind === 'guard') {
      g.add(skep(0.42 + lvl * 0.05));
      if (form) growPost(g, form);
    } else if (kind === 'patch') {
      const r = patchR(lvl);
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: '#8a4a16', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85, emissive: new THREE.Color('#3a1a04') }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.03;
      g.add(m);
    } else {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.85, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe6f0', transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      glass.position.y = 0.45;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#b07a2a', roughness: 0.5, metalness: 0.4 }));
      lid.position.y = 0.9;
      g.add(glass, lid);
    }
    return g;
  };
  const placeTower = (slot: number, kind: TowerKind, lvl: number, form?: Form, q?: string, k = towers.find((t) => t.slot === slot)?.k ?? 0) => {
    const old = towers.findIndex((t) => t.slot === slot);
    if (old >= 0) { scene.remove(towers[old].obj); towers.splice(old, 1); }
    const obj = towerObj(kind, lvl, form);
    obj.position.set(SLOTS[slot].x, 0, SLOTS[slot].z);
    scene.add(solidly(obj));
    const t: Tower = { slot, kind, lvl, cd: Math.random() * 0.5, caught: 0, obj, form, q, k, hp: holdsOf(lvl, form) };
    if (kind === 'trap') {
      // the jar fills with what it catches
      t.fill = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 18), new THREE.MeshStandardMaterial({ color: '#d98a1c', roughness: 0.3, emissive: new THREE.Color('#4a2400') }));
      t.fill.position.y = 0.06;
      t.fill.scale.y = 0.02;
      obj.add(t.fill);
    }
    towers.push(t);
    return t;
  };
  /** torn down: the skep's on its side in the grass, and nobody's in it until it's mended */
  const tearDown = (t: Tower) => { t.broke = true; t.hp = 0; t.ball = undefined; t.out = undefined; t.dart = undefined; t.on = undefined; t.obj.rotation.set(0.25, t.slot, 0.5); t.obj.scale.set(1.15, 0.5, 1.15); holds[t.slot].visible = false; };
  /** something's at a guard post */
  const gnaw = (t: Tower, n: number) => {
    const was = t.hp, full = holdsOf(t.lvl, t.form), s = SLOTS[t.slot];
    t.hp -= n;
    if (Math.floor(was / 3) !== Math.floor(t.hp / 3)) burst(s.x, 0.5, s.z, 4, '#d9a441', 2); // straw
    if (t.hp > 0) {
      const ring = holds[t.slot], k = t.hp / full;
      ring.visible = true;
      (ring.geometry as THREE.BufferGeometry).setDrawRange(0, Math.max(1, Math.ceil(48 * k)) * 6);
      (ring.material as THREE.MeshBasicMaterial).color.set(k < 0.35 ? '#ff5a3c' : '#f5b942');
      return;
    }
    postFx.ball(towers.indexOf(t), 0, 0, 0, 0, -1);
    tearDown(t);
    today.broke++;
    burst(s.x, 0.5, s.z, 40, '#d9a441', 4);
    shake = Math.max(shake, 0.4);
    song.inside();
    toast(`${t.form ? postName(t.form, t.q) : 'A guard post'} ${t.form === 'heat' || t.form === 'forage' ? 'are' : 'is'} down. Mend it at midday`, true);
  };
  /** the guard post a raider that's after them goes for: the nearest still up */
  const preyOf = (e: Enemy) => {
    let best: Tower | null = null, bd = 1e9;
    if (phase === 'defend' && BITE[e.kind]) for (const t of towers) {
      if (t.kind !== 'guard' || t.broke) continue;
      const d = (SLOTS[t.slot].x - e.x) ** 2 + (SLOTS[t.slot].z - e.z) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  };
  const trapCap = (t: Tower) => 3 + (t.lvl - 1) * 2;
  /** the spare queen who lives in a post */
  const moveIn = () => { queens--; return newQueen(day - 7, queen.id ?? null).n; };
  const clearTowers = () => { holds.forEach((m) => { m.visible = false; }); towers.forEach((t) => scene.remove(t.obj)); towers.length = 0; };

  // ---------------- the morning's flowers ----------------
  growPatches();

  // ---------------- the waggle dance ----------------
  // How bees tell each other where the flowers are. A forager back from a
  // patch runs straight, waggling, in the patch's direction, then loops back
  // round to the start, one side then the other: a figure of eight. The
  // longer the waggle run, the further away the patch. Real bees dance it on
  // the comb, relative to the sun; this one dances it on the grass in front
  // of the swarm, and leaves a trail of pollen so it can be read.
  const DANCE_LAP = 1.5;
  const DANCE_LAPS = 3;
  // read: -1 nothing to read, 0 waiting for you, 1 read right. ox/oz: where
  // the swarm was when the first waggle run finished, to judge which way it went
  const dance = { on: false, t: 0, x: 0, z: 0, ux: 0, uz: -1, L: 1, wag: 3, patch: -1, lx: 0, lz: 0, beam: -1, bx: 0, bz: 0, bd: 0, read: -1, ox: 0, oz: 0, after: 0 };
  // A dance has to be earned: the bees find flowers for themselves, and one of
  // them has something to dance about. She flies out in front, waggling, till
  // the swarm stops in the air for her (HOVER seconds, away from flowers). 1 at
  // a time, and flowers she danced them to don't count, so waiting gets nobody
  // anywhere: it's explore, dance, explore
  const HOVER = 2;
  let hoverT = 0;
  const her = { on: 0, x: 0, y: FLY, z: 0, spark: 0 }; // the one with something to say
  let nextDance = 0, dances = 0, drank = 0, misread = 0;
  const READ_COS = Math.cos((35 * Math.PI) / 180); // within 35° of the waggle run counts: it is foreshortened, seen from behind
  const READ_GO = 4; // how far the swarm has to go before it counts as having picked a way
  const startDance = () => {
    // the best patch going: what's left in it, how rich the flower is in nectar
    // and pollen, and how far it is. Foragers dance hardest for the best ones
    let best = -1, top = 0;
    patches.forEach((pt, i) => {
      const d = Math.hypot(pt.x - P.x, pt.z - P.z);
      if (pt.n <= 0 || d <= pt.r + 1) return;
      const sp = SPECIES[pt.sp];
      const worth = (pt.n * sp.nectar * (1 + sp.pollen * 2) * (pt.known ? 1 : 1.25)) / (1 + d / 25);
      if (worth > top) { top = worth; best = i; }
    });
    if (best < 0) return false;
    const pt = patches[best];
    // past the swarm as the camera sees it, clear of the lead bee and the hive
    const cx = P.x - camera.position.x, cz = P.z - camera.position.z, cl = Math.hypot(cx, cz) || 1;
    Object.assign(dance, { on: true, t: 0, patch: best, x: P.x + (cx / cl) * 3.5, z: P.z + (cz / cl) * 3.5, beam: -1, read: -1, after: 0 });
    const dx = pt.x - dance.x, dz = pt.z - dance.z, d = Math.hypot(dx, dz) || 1;
    dance.ux = dx / d; dance.uz = dz / d;
    dance.L = 0.55 + d * 0.028;
    dance.wag = Math.round(THREE.MathUtils.clamp(d / 5, 2, 8));
    dance.bd = d;
    dance.lx = dance.x; dance.lz = dance.z;
    track.on = false; // a new dance, a new way
    if (dances++ === 0 && !learned('dance') && !coach) toast("A forager's dancing. The waggle run points to the flowers. A longer run means they're further away.", true);
    found('dance');
    return true;
  };
  const callDance = () => {
    if (phase !== 'forage' || dance.on || dance.read === 0) return;
    if (waggles <= 0) { toast('Nobody has anything to dance about yet. Find some flowers first'); return; }
    if (!startDance()) { toast('Nothing out there worth dancing for'); hoverT = -8; return; }
    waggles = 0; hoverT = 0;
    storeRun(snapshot());
  };
  // where the dancer is, and which way it faces, `tau` seconds in
  const dancePose = (tau: number) => {
    const { ux, uz, L } = dance, nx = -uz, nz = ux;
    const lap = Math.floor(tau / DANCE_LAP), f = (tau % DANCE_LAP) / DANCE_LAP, side = lap % 2 ? 1 : -1;
    if (f < 0.45) {
      const s = f / 0.45, along = -L / 2 + s * L, lat = Math.sin(s * Math.PI * 2 * dance.wag) * 0.09;
      return { x: dance.x + ux * along + nx * lat, z: dance.z + uz * along + nz * lat, hx: ux, hz: uz, run: true, lat };
    }
    const th = ((f - 0.45) / 0.55) * Math.PI, R = 0.5;
    const ax = -ux * (L / 2) * Math.sin(th) + nx * side * R * Math.cos(th), az = -uz * (L / 2) * Math.sin(th) + nz * side * R * Math.cos(th);
    return { x: dance.x + ux * (L / 2) * Math.cos(th) + nx * side * R * Math.sin(th), z: dance.z + uz * (L / 2) * Math.cos(th) + nz * side * R * Math.sin(th), hx: ax, hz: az, run: false, lat: 0 };
  };
  const trail = (x: number, z: number, hex: string, life: number, y = 0.06) => {
    if (sparks.length >= MAX_SPARK) return;
    sparks.push({ x, y, z, vx: 0, vy: 0.05, vz: 0, life: 0, max: life, col: new THREE.Color(hex), g: 0 });
  };

  // ---------------- the dance's trail ----------------
  // A dance you've read leaves a lane of light from where she danced to the
  // flowers. On it the bees know the way: they ride it, faster, with the
  // chevrons running ahead of them
  const LANE_W = 2.6, LANE_BOOST = 0.9;
  const laneMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uBoost: { value: 0 }, uFade: { value: 0 }, uLen: { value: 10 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uBoost, uFade, uLen; varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float y = vUv.y * uLen;
        float ch = fract((y + x * 1.1) / 1.7 - uT * (0.8 + uBoost * 2.6));
        float chev = smoothstep(0.0, 0.06, ch) * (1.0 - smoothstep(0.2, 0.32, ch)) * (1.0 - smoothstep(0.55, 0.85, x));
        float edge = smoothstep(0.8, 0.94, x) * (1.0 - smoothstep(0.94, 1.0, x));
        float ends = smoothstep(0.0, 1.8, y) * (1.0 - smoothstep(uLen - 2.2, uLen, y));
        float a = (chev * (0.5 + uBoost * 0.5) + edge * (0.45 + uBoost * 0.3) + (1.0 - x) * 0.1) * ends * uFade;
        gl_FragColor = vec4(mix(vec3(1.0, 0.7, 0.22), vec3(1.0, 0.93, 0.62), chev * uBoost), a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const laneGeo = new THREE.PlaneGeometry(1, 1);
  laneGeo.rotateX(-Math.PI / 2);
  laneGeo.translate(0, 0, -0.5); // from its start, out along -z
  const lane = new THREE.Mesh(laneGeo, laneMat); onGrass(lane);
  lane.visible = false;
  lane.renderOrder = 3;
  scene.add(lane);
  const track = { on: false, x: 0, z: 0, ux: 0, uz: -1, len: 0, patch: -1, fade: 0 };
  let boost = 0, boostShown = 0, boostWas = false, boostT = 0;
  const startTrack = (pt: Patch) => {
    const i = patches.indexOf(pt);
    if (i < 0) return;
    const x = dance.x, z = dance.z, dx = pt.x - x, dz = pt.z - z, d = Math.hypot(dx, dz) || 1;
    Object.assign(track, { on: true, x, z, ux: dx / d, uz: dz / d, len: Math.max(2, d - pt.r * 0.5), patch: i });
    lane.position.set(x, 0.09, z);
    lane.rotation.y = Math.atan2(-track.ux, -track.uz);
    lane.scale.set(LANE_W, 1, track.len);
    laneMat.uniforms.uLen.value = track.len;
  };
  // how far onto the lane the swarm is: 1 in the middle of it, 0 off it
  const onLane = () => {
    if (!track.on || phase !== 'forage') return false;
    const rx = P.x - track.x, rz = P.z - track.z, s = rx * track.ux + rz * track.uz;
    return s > -1.2 && s < track.len - 0.3 && Math.abs(rx * track.uz - rz * track.ux) < LANE_W * 0.7;
  };

  // ---------------- the first day's coach ----------------
  // A new player's first go, one thing at a time: a card says what to do and
  // shows the keys (they light up as you press them), a beam of light stands
  // over where to go, and the clock waits while they're at it. It never waits for
  // ever: once they're flying, a morning's lesson left alone for LEAVE seconds
  // starts the clock for good, and one left for DROP goes away. Each day part is
  // taught once per save, and "Skip the tips" drops the lot
  type Step = { kick: string; t: string; s: string; off?: () => string | null; do?: string; done: () => boolean; enter?: () => boolean | void; hold?: boolean; glow?: () => HTMLElement | null; at?: () => Patch | null };
  let coach: { key: string; phase: Phase; steps: Step[]; i: number; t: number; ok: number; wait: number; free?: boolean } | null = null;
  let coachFrom = 0, coachPatch: Patch | null = null, coachGlow: HTMLElement | null = null, drinkingNow: Patch | null = null;
  const LEAVE = 12, DROP = 30;
  let coachFoot = 0; // the bottom of its card when it's along the top, so nothing's pinned under it
  const COACH_KEYS = ['coach-am', 'coach-pm', 'coach-pa', 'coach-patch', 'coach-trap', 'coach-heat', 'coach-see'];
  const keysDo = (row = false) => coarse
    ? `<span class="hg-coach-thumb${row ? ' is-side' : ''}"></span>`
    : `<span class="hg-coach-keys${row ? ' is-row' : ''}">${row ? '' : '<kbd class="is-up" data-k="u">W</kbd>'}<kbd class="is-l" data-k="l">A</kbd>${row ? '' : '<kbd class="is-d" data-k="d">S</kbd>'}<kbd class="is-r" data-k="r">D</kbd></span><span class="hg-coach-or">or</span><span class="hg-coach-mouse"></span>`;
  const nearestLive = () => {
    let best: Patch | null = null, bd = Infinity;
    for (const pt of patches) { const d = Math.hypot(pt.x - P.x, pt.z - P.z); if (pt.n > 0 && d < bd) { bd = d; best = pt; } }
    return best;
  };
  const NEC_GOAL = 4;
  const amSteps = (): Step[] => [
    {
      kick: 'Your first morning', t: 'Fly the swarm',
      s: coarse ? 'Put a thumb down anywhere and push the way you want to go.' : 'Point with the mouse, or use WASD or the arrow keys.',
      do: keysDo(), hold: true,
      enter: () => { coachFrom = flown; },
      done: () => flown - coachFrom > 7,
    },
    {
      kick: 'Nectar', t: 'Find some flowers', s: "Head for the beam of light. When the flowers are off screen, the arrow at the edge points to them.", hold: true,
      enter: () => { coachPatch = nearestLive(); if (!coachPatch) return false; coachPatch.known = true; },
      at: () => coachPatch,
      done: () => !!drinkingNow,
    },
    {
      kick: 'Nectar', t: 'Hover to drink', s: "Stay over the flowers. The bees land and drink, and the nectar adds up at the top.", hold: true,
      do: `<span class="hg-coach-bar"><s data-coach-bar></s></span><b data-coach-n>0 / ${NEC_GOAL}</b>`,
      glow: () => elLoad ?? hud.querySelector<HTMLElement>('.hg-honeyp'),
      off: () => (drinkingNow ? null : 'Back over the flowers. The bees only drink while the swarm stays on them.'),
      done: () => nectar >= NEC_GOAL || !coachPatch || coachPatch.n <= 0,
    },
    {
      kick: 'The waggle dance', t: 'Watch her dance', s: 'A forager has found more flowers. Her straight, waggling run points at them. The longer the run, the further away they are.', hold: true,
      enter: () => { waggles = Math.max(waggles, 1); callDance(); if (!dance.on) return false; },
      done: () => (track.on && !!coach && coach.t > 4) || (!dance.on && dance.read !== 0 && !track.on),
    },
    {
      kick: 'The waggle dance', t: 'Ride her trail', s: 'Fly onto the golden trail. The bees know the way now, so they fly faster on it, and drink quicker when they get there.', hold: true,
      enter: () => { if (!track.on) return false; boostT = 0; },
      at: () => patches[track.patch] ?? null,
      done: () => !track.on || boostT > 1.4,
    },
    {
      ...(o.runs ? { kick: 'The morning', t: 'Fill them up', s: "They can only carry so much. When they're full, take them home and it's made into honey." } : { kick: 'Until midday', t: 'Fill up on nectar', s: "At midday the swarm flies home and the nectar is made into honey. There's a countdown for the last 10 seconds." }),
      done: () => !!coach && coach.t > 7,
    },
  ];
  const seeSteps = (): Step[] => [{
    kick: 'New', t: 'Bee sight', s: `Bees see ultraviolet, and you've kept them long enough to borrow it. ${coarse ? 'Tap the eye' : 'Press V'}. The brighter the flowers, the more nectar's in them.`,
    do: coarse ? undefined : '<span class="hg-coach-keys is-row"><kbd>V</kbd></span>',
    glow: () => elSee,
    done: () => seeing,
  }, {
    kick: 'Bee sight', t: 'Find the brightest', s: 'One patch a day has half as much again in it, and only bee sight shows which. Every queen in this family will have it now.',
    done: () => !!coach && (coach.t > 9 || !!drinkingNow?.flow),
  }];
  const pmSteps = (): Step[] => [{
    kick: 'Midday', t: 'Build a guard post', s: `${coarse ? 'Tap' : 'Click'} a glowing ring, then the guard post. Guards sting anything that comes near, wherever the swarm is. Pollen pays for it, and the honey's kept for winter.`,
    hold: true,
    enter: () => { coachFrom = today.built; },
    done: () => today.built > coachFrom,
  }];
  // the later defences, each on the first midday it can be built. The clock
  // waits a little for these, not for ever
  const NEW_BUILD: Partial<Record<TowerKind, { t: string; s: string }>> = {
    patch: { t: 'New: propolis', s: 'Bee glue. It slows down whatever walks through it, so put it on a ring near a guard post and the guards get longer to sting.' },
    trap: { t: 'New: hornet trap', s: 'A jar with bait in it. It catches the first few things that come close. Hornets turn up tomorrow, so 1 out in front today is no bad idea.' },
  };
  const newBuild = (): TowerKind | undefined => save.bestDay >= HORNET_DAY ? undefined
    : (['trap', 'patch'] as const).find((k) => unlocked(k) && !learned(`coach-${k}`) && !save.bought.includes(k));
  const buildSteps = (k: TowerKind): Step[] => [{
    kick: `Day ${day}`, ...NEW_BUILD[k]!,
    hold: true,
    done: () => save.bought.includes(k) || (!!coach && coach.t > 14),
  }];
  // the heat ball, when there's a hornet close enough to use it on
  const heatSteps = (): Step[] => [{
    kick: 'Hornet', t: 'Cook it', s: `Your bees can ball up round a hornet and shiver until it overheats. ${coarse ? 'Tap the heat ball, bottom right.' : 'Press space.'}`,
    do: coarse ? undefined : '<span class="hg-coach-keys is-row"><kbd class="is-wide">Space</kbd></span>',
    glow: () => elHeat,
    done: () => heat < 1 || (!!coach && coach.t > 14),
  }];
  // bee sight in a fight, the first time it's ready
  const focusSteps = (): Step[] => [{
    kick: 'Bee sight', t: 'Slow it all down', s: `A bee sees faster than you do. ${coarse ? 'Tap the eye' : 'Press V'} and the raiders crawl. Then ${coarse ? 'touch' : 'click'} one, and every post near it goes for it.`,
    do: coarse ? undefined : '<span class="hg-coach-keys is-row"><kbd>V</kbd></span>',
    glow: () => elSee,
    done: () => focusT > 0 || (!!coach && coach.t > 12),
  }];
  const paSteps = (): Step[] => [{
    kick: 'Afternoon', t: 'Hold the hive', s: coarse ? 'Drag left and right to swing the swarm round the hive. It stings anything in the pale wedge in front of it by itself. The ring under it is its venom: it runs down as it stings and comes back when it stops.' : 'Move the mouse to swing the swarm round the hive. It stings whatever you point at, in the pale wedge, by itself. The ring under it is its venom: it runs down as it stings and comes back when it stops.',
    do: keysDo(true),
    done: () => !!coach && ((today.down > 0 && coach.t > 5) || coach.t > 12),
  }];
  const unglow = () => { coachGlow?.classList.remove('is-coached'); coachGlow = null; };
  const showCoachStep = () => {
    if (!coach) return;
    // a step that can't happen just now (no flowers left, no dance) is passed over
    while (coach.i < coach.steps.length && coach.steps[coach.i].enter?.() === false) coach.i++;
    if (coach.i >= coach.steps.length) { endCoach(); return; }
    const st = coach.steps[coach.i], n = coach.steps.length;
    coach.t = 0; coach.ok = 0;
    elCoachPips.innerHTML = n > 1 ? coach.steps.map((_, i) => `<li class="${i < coach!.i ? 'is-done' : i === coach!.i ? 'is-now' : ''}"></li>`).join('') : '';
    elCoachKick.textContent = st.kick;
    elCoachT.textContent = st.t;
    elCoachS.textContent = st.s;
    elCoachDo.innerHTML = st.do ?? '';
    unglow();
    coachGlow = st.glow?.() ?? null;
    coachGlow?.classList.add('is-coached');
    elCoach.classList.remove('is-done', 'is-on');
    elCoach.classList.toggle('is-top', coach.phase === 'build' || (oneSlot.matches && coach.phase === 'forage') || (coarse && coach.key === 'coach-heat')); // clear of the swarm when there's something to aim at
    elCoach.classList.toggle('is-high', coach.phase === 'defend' && !(coarse && coach.key === 'coach-heat')); // over the hive's bar
    elCoach.hidden = false;
    void elCoach.offsetWidth;
    elCoach.classList.add('is-on');
    coachFoot = elCoach.classList.contains('is-top') ? elCoach.offsetTop + elCoach.offsetHeight : 0;
  };
  const startCoach = (key: string, steps: Step[], wait = 0) => {
    if (learned(key) || coach) return;
    coach = { key, phase, steps, i: 0, t: 0, ok: 0, wait };
    if (phase === 'build') hideFoes(); // who's coming can wait until the lesson's over
    if (!wait) showCoachStep();
  };
  const endCoach = (all = false) => {
    if (!coach) return;
    (all ? COACH_KEYS : [coach.key]).forEach(learn);
    if (phase === 'build' && coach.phase === 'build' && radialSlot < 0) showFoes();
    coach = null; coachPatch = null;
    unglow();
    elCoach.classList.remove('is-on');
    setTimeout(() => { if (!coach) elCoach.hidden = true; }, 350);
  };
  // the clock and the spray both wait while there's something to learn
  const coachHold = () => !!coach && !coach.free && (coach.wait > 0 || (coach.steps[coach.i]?.hold ?? false));
  const coachTick = (dt: number) => {
    if (!coach) return;
    if (phase !== coach.phase) { endCoach(); return; }
    if (coach.wait > 0) { if ((coach.wait -= dt) <= 0) showCoachStep(); return; }
    const st = coach.steps[coach.i];
    if (!st) return;
    coach.t += dt;
    if (coach.ok > 0) {
      if ((coach.ok -= dt) <= 0) { coach.i++; showCoachStep(); }
      return;
    }
    // off doing their own thing: the first step waits for them to move, the rest don't
    if (coach.key === 'coach-am' && coach.i > 0) {
      if (coach.t > LEAVE) coach.free = true;
      if (coach.t > DROP && !st.done()) { endCoach(); return; }
    }
    const say = st.off?.() ?? st.s;
    if (elCoachS.textContent !== say) { elCoachS.textContent = say; if (coachFoot) coachFoot = elCoach.offsetTop + elCoach.offsetHeight; }
    // the keys you're pressing light up, and the nectar fills its bar
    elCoachDo.querySelectorAll<HTMLElement>('kbd[data-k]').forEach((k) => k.classList.toggle('is-hit', keys[k.dataset.k as keyof typeof keys]));
    const bar = elCoachDo.querySelector<HTMLElement>('[data-coach-bar]');
    if (bar) {
      const n = Math.min(NEC_GOAL, Math.floor(nectar));
      bar.style.transform = `scaleX(${Math.min(1, nectar / NEC_GOAL).toFixed(3)})`;
      const nb = elCoachDo.querySelector('[data-coach-n]')!;
      if (nb.textContent !== `${n} / ${NEC_GOAL}`) nb.textContent = `${n} / ${NEC_GOAL}`;
    }
    if (coach.t > 0.6 && st.done()) {
      coach.ok = 1.1;
      elCoach.classList.add('is-done');
      elCoachPips.children[coach.i]?.classList.replace('is-now', 'is-done');
      if (phase === 'forage') burst(P.x, FLY + 0.3, P.z, 18, '#ffd27a', 2.4);
    }
  };
  // the beam of light over where the coach wants you to go
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uFade: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uFade; varying vec2 vUv;
      void main() {
        float a = pow(1.0 - vUv.y, 1.8) * (0.4 + 0.15 * sin(uT * 4.0 + vUv.y * 9.0)) * uFade;
        gl_FragColor = vec4(1.0, 0.8, 0.35, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beacon = new THREE.Group();
  const beaconPillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 32, 1, true), beamMat);
  beaconPillar.position.y = 4.5;
  const beaconRingGeo = new THREE.RingGeometry(0.92, 1, 48);
  beaconRingGeo.rotateX(-Math.PI / 2);
  const beaconRings = [0, 1].map(() => new THREE.Mesh(beaconRingGeo, new THREE.MeshBasicMaterial({ color: '#ffc865', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  beacon.add(beaconPillar, ...beaconRings.map(onGrass));
  beacon.visible = false;
  scene.add(beacon);
  let beaconFade = 0;
  const beaconTick = (dt: number, t: number) => {
    const at = coach && !coach.wait ? coach.steps[coach.i]?.at?.() ?? null : null;
    if (at && at.n > 0) { beacon.position.set(at.x, 0.1, at.z); beaconPillar.scale.set(at.r * 0.85, 1, at.r * 0.85); }
    beaconFade += ((at && at.n > 0 && coach && !coach.ok ? 1 : 0) - beaconFade) * Math.min(1, dt * 4);
    beacon.visible = beaconFade > 0.01;
    if (!beacon.visible) return;
    beamMat.uniforms.uT.value = t;
    beamMat.uniforms.uFade.value = beaconFade;
    const r = at ? at.r : 2;
    beaconRings.forEach((m, i) => {
      const k = (t * 0.6 + i * 0.5) % 1;
      m.scale.setScalar(r * (0.9 + k * 0.9));
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8 * beaconFade;
    });
  };
  elCoach.querySelector('[data-coach-skip]')!.addEventListener('click', (e) => { e.stopPropagation(); endCoach(true); });
  elCoach.addEventListener('pointerdown', (e) => e.stopPropagation());

  // ---------------- runs ----------------
  const snapshot = (): Run => ({ day, base, honey, reducer, dmg, fireEvery, towers: towers.map(({ slot, kind, lvl, form, q, k, kills, broke }) => ({ slot, kind, lvl, ...(broke && { broke }), ...(form && { form }), ...(q && { q }), ...((k || kills) && { k: (k ?? 0) + (kills ?? 0) }) })), place, queens, moves, cell: cell || undefined, season, due: due || undefined, bees: swarm.map((b) => b.w), queen, id: colId, mites: Math.round(mites * 10) / 10, venomBonus, venomFill, breed, hiveKind: hiveChosen ? hiveKind : undefined, keeper, waggles, tally });
  const restore = (r: Run) => {
    day = r.day; base = r.base; honey = r.honey; reducer = r.reducer; dmg = r.dmg; fireEvery = r.fireEvery; venomBonus = r.venomBonus ?? 0; venomFill = r.venomFill ?? VENOM_FILL;
    waggles = r.waggles ?? 1;
    place = r.place ?? 0; queens = r.queens ?? 0; moves = r.moves ?? 0; cell = r.cell ?? 0; mites = r.mites ?? 4;
    season = r.season ? { ...r.season, flowers: { ...r.season.flowers }, ...(r.season.days && { days: [...r.season.days] }) } : season0(day); due = !!r.due;
    breed = breedOf(r);
    paintSwarm(breed);
    hiveKind = hiveOf(r);
    hiveChosen = !!r.hiveKind;
    keeper = { ...KEEPER0, ...(r.keeper || {}) };
    setHiveLook(hiveKind);
    colId = r.id ?? newId();
    tally = { ...tally0(), ...(r.tally || {}), came: { ...(r.tally?.came || {}) } };
    if (r.queen) { queen = r.queen; queen.id = queen.id ?? newId(); }
    if (r.bees?.length) { reserve = r.bees.slice(); swarm = []; setSwarm(r.bees.length); reserve = []; reslot(); }
    dressPlace();
    clearTowers();
    r.towers.forEach((t) => { const x = placeTower(t.slot, t.kind, t.lvl, t.form, t.q, t.k); if (t.broke) tearDown(x); });
  };

  // ---------------- flow ----------------
  const clearCloud = (c: Cloud) => {
    c.sprites.forEach((s) => { scene.remove(s); s.material.dispose(); });
    scene.remove(c.mark);
    (c.mark.material as THREE.Material).dispose();
    c.tag.remove();
  };
  const clearField = () => {
    while (incoming.length) dropIncoming(0);
    waveMsgT = 0;
    enemies.forEach(dropSprites);
    enemies.length = 0; shots.length = 0; drops.length = 0;
    clouds.forEach(clearCloud);
    clouds.length = 0;
  };
  const putSwarmHome = () => {
    P.a = P.ta = P.va = 0; P.x = P.tx = 0; P.z = P.tz = -ARC; P.vx = P.vz = 0;
    swarm.forEach((b) => Object.assign(b, slotPos(b)));
    bee.place(v3.set(0, FLY, -ARC), s3.set(0, FLY, -20));
  };
  // a fresh hive, for a new run of days
  const freshHive = () => {
    clearField();
    sparks.length = 0;
    clearTowers();
    swarm = [];
    venomBonus = 0; venomFill = VENOM_FILL;
    base = 4 + save.up.bees * 2 + (has('comb') ? 4 : 0);
    honey = 0; today.honey0 = 0; heat = 0; time = 0; volleyT = 0; fireEvery = 0.4; dmg = 1; wave = 0; peak = 1; hiveHp = HIVE_HP;
    day = 1; nectar = 0; reducer = false; waggles = 1;
    breed = 'local'; hiveKind = 'skep'; keeper = { ...KEEPER0 }; hiveChosen = false;
    paintSwarm('local');
    setHiveLook('skep');
    queens = 0; moves = 0; pollen = 0; larder = 0; moveNext = splitNext = queenOut = false; queenDo = ''; cell = 0; mites = 4; flown = 0; season = season0(1); due = missed = false;
    if (place !== 0) { place = 0; dressPlace(); }
    shake = 0; balling = false; heatT = -1; slow = 1; hiveHit = 0;
    // a colony that's been going a while: workers of every age, and a queen of about a year
    reserve = [];
    colId = newId();
    tally = tally0();
    queen = newQueen(1 - 240 - Math.floor(Math.random() * 200));
    setSwarm(base);
    swarm.forEach((b) => { b.w.born = 1 - 10 - Math.floor(Math.random() * 20); });
    putSwarmHome();
  };
  // nothing of a day left running
  const endDay = () => {
    unpause();
    leaveDusk();
    mend();
    phase = 'menu';
    freshHive();
    const r0 = loadRun();
    setHiveLook(r0 ? hiveOf(r0) : 'skep');
    tod = 0.8;
    hud.classList.remove('is-playing');
  };
  // the title: the name over the apiary, and one button that goes to today. A touch
  // anywhere else lifts the title off, and you're at the apiary choosing a hive
  const todayAt = (w: ReturnType<typeof loadWorld>) => w.cols.find((c) => c.id === w.active) ?? w.cols[0]; // the hive you were last at
  const firstGame = () => !loadWorld().cols.length && !save.line.length && !save.bestDay;
  const menu = () => {
    endDay();
    const w = loadWorld(), c = todayAt(w), look = $('[data-title-look]');
    $('[data-start-t]').textContent = firstGame() ? 'Start day 1' : c ? `Day ${c.day} with Queen ${c.queen?.n ?? 'unknown'}` : 'Start a colony';
    const risk = w.cols.find((x) => x !== c && levelOf(x) === 2);
    look.hidden = firstGame();
    if (firstGame()) arrival.soon();
    look.textContent = risk ? `${herName(risk)}'s hive ${thenOf(fateFor(risk))} without you` : w.cols.length > 1 ? 'Pick another hive' : 'Look round the apiary';
    views.go({ height: 'apiary', sheet: 'menu' });
  };
  const onTitle = () => views.at.sheet === 'menu';
  const titleGo = () => {
    const c = todayAt(loadWorld());
    if (c) { visit(c.id!); return; }
    seam(elMenu, 'is-leaving', 420, onTitle, firstGame() ? firstDay : newColony);
  };
  const titleLook = () => { if (!firstGame()) seam(elMenu, 'is-leaving', 380, onTitle, home); };
  // home is the apiary: every night away from a hive ends here, and every day starts here
  const home = () => {
    const here = views.at.height === 'apiary', stale = views.at.sheet !== 'menu';
    endDay();
    views.go({ height: 'apiary' });
    if (here && stale) apArrive('', true);
    else apFocus();
  };
  // ---- saves ----
  // a slot to delete asks once, in its own row, before it goes
  let savesAsk = 0;
  const savesList = () => {
    const when = (t: number) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
    const rows = Array.from({ length: SAVE_SLOTS }, (_, i) => {
      const n = i + 1, on = n === slot, empty = slotEmpty(n);
      const cls = on ? ' class="is-active"' : '';
      if (savesAsk === n) {
        return `<li${cls}><div><b>Delete save ${n}?</b><span>Its colonies, honey, upgrades and field guide all go. You can't get them back.</span></div><div class="hg-save-btns"><button type="button" class="hg-save-del" data-save-yes="${n}">Delete</button><button type="button" data-save-no>Keep</button></div></li>`;
      }
      if (empty) {
        return `<li${cls}><div><b>Save ${n}</b><span>Empty</span></div><div class="hg-save-btns">${on ? '<em>This one</em>' : ''}<button type="button" data-save-new="${n}">New game</button></div></li>`;
      }
      const p = peekSlot(n), r = p.run;
      const line = r ? `Queen ${r.queen?.n ?? 'unknown'} · ${PLACES[r.place ?? 0].short} · day ${r.day}` : 'No colony going';
      const more = [p.cols > 1 ? plural(p.cols, 'colony', 'colonies') : '', p.bestDay ? `best ${plural(p.bestDay, 'day')}` : '', p.at ? `played ${when(p.at)}` : ''].filter(Boolean).join(' · ');
      return `<li${cls}><div><b>Save ${n}</b><span>${line}</span>${more ? `<span>${more}</span>` : ''}</div><div class="hg-save-btns">${on ? '<em>Playing</em>' : `<button type="button" data-save-play="${n}">Play</button>`}<button type="button" class="hg-save-del" data-save-del="${n}" aria-label="Delete save ${n}">Delete</button></div></li>`;
    });
    const list = $('[data-saves-list]');
    list.innerHTML = rows.join('');
    const btn = (sel: string, fn: (n: number) => void) => list.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const k = Object.keys(b.dataset)[0];
      fn(Number(b.dataset[k]));
    }));
    btn('[data-save-play]', (n) => { switchSlot(n); home(); });
    btn('[data-save-new]', (n) => { switchSlot(n); home(); firstDay(); });
    btn('[data-save-del]', (n) => { savesAsk = n; savesList(); list.querySelector<HTMLElement>('[data-save-no]')?.focus(); });
    list.querySelector('[data-save-no]')?.addEventListener('click', (e) => { e.stopPropagation(); savesAsk = 0; savesList(); });
    btn('[data-save-yes]', (n) => {
      savesAsk = 0;
      wipeSlot(n);
      // the save you're on, wiped: carry on in the same slot, from nothing
      if (n === slot) {
        // mid-day, from the pause menu: that day's gone with it, so back to the apiary
        if (paused) { home(); views.open({ height: 'apiary', sheet: 'saves' }); }
        switchSlot(n); freshHive(); setHiveLook('skep');
      }
      toast(`Save ${n} deleted`);
      savesList();
    });
  };
  const switchSlot = (n: number) => { useSlot(n); Object.assign(save, load()); };
  // the saves list opens from the title, the apiary or the pause menu, and Back goes back there
  const openSaves = () => {
    savesAsk = 0;
    // from the apiary it has the ways out too. The pause menu has its own
    $('[data-saves-title]').innerHTML = `${paused ? 'Saves' : 'Settings'}<span class="dot">.</span>`;
    $('[data-saves-leave]').hidden = paused;
    $('[data-saves-menu]').hidden = onTitle();
    savesList(); views.open({ height: views.at.height, sheet: 'saves' }); };
  const savesBack = () => { savesAsk = 0; const to = views.back().sheet; if (to === 'menu') menu(); else if (to !== 'pause') home(); };
  // ---- the pause menu ----
  // Menu (or Esc) mid-day stops everything and opens the book, the saves and
  // the way out; Carry on (or Esc again) puts the day back as it was
  let paused = false;
  const PAUSE_WHEN: Partial<Record<Phase, string>> = { forage: 'morning', home: 'morning', build: 'midday', defend: 'afternoon', evening: 'evening' };
  const canPause = () => hud.classList.contains('is-playing') && !!PAUSE_WHEN[phase];
  const halt = () => {
    paused = true;
    firstFlight.end(); // it hides everything over the view, and the map from a pause needs its names
    hud.classList.remove('is-flight');
    keys.l = keys.r = keys.u = keys.d = false;
    stickOff();
    touch = null;
    mouseAt.on = ptr.on = false;
    hud.classList.add('is-paused');
  };
  const pause = () => {
    if (paused || !canPause()) return;
    halt();
    views.go({ height: 'meadow', sheet: 'pause' });
    shed.open(orderIn() ? 'door' : 'bench');
    $<HTMLButtonElement>('[data-resume]').focus({ preventScroll: true });
  };
  const unpause = () => {
    if (!paused) return;
    paused = false;
    hud.classList.remove('is-paused');
    views.go({ height: 'meadow' });
    if (phase === 'build') { elBuild.hidden = false; drawShop(); }
  };
  // ---- days ----
  const morning = () => {
    phase = 'forage';
    missed = harvested = false;
    clearField();
    // last night's swarm: half the bees, a new place, and no defences yet
    const moved = moveNext || fled;
    fled = false;
    if (moveNext) {
      moveNext = false;
      // the old hive carries on without you: the bees who stayed, a daughter
      // queen, and the defences you built. It's on the map to come back to
      const keep = Math.ceil(swarm.length / 2);
      const stay = swarm.slice(keep).map((b) => b.w);
      swarm.length = keep;
      reslot();
      enrol(queen, colId);
      const princess = newQueen(day - 7, queen.id ?? null);
      const home: Run = { ...snapshot(), id: newId(), bees: stay, queen: princess, queens: 0, base: Math.max(4, Math.ceil(base / 2)), mites: Math.round(mites * 0.6), season: season0(day) };
      mites *= 0.35;
      enrol(princess, home.id!);
      addColony(home);
      store(save);
      place = moveTo;
      { const l = save.line.find((x) => x.id === queen.id); if (l) (l.moved ??= []).push([day, place]); }
      moves++;
      clearTowers();
      reducer = false;
      base = Math.max(4, Math.ceil(base / 2));
      dressPlace();
      if (!save.places.includes(place)) { save.places.push(place); store(save); }
    }
    pollen = 0; larder = 0;
    flown = 0;
    tagPatch = null; tagT = 0;
    treated = false;
    todayNew.length = 0; for (const k of Object.keys(firstTo)) delete firstTo[k];
    drawUnread();
    if (has('door')) reducer = true;
    if (waggles > 1) save.bank += waggles * 5; // bought back when they were for sale: what they cost, back
    waggles = has('dances') || !learned('dance') ? 1 : 0; // the first one's on the house
    hoverT = 0; her.on = 0;
    gifting = false;
    reducerMesh.visible = reducer;
    hiveHp = HIVE_HP;
    venom = venomCap(); dry = false; venomIdle = 0; // a night's rest fills it
    setSwarm(Math.max(swarm.length, base));
    enrol(queen, colId);
    store(save);
    storeRun(snapshot());
    putSwarmHome();
    growPatches();
    patches.forEach((pt, i) => {
      for (let k = 0; k < pt.watch; k++) {
        const a = (k / pt.watch) * Math.PI * 2;
        makeEnemy('wasp', pt.x + Math.cos(a) * (pt.r + 1.3), pt.z + Math.sin(a) * (pt.r + 1.3), { guard: i, ga: a });
      }
    });
    dance.on = false; dance.beam = -1; dance.read = -1; nextDance = 3.4; drinkK = 0; misread = 0;
    towers.forEach((t) => { t.caught = 0; t.on = undefined; t.ball = undefined; t.out = undefined; t.load = 0; t.k = (t.k ?? 0) + (t.kills ?? 0); t.kills = 0; if (!t.broke) t.hp = holdsOf(t.lvl, t.form); holds[t.slot].visible = false; if (t.fill) t.fill.scale.y = 0.02; });
    Object.assign(today, { down: 0, lost: 0, gathered: 0, honey0: honey, made: 0, spent: 0, stolen: 0, gift: 0, flowers: [], built: 0, cost: 0, loot: 0, came: {}, downPM: 0, inside: 0, traps: 0, broke: 0 });
    usualSaid = false;
    nectar = 0; time = 0; wave = 0; wavesDone = 0;
    load1 = loadP = 0; runNo = 1; runsToday = runsOf(save); doorK = 0; emptyT = 0; awayK = false;
    stageT = forageT(); nextCloud = 14 * (1 + Math.min(1, save.up.farmer));
    tod = 0;
    views.go({ height: 'meadow' });
    hud.classList.add('is-playing');
    toast(moved ? `Day ${day}. A new home: ${PLACES[place].name}` : `Day ${day}. ${isHarvest(day) ? 'Harvest tonight, after the biggest raid yet. ' : day > 1 && isHarvest(day - 1) ? 'Spring. Fewer raiders for now, and new jars to fill. ' : ''}${WEATHER[place === 0 ? weatherOf(day, colId) : 'fair'].morning}`, true, true);
    found('queen');
    track.on = false; track.fade = 0; boost = 0;
    const mine = save.line.find((l) => l.id === queen.id), beds = bedsAt(save.line, colId, queen.id ?? '', place, day);
    wildflowers.grow(beds, !o.reduceMotion, standRuins(ruinsAt(place), (x, z) => patches.every((pt) => Math.hypot(pt.x - x, pt.z - z) > pt.r + 2.6)));
    farm.grow(day);
    if (beds[0]?.now && beds[0].days === 1) { const f = OWN[beds[0].flower].name; toast(`${f[0].toUpperCase()}${f.slice(1)} are coming up round the hive. They spread for as long as Queen ${queen.n} reigns`, true); }
    // her first morning here: out of the door with them
    if (mine && !o.reduceMotion && mine.out !== place) { mine.out = place; store(save); firstFlight.begin(); dive = 0; }
    else firstFlight.end();
    elToast.classList.toggle('is-high', firstFlight.on); // they come past right where it'd be
    // a first go: the coach takes them through the morning once the day's title has had its moment
    if (!learned('fly')) startCoach('coach-am', amSteps(), firstFlight.on ? firstFlight.T : 3.3);
    else if (sighted()) startCoach('coach-see', seeSteps(), firstFlight.on ? firstFlight.T : 2.5);
  };
  // nectar into honey: drops pour out of the hive into the honey count, and it counts up as they land
  const HONEY_ROLL = 1.4;
  let honeyFrom = 0, honeyRollT = 0, necPour = 0; // necPour: the morning's nectar, draining out of the pill as the honey counts up
  const pourHoney = (n: number, from: number) => {
    if (n <= 0) return;
    honeyFrom = from;
    honeyRollT = o.reduceMotion ? 0 : HONEY_ROLL;
    if (o.reduceMotion) return;
    const rr = o.root.getBoundingClientRect(), hp = project(0, 1.2, 0), pill = (elHoney.offsetParent ? elHoney.parentElement! : elJarSay).getBoundingClientRect(); // on a phone the honey's only on the label
    const sx = ((hp.x + 1) / 2) * rr.width, sy = ((1 - hp.y) / 2) * rr.height;
    const tx = pill.left - rr.left + 18, ty = pill.top - rr.top + pill.height / 2;
    for (let k = 0; k < Math.min(n, 16); k++) {
      const el = document.createElement('i');
      el.className = 'hg-dot is-n';
      elWorld.appendChild(el);
      const jx = (Math.random() - 0.5) * 70, mx = (sx + tx) / 2 + (Math.random() - 0.5) * 180, my = Math.min(sy, ty) + 40 + Math.random() * 80;
      el.animate([
        { transform: `translate(${sx + jx}px, ${sy}px) scale(1.4)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.6)`, opacity: 1 },
      ], { duration: 800 + Math.random() * 250, delay: 120 + k * 50, easing: 'ease-in', fill: 'both' }).onfinish = () => el.remove();
    }
  };
  // who's coming this afternoon, from midday (so there's time to build for them)
  // until the first wave is in. New ones are marked
  const elFoes = $('[data-foes]');
  let foesT = 0, foesUp = false;
  const AFTER: Record<Foe, string> = { wasp: 'After the honey', hornet: 'After your bees', euro: 'After your guard posts' };
  // ---- midday on a phone: the meadow's clear, and a tap says one thing at a
  // time in a sheet along the bottom, where the build menu's words go too.
  // Nothing's bought until the button on the sheet is pressed, and the clock waits
  const elMid = $('[data-mid]'), elWho = $('[data-who]');
  const midday1 = () => oneSlot.matches && phase === 'build';
  closeMid = () => { elMid.hidden = true; elMid.innerHTML = ''; elMid.classList.remove('is-foes'); };
  const X = '<button type="button" class="hg-dismiss" data-mid-no aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const openMid = (html: string) => {
    closeRadial(); unnudge();
    elPop.hidden = true;
    elMid.innerHTML = html + X;
    elMid.classList.remove('is-foes');
    elMid.hidden = false;
  };
  const midItem = (k: ShopKey) => {
    const it = SHOP.find((x) => x.key === k)!, short = shopCost(k) - canSpend(), full = k === 'reducer' && reducer;
    const why = k === 'reducer' && wantReducer() ? 'There are wasps today. ' : '';
    openMid(`<b>${k === 'reducer' ? 'Entrance reducer' : it.name}</b><span>${why}${k === 'reducer' ? 'A narrower door. Wasps steal far less, and anything that gets in does half the damage.' : 'A forager who dances the way to the best flowers in the morning. They come in threes.'}</span>
      ${full ? `<em class="is-done">${k === 'reducer' ? 'Fitted' : 'No room for more'}</em>` : short > 0 ? `<em>${needs(shopCost(k))}</em>` : `<button type="button" class="hg-rad-go" data-mid-buy="${k}">${k === 'reducer' ? 'Fit it' : 'Take 3'} <i class="hg-gr"></i>${shopCost(k)}</button>`}`);
  };
  // everybody who's coming, as small posters, and 1 of them bigger, with what she's after. The same on a phone
  // (pulled down from the label up top) and a laptop (the panel on the left)
  const FOES: Foe[] = ['wasp', 'hornet', 'euro'];
  const raidArt = (k: Foe, big = false) => `/assets/hive/raid/${k}${big ? '' : '-s'}.webp`;
  const raiders = () => FOES.filter((k) => foesToday().includes(k));
  const foePosters = (big?: Foe) => {
    const g = (k: Foe) => GUIDE.find((x) => x.key === k)!;
    if (big) return `<div class="hg-foe is-big" data-k="${big}"><img alt="" src="${raidArt(big)}" style="background-image:url(${raidArt(big)})" data-sharp="${raidArt(big, true)}"><b>${g(big).name}s</b><small>${AFTER[big]}</small><p>${g(big).does}</p></div>
      <div class="hg-foe-ways">${raiders().length > 1 ? '<button type="button" data-foe-all>All of them</button>' : ''}<button type="button" data-mid-foe="${big}">Field guide</button></div>`;
    return `<h3>${raiders().some((k) => !save.guide.includes(k)) ? 'New this afternoon' : 'This afternoon'}</h3>
      <ul>${raiders().map((k) => `<li><button type="button" class="hg-foe" data-k="${k}" data-foe-big="${k}"><img alt="" src="${raidArt(k)}"><b>${g(k).name}s</b><small>${AFTER[k]}</small></button></li>`).join('')}</ul>
      ${bossToday() ? '<p class="hg-foes-note">And a giant hornet with the last wave.</p>' : ''}`;
  };
  /** the sharp picture, once it's here */
  const sharpen = (root: HTMLElement) => { const i = root.querySelector<HTMLImageElement>('[data-sharp]'); if (i) { const b = new Image(); b.onload = () => { i.src = b.src; }; b.src = i.dataset.sharp!; } };
  const midFoes = (big?: Foe) => { openMid(foePosters(big)); elMid.classList.add('is-foes'); sharpen(elMid); };
  elWho.addEventListener('click', (e) => { e.stopPropagation(); midFoes(); });
  elMid.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.foeBig || 'foeAll' in b.dataset) { midFoes(b.dataset.foeBig as Foe | undefined); return; }
    const foe = b.dataset.midFoe, item = b.dataset.midBuy as ShopKey | undefined;
    closeMid();
    if (item) buy(item);
    if (foe) { found(foe); openGuide(foe); }
  });
  elMid.addEventListener('pointerdown', (e) => e.stopPropagation());
  const showFoes = () => {
    const ks = foesToday();
    const fresh = ks.filter((k) => !save.guide.includes(k));
    const many = (k: Foe) => `${GUIDE.find((g) => g.key === k)!.name}s`;
    if (oneSlot.matches) {
      // who's coming, as faces up in the sky. It only opens by itself when one of them's new
      elWho.innerHTML = `<span>${raiders().map((k) => `<img alt="" src="${raidArt(k)}">`).join('')}</span><small>This afternoon<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></small>`;
      elWho.setAttribute('aria-label', `This afternoon: ${ks.map(many).join(', ')}${bossToday() ? ' and a giant hornet' : ''}`);
      if (fresh.length && !coach) midFoes();
      return;
    }
    const draw = (big?: Foe) => {
      elFoes.innerHTML = `${foePosters(big)}<button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
      sharpen(elFoes);
    };
    draw();
    elFoes.onclick = (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      e.stopPropagation();
      const foe = b.dataset.midFoe as Foe | undefined;
      if (b.dataset.foeBig || 'foeAll' in b.dataset) { draw(b.dataset.foeBig as Foe | undefined); foesT = 0; } else { hideFoes(); if (foe) { found(foe); openGuide(foe); } }
    };
    elFoes.hidden = false;
    foesUp = true;
    requestAnimationFrame(() => { if (foesUp) elFoes.classList.add('is-on'); });
    foesT = 0;
  };
  const hideFoes = () => { closeMid(); foesUp = false; elFoes.classList.remove('is-on'); foesT = 0; };
  /** take them in with what they've got. With another run to come they only empty out, and go again */
  const takeHome = () => {
    if (!o.runs || phase !== 'forage' || paused || coachHold() || firstFlight.on) return;
    const good = load1 >= room() * GOOD && swarm.length > 0, done = load1 <= 0.5;
    if (good) save.fulls = (save.fulls ?? 0) + 1;
    if (done) runNo = runsToday;
    goHome(done ? undefined : saidHome(good, save.fulls ?? 0, runsToday - runNo));
  };
  const goHome = (why = 'Midday. Back to the hive') => {
    phase = 'home'; stickOff();
    enemies.forEach((e) => { if (e.alive) { e.alive = false; burst(e.x, FLY, e.z, 6, '#f1c040'); } }); // the patch's wasps go back to their nest
    clouds.forEach((c) => (c.fade = Math.min(c.fade, 0.5)));
    toast(why, false, true);
    store(save);
  };
  const midday = () => {
    phase = 'build';
    cardQ.length = 0; if (cardT > 0) cardT = 0.01; // the button's count has them
    putSwarmHome();
    setSwarm(Math.max(swarm.length, base)); // the hive tops the swarm up
    stageT = BUILD_T;
    tod = 0.45;
    views.go({ height: 'meadow' });
    elBuild.hidden = false;
    closeRadial(); peek = null; panTo = 0;
    // home: the nectar's made into honey, to keep, and the pollen's there to spend
    today.made = Math.floor(nectar * (trait('topbar') ? 0.9 : 1) + 1e-6); // a top bar's bees spend more on building comb
    today.gathered = Math.max(today.gathered, today.made); // per-frame rounding can slip past the running count
    const before = purse();
    honey += today.made;
    necPour = o.reduceMotion ? 0 : Math.floor(nectar + 1e-6);
    nectar = 0;
    larder += pollen; pollen = 0;
    today.gift = day === 1 && moves === 0 ? STARTER : 0;
    allow0 = canSpend();
    drawAllow();
    showFoes();
    nudge();
    pourHoney(today.made, before);
    toast(today.made > 0 ? `${today.made} nectar made into honey` : 'No nectar today');
  };
  const afternoon = () => {
    phase = 'defend';
    qEase = 0;
    elBuild.hidden = true;
    elPop.hidden = true;
    closeRadial();
    waves = 2 + Math.round(raidOf(day));
    wavesDone = 0;
    finale = -1;
    today.gift = 0;
    hideFoes(); // the first wave of each kind says who they are and what they're after
    tagged.clear();
    if (day === HORNET_DAY) heat = 1;
    // a spray at the hive most afternoons from day 2; the farmer's warning halves that, shutting the bees in stops it
    sharpEye = 0.5; focusT = 0; mark = null;
    nextWave = 2; nextPrize = 9; nextBee = 3; nextCloud = day >= 2 && (save.up.farmer === 0 || (save.up.farmer === 1 && day % 2 === 0)) ? 18 : 999;
    nextBoss = bossToday() ? 1 : 999; // a giant with the last wave
    stageT = 0;
    tod = 0.55;
    toast('Afternoon. Here they come', false, true);
    startCoach('coach-pa', paSteps(), 1.2);
  };
  // ---- the night, inside the hive ----
  // whose comb it is: tonight's, or the hive being looked in on from the apiary
  const inside = () => {
    const ws = look ? look.bees ?? [] : swarm.map((b) => b.w);
    return { ws: [...ws].sort((a, b) => b.born - a.born), q: look?.queen ?? queen, d: look?.day ?? day, spare: look ? look.queens ?? 0 : queens };
  };
  let closeUp = 0; // when a bee's close-up went up: it covers everything, so there's nothing behind it to draw
  const nightComb = createNightComb($('[data-night-comb]'), { env: o.env, reduceMotion: o.reduceMotion, onBee: (key) => {
    const { ws, q, d, spare } = inside(), { keys, sheet } = beePages(ws, q, d, spare);
    closeUp = performance.now();
    openBeeView(elNight, { count: keys.length, index: Math.max(0, keys.indexOf(key)), sheet, coat: (i) => nightComb.coat(keys[i]), reduceMotion: o.reduceMotion, onClose: () => { closeUp = 0; nightComb.focus(key); } });
  } });
  // the family's own colours, and the queen's paint
  const dress = (b: Breed, id: string | undefined) => {
    const l = save.line.find((x) => x.id === id);
    return { col: BREEDS[b].col, band: BREEDS[b].band, dot: DOTS[(l ? depthOf(l, save.line) : 0) % DOTS.length].col };
  };
  const miteSay = (was: number) => {
    if (blind()) return "No telling, in a skep.";
    const m = Math.round(mites), up = m - Math.round(was);
    return `<b${m >= 25 ? ' class="is-bad"' : ''}>${m}%</b>${up > 0 ? `, up ${up}` : ''}. ${m >= 50 ? 'Bad. Bees are dying young.' : m >= 25 ? "Getting high. They shorten every bee's life." : m >= 10 ? 'Some. Keep an eye on them.' : 'Hardly any.'}`;
  };
  // the day told back in 3 printed slides (hive/wrapped.ts), the honey first
  let told: NightSlide[] = [], page = 0;
  const tellDay = (r: NightReport) => {
    const notes: string[] = [];
    if (r.cell || r.tore) notes.push(r.tore ? "There's room again, so they've torn down the queen cell." : r.cell === 1 ? "The hive's full, so they're building a queen cell." : 'A new queen is out of her cell.');
    if (!blind() && mites >= 10) notes.push(`Mites: ${miteSay(r.mites0)}`); // only when there's something to be done about them
    told = slidesOf(r, { was: jarNowIs(r.banked), now: jarNowIs(), bees: beesNow(), each: perBee(), day: r.day, on: r.day + nightsTo(r.day), notes, queen: escHTML(r.queen) });
    page = 0;
  };
  const drawPage = () => {
    const sl = told[page], el = $('[data-night-tally]');
    if (!sl) return;
    for (const k of ['paper', 'ink', 'under', 'dim'] as const) elNight.style.setProperty(`--${k}`, sl[k]);
    elNight.dataset.slide = sl.key;
    el.innerHTML = `<div class="hg-ws nw-${sl.key}"><div class="nw-bars" aria-hidden="true">${told.map((_, i) => `<i${i <= page ? ' class="is-on"' : ''}></i>`).join('')}</div><div class="hg-ws-tag" style="--i:0">Day ${day - 1} held</div>${sl.html}</div>`;
    const b = el.querySelector<HTMLElement>('[data-n]'), n = Number(b?.dataset.n);
    if (!b || o.reduceMotion || n < 2 || !elNight.clientWidth) return;
    const t0 = performance.now(), tick = () => { const k = Math.min(1, (performance.now() - t0) / 800); b.textContent = Math.round(n * (1 - (1 - k) ** 3)).toLocaleString('en-GB'); if (k < 1 && b.isConnected) requestAnimationFrame(tick); };
    tick(); setTimeout(() => { b.textContent = n.toLocaleString('en-GB'); }, 1200); // a page that's stalled still gets there
  };
  /** press the left of one to go back, and anywhere else to go on */
  $('[data-night-tally]').addEventListener('click', (e) => {
    const box = (e.currentTarget as HTMLElement).firstElementChild?.getBoundingClientRect();
    if (!box || step !== 'tally') return;
    if (e.clientX - box.left < box.width * 0.3) { if (page) { page--; drawPage(); } } else nightNext();
  });
  // What pollen can buy: each only its picture, its name and its price. Pressing 1 says what it does, in 1 place
  // under them all, and the button there buys it
  type Job = { key: string; name: string; what: string; cost: number; lvl: number; max: number; done: string; buy: () => void };
  const elJobs = $('[data-jobs]');
  let jobAt = '';
  const JOB_ART: Record<string, string> = {
    raise1: '<path d="M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9z"/><path d="M12 8.500v7M8.500 12h7"/>',
    bees: '<ellipse cx="12" cy="14.5" rx="4" ry="5.5"/><path d="M8.3 13h7.4M8.4 16.5h7.2"/><circle cx="12" cy="7" r="2.3"/><path d="M9 11C5 7 2.5 9 3 11s3.5 2 5.5 1.5M15 11c4-4 6.5-2 6 0s-3.5 2-5.5 1.5"/>',
    stings: '<path d="M12 3c4 5 5.5 7.5 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 10.5 8 8 12 3z"/><path d="M9.5 14a2.6 2.6 0 0 0 2.5 2.5"/>',
    heat: '<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2 1.7 2.2C10.5 8.5 10.5 6 12 3z"/>',
    farmer: '<path d="M7 4 4.5 6.5C4 12 12 20 17.5 19.5L20 17l-4-3.5-2 1.5c-2-1-4-3-5-5l1.5-2z"/>',
    floor: '<path d="M3 9l9-5 9 5-9 5zM6 7.3l9 5M9 5.7l9 5M18 7.3l-9 5M15 5.7l-9 5"/><path d="M8 17v2M12 18v2M16 17v2"/>',
    treat: '<ellipse cx="12" cy="12" rx="6" ry="4.5"/><path d="M7 9 4.5 6.5M6 12H3M7 15l-2.5 2.5M17 9l2.5-2.5M18 12h3M17 15l2.5 2.5"/>',
  };
  const afterBuy = (name: string, cost: number, was: number) => {
    store(save);
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(grains(save.pol))));
    if (name) toast(name);
    drawJobs();
    spendFx(cost, was);
  };
  /** raise n more bees for the morning, on pollen. Each of them eats 16g of the honey over winter. Past MAX_SWARM there's no room, and they'd only eat */
  const raise = (n: number) => {
    const was = grains(save.pol), cost = BEE_COST * n;
    if (cost > was || base + n > MAX_SWARM) return;
    save.pol -= cost; base += n; queen.raised += n; save.stats.raised += n; tally.raised += n;
    storeRun(snapshot());
    afterBuy('', cost, was);
  };
  const raiseJob = (): Job => ({
    key: 'raise1', name: 'Raise a bee', cost: BEE_COST, lvl: 0, max: 0, done: base + 1 > MAX_SWARM ? "The hive's full." : '', buy: () => raise(1),
    what: `1 more to feed over winter: ${perBee()}g.`,
  });
  const jobs = (): Job[] => [
    ...(look ? [] : [raiseJob()]),
    ...upsShown().map((u): Job => {
      const lvl = save.up[u.key], cost = u.cost(lvl), what = u.key === 'bees' && has('comb') ? u.what(lvl + 2) : u.what(lvl);
      return { key: u.key, name: u.name, what: lvl >= u.max ? '' : `${what}.`, cost, lvl, max: u.max, done: lvl >= u.max ? 'As good as it gets.' : '', buy: () => {
        const was = grains(save.pol);
        save.pol -= cost;
        save.up[u.key] = lvl + 1;
        if (u.key === 'bees') base += 2;
        afterBuy(`${u.name}: level ${lvl + 1}`, cost, was);
      } };
    }),
    // the beekeeper's job at night: treat for mites (oxalic acid, in real life) if it's worth it
    ...(look || (mites < 10 && !treated && !blind()) ? [] : [{
      key: 'treat', name: 'Treat for mites', cost: TREAT_COST, lvl: 0, max: 0,
      what: blind() ? 'Kills about 80% of them, if there are any.' : `Mites at ${Math.round(mites)}%. Kills about 80% of them.`,
      done: treated ? (blind() ? 'Done. Somewhere in there, fewer mites.' : `Done. Mites down to ${Math.round(mites)}%.`) : '',
      buy: () => {
        const was = grains(save.pol);
        save.pol -= TREAT_COST;
        mites *= 0.2;
        treated = true;
        store(save);
        storeRun(snapshot());
        nightComb.treat(blind() ? null : mites);
        afterBuy('', TREAT_COST, was);
      },
    }]),
  ];
  const drawJobs = () => {
    const all = jobs(), at = all.find((j) => j.key === jobAt) ?? all[0], n = grains(save.pol), short = at.cost - n;
    const held = (document.activeElement as HTMLElement | null)?.dataset;
    elJobs.innerHTML = all.map((j) => `<li><button type="button" class="hg-job${j.done ? ' is-done' : j.cost > n ? '' : ' is-can'}" data-job="${j.key}" aria-pressed="${j === at}" aria-label="${j.name}, ${j.done ? 'done' : `${j.cost} pollen`}"><svg viewBox="0 0 24 24" aria-hidden="true">${JOB_ART[j.key]}</svg><b>${j.name}</b><span>${j.done ? 'Done' : `<i class="hg-gr"></i>${j.cost}`}</span></button></li>`).join('');
    // what the one picked does, and the button for it. Raising a bee is 1 more to feed, so that's where the winter's told
    $('[data-job-is]').innerHTML = `<div><h3>${at.name}${at.max ? ` <small>Level ${at.lvl} of ${at.max}</small>` : ''}</h3><p>${at.done || at.what}</p>${at.key === 'raise1' ? `<p>${outlook(jarNowIs(), beesNow(), due ? 0 : nightsTo(day))}.</p>` : ''}</div>${at.done ? '' : `<button type="button" class="hg-job-buy" data-job-buy${short > 0 ? ' disabled' : ''} aria-label="${at.key === 'raise1' ? at.name : `Buy ${at.name}`}, ${at.cost} pollen">${short > 0 ? `${short} short` : `${at.key === 'raise1' ? 'Raise' : 'Buy'}<span><i class="hg-gr"></i>${at.cost}</span>`}</button>`}`;
    // it's all been drawn again, so the keyboard goes back to where it was
    const to = held?.job ? `[data-job="${held.job}"]` : held?.jobBuy !== undefined ? '[data-job-buy]:not(:disabled)' : '';
    if (to) (elNight.querySelector<HTMLElement>(to) ?? elJobs.querySelector<HTMLElement>(`[data-job="${at.key}"]`))?.focus({ preventScroll: true });
  };
  elJobs.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-job]');
    if (!b) return;
    e.stopPropagation();
    jobAt = b.dataset.job!; drawJobs();
  });
  $('[data-job-is]').addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-job-buy]')) return;
    e.stopPropagation();
    const all = jobs(), j = all.find((x) => x.key === jobAt) ?? all[0];
    if (!j.done && step === 'spend' && (look || phase === 'night') && grains(save.pol) >= j.cost) j.buy();
  });
  // The night's rules, with nothing about how it looks: bank the honey, raise
  // the young, let the old go, grow the mites, and move on to tomorrow
  const settleNight = (): NightReport => {
    const banked = honey - today.honey0;
    save.bank += banked;
    save.bestDay = Math.max(save.bestDay, day);
    save.best = Math.max(save.best, honey);
    save.pol = Math.max(0, save.pol + larder);
    larder = 0;
    // the queen lays 1, and in a top bar hive, where the bees build their own comb, 1 more. The rest are raised on pollen (`raise`)
    const born = (trait('topbar') ? 1 : 0) + (breed === 'siciliana' ? 1 : 0) + towers.filter((t) => t.form === 'queen' && !t.broke).length;
    base += 1 + born;
    pollen = 0;
    queen.raised += 1 + born;
    // the ones who made it through the afternoon, and the ones whose summer is over
    // flying wears their wings out, and mites (and the virus they carry) shorten every life a bit
    const wear = flown / WEAR_DAY, miteWear = mites / 100;
    swarm.forEach((b) => { b.w.held++; b.w.worn = (b.w.worn ?? 0) + wear + miteWear; });
    const old = swarm.filter((b) => day - b.w.born + (b.w.worn ?? 0) >= b.w.life);
    const howOf = (w: Worker): Gone['how'] => (mites >= 40 ? 'mites' : (w.worn ?? 0) >= 4 ? 'worn' : 'age');
    const died = old.map((b): Gone => ({ n: b.w.n, age: day - b.w.born, how: howOf(b.w) }));
    old.forEach((b) => remember(b.w, { mites: 'Mites and worn wings', worn: 'Worn out with flying', age: 'Old age', fight: '' }[howOf(b.w)]));
    const lost = save.fallen.filter((f) => f.day === day && f.col === colId && f.how === LOST).map((f): Gone => ({ n: f.n, age: f.age, how: 'fight' }));
    const mites0 = mites;
    const miteK = breed === 'buckfast' ? 0.75 : 1; // Buckfast: bred to fight off disease
    mites = Math.min(100, mites * (1 + 0.16 * (1 - 0.3 * save.up.floor) * miteK) + 1.2 * miteK);
    if (mites >= 15) found('varroa');
    if (old.length) { swarm = swarm.filter((b) => !old.includes(b)); reslot(); }
    const dayStats = { honey: honey - today.honey0 + today.spent, down: today.down, lost: today.lost, raised: 1 + born, days: 1 };
    season.honey += dayStats.honey;
    season.days = [...(season.days ?? []), [day, Math.max(0, dayStats.honey), beesNow()]];
    due = isHarvest(day);
    if (due) void loadJars();
    usedTraps();
    save.stats.alone = (save.stats.alone ?? save.stats.honey) + dayStats.honey / shareOf(hivesAt(place));
    Object.entries(dayStats).forEach(([k, v]) => { save.stats[k as keyof typeof dayStats] += v; });
    addTally(dayStats);
    const was = reignsOf(colId).map((x) => ({ ...x, l: { ...x.l, deeds: x.l.deeds && { ...x.l.deeds } } }));
    wroteDay(queen, { day, honey: dayStats.honey, stopped: today.downPM, lost: today.lost, away: false });
    const kept = reignsOf(colId);
    // up to last night for the queens as they were, tonight included for her
    [was, kept].forEach((all, k) => { const me = all.find((x) => x.l.id === queen.id); if (me) { me.days = Math.max(1, day - queen.since + k); me.raised = queen.raised - (k ? 0 : 1 + born); } });
    const record = newRecord(was, kept, queen.id ?? '');
    today.honey0 = honey; // it's in the bank now
    store(save);
    const tomorrow = Math.max(swarm.length, base) + 1;
    // a full hive builds a queen cell, and the night after she's out of it. In a
    // skep nobody sees the cell. With room to spare again, they tear it down
    const crowded = tomorrow >= crowdAt(), tore = !crowded && cell > 0;
    cell = !crowded ? 0 : cell || blind() ? 2 : 1;
    if (crowded) found('swarm');
    nectar = 0;
    day++;
    if (cell === 2) {
      scouts = [...NEAR[place], ...(Math.random() < 1 / 3 ? [FAR[place]] : [])];
      // they don't dance for a place that's got a hive in it, unless everywhere has
      const free = [...new Set([...scouts, FAR[place]])].filter((i) => !hivesAt(i)), known = scouts.filter((i) => free.includes(i));
      if (free.length) scouts = known.length ? known : free;
    }
    return {
      day: day - 1, queen: queen.n,
      gathered: Math.round(today.gathered), flowers: [...today.flowers],
      made: today.made, spent: today.spent, built: today.built, cost: today.cost, broke: today.broke,
      came: Object.entries(today.came).filter(([k]) => k in WHO).sort((x, y) => y[1] - x[1]), downed: today.downPM, inside: today.inside, stolen: today.stolen,
      banked, bank: save.bank,
      best: ((t?: Tower): [string, number] | undefined => t?.kills ? [t.form ? postName(t.form, t.q) : `A ${TOWERS[t.kind].name.toLowerCase()}`, t.kills] : undefined)([...towers].sort((a, b) => (b.kills ?? 0) - (a.kills ?? 0))[0]),
      raised: 1 + born, onPollen: born, tomorrow,
      lost, died, wear, mites0, mites, cell, tore, record,
    };
  };
  // ---- the evening ----
  // The day's held, and it's counted and saved before the evening starts. So
  // there's nothing to lose out here, no clock, and going in is up to them
  // the morning's bar, and the way in, when it's nectar runs
  const elLoad = o.runs ? $('[data-load]') : null, elHomeB = o.runs ? $<HTMLButtonElement>('[data-take-home]') : null;
  let barWas = '';
  const drawLoad = (on: boolean) => {
    if (!elLoad || !elHomeB) return;
    elLoad.hidden = !on;
    elHomeB.hidden = !(on && phase === 'forage') || !!coach || firstFlight.on || (load1 <= 0.5 && runNo === 1);
    if (!on) return;
    const all = Math.min(1, load1 / Math.max(1, room())), pc = full() ? 100 : Math.floor(all * 100), p = load1 > 0 ? Math.min(1, loadP / load1) : 0, now = `${pc} ${Math.round(p * 50)}`;
    write(elHomeB.firstElementChild!, homeSay(load1));
    if (now === barWas) return;
    barWas = now;
    elLoad.style.setProperty('--all', all.toFixed(3)); elLoad.style.setProperty('--n', (all * (1 - p)).toFixed(3));
    elLoad.classList.toggle('is-all', pc >= 100); elHomeB.classList.toggle('is-all', pc >= 100);
    write(elLoad.querySelector('b')!, pc >= 100 ? 'Full' : `${pc}%`);
    elLoad.setAttribute('aria-label', pc >= 100 ? 'The bees are full' : `The bees are ${pc}% full${p > 0.05 ? ', some of it pollen' : ''}`);
  };
  const elDusk = $('[data-dusk]'), elDuskSay = $('[data-dusk-say]'), elGoIn = $<HTMLButtonElement>('[data-go-in]');
  let tonight: NightReport | null = null, sayT = 0, firefliesSaid = false;
  // sat in the flowers: how long they've been still, where they set off from, who's got something to say and where she is
  let stillT = 0, went = false, talk: Line[] = [], talkT = 0, speaker = 0, hinted = false, doorT = 0, asleepSaid = false;
  const from = { x: 0, z: 0 }, satAt = { cx: 0, cy: 0 };
  let perches: Perch[] = [];
  const firstTo: Record<string, string> = {}; // which bee was first to each flower this morning
  const duskSay = (s: string, secs = 6) => { elDuskSay.textContent = s; elDuskSay.classList.add('is-on'); sayT = secs; };
  // who else is about, and somewhere for them that isn't in the way of anything
  const callIn = () => {
    let seed = 0;
    for (const c of colId) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
    const who = visitorOn(day - 1, seed), rnd = seeded(1 + ((seed + 1) * 7919 + day * 104729) % 2147483600), arch = homestead.arch;
    if (homestead.group.visible && who === 'hedgehog') { visitors.come(who, arch.x + 5, -23, 0); return; }
    if (homestead.group.visible && who === 'keeper') { visitors.come(who, arch.x - 3.6, -23.6, 0.25); return; }
    let x = 0, z = 0;
    for (let i = 0; i < 40; i++) {
      const d = 10 + rnd() * 7, a = (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.5);
      x = Math.sin(a) * d; z = -Math.cos(a) * d;
      if (SLOTS.every((s) => Math.hypot(s.x - x, s.z - z) > 2) && patches.every((pt) => Math.hypot(pt.x - x, pt.z - z) > pt.r + 1.4) && ruins.every((r) => Math.hypot(r.x - x, r.z - z) > 3) && [[6.4, -15.6], [8, -16.8], [-6.4, -18.4]].every(([a, b]) => Math.hypot(a - x, b - z) > 2.2)) break;
    }
    visitors.come(who, x, z, who === 'keeper' ? -Math.atan2(x, -z) * 0.5 : who === 'snail' ? 0.5 : 0);
  };
  const wayTo = (x: number, z: number) => { const dx = x - P.x, dz = z - P.z, a = Math.atan2(dx, -dz); return Math.abs(a) < 0.35 ? 'straight ahead' : Math.abs(a) > 2.1 ? 'back towards the hive' : a > 0 ? 'over to the right' : 'over to the left'; };
  // ---- stroking them: a finger or the mouse over whoever's sat there, one or the lot ----
  const stroked = new Map<string, number>();
  let strokeSaid = false, strokeId = -1, strokeT = 0, strokedAll = false, onBees = false;
  const nearestBee = (x: number, y: number) => {
    const r = o.root.getBoundingClientRect();
    let best = -1, d = 1e9;
    swarm.forEach((b, i) => { if (!b.landed) return; const p = project(b.x, b.y + 0.08, b.z), q = Math.hypot(r.left + (p.x * 0.5 + 0.5) * r.width - x, r.top + (0.5 - p.y * 0.5) * r.height - y); if (q < d) { d = q; best = i; } });
    // and how big she is on the screen, so the whole of her can be touched, with room for a thumb
    const b = swarm[best], big = b ? (0.26 * viewH) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.max(0.5, camera.position.distanceTo(v3.set(b.x, b.y, b.z)))) : 0;
    return { i: best, d, on: best >= 0 && d < Math.max(44, big) };
  };
  const stroke = (i: number) => {
    const b = swarm[i];
    if (!b || !settle.on || settle.fuss(seatNo(i)) > 0.6) return;
    const n = stroked.get(b.w.n) ?? 0;
    settle.pat(seatNo(i));
    stroked.set(b.w.n, n + 1);
    if (!o.reduceMotion) sunlight.puff(b.x, b.z, 0.22, '#ffe0a0');
    learn('stroke');
    talkT = Math.max(talkT, 7);
    if (!strokedAll && swarm.every((x) => stroked.has(x.w.n))) { strokedAll = true; strokeT = 5; if (swarm.length > 1) duskSay("That's everybody said goodnight to.", 7); }
    else if (strokeT <= 0) { strokeT = 0.7; duskSay(strokeSay(b.w, day - 1, n > 0), 5); }
  };
  const strokeAt = (x: number, y: number) => { const { i, on } = nearestBee(x, y); if (on) { stroke(i); return true; } return false; };
  const setOff = () => { strokeId = -1; onBees = false; settle.rise(); stillT = 0; swarm.forEach((b) => { b.landed = false; }); };
  // back at their own door: in they go, one at a time
  const flyIn = () => {
    if (o.reduceMotion) { goIn(); return; }
    swarm.forEach((b) => { b.landed = false; });
    settle.goIn(swarm.length, doorAt);
    stickOff();
    duskSay("That's them home.", 5);
  };
  const eveningTick = (dt: number) => {
    if (sayT > 0 && (sayT -= dt) <= 0) elDuskSay.classList.remove('is-on');
    visitors.update(dt);
    const wants = (!!steer && steer.push > 0.02) || Math.hypot(P.tx - P.x, P.tz - P.z) > 0.6, moving = Math.hypot(P.vx, P.vz) > 0.4;
    settle.tick(dt, wants);
    if (settle.homing) { P.tx = P.x; P.tz = P.z; if (settle.done) night(); return; }
    if (!went && Math.hypot(P.x - from.x, P.z - from.z) > 1.5) went = true;
    // near something that isn't a bee
    if (visitors.near(P.x, P.z)) {
      const who = visitors.who!, fresh = !save.guide.includes(who);
      visitors.meet(); hinted = true;
      duskSay(`${MET[who]}${fresh ? " It's in the field guide." : ''}`, 7);
      found(who);
    }
    if (settle.on) {
      if (wants) { setOff(); return; }
      talkT -= dt; strokeT -= dt;
      if (!strokeSaid && settle.t > 3.2 && sayT <= 0 && !learned('stroke')) { strokeSaid = true; talkT = 7; duskSay(coarse ? 'You can stroke them, if you like. Any of them.' : 'You can stroke them with the mouse, if you like. Or press space.', 6); }
      else if (talkT <= 0 && sayT <= 0 && talk.length) { duskSay(talk.shift()!.say, 6); talkT = 9; } else if (!asleepSaid && settle.asleep === 1 && sayT <= 0 && swarm.length > 1) { asleepSaid = true; duskSay("That's all of them asleep.", 6); }
      return;
    }
    // home: near the door, once they've been anywhere
    doorT = went && Math.hypot(P.x, P.z - (doorAt.z - 0.7)) < 1.5 ? doorT + dt : 0;
    if (doorT > 0.25) { flyIn(); return; }
    stillT = went && !wants && !moving && Math.hypot(P.x, P.z) > 3.6 ? stillT + dt : 0;
    if (stillT > 0.55) {
      const l = talk[0], i = l?.who ? swarm.findIndex((b) => b.w.n === l.who) : 0;
      speaker = Math.max(0, i); talkT = learned('stroke') ? 2.6 : 3.4; satAt.cx = ptr.cx; satAt.cy = ptr.cy;
      settle.sit(swarm.length, P, perches, !!tonight?.lost.length, topOf);
      if (!o.reduceMotion) sunlight.puff(P.x, P.z, 1.8, '#ffe0a0');
      return;
    }
    if (!firefliesSaid && eve.out > 0.2 && sayT <= 0) { firefliesSaid = true; duskSay('The fireflies are out.', 4); }
    else if (!learned('door') && eve.t > 45 && sayT <= 0) { learn('door'); duskSay('Their door is lit. Fly them home when you like.', 7); }
    else if (!hinted && eve.t > 13 && sayT <= 0 && visitors.who) { hinted = true; const at = visitors.where(); duskSay(HINT[visitors.who](wayTo(at.x, at.z)), 7); }
  };
  // the one with something to say gets the seat nearest the view
  const seatNo = (i: number) => (i === speaker ? 0 : i === 0 ? speaker : i);
  const evening = () => {
    clearField();
    tonight = settleNight();
    phase = 'evening';
    storeRun(snapshot());
    stickOff();
    P.tx = P.x; P.tz = P.z; P.vx = P.vz = 0; steer = null; flying = false; stroked.clear(); strokedAll = strokeSaid = false;
    firefliesSaid = hinted = went = asleepSaid = false; stillT = doorT = talkT = 0; from.x = P.x; from.z = P.z;
    // anything in flower will do to sit on, drunk or not
    perches = [...wildflowers.heads, ...patches.flatMap((pt) => pt.at.map((f) => ({ x: f.x, z: f.z, y: f.hy * (0.75 + 0.25 * (f.max ? Math.max(0, f.n) / f.max : 0)) })))];
    talk = linesFor(swarm.map((b) => b.w), day - 1, firstTo, tonight);
    eve.begin();
    const lamp = homestead.group.visible ? homestead.arch : { x: pathAt(17) + 1.6, y: 3.6, z: -17 };
    eve.hang(doorAt, lamp, !homestead.group.visible);
    callIn();
    elDusk.hidden = false;
    hud.classList.add('is-dusk');
    duskSay(learned('evening') ? 'Nothing else is coming tonight.' : 'Nothing else is coming tonight. Stop over some flowers and let them rest.', learned('evening') ? 5 : 8);
    learn('evening');
  };
  const goIn = () => { if (phase === 'evening' && !paused) night(); };
  const beeSize = bee.body.scale.x;
  const leaveDusk = () => { bee.body.scale.setScalar(beeSize); eve.end(); settle.end(); visitors.leave(); tonight = null; stickOff(); elDusk.hidden = true; elDuskSay.classList.remove('is-on'); hud.classList.remove('is-dusk'); };
  const night = () => {
    const r = tonight ?? settleNight();
    phase = 'night';
    leaveDusk();
    clearField();
    showNight(r);
  };
  const showNight = (r: NightReport) => {
    if (o.beatDays && r.day === o.beatDays + 1) toast(`Beaten: they held it for ${plural(o.beatDays, 'day')}`, true, true);
    tellDay(r);
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(grains(save.pol))));
    look = null;
    queenOut = r.cell === 2;
    harvested = due;
    gifting = !due && giftsFor(save.owed, save.gifts).length > 0; giftPick = ''; // the page was closed before it was picked
    queenDo = '';
    if (queenOut) {
      $('[data-queen-say]').textContent = `She's Queen ${queen.n}'s daughter, and a hive only keeps one queen.`;
    }
    tod = 1.4;
    views.go({ height: 'inside', sheet: 'night' });
    elNight.classList.toggle('is-arriving', !o.reduceMotion); // down through the door, once
    nightComb.show({ ...dress(breed, queen.id), ws: inside().ws, q: queen, d: day, gone: [...r.lost, ...r.died], raised: r.raised, bank: r.bank, banked: r.banked, mites: blind() ? null : mites, cell: r.cell });
    showStep('tally');
    hud.classList.remove('is-playing');
  };
  // ---- the harvest ----
  // The last night of a season. The jar comes out of the bank, the bees eat
  // through the winter from what's left, and the rest is there to spend in spring
  let take = 0, harvested = false, newPure = false, jar: Jar | null = null, gone: string[] = [];
  const elTake = $<HTMLInputElement>('[data-hv-take]'), filling = fillingJar($('[data-hv-jar]'), o.reduceMotion);
  const beesNow = () => Math.max(swarm.length, base);
  const drawTake = () => {
    const w = afterWinter(save.bank, take, beesNow(), perBee());
    const h = honeyOf(season.flowers, season.honey, take);
    filling.to(take, { col: h.col, name: h.name });
    // the mix, and what would make more of it. Older honey waters it down, so fewer jars can be purer
    const [first] = h.mix, all = honeyOf(season.flowers).mix[0]?.[1] ?? 0, few = pureJars(season.flowers, season.honey);
    $('[data-hv-mix]').innerHTML = first ? `${mixBar(h.mix)}<span>${mixSay(h.mix)}. ${h.pure ? "That's pure." : all >= PURE ? (few && take > few * JAR ? `${plural(few, 'jar')}${few > 1 ? ' or fewer' : ''} would be pure.` : few ? "Fill a jar and it's pure." : "Not enough of it for a pure jar.") : first[1] >= NAMED ? `${PURE * 100}% makes it pure.` : `${NAMED * 100}% of one gets its name on the jar.`}</span>` : '';
    elTake.style.setProperty('--k', `${Number(elTake.max) ? (take / Number(elTake.max)) * 100 : 0}%`);
    $('[data-hv-n]').textContent = `${take}g`;
    { const full = Math.max(0, jarsIn(take) - 1), el = $('[data-hv-full]'), html = full ? `${'<i></i>'.repeat(Math.min(full, 8))}<span>${full > 8 ? `and ${full - 8} more ` : ''}already full</span>` : ''; if (el.innerHTML !== html) el.innerHTML = html; }
    $('[data-hv-eat]').textContent = `${beesNow() - w.lost} of ${beesNow()}`;
    $('[data-hv-left]').textContent = `${w.left}g`;
    const say = $('[data-hv-say]');
    say.classList.toggle('is-bad', w.lost > 0);
    say.textContent = w.lost ? `${plural(w.lost, 'bee')} won't survive winter.${take && !afterWinter(save.bank, 0, beesNow(), perBee()).lost ? ' Put less in the jar and they will.' : ''}`
      : take ? 'Every bee will survive winter.' : 'Every bee will survive winter. No jars, though.';
    if (step === 'harvest') frost(coldOf(beesNow(), w.lost));
    const sz = worthOf(take, h.pure), up = SIZES[sizeOf(take)], better = sz > sizeOf(take);
    $('[data-hv-size]').textContent = jarsIn(take) ? inJars(take) : 'In the jar';
    const pick = giftsFor(sz, save.gifts).length, more = !better && up && Number(elTake.max) >= up.at ? ` ${up.jars} jars get you something better.` : '';
    $('[data-hv-gets]').textContent = pick ? `${better ? 'Pure, so it gets' : 'Gets'} you 1 ${better ? 'better ' : ''}thing from ${pick}, for good.${more}` : sz ? 'The family has everything a jar can get it.' : `A full jar is ${JAR}g, and it gets the family something for good.`;
    if (step === 'harvest') drawDots();
  };
  const openHarvest = () => {
    const most = mostOf(save.bank), n = beesNow();
    take = startAt(save.bank, n, perBee());
    const h = honeyOf(season.flowers, season.honey, take);
    elTake.step = String(stepOf(save.bank));
    elTake.max = String(most);
    elTake.value = String(take);
    elTake.disabled = !most;
    filling.open({ n: take, col: h.col, name: h.name, by: `Queen ${queen.n}, day ${harvestDay(day)}` });
    // written down since the first day of it, or it says where from
    const all = season.from <= day - 7;
    $('[data-hv-lead]').innerHTML = most ? `They made <b>${season.honey}g</b> ${all ? 'this season' : `since day ${season.from}`}. Each of the ${n} bees eats ${perBee()}g over winter, and the rest can go in jars.`
      : 'Nothing to spare for a jar this time. The bees need what there is.';
    drawTake();
  };
  elTake.addEventListener('input', () => { take = Number(elTake.value); drawTake(); });
  const settleHarvest = () => {
    if (!due) return;
    const n = beesNow(), w = afterWinter(save.bank, take, n, perBee()), h = honeyOf(season.flowers, season.honey, take);
    // the oldest go first
    const old = [...swarm].sort((a, b) => a.w.born - b.w.born).slice(0, w.lost);
    old.forEach((b) => remember(b.w, "Didn't survive the winter"));
    gone = old.map((b) => b.w.n);
    if (old.length) { swarm = swarm.filter((b) => !old.includes(b)); reslot(); }
    base = Math.max(4, n - w.lost);
    save.bank = w.left;
    jar = { n: take, key: h.key, name: take ? h.name : 'An empty jar', col: h.col, say: take ? h.say : 'You left it all for the bees.', q: queen.n, day: harvestDay(day), season: seasonOf(harvestDay(day)), at: place, home: [n - w.lost, n], when: Date.now(), ...(take && h.mix.length && { mix: h.mix.map(([k, s]): [string, number] => [k, Math.round(s * 1000) / 1000]), ...(h.pure && { pure: true }) }) };
    newPure = h.pure && !save.jars.some((j) => j.pure && j.key === h.key);
    save.jars.push(jar);
    save.owed = Math.max(save.owed, worthOf(take, h.pure)) as typeof save.owed;
    gifting = giftsFor(save.owed, save.gifts).length > 0;
    giftPick = '';
    due = false;
    season = season0(day);
    store(save);
    storeRun(snapshot());
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(grains(save.pol))));
    if (old.length) nightComb.redraw({ ws: inside().ws, raised: 0, gone: [] });
    nightComb.spend(save.bank);
  };
  /** how many of a harvest's jars are still on the shelf. One that never filled always is */
  const leftOf = (j: Jar) => (jarsIn(j.n) ? jarsIn(j.n) - (j.sold ?? 0) : 1);
  const lookOf = (j: Jar) => ({ n: j.n, col: j.col, name: j.name, by: `Queen ${j.q}, day ${j.day}`, lid: true });
  const jarLi = (j: Jar, cls = '') => { const all = jarsOf({ ...lookOf(j), by: undefined }).slice(0, 5); return `<li class="${cls}${all.length > 1 ? ' is-lot' : ''}" style="--honey:${j.n ? j.col : 'transparent'}"><div class="hg-jar">${all.map((l) => jarHTML(l)).join('')}</div><h3>${j.name}</h3><p>${j.n ? (jarsIn(j.n) ? `${inJars(j.n)}, ${j.n}g` : `${j.n}g`) : 'Nothing in it'}</p><p>Queen ${j.q}<br>Day ${j.day}</p></li>`; };
  const drawWinter = () => {
    if (!jar) return;
    const [saw, of] = jar.home, rest = gone.length - 2, best = biggest(save.jars);
    $('[data-winter-say]').innerHTML = gone.length ? `They ran short. <em>${gone.length <= 3 ? listOf(gone) : `${gone.slice(0, 2).join(', ')} and ${rest} more`}</em> didn't survive. <b>${saw}</b> of ${of} did.`
      : `They kept warm round Queen ${queen.n} and ate what you left. All <b>${of}</b> survived.`;
    // the new one goes on the shelf beside the last few. More than 1, and they have it to themselves
    $('[data-winter-shelf]').innerHTML = (jarsIn(jar.n) > 1 ? [jar] : save.jars.slice(-3)).map((j) => jarLi(j, j === jar ? 'is-new' : '')).join('');
    void paintJars($('[data-winter-shelf]'), o.reduceMotion, $('[data-winter-shelf]').querySelector('.is-new'));
    $('[data-winter-jar]').textContent = `${jar.say ? `${jar.say} ` : ''}${newPure ? `That's ${pureSoFar(save.jars)} of ${HONEYS.length} pure honeys. ` : ''}${save.jars.length > 1 && best === jar ? 'Your biggest harvest yet. ' : ''}The shelf's in the shed.`;
  };
  // ---- what the jar gets you: 1 thing of 3, kept by the family for good ----
  let gifting = false, giftPick: GiftKey | '' = '';
  const drawGifts = () => {
    const { jars } = SIZES[Math.max(1, save.owed) - 1], last = save.jars.at(-1);
    $('[data-gift-say]').textContent = `${last?.pure ? last.name : jars === 1 ? 'A full jar' : `${jars} full jars`} ${last?.pure || jars === 1 ? 'gets' : 'get'} you 1 of these. The family keeps it for good, whatever happens to the hive.`;
    $('[data-gifts]').innerHTML = giftsFor(save.owed, save.gifts).map((g: Gift) => `<button type="button" data-gift="${g.key}" aria-pressed="${giftPick === g.key}"><b>${g.name}</b><small>${g.what}</small></button>`).join('');
  };
  $('[data-gifts]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-gift]');
    if (!b) return;
    e.stopPropagation();
    giftPick = b.dataset.gift as GiftKey;
    drawGifts(); drawDots();
    hud.querySelector<HTMLElement>(`[data-gift="${giftPick}"]`)?.focus({ preventScroll: true });
  });
  const settleGift = () => {
    if (!giftPick || has(giftPick)) return;
    save.gifts.push(giftPick);
    save.owed = 0;
    if (giftPick === 'comb') base += 4;
    if (giftPick === 'door') { reducer = true; const w = loadWorld(); w.cols.forEach((c) => (c.reducer = true)); storeWorld(w); }
    store(save);
    storeRun(snapshot());
    toast(GIFTS.find((g) => g.key === giftPick)!.name, true);
  };
  // closed before it was taken: it's still the last night of the season
  const lateHarvest = () => {
    phase = 'night';
    missed = harvested = true;
    look = null; queenOut = false; queenDo = '';
    todayNew.length = 0;
    tod = 1.4;
    views.go({ height: 'inside', sheet: 'night' });
    elNight.classList.remove('is-arriving');
    nightComb.show({ ...dress(breed, queen.id), settled: true, ws: inside().ws, q: queen, d: day, gone: [], raised: 0, bank: save.bank, banked: 0, mites: blind() ? null : mites, cell: blind() ? 0 : cell });
    showStep('harvest');
    hud.classList.remove('is-playing');
  };
  // the night, one thing at a time: the tally, what to do about a new queen, what went in the guide today, then what to spend honey on
  let step = 'tally';
  let missed = false; // the page was closed on the harvest, so it's taken before the day starts
  const nightSteps = () => missed ? ['harvest', 'winter', ...(gifting ? ['gift'] : []), 'spend'] : ['tally', ...(queenOut ? ['queen'] : []), ...(queenDo === 'swarm' ? ['scouts'] : []), ...(harvested ? ['harvest', 'winter'] : []), ...(gifting ? ['gift'] : []), ...(todayNew.length ? ['finds'] : []), 'spend', ...(moveNext ? ['flight'] : [])];
  const drawDots = () => {
    $('[data-look-back]').hidden = !look;
    $('[data-look-buy]').hidden = !look || step === 'spend';
    $('[data-night-dots]').hidden = elMorningBtn.hidden = !!look;
    if (look) return;
    const st = nightSteps(), i = st.indexOf(step);
    $('[data-night-dots]').innerHTML = st.map((_, n) => `<li${n === i ? ' class="is-on"' : n < i ? ' class="is-done"' : ''}></li>`).join('');
    // with other colonies, the night ends at the board, to pick where to go
    $('[data-morning-t]').textContent = step === 'harvest' ? (take ? (jarsIn(take) > 1 ? 'Fill the jars' : 'Fill the jar') : 'Leave it all') : i < st.length - 1 ? 'Next' : splitNext || !moveNext && loadWorld().cols.some((c) => c.id !== colId) ? 'To the apiary' : 'Next morning';
    elMorningBtn.disabled = (step === 'queen' && !queenDo) || (step === 'gift' && !giftPick);
  };
  const showStep = (name: string) => {
    step = name;
    elNsay.prepend(elFrost); // behind the words, over the dark they're on
    frost(0);
    elNight.querySelectorAll<HTMLElement>('[data-step]').forEach((s) => (s.hidden = s.dataset.step !== name));
    if (name !== 'tally' && name !== 'look') elNight.classList.remove('is-arriving');
    elNight.dataset.at = name;
    elNight.querySelector('.hg-nsay-in')!.scrollTop = 0;
    const title: Record<string, string> = { look: `Queen ${look?.queen?.n ?? ''}'s hive`, tally: `Day ${day - 1} held`, queen: 'A new queen', scouts: 'Follow a scout', harvest: 'The harvest', winter: 'Winter', gift: 'Pick one', finds: 'Found today', spend: 'Spend pollen', flight: save.places.includes(moveTo) ? 'Off they go' : 'Somewhere new' };
    $('[data-night-title]').innerHTML = `${title[name]}<span class="dot">.</span>`;
    if (name === 'tally') drawPage();
    if (name === 'queen') drawQueenDo();
    if (name === 'scouts') drawScouts();
    if (name === 'harvest') openHarvest();
    if (name === 'winter') drawWinter();
    if (name === 'gift') drawGifts();
    if (name === 'finds') renderNew();
    if (name === 'spend') drawJobs();
    if (name === 'flight') {
      // the swarm flies to its new home, and the fog lifts off it if it's new
      const fresh = !save.places.includes(moveTo), wind = moveTo === FAR[place] && !NEAR[place].includes(moveTo);
      const fm = $('[data-flightmap]');
      fm.innerHTML = mapSVG({ fly: [place, moveTo], wind });
      const msvg = fm.querySelector<SVGSVGElement>('svg');
      msvg?.setCurrentTime?.(0);
      if (msvg && !o.reduceMotion) {
        const end = msvg.dataset.frame!.split(' ').map(Number), start = mapFrame([place]);
        // start close on the old hive (same shape as the end frame), then pull back as the swarm goes
        const sw = Math.min(end[2], start[2] * 1.1), sh = sw * (end[3] / end[2]);
        const from = [MAP_AT[place][0] - sw / 2, MAP_AT[place][1] - sh / 2 + 6, sw, sh];
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, Math.max(0, (now - t0 - 250) / 1700)), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          msvg.setAttribute('viewBox', from.map((v, i) => v + (end[i] - v) * e).join(' '));
          if (k < 1 && msvg.isConnected) requestAnimationFrame(step);
        };
        msvg.setAttribute('viewBox', from.join(' '));
        requestAnimationFrame(step);
      }
      $('[data-flight-text]').innerHTML = `The swarm ${wind ? 'comes down, a long way from home,' : 'settles'} in <b>${PLACES[moveTo].name}</b>.${fresh ? ' Nobody from the colony has been here before.' : ''} A daughter queen keeps the old hive in ${PLACES[place].name}.`;
    }
    drawDots();
    elMorningBtn.focus({ preventScroll: true });
  };
  const nightNext = () => {
    if (look) return;
    if (step === 'tally' && page < told.length - 1) { page++; drawPage(); return; }
    const st = nightSteps(), i = st.indexOf(step);
    if (going || (step === 'queen' && !queenDo) || (step === 'gift' && !giftPick)) return;
    if (step === 'queen') settleQueen();
    if (step === 'harvest') settleHarvest();
    if (step === 'gift') settleGift();
    if (i >= st.length - 1) endNight();
    else showStep(st[i + 1]);
  };
  // The night's over. With other colonies, they have their day now, and the
  // keeper picks where to go tomorrow from the board. A swarm takes the keeper
  // with it, so that one goes straight on to its new home
  const endNight = () => seam(elNight, 'is-leaving', 420, () => phase === 'night', dawn);
  const dawn = () => {
    const alone = !loadWorld().cols.some((c) => c.id !== colId);
    if (alone && !splitNext) { morning(); return; }
    if (!alone) awayDays();
    if (moveNext) { morning(); return; }
    if (splitNext) {
      // straight to where the hive's split, with last night's young grown
      const id = colId;
      splitNext = false;
      setSwarm(Math.max(swarm.length, base));
      storeRun(snapshot());
      home();
      apPick(id);
      apSplit = true;
      splitTo = splitPlaces(place)[0] ?? 0;
      apRedraw('[data-ap3-split="go"]');
      return;
    }
    storeRun(snapshot());
    home();
    if (!o.reduceMotion) { ap3.rise(1.9); elAp3.classList.add('is-rising'); }
  };
  // ---- the end of a hive ----
  // It's settled and saved the moment it happens, before anything's shown, so
  // there's no way back to that morning. Whoever got out goes to another hive,
  // or, if that was the only one, starts again with her daughter.
  // left: she got out in time, with half of them (see leaveNow)
  type Fell = { left: boolean; n: number; /** the hive they're joining */ to?: string; q?: string; /** the daughter who starts again */ girl?: string; days: number };
  let fell: Fell | null = null, fled = false;
  const settleFall = (left: boolean): Fell => {
    const q = queen, days = daysHere(q, day), kind = hiveKind;
    if (left) {
      const keep = Math.ceil(swarm.length / 2);
      swarm.slice(keep).forEach((b) => remember(b.w, 'Stayed with the hive'));
      today.lost += swarm.length - keep;
      swarm.length = keep;
      reslot();
    }
    const out = swarm.map((b) => b.w), n = out.length;
    save.best = Math.max(save.best, honey);
    addTally({ honey: Math.max(0, honey - today.honey0 + today.spent), down: today.down, lost: today.lost });
    save.bank += honey - today.honey0;
    save.pol = Math.max(0, save.pol + larder); larder = 0;
    usedTraps();
    save.stats.down += today.down; save.stats.lost += today.lost;
    wroteDay(q, { day, honey: Math.max(0, honey - today.honey0 + today.spent), stopped: today.downPM, lost: today.lost, away: false });
    today.honey0 = honey;
    leaveRuin(q, place, kind, day);
    const l = save.line.find((x) => x.id === q.id);
    if (left) (l && (l.fled ??= []).push([day, place, n]));
    else {
      endReign(`The ${lastFoe} took the hive`);
      if (l) l.fell = { came: Object.values(today.came).reduce((a, b) => a + b, 0), stopped: today.downPM, inside: today.inside, lost: today.lost, out: n };
    }
    // the others had their day while this went on
    if (loadWorld().cols.some((c) => c.id !== colId)) awayDays();
    const w = loadWorld();
    w.cols = w.cols.filter((c) => c.id !== colId);
    const f: Fell = { left, n, days };
    const start = { honey: 0, reducer: false, dmg: 1, fireEvery: 0.4, towers: [], waggles: 1, breed, hiveKind: hiveChosen ? kind : undefined, keeper };
    const dest = [...w.cols].sort((a, b) => (a.bees?.length ?? a.base) - (b.bees?.length ?? b.base))[0];
    if (left) {
      // as a swarm does: a new place, the mites mostly left behind, and nothing built
      const at = [...NEAR[place]].sort((a, b) => hivesAt(a, w) - hivesAt(b, w))[0];
      w.cols.push({ ...snapshot(), towers: [], reducer: false, cell: undefined, due: undefined, day: day + 1, place: at, moves: moves + 1, base: Math.max(4, Math.ceil(base / 2)), mites: Math.round(mites * 3.5) / 10, season: season0(day + 1) });
      w.active = colId;
      (l && (l.moved ??= []).push([day + 1, at]));
      if (!save.places.includes(at)) save.places.push(at);
    } else if (dest) {
      const bees = [...(dest.bees ?? []), ...out.map((b) => ({ ...b, born: b.born - day + dest.day }))].slice(0, MAX_SWARM);
      Object.assign(dest, { bees, base: Math.max(dest.base, bees.length) });
      w.active = dest.id!;
      f.to = dest.id; f.q = dest.queen?.n ?? 'unknown';
      const news = w.away?.find((a) => a.id === dest.id);
      if (news && n) news.say += ` ${plural(n, 'bee')} from Queen ${q.n}'s hive moved in.`;
    } else {
      const id = newId(), girl = { ...newQueen(-6, q.id ?? null), since: 1 };
      w.cols.push({ ...start, id, day: 1, base: Math.max(4 + save.up.bees * 2 + (has('comb') ? 4 : 0), n), place, queens: 0, moves: 0, mites: Math.max(4, Math.round(mites * 3.5) / 10), season: season0(1), queen: girl, bees: out.map((b) => ({ ...b, born: b.born - day + 1 })), tally: tally0() });
      w.active = id;
      enrol(girl, id, place, 1);
      save.line.at(-1)!.after = true;
      f.girl = girl.n;
    }
    storeWorld(w);
    store(save);
    return f;
  };
  const elLine = $('[data-over-line]'), elRest = $('[data-over-rest]'), elOverGo = $('[data-over-go]'), elFollow = $<HTMLButtonElement>('[data-follow]');
  let overT: ReturnType<typeof setTimeout>[] = [];
  const gameOver = (left = false) => {
    if (phase !== 'defend' && phase !== 'forage') return;
    phase = 'over';
    slow = 0.25;
    burst(0, 1, 0, 50, '#f0b02a', 4);
    fell = settleFall(left);
    while (incoming.length) dropIncoming(0);
    shots.length = 0;
    hud.classList.remove('is-playing');
    if (!ending) { ending = createEnding({ windy, still: o.reduceMotion }); scene.add(ending.group); }
    ending.begin();
    eve.begin(); // the same dusk, and the same fireflies
    hiveShown = ''; // this one's not going to be used again
    wreck(hive);
    hive.add(crumbs(queen.id ?? ''));
    elLine.textContent = lineFor(queen.n, PLACES[place].name, fell.days, left);
    elRest.textContent = restFor(fell.n, { left, to: fell.q, girl: fell.girl });
    elFollow.textContent = goFor(fell.n, { left, girl: fell.girl });
    elOver.classList.remove('is-line', 'is-rest');
    views.go({ height: 'meadow', sheet: 'over' });
    elOverGo.inert = true;
    const k = o.reduceMotion ? 0 : 1000;
    overT = [setTimeout(() => elOver.classList.add('is-line'), END.line * k), setTimeout(overReady, END.there * k)];
  };
  // they've got to the branch, or the player didn't want to wait
  const overReady = () => {
    if (phase !== 'over' || !active) return;
    overT.forEach(clearTimeout);
    ending?.skip();
    elOver.classList.add('is-line', 'is-rest');
    elOverGo.inert = false;
    elFollow.focus({ preventScroll: true });
  };
  const overWait = () => phase === 'over' && !elOver.classList.contains('is-rest');
  // everything the ending did to the meadow, undone
  const mend = () => {
    overT.forEach(clearTimeout);
    ending?.end();
    eve.end();
    fell = null;
    lean(hive, 0);
  };
  const followOn = () => {
    if (phase !== 'over' || !fell) return;
    if (overWait()) { overReady(); return; }
    const { to, left } = fell;
    ending?.fly();
    seam(elOver, 'is-leaving', 1150, () => phase === 'over', () => {
      mend();
      if (to) { home(); apPick(to); return; }
      freshHive();
      const r = loadRun();
      if (r) restore(r);
      fled = left;
      morning();
    });
  };
  // ---- a last choice, when it's nearly gone: get her out with half of them ----
  // Not while there's a spare queen: she'd take it on. The fight waits for the answer
  const canLeave = () => phase === 'defend' && queens < 1 && hiveHp > 0 && hiveHp <= HIVE_HP * 0.3 && swarm.length > 1 && finale < 0 && !coach;
  const askLeave = () => {
    if (paused || !canLeave()) return;
    halt();
    const n = swarm.length, keep = Math.ceil(n / 2);
    $('[data-leave-when]').textContent = `Day ${day}, afternoon`;
    $('[data-leave-say]').textContent = `Queen ${queen.n} gets out with ${keep} of the ${n} bees, and you keep the honey. The hive goes, and everything built round it.`;
    views.go({ height: 'meadow', sheet: 'leave' });
    $('[data-leave-stay]').focus({ preventScroll: true });
  };
  const leaveNow = () => { if (views.at.sheet !== 'leave') return; unpause(); gameOver(true); };
  // a first game starts at the hut (hive/arrival.ts): there's a box of Buckfasts on the bench from
  // the last keeper, and an empty National out in the meadow for them. After that they're yours to pick
  const firstDay = () => {
    views.open({ height: 'meadow', sheet: 'arrive' });
    arrival.start(KEEPER0, ({ keeper: k, queen: q }) => {
      if (going) return false;
      unpack(['national']); save.poster = 1; store(save);
      elDoor.classList.add('is-day'); // out into the daylight
      setTimeout(() => elDoor.classList.remove('is-day'), 2600);
      seam(SHEETS.arrive, 'is-out', 700, () => views.at.sheet === 'arrive', () => beginDays(true, false, { breed: 'buckfast', hive: 'national', keeper: k, queen: q }));
      return true;
    });
  };
  // the first, or the first again when they're all gone. After that you split one you have
  const newColony = () => openSetup((c) => beginDays(true, true, c));
  const beginDays = (fresh: boolean, keep: boolean, c: Choice | null, from?: { id: string; place: number }) => {
    // off to a hive: last night's news from the others has been read
    const w0 = loadWorld();
    if (w0.away) { delete w0.away; storeWorld(w0); }
    freshHive();
    const founded = () => {
      if (!c) return;
      breed = c.breed; hiveKind = c.hive; keeper = { ...c.keeper }; hiveChosen = true;
      if (c.queen) queen.n = c.queen;
      paintSwarm(breed);
      setHiveLook(hiveKind);
      if (breed === 'carnica') { setSwarm(base + 2); reslot(); putSwarmHome(); } // Carniolans build up fast
    };
    if (fresh && keep) {
      // the old colony carries on without you; this one starts on its own
      const w = loadWorld(), p = from && w.cols.find((x) => x.id === from.id);
      w.active = '';
      founded();
      if (p?.queen && p.bees && (p.queens ?? 0) > 0) {
        // every other bee, so there are young and old in both
        const go = p.bees.filter((_, i) => i % 2 === 1), all = p.base;
        p.bees = p.bees.filter((_, i) => i % 2 === 0);
        p.queens = (p.queens ?? 1) - 1;
        p.base = Math.max(4, Math.ceil(all / 2));
        base = Math.max(4, Math.floor(all / 2));
        breed = breedOf(p);
        keeper = { ...KEEPER0, ...(p.keeper || {}) };
        paintSwarm(breed);
        mites = p.mites ?? 4;
        // her days count from 1, so their birthdays move with them
        reserve = go.map((b) => ({ ...b, born: b.born - p.day + 1 }));
        swarm = [];
        setSwarm(go.length);
        reserve = [];
        reslot();
        queen = newQueen(-6, p.queen.id ?? null);
        queen.since = 1;
        place = from!.place;
        dressPlace();
        putSwarmHome();
      }
      storeWorld(w);
      morning();
      return;
    }
    if (fresh) {
      const old = loadRun();
      if (old && !save.line.find((x) => x.id === old.queen?.id)?.end) { reignOver(old.queen, 'Her hive was given up', old.day); store(save); }
    }
    const r = fresh ? null : loadRun();
    if (r) restore(r);
    else { storeRun(null); founded(); }
    save.keeper = { ...keeper }; store(save);
    if (due) { lateHarvest(); return; }
    morning();
  };
  // ---------------- a new colony: bees and hive. You're still you ----------------
  type Choice = { breed: Breed; hive: HiveKind; keeper: Keeper; /** what they've called her, if they've been asked */ queen?: string };
  const choice: Choice = { breed: 'amm', hive: 'national', keeper: { ...KEEPER0 } };
  let setupStep = 0, setupFirst = 0, setupGo: ((c: Choice) => void) | null = null, setupHive: HiveKind = 'skep';
  const breedPicks = () => [...BREED_PICKS, ...RARE.filter((b) => has(b as GiftKey))];
  const beeArt = (b: Breed) => { const B = BREEDS[b]; return `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(23 26) rotate(-18) scale(2.5)"><ellipse cx="-1.2" cy="-4.4" rx="3.4" ry="2" fill="#f2efe8" opacity=".7"/><ellipse cx="1.8" cy="-4" rx="2.6" ry="1.6" fill="#f2efe8" opacity=".5"/><ellipse rx="5.2" ry="3.3" fill="${B.col}"/><path d="M-1.6-3.2v6.4M1.4-3.2v6.4" stroke="${B.band}" stroke-width="1.3"/><circle cx="5.6" cy="0" r="2.1" fill="${B.band}"/><path d="M-5.2 0l-1.6 .3" stroke="${B.band}" stroke-width=".8"/></g></svg>`; };
  const HIVE_ART: Record<HiveKind, string> = {
    national: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44v-5M36 44v-5" stroke="#4b3320" stroke-width="2.4"/><rect x="10" y="36" width="28" height="3" fill="#4b3320"/><rect x="11" y="22" width="26" height="14" fill="#b5793f"/><rect x="11" y="13" width="26" height="9" fill="#c58a4c"/><rect x="9" y="9" width="30" height="4.5" rx="1" fill="#8f949a"/><rect x="18" y="33" width="12" height="1.8" fill="#120a05"/></svg>',
    wbc: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 45v-5M35 45v-5" stroke="#4b3320" stroke-width="2.4"/><g fill="#ecebe4"><path d="M10 40h28l-2-8H12z"/><path d="M11 32h26l-2-8H13z"/><path d="M12 24h24l-2-7H14z"/><path d="M9 17L24 6l15 11z"/><rect x="23" y="3" width="2" height="4"/></g><rect x="19" y="37.5" width="10" height="1.8" fill="#120a05"/></svg>',
    topbar: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 44l2-12M40 44l-2-12" stroke="#4b3320" stroke-width="2.4"/><path d="M5 22h38l-4 11H9z" fill="#a8743f"/><path d="M3 22L24 13l21 9z" fill="#6f7b5a"/><g fill="#120a05"><circle cx="18" cy="27" r="1.3"/><circle cx="24" cy="27" r="1.3"/><circle cx="30" cy="27" r="1.3"/></g></svg>',
    skep: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40c0-16 7-28 16-28s16 12 16 28z" fill="#c79a52"/><g fill="none" stroke="#9c7536" stroke-width="1.3"><path d="M9 35h30M10.5 30h27M12.5 25h23M15.5 20h17M19.5 15.5h9"/></g><circle cx="24" cy="11" r="2.6" fill="#c79a52"/><rect x="5" y="40" width="38" height="3" rx="1" fill="#5a3c22"/><path d="M20 40a4 4 0 0 1 8 0z" fill="#120a05"/></svg>',
  };
  const SETUP = [
    { title: 'Your bees', sub: 'Each kind is good at one thing.' },
    { title: 'Your hive', sub: 'They all keep the rain off. Each has a catch.' },
  ];
  const drawSetup = () => {
    const st = SETUP[setupStep];
    $('[data-setup-kick]').textContent = setupFirst ? 'Split' : 'New colony';
    $('[data-setup-title]').innerHTML = `${setupFirst ? 'Their hive' : st.title}<span class="dot">.</span>`;
    $('[data-setup-sub]').textContent = st.sub;
    const body = $('[data-setup-body]');
    facing = setupStep ? choice.hive : choice.breed;
    elSetup.dataset.at = String(setupStep);
    if (setupStep === 0) {
      body.innerHTML = `<div class="hg-picks" role="radiogroup" aria-label="Your bees">${breedPicks().map((k, i) => { const B = BREEDS[k]; return `<button type="button" role="radio" aria-checked="${choice.breed === k}" data-pick="${k}"${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>${beeArt(k)}<span class="hg-pick-text"><b>${B.name}</b><small>${B.latin}</small><span class="hg-pick-trait">${B.trait}</span><span class="hg-pick-fact">${B.fact}</span></span></button>`; }).join('')}</div>`;
    } else {
      body.innerHTML = `<div class="hg-picks" role="radiogroup" aria-label="Your hive">${HIVE_PICKS.map((k, i) => {
        const H = HIVES[k], locked = hiveLocked(k), short = hivePrice(k) - save.bob;
        const lock = !locked ? '' : short > 0
          ? `<span class="hg-pick-lock">${hivePrice(k)} bob from the catalogue. You're ${short} short</span>`
          : `<span class="hg-pick-lock is-can">${coarse ? 'Tap' : 'Click'} to buy it for ${hivePrice(k)} bob</span>`;
        return `<button type="button" role="radio" aria-checked="${choice.hive === k}" data-pick="${k}"${locked ? ' aria-disabled="true" class="is-locked"' : ''}${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>${HIVE_ART[k]}<span class="hg-pick-text"><b>${H.name}</b><span class="hg-pick-fact">${H.fact}</span><span class="hg-pick-up">+ ${H.up}</span><span class="hg-pick-down">− ${H.down}</span>${lock}</span></button>`;
      }).join('')}</div>`;
    }
    drawNext();
    body.scrollTop = 0;
    const row = body.querySelector<HTMLElement>('.hg-picks');
    if (!row) return;
    faceCard(facing, false);
    row.addEventListener('scroll', () => {
      const mid = row.scrollLeft + row.clientWidth / 2;
      const off = (c: HTMLElement) => Math.abs(c.offsetLeft - row.offsetLeft + c.offsetWidth / 2 - mid);
      const near = [...row.querySelectorAll<HTMLElement>('[data-pick]')].sort((a, b) => off(a) - off(b))[0]?.dataset.pick;
      if (!small.matches || !near || near === facing) return;
      facing = near;
      setPick(near);
      drawNext();
    }, { passive: true });
  };
  // On a phone the picks are cards to swipe, and the one in the middle is the
  // one you're choosing. A locked hive can be looked at, and the button says
  // what it would take
  let facing = '';
  const faceCard = (k: string, smooth = true) => {
    const row = elSetup.querySelector<HTMLElement>('.hg-picks'), c = row?.querySelector<HTMLElement>(`[data-pick="${k}"]`);
    if (row && c && small.matches) row.scrollTo({ left: c.offsetLeft - row.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: smooth && !o.reduceMotion ? 'smooth' : 'instant' });
  };
  const facingLocked = () => small.matches && setupStep === 1 && hiveLocked(facing as HiveKind);
  const drawNext = () => {
    const next = $<HTMLButtonElement>('[data-setup-next]'), locked = facingLocked(), cost = locked ? hivePrice(facing as HiveKind) : 0;
    next.disabled = locked && save.bob < cost;
    next.textContent = locked ? (next.disabled ? `${cost - save.bob} bob short` : `Buy it for ${cost} bob`) : setupStep ? 'Start day 1' : 'Next';
  };
  const setPick = (k: string) => {
    if (setupStep === 0 && k in BREEDS) choice.breed = k as Breed;
    else if (setupStep === 1 && k in HIVES) { if (hiveLocked(k as HiveKind)) return; choice.hive = k as HiveKind; setHiveLook(choice.hive); }
    else return;
    elSetup.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.pick === k)));
  };
  // from 1 when a hive's been split, and that's all it asks: they're its bees already, and you're still you
  const openSetup = (go: (c: Choice) => void, first = 0) => {
    setupGo = go;
    setupHive = hiveShown || 'skep';
    // last time's picks to start from, if there were any
    const last = loadRun();
    if (last?.breed && last.breed !== 'local') { choice.breed = last.breed; choice.hive = hiveOf(last); }
    choice.keeper = { ...KEEPER0, ...(last?.keeper ?? save.keeper) };
    if (hiveLocked(choice.hive)) choice.hive = HIVE_PICKS.find((k) => !hiveLocked(k)) ?? 'national';
    setupStep = setupFirst = first;
    if (first) setHiveLook(choice.hive);
    views.open({ height: 'meadow', sheet: 'setup' });
    drawSetup();
  };
  const setupBack = () => {
    if (setupStep > setupFirst) { setupStep--; drawSetup(); return; }
    setHiveLook(setupHive);
    views.back();
  };
  const setupNext = () => {
    if (facingLocked()) {
      const k = facing as HiveKind;
      if (unlockHive(k)) { choice.hive = k; setHiveLook(k); drawSetup(); }
      return;
    }
    if (!setupStep) { setupStep = 1; setHiveLook(choice.hive); drawSetup(); return; }
    setupGo?.({ ...choice, keeper: { ...choice.keeper } });
  };
  elSetup.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const b = t.closest<HTMLElement>('button');
    if (!b) return;
    e.stopPropagation();
    if (b.matches('[data-setup-next]')) setupNext();
    else if (b.matches('[data-setup-back]')) setupBack();
    else if (b.dataset.pick && small.matches) faceCard(b.dataset.pick);
    else if (b.dataset.pick && b.classList.contains('is-locked')) {
      // a locked hive you can afford: the card says the price, and a click buys it
      const k = b.dataset.pick as HiveKind;
      if (unlockHive(k)) { choice.hive = k; setHiveLook(k); drawSetup(); }
      else toast(`You're ${hivePrice(k) - save.bob} bob short for the ${HIVES[k].name}`);
    } else if (b.dataset.pick) setPick(b.dataset.pick);
  });
  // keys: 1 to 4 pick, arrows move between them, Enter goes on, Esc goes back
  const setupKey = (e: KeyboardEvent) => {
    const k = e.code, onCtl = (e.target as HTMLElement).closest?.('button, input');
    if (k === 'Enter' && !onCtl) { e.preventDefault(); setupNext(); }
    else if (k === 'Escape') { e.preventDefault(); setupBack(); }
    else if (setupStep < 2 && /^(Digit|Numpad)[1-6]$/.test(k)) { e.preventDefault(); const at = (setupStep ? HIVE_PICKS : breedPicks())[Number(k.slice(-1)) - 1]; if (at) setPick(at); }
    else if (setupStep < 2 && (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown')) {
      e.preventDefault();
      const list: string[] = setupStep ? HIVE_PICKS : breedPicks(), cur = setupStep ? choice.hive : choice.breed;
      const d = k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1;
      const open = list.filter((x) => !(setupStep === 1 && hiveLocked(x as HiveKind)));
      setPick(open[(open.indexOf(cur) + d + open.length) % open.length]);
      elSetup.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    }
  };
  const heatBall = () => {
    if (!heatOn() || heat < 1 || balling) return;
    heat = 0;
    landT = LANDS; balling = true;
    song.heat();
    // everyone in it stops dead while the bees shiver, and it all goes off when the chord lands
    for (const e of enemies) if (e.alive && (e.x - P.x) ** 2 + (e.z - P.z) ** 2 <= 12 * 12) e.balled = true;
  };
  const heatLands = () => {
    balling = false;
    heatT = 0;
    shake = 0.5;
    // let go of all of them before any drop, so nothing that goes wrong can leave one held
    const inIt = enemies.filter((e) => e.alive && e.balled);
    for (const e of enemies) e.balled = false;
    for (const e of inIt) {
      e.hp -= e.kind === 'giant' ? e.hpMax * 0.5 : e.kind === 'prize' ? e.hpMax * 0.6 : 999;
      e.hit = 0.2;
      if (e.hp <= 0) kill(e);
    }
    for (const c of clouds) c.fade = Math.min(c.fade, 0.3); // and it burns off the spray
    toast('46°C. Hornets can\'t take it.', false, true);
    found('heat');
  };
  // where spray will settle, marked on the ground from the start: a red hazard ring, dashed and hatched
  const markTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d')!;
    g.save();
    g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(255, 90, 60, 0.35)'; g.lineWidth = 7;
    for (let k = -256; k < 512; k += 26) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); }
    g.restore();
    g.strokeStyle = '#ff5a3c'; g.lineWidth = 12; g.setLineDash([26, 16]);
    g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const markGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const spray = (x: number, z: number, tx: number, tz: number, hold: number) => {
    const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    const tag = document.createElement('span');
    tag.className = 'hg-sprtag';
    tag.textContent = 'Spray';
    elWorld.appendChild(tag);
    // at the hive it settles on the swarm's half circle and walls off that stretch of it
    const wall = phase === 'defend';
    const c: Cloud = { x, z, tx, tz, r: 1.3 + Math.random() * 0.4, hold, sprites: [], tick: 0, fade: 1, mark, tag, warned: false, wall, ang: Math.atan2(tx, -tz), half: 0, side: 0 };
    c.half = Math.asin(Math.min(1, c.r / Math.hypot(tx, tz))) + 0.1;
    mark.position.set(tx, 0.06, tz);
    mark.scale.setScalar(c.r);
    scene.add(onGrass(mark));
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#a7b88a', transparent: true, opacity: 0.5, depthWrite: false }));
      s.userData.o = { x: (Math.random() - 0.5) * c.r * 1.4, y: Math.random() * 0.8, z: (Math.random() - 0.5) * c.r * 1.4, s: c.r * (1.2 + Math.random()), p: Math.random() * 6 };
      scene.add(s);
      c.sprites.push(s);
    }
    clouds.push(c);
  };

  // ---------------- building ----------------
  const ray = new THREE.Raycaster();
  const flyPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLY);
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const onPlane = (cx: number, cy: number, plane: THREE.Plane) => {
    const r = o.root.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, v3) ? v3 : null;
  };
  // where the mouse points in the meadow; above the horizon, a long way out in that direction
  const SKY_AT = 60;
  const mouseTick = () => {
    if (!ptr.on || paused || (phase !== 'defend' && !roam())) return;
    const p = onPlane(ptr.cx, ptr.cy, flyPlane), c = camera.position, dir = ray.ray.direction;
    if (p && Math.hypot(p.x - c.x, p.z - c.z) < SKY_AT) { mouseAt.x = p.x; mouseAt.z = p.z; }
    else { const l = Math.hypot(dir.x, dir.z) || 1; mouseAt.x = c.x + (dir.x / l) * SKY_AT; mouseAt.z = c.z + (dir.z / l) * SKY_AT; }
    mouseAt.on = true;
    // close in to the hive a small move would be a big turn, so it's measured from further out
    if (phase === 'defend') P.ta = Math.atan2(mouseAt.x, -Math.min(mouseAt.z, -2.5));
  };
  // ---- the season's jar ----
  const jarNowIs = (less = 0) => jarNow(Math.max(0, purse() - less), beesNow(), perBee());
  /** a day's honey, before this season's had one: what the family's usually come to */
  const wasUsual = () => (save.stats.days ? save.stats.honey / save.stats.days : USUAL);
  // what's in the pot: the bank and today's honey
  const purse = () => save.bank + honey - today.honey0;
  /** all the pollen there is: what's kept, today's, and the beekeeper's starter, which goes first */
  const canSpend = () => grains(save.pol + larder + today.gift);
  const needs = (cost: number) => `${cost - canSpend()} more pollen`;
  const spend = (cost: number) => {
    const allow = canSpend();
    today.built++; today.cost += cost; const g = Math.min(today.gift, cost); today.gift -= g; larder -= cost - g; drawAllow();
    spendFx(cost);
    // the shop's "to spend" number ticks down too
    const n = hud.querySelector('[data-allow-n]');
    if (n) rollNum(n, allow, canSpend());
  };
  function drawAllow() {
    const el = hud.querySelector('[data-allow]');
    if (!el) return;
    const n = canSpend();
    $('[data-allow-n]').textContent = String(n);
    el.innerHTML = today.gift > 0
      ? (n === today.gift ? `to spend, from ${who()} to get you started` : `to spend, ${today.gift} of it from ${who()}`)
      : n > 0 ? 'to spend, or keep to raise bees' : 'to spend. Bring some home in the morning';
    drawShop();
  }
  // what a defence does at a level, as numbers you can compare
  const towerStats = (k: TowerKind, l: number, form?: Form): [string, number, string][] => k === 'guard'
    ? [['Stings a second', Math.round(((1 + l) * (1 + 0.35 * (l - 1))) / 0.7 * (form === 'heat' ? 0.5 : 1) * (has('guards') ? 1.25 : 1) * 10) / 10, ''], ['Reach', form ? FORMS[form].reach : Math.round(reachOfPost(l) * 10) / 10, 'm'], ['Takes before it breaks', holdsOf(l, form), '']]
    : k === 'patch' ? [['Width', Math.round(patchR(l) * 20) / 10, 'm']]
      : [['Holds', 3 + (l - 1) * 2, '']];
  const pipsOf = (l: number, max: number) => `<span class="hg-lvl" aria-label="Level ${l} of ${max}">${Array.from({ length: max }, (_, i) => `<i${i < l ? ' class="on"' : ''}></i>`).join('')}</span>`;
  // how far a defence reaches at a level, for the ring drawn round it
  const reachR = (k: TowerKind, l: number) => (k === 'guard' ? reachOfPost(l) : k === 'patch' ? patchR(l) : 0.9);
  const FORM_ART: Record<Form, string> = {
    heat: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6c1.6 6.4 8.5 8.8 8.5 17a8.5 8.5 0 0 1-17 0c0-3.4 1.7-5.8 3.4-7.5.5 2.4 1.7 3.4 2.9 3.7C17.4 15.3 17.4 11 20 6z" fill="none" stroke="#ff8a3a" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="25" r="3" fill="currentColor"/></svg>',
    forage: '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="25" cy="10" r="3.6"/><circle cx="31" cy="15" r="3.6"/><circle cx="29" cy="22" r="3.6"/><circle cx="21" cy="22" r="3.6"/><circle cx="19" cy="15" r="3.6"/></g><circle cx="25" cy="16.5" r="2.6" fill="currentColor"/><path d="M7 33c4-1 7-4 9-8" stroke="currentColor" stroke-width="2" stroke-dasharray="2 3" fill="none"/></svg>',
    queen: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 27l-2-14 7 6 6-10 6 10 7-6-2 14z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 32h22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  /** a guard post at its best, that could be more than one */
  const canGrow = (t: Tower) => t.kind === 'guard' && t.lvl === TOWERS.guard.cost.length && !t.form && !t.broke && sighted();
  // the card beside a built ring: what it does now, and what an upgrade gets
  // (an empty ring opens the build menu round it instead)
  const openSlot = (slot: number) => {
    const t = towers.find((x) => x.slot === slot);
    if (!t) { openRadial(slot); return; }
    closeRadial();
    const s = SLOTS[slot];
    const n = canSpend();
    const opts: { kind: TowerKind; cost: number; act: () => void; no?: boolean; say?: string }[] = [];
    let body = '';
    if (!t) {
      (Object.keys(TOWERS) as TowerKind[]).forEach((k) => opts.push({ kind: k, cost: priceOf(k), act: () => placeTower(slot, k, 1) }));
      body = `<div class="hg-pop-head"><p class="hg-pop-title">Build here</p></div>
        <div class="hg-pop-opts">${opts.map((x, i) => { const short = x.cost - n; return `<button type="button" class="hg-pop-opt" data-i="${i}" ${short > 0 ? 'disabled' : ''}>${iconOf(x.kind)}<span class="hg-up-name">${TOWERS[x.kind].name}</span><span class="hg-up-what">${TOWERS[x.kind].what}</span><span class="hg-up-cost">${short > 0 ? `<em>${short} short</em>` : ''}<i class="hg-gr"></i>${x.cost}</span></button>`; }).join('')}</div>`;
    } else if (t.broke) {
      const cost = mendCost(t), short = cost - n;
      opts.push({ kind: t.kind, cost, say: 'Mended', act: () => { placeTower(slot, t.kind, t.lvl, t.form, t.q); } });
      body = `<div class="hg-pop-head">${iconOf(t.kind)}<div><p class="hg-pop-title">${t.form ? postName(t.form, t.q) : TOWERS[t.kind].name}</p>${t.form ? '' : pipsOf(t.lvl, TOWERS[t.kind].cost.length)}</div></div>
        <p class="hg-pop-say">Torn down. Mend it and it's as good as it was.</p>
        <button type="button" class="hg-pop-buy" data-i="0" ${short > 0 ? 'disabled' : ''}><span>${short > 0 ? needs(cost) : 'Mend it'}</span><span class="hg-up-cost"><i class="hg-gr"></i>${cost}</span></button>`;
    } else {
      const def = TOWERS[t.kind], max = topOfKind(t.kind), next = t.lvl + 1, last = LAST[t.kind];
      const stops = (t.k ?? 0) + (t.kills ?? 0), sofar: [string, number, string][] = stops ? [['Stopped so far', stops, '']] : [];
      const now = [...towerStats(t.kind, t.lvl, t.form), ...sofar], then = t.lvl < max ? [...towerStats(t.kind, next), ...sofar] : null;
      if (then) opts.push({ kind: t.kind, cost: priceOf(t.kind, t.lvl), act: () => placeTower(slot, t.kind, next) });
      const cost = then ? priceOf(t.kind, t.lvl) : 0, short = cost - n, grown = last && next === last.lvl && then;
      body = `<div class="hg-pop-head">${iconOf(t.kind)}<div><p class="hg-pop-title">${t.form ? postName(t.form, t.q) : last && t.lvl === last.lvl ? last.name : def.name}</p>${t.form ? '' : pipsOf(t.lvl, max)}</div></div>
        ${t.form ? `<p class="hg-pop-say">${FORMS[t.form].what}.</p>` : grown ? `<p class="hg-pop-say"><b>${last!.name}.</b> ${last!.what}.</p>` : ''}
        ${canGrow(t) ? '' : `<dl class="hg-pop-stats">${now.map(([label, v, unit], i) => `<div><dt>${label}</dt><dd>${then ? `<span>${v}${unit}</span><i aria-label="to">→</i><b>${then[i][1]}${unit}</b>` : `<b>${v}${unit}</b>`}</dd></div>`).join('')}</dl>`}
        ${then
          ? `<button type="button" class="hg-pop-buy" data-i="0" ${short > 0 ? 'disabled' : ''}><span>${short > 0 ? `${needs(cost)}` : `Upgrade to level ${next}`}</span><span class="hg-up-cost"><i class="hg-gr"></i>${cost}</span></button>`
          : canGrow(t) ? `<p class="hg-pop-say">It can grow into 1 of these.</p><div class="hg-pop-opts">${FORM_KEYS.map((f, i) => {
            const F = FORMS[f], lone = f === 'queen' && queens < 1, dear = F.cost > n;
            opts.push({ kind: t.kind, cost: F.cost, no: lone, say: F.name, act: () => { placeTower(slot, t.kind, t.lvl, f, f === 'queen' ? moveIn() : undefined); } });
            return `<button type="button" class="hg-pop-opt" data-i="${i}"${lone || dear ? ' disabled' : ''}>${FORM_ART[f]}<span class="hg-up-name">${F.name}</span><span class="hg-up-what">${lone ? 'Needs a spare queen, and there are none' : F.what}.</span><span class="hg-up-cost"><i class="hg-gr"></i>${F.cost}${dear && !lone ? `<em>${F.cost - n} short</em>` : ''}</span></button>`;
          }).join('')}</div>`
          : `<p class="hg-pop-max">${t.form || sighted() ? 'As good as it gets' : 'Better after your first harvest'}</p>`}`;
    }
    elPop.innerHTML = `${body}<button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
    reachOf = { slot, r: t.form ? FORMS[t.form].reach : reachR(t.kind, Math.min(t.lvl + 1, topOfKind(t.kind))) };
    elPop.querySelector('.hg-dismiss')!.addEventListener('click', (e) => { e.stopPropagation(); elPop.hidden = true; });
    elPop.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const x = opts[Number(b.dataset.i)];
      if (x.no || canSpend() < x.cost) return;
      spend(x.cost);
      x.act();
      if (!t) markBought(x.kind);
      drawShop();
      burst(s.x, 0.6, s.z, 20, '#f0b02a', 2);
      elPop.hidden = true;
      if (t) {
        const now = towers.find((y) => y.slot === slot)!, end = LAST[t.kind];
        toast(t.broke ? 'Mended' : now.form ? (now.q ? `Queen ${now.q} has moved in` : x.say!) : end?.lvl === now.lvl ? end.name : `${TOWERS[t.kind].name}, level ${now.lvl}`, !t.broke && !!now.form);
        if (now.form && !t.broke) burst(s.x, 0.9, s.z, 50, '#ffd27a', 3.4);
      }
    }));
    elPop.hidden = false;
    hideFoes(); // one card at a time
    popSlot = slot;
    panToRing(slot);
    placePop();
  };
  // the card sits above its ring, its tail pointing down at it, and stays there as the view swings
  let popSlot = 0;
  const placePop = () => {
    const s = SLOTS[popSlot], p = project(s.x, 0.5, s.z);
    const r = o.root.getBoundingClientRect();
    const pw = elPop.offsetWidth, ph = elPop.offsetHeight;
    const rx = ((p.x + 1) / 2) * r.width, ry = ((1 - p.y) / 2) * r.height;
    const left = THREE.MathUtils.clamp(rx - pw / 2, 8, r.width - pw - 8);
    // below the clock, and above the shop
    const floor = (elBuild.hidden ? r.bottom : elBuild.getBoundingClientRect().top) - r.top;
    const top = THREE.MathUtils.clamp(ry - ph - 22, 84, Math.max(84, floor - ph - 8));
    elPop.style.left = `${left}px`;
    elPop.style.top = `${top}px`;
    elPop.style.setProperty('--tail', `${THREE.MathUtils.clamp(rx - left, 22, pw - 22)}px`);
    elPop.classList.toggle('has-tail', top + ph < ry - 4);
  };
  // ---- the midday shop: everything on sale, always on screen along the bottom ----
  // The reducer is bought outright. A defence is picked here, then put on a
  // ring: tap a glowing ring, or pick it again for the next free one
  type ShopKey = 'reducer' | TowerKind;
  const SHOP: { key: ShopKey; name: string; does: string; icon: string }[] = [
    { key: 'reducer', name: 'Reducer', does: 'Narrows the way in. Wasps steal far less, and anything that gets in does half the damage. It goes on straight away', icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 30a12 12 0 0 1 24 0z" fill="#e0a24a"/><path d="M11 24h18M14 19h12" stroke="#b97a2a" stroke-width="1.6"/><rect x="12" y="27" width="16" height="4" rx="1" fill="#7a5532"/><rect x="18" y="28" width="4" height="2.4" fill="#120a05"/></svg>' },
    { key: 'guard', name: TOWERS.guard.name, does: `${TOWERS.guard.what}. Upgrade it for more of them, further out`, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 7l11 6.4v12.8L20 32.6 9 26.2V13.4z" fill="none" stroke="currentColor" stroke-width="2"/><g transform="translate(20 20)"><ellipse rx="5.4" ry="3.6" fill="currentColor"/><path d="M-1-3.4v6.8M2-3.1v6.2" stroke="#0a0a0e" stroke-width="1.4"/></g></svg>' },
    { key: 'patch', name: TOWERS.patch.name, does: TOWERS.patch.what, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="25" rx="14" ry="6" fill="#8a4f1c"/><ellipse cx="17" cy="23.5" rx="6" ry="2" fill="#c27a32" opacity=".8"/><path d="M14 18c0-4 3-5 3-9M24 18c0-3 2-4 2-7" stroke="#c27a32" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' },
    { key: 'trap', name: TOWERS.trap.name, does: `${TOWERS.trap.what}. Bigger jars hold more`, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="11" width="16" height="22" rx="4" fill="rgba(242,239,232,.12)" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="8" width="18" height="4" rx="1" fill="#c9c5cf"/><rect x="13.5" y="24" width="13" height="7.5" rx="2.5" fill="#e0a24a" opacity=".85"/></svg>' },
  ];
  const iconOf = (k: ShopKey) => SHOP.find((x) => x.key === k)!.icon;
  // the strip holds what isn't put on a ring; the defences are built from the rings themselves
  const STRIP = SHOP.filter((x) => x.key === 'reducer');
  const STRIP_KEY: Partial<Record<ShopKey, string>> = { reducer: '4' };
  const BUILDS: TowerKind[] = ['guard', 'patch', 'trap'];
  // once you've got as far as its day in any colony, it's there from then on
  const unlocked = (k: TowerKind) => Math.max(day, save.bestDay + 1) >= BUILD_DAY[k];
  const builds = () => BUILDS.filter(unlocked);
  // the build option the pointer or the keyboard is on, for the honey meter and the reach ring
  let radialPeek: TowerKind | null = null;
  // the rings, front and middle first, for "the next free one"
  const RING_ORDER = [1, 2, 0, 3, 5, 4, 6, 7, 8];
  const ringOpen = (i: number) => !(i === WBC_NO_RING && trait('wbc'));
  const freeRing = () => RING_ORDER.find((i) => ringOpen(i) && !towers.some((t) => t.slot === i)) ?? -1;
  const shopCost = (k: ShopKey) => (k === 'reducer' ? REDUCER_COST : priceOf(k));
  const isTower = (k: ShopKey): k is TowerKind => k !== 'reducer';
  const wantReducer = () => !reducer && foesToday().includes('wasp');
  const elJarSay = $('[data-jarsay]');
  let usualSaid = false;
  const elPans = [...hud.querySelectorAll<HTMLButtonElement>('[data-pan]')];
  for (const b of elPans) b.addEventListener('click', (e) => { e.stopPropagation(); panBy(Number(b.dataset.pan) * 0.55); });
  const nudgeOn = () => !elNudge.hidden;
  // choosing what to build, or reading about what's there: midday waits
  const choosing = () => radialSlot >= 0 || !elPop.hidden || !elMid.hidden;
  // Each defence is a cell of comb: its picture, its name and its price. What
  // it does is said once, in the line under the row, for the one you're on
  function drawShop() {
    if (!elShop) return;
    const n = canSpend();
    elShop.innerHTML = STRIP.map((it) => {
      const done = it.key === 'reducer' && reducer;
      const cost = shopCost(it.key), short = cost - n;
      const flag = done ? '' : it.key === 'reducer' && wantReducer() ? `<em class="is-warn"${oneSlot.matches ? ' aria-label="Wasps today">' : '>Wasps today'}</em>` : day > 1 && !save.bought.includes(it.key) && short <= 0 && !newBuild() && (reducer || !wantReducer()) ? `<em${oneSlot.matches ? ' aria-label="New">' : '>New'}</em>` : '';
      const cls = ['hg-buy', done ? 'is-done' : short <= 0 ? 'is-can' : 'is-short', it.key === 'reducer' && nudgeOn() ? 'is-nudged' : ''].filter(Boolean).join(' ');
      const kb = STRIP_KEY[it.key]!;
      return `<button type="button" class="${cls}" data-buy="${it.key}"${done ? ' aria-disabled="true"' : ''}${coarse ? '' : ` aria-keyshortcuts="${kb}"`}>
        ${flag}
        <span class="hg-buy-hex">${it.icon}${done ? '<i class="hg-buy-tick" aria-hidden="true"></i>' : ''}${coarse ? '' : `<kbd>${kb}</kbd>`}</span>
        <span class="hg-buy-name">${it.name}</span>
        <span class="hg-buy-cost">${done ? 'Fitted' : `<i class="hg-gr"></i>${cost}`}</span>
      </button>`;
    }).join('');
    drawTip();
  }
  // the line over the strip, and the honey meter's preview of what a pick would cost
  function drawTip() {
    const k = peek;
    const it = k ? SHOP.find((x) => x.key === k)! : null;
    const n = canSpend();
    const done = k === 'reducer' && reducer;
    const how = !it ? '' : done ? ' Fitted.' : shopCost(it.key) > n ? ` ${needs(shopCost(it.key))}.` : '';
    // until the first thing's built, the line says where building happens
    const hint = !it && !towers.length && radialSlot < 0 && !coach ? `${coarse ? 'Tap' : 'Click'} a glowing ring to build on it.${panMax ? ' Drag to look round.' : ''}` : !it && radialSlot < 0 && !coach && towers.some((t) => t.broke) ? `A guard post is down. ${coarse ? 'Tap' : 'Click'} it to mend it.` : '';
    elShopTip.innerHTML = it ? `<b>${it.key === 'reducer' ? 'Entrance reducer' : it.name}</b> ${it.does}.${how}` : hint;
    elShopTip.hidden = !elShopTip.innerHTML;
    const cost = it && !done ? shopCost(it.key) : radialPeek ? priceOf(radialPeek) : 0;
    const full = Math.max(allow0, n, 1);
    const fill = hud.querySelector<HTMLElement>('[data-purse-fill]'), ghost = hud.querySelector<HTMLElement>('[data-purse-cost]'), after = hud.querySelector<HTMLElement>('[data-purse-after]');
    if (!fill || !ghost || !after) return;
    fill.style.width = `${(n / full) * 100}%`;
    const c = Math.min(cost, n);
    ghost.style.left = `${((n - c) / full) * 100}%`;
    ghost.style.width = `${(c / full) * 100}%`;
    ghost.classList.toggle('is-short', cost > n);
    after.innerHTML = cost ? (cost > n ? `<small>${cost - n} short</small>` : `<i aria-hidden="true">→</i>${n - cost}`) : '';
  }
  // ---- the build menu: tap an empty ring and its three defences fan out round it ----
  // With a mouse, pointing at one shows its reach and price and a click builds
  // it. On a touch screen the first tap shows it and a second tap builds it,
  // so a thumb never buys something it hasn't seen
  const RADIAL_R = 68; // px from the ring to each option
  let radialUp = true; // the fan opens above the ring, or below it when the ring's near the top
  const radialPreview = (k: TowerKind | null) => {
    radialPeek = k;
    reachOf = k && radialSlot >= 0 ? { slot: radialSlot, r: reachR(k, 1) } : null;
    const n = canSpend();
    const say = elRadial.querySelector<HTMLElement>('.hg-radial-say');
    if (say) {
      const short = k ? priceOf(k) - n : 0;
      say.innerHTML = k
        ? `<b>${TOWERS[k].name}</b><span>${TOWERS[k].what}.</span>${short > 0 ? `<em>${needs(priceOf(k!))}</em>` : coarse && radialPick === k ? `<button type="button" class="hg-rad-go" data-build-go>${priceOf(k) ? `Build it <i class="hg-gr"></i>${priceOf(k)}` : 'Put it out'}</button>` : ''}`
        : `<b>Build here</b><span>${coarse ? 'Tap a defence to see what it does. The clock waits for you' : 'Point at a defence to see its reach'}.</span>`;
      if (coarse) {
        say.insertAdjacentHTML('beforeend', '<button type="button" class="hg-dismiss" data-build-no aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>');
      }
    }
    elRadial.querySelectorAll<HTMLElement>('[data-build]').forEach((b) => b.classList.toggle('is-picked', b.dataset.build === k));
    drawTip();
  };
  function openRadial(slot: number) {
    if (phase !== 'build' || !ringOpen(slot) || towers.some((t) => t.slot === slot)) return;
    unnudge();
    elPop.hidden = true;
    hideFoes(); // one card at a time
    radialSlot = slot; radialPick = null;
    panToRing(slot);
    const n = canSpend();
    // the fan's spokes: up-left, up and up-right (or the same, down), or as many as there are so far
    const ks = builds(), angs = [[-90], [-125, -55], [-150, -90, -30]][ks.length - 1];
    elRadial.innerHTML = ks.map((k, i) => {
      const short = priceOf(k) - n;
      return `<button type="button" class="hg-rad-opt${short > 0 ? ' is-short' : ''}" data-build="${k}" data-ang="${angs[i]}" aria-label="${TOWERS[k].name}, ${priceOf(k)} pollen"${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>
        ${k !== 'guard' && !save.bought.includes(k) ? '<em>New</em>' : ''}<span class="hg-rad-hex">${iconOf(k)}${coarse ? '' : `<kbd>${i + 1}</kbd>`}</span>
        <span class="hg-rad-cost">${priceOf(k) ? `<i class="hg-gr"></i>${priceOf(k)}` : 'Yours'}</span>
      </button>`;
    }).join('') + '<p class="hg-radial-say" aria-live="polite"></p>';
    elRadial.hidden = false;
    placeRadial(true);
    if (coarse && ks.length === 1) radialPick = ks[0];
    radialPreview(ks.length === 1 ? ks[0] : null); // nothing to choose between yet
  }
  // keep the fan on its ring (the camera eases back at midday), and on screen
  const placeRadial = (fresh = false) => {
    if (radialSlot < 0) return;
    const s = SLOTS[radialSlot];
    const p = project(s.x, 0, s.z);
    const r = o.root.getBoundingClientRect();
    const rx = ((p.x + 1) / 2) * r.width, ry = ((1 - p.y) / 2) * r.height;
    if (fresh) radialUp = ry - RADIAL_R - 44 > 90; // room above, under the clock?
    const cx = THREE.MathUtils.clamp(rx, RADIAL_R + 36, r.width - RADIAL_R - 36);
    elRadial.style.left = `${cx}px`;
    elRadial.style.top = `${ry}px`;
    if (small.matches) {
      elRadial.style.setProperty('--sx', `${(r.width / 2 - cx).toFixed(1)}px`);
      elRadial.style.setProperty('--floor', `${(r.height - ry).toFixed(1)}px`);
    }
    elRadial.classList.toggle('is-down', !radialUp);
    if (fresh) elRadial.querySelectorAll<HTMLElement>('[data-ang]').forEach((b) => {
      const a = THREE.MathUtils.degToRad(Number(b.dataset.ang) * (radialUp ? 1 : -1));
      b.style.setProperty('--x', `${(Math.cos(a) * RADIAL_R).toFixed(1)}px`);
      b.style.setProperty('--y', `${(Math.sin(a) * RADIAL_R).toFixed(1)}px`);
    });
  };
  const buildFromRadial = (k: TowerKind) => {
    if (radialSlot < 0) return;
    const c = priceOf(k);
    if (canSpend() < c) { radialPick = k; radialPreview(k); toast(`${c - canSpend()} more pollen for that`); return; }
    buyTower(radialSlot, k);
  };
  elRadial.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-build]');
    radialPreview((b?.dataset.build as TowerKind) ?? null);
  });
  elRadial.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') radialPreview(radialPick); });
  elRadial.addEventListener('focusin', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-build]'); if (b && !coarse) radialPreview(b.dataset.build as TowerKind); });
  elRadial.addEventListener('pointerdown', (e) => e.stopPropagation());
  elRadial.addEventListener('click', (e) => {
    e.stopPropagation();
    const t = e.target as HTMLElement;
    if (t.closest('[data-build-no]')) { closeRadial(); drawTip(); return; }
    if (t.closest('[data-build-go]') && radialPick) { buildFromRadial(radialPick); return; }
    const b = t.closest<HTMLElement>('[data-build]');
    if (!b) return;
    const k = b.dataset.build as TowerKind;
    if (coarse && radialPick !== k) { radialPick = k; radialPreview(k); return; }
    buildFromRadial(k);
  });
  // the first midday with wasps coming: a pointer at the reducer, and the clock waits
  const nudge = () => {
    if (oneSlot.matches || save.tips.includes('reducer') || !wantReducer()) return; // on a phone it's a dot on the reducer, and the sheet says why
    if ((day === 1 && !learned('coach-pm')) || newBuild()) return; // one new thing a day
    const short = REDUCER_COST - canSpend();
    $('[data-nudge-text]').innerHTML = `<b>Wasps are coming for your honey.</b> Fit the entrance reducer and they steal far less. ${short <= 0 ? 'You can afford it now.' : `You're ${short} pollen short today, so it's worth saving for.`}`;
    // it only counts as seen once it's been shown on a day you could buy it
    elNudge.dataset.can = short <= 0 ? '1' : '';
    elNudge.hidden = false;
    drawShop();
    // the pointer's tail over the reducer's cell
    requestAnimationFrame(() => {
      const b = elShop.querySelector<HTMLElement>('[data-buy="reducer"]');
      if (!b || elNudge.hidden) return;
      const x = b.getBoundingClientRect(), nb = elNudge.getBoundingClientRect();
      elNudge.style.setProperty('--tip', `${THREE.MathUtils.clamp(x.left + x.width / 2 - nb.left, 18, nb.width - 18)}px`);
    });
  };
  const unnudge = () => {
    if (elNudge.hidden) return;
    elNudge.hidden = true;
    if (elNudge.dataset.can && !save.tips.includes('reducer')) { save.tips.push('reducer'); store(save); }
    drawShop();
  };
  const markBought = (k: ShopKey) => { if (!save.bought.includes(k)) { save.bought.push(k); store(save); } };
  /** put a torn down post back up */
  const mendPost = (slot: number) => {
    const t = towers.find((x) => x.slot === slot), cost = t ? mendCost(t) : 0;
    if (!t?.broke || canSpend() < cost) return;
    spend(cost);
    placeTower(slot, t.kind, t.lvl, t.form, t.q);
    drawShop();
  };
  const buyTower = (slot: number, k: TowerKind) => {
    if (!unlocked(k)) return;
    const c = priceOf(k);
    if (canSpend() < c) { toast(`${c - canSpend()} more pollen for that`); return; }
    if (c) spend(c); else { today.traps++; today.built++; } // out of the catalogue
    placeTower(slot, k, 1);
    markBought(k);
    const s = SLOTS[slot];
    burst(s.x, 0.6, s.z, 20, '#f0b02a', 2);
    elPop.hidden = true;
    closeRadial();
    drawShop();
  };
  const buy = (k: ShopKey) => {
    if (phase !== 'build') return;
    unnudge();
    if (k === 'reducer') {
      if (reducer) { toast('Already fitted'); return; }
      if (canSpend() < REDUCER_COST) { toast(`${REDUCER_COST - canSpend()} more pollen for that`); return; }
      spend(REDUCER_COST);
      reducer = true;
      reducerMesh.visible = true;
      markBought('reducer');
      burst(0, 0.4, -1, 24, '#f0b02a', 2);
      drawShop();
      toast('Wasps take less honey, and anything that gets in does half the damage', true);
      return;
    }
  };
  // 1 to 3: the build menu's options, or with it shut, open it on the next free ring
  const buildKey = (i: number) => {
    if (!unlocked(BUILDS[i])) { toast(`${TOWERS[BUILDS[i]].name}: from day ${BUILD_DAY[BUILDS[i]]}`); return; }
    if (radialSlot >= 0) { buildFromRadial(BUILDS[i]); return; }
    const f = freeRing();
    if (f < 0) { toast('Every ring is taken. Click one to upgrade it'); return; }
    openRadial(f);
    radialPreview(BUILDS[i]);
    elRadial.querySelector<HTMLElement>(`[data-build="${BUILDS[i]}"]`)?.focus();
  };
  const peekAt = (e: Event) => {
    if (midday1()) return; // the sheet says it
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
    const k = (b?.dataset.buy as ShopKey) ?? null;
    if (k !== peek) { peek = k; drawTip(); }
  };
  elShop.addEventListener('pointerover', (e) => { if ((e as PointerEvent).pointerType === 'mouse') peekAt(e); });
  elShop.addEventListener('pointerleave', () => { if (peek) { peek = null; drawTip(); } });
  elShop.addEventListener('focusin', peekAt);
  elShop.addEventListener('focusout', () => { if (peek) { peek = null; drawTip(); } });
  elShop.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
    if (!b) return;
    e.stopPropagation();
    if (midday1()) { midItem(b.dataset.buy as ShopKey); return; }
    buy(b.dataset.buy as ShopKey);
  });
  $('[data-nudge-ok]').addEventListener('click', (e) => { e.stopPropagation(); unnudge(); });
  $('[data-done]').addEventListener('click', (e) => { e.stopPropagation(); if (phase === 'build') { unnudge(); afternoon(); } });

  // ---------------- input ----------------
  // In the afternoon the swarm goes round the arc: to the pointer's side of
  // the hive with a mouse, or by as much as a finger drags across. In the
  // morning it flies anywhere: to the pointer, or with a thumbstick that
  // appears wherever a finger goes down. Hold and push to fly; let go to stop.
  let touch: { id: number; x: number; y: number } | null = null;
  let steer: Steer | null = null, flying = false; // where they're being flown, and whether they still are
  let cloudX = 0, cloudZ = 0, cloudVX = 0, cloudVZ = 0; // how fast the swarm's going, for the bees in it
  let stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  const STICK_R = 46; // px of push for full speed
  const stickOff = () => { stick = null; elStick.classList.remove('is-on'); };
  let pan: { id: number; x: number; from: number; moved: boolean } | null = null;
  const tapRing = (cx: number, cy: number) => {
    const g = onPlane(cx, cy, groundPlane);
    let best = -1, bd = 2.2 * 2.2;
    if (g) SLOTS.forEach((s, i) => { if (!ringOpen(i)) return; const d = (s.x - g.x) ** 2 + (s.z - g.z) ** 2; if (d < bd) { bd = d; best = i; } });
    unnudge();
    // the same ring again shuts its menu; anywhere else on the grass shuts both
    if (best >= 0 && best === radialSlot) closeRadial();
    else if (best >= 0) openSlot(best);
    else { elPop.hidden = true; closeRadial(); drawTip(); }
  };
  const onDown = (e: PointerEvent) => {
    if (!active || paused || (e.target as HTMLElement).closest('button, a, .hg-pop, .hg-radial, .hg-panel, .hg-nightin, .hg-shop, .hg-card')) return;
    // a press at midday is a tap on a ring or the start of a drag round the hive: which, is settled when it moves or lifts
    if (phase === 'build') { if (!pan || e.isPrimary) pan = { id: e.pointerId, x: e.clientX, from: e.clientX, moved: false }; return; }
    if (phase === 'evening' && settle.on && strokeId < 0 && strokeAt(e.clientX, e.clientY)) { strokeId = e.pointerId; e.preventDefault(); return; }
    if (phase === 'defend') pickOut(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') return;
    mouseAt.on = ptr.on = false;
    e.preventDefault();
    if (roam() && !paused) {
      if (stick) return;
      const r = o.root.getBoundingClientRect();
      stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
      elStick.style.transform = `translate(${(e.clientX - r.left).toFixed(0)}px, ${(e.clientY - r.top).toFixed(0)}px)`;
      (elStick.firstElementChild as HTMLElement).style.transform = '';
      elStick.classList.add('is-on');
    } else touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: PointerEvent) => {
    if (pan && e.pointerId === pan.id && phase === 'build' && !paused) {
      if (Math.abs(e.clientX - pan.from) > 8) pan.moved = true;
      if (pan.moved && panMax) { panBy(((e.clientX - pan.x) / o.root.getBoundingClientRect().width) * 1.5); e.preventDefault(); } // the way a drag goes in the fight
      pan.x = e.clientX;
      return;
    }
    if (!active || paused || (phase !== 'defend' && !roam())) return;
    if (e.pointerId === strokeId && settle.on) { strokeAt(e.clientX, e.clientY); e.preventDefault(); if (e.pointerType !== 'mouse') return; }
    if (e.pointerType === 'mouse') {
      if (settle.on) { // over them it's a hand, not somewhere to fly to
        const { d: by, on } = nearestBee(e.clientX, e.clientY);
        onBees = strokeId >= 0 || by < Math.max(110, viewH * 0.3); // a hand can wander a good way off them
        if (on && !e.buttons) strokeAt(e.clientX, e.clientY);
      }
      if (keys.l || keys.r || keys.u || keys.d) return; // flying with the keys: a knocked mouse doesn't take over
      ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.on = true;
      // on the way to a button, the bees wait rather than fly off after it
      ptr.ui = !!(e.target as HTMLElement).closest?.('button, a, .hg-card, .hg-coach, .hg-tag');
      mouseTick();
    } else if (stick && e.pointerId === stick.id) {
      // the stick's origin follows a thumb that pushes past the rim, so it never runs out of travel
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK_R * 1.6) { const k = (d - STICK_R * 1.6) / d; stick.ox += dx * k; stick.oy += dy * k; dx = e.clientX - stick.ox; dy = e.clientY - stick.oy; }
      stick.x = e.clientX; stick.y = e.clientY;
      const r = o.root.getBoundingClientRect(), m = Math.min(1, STICK_R / Math.max(1, Math.hypot(dx, dy)));
      elStick.style.transform = `translate(${(stick.ox - r.left).toFixed(0)}px, ${(stick.oy - r.top).toFixed(0)}px)`;
      (elStick.firstElementChild as HTMLElement).style.transform = `translate(${(dx * m).toFixed(0)}px, ${(dy * m).toFixed(0)}px)`;
      e.preventDefault();
    } else if (touch && e.pointerId === touch.id) {
      const r = o.root.getBoundingClientRect();
      const dx = (e.clientX - touch.x) / r.width, dy = (e.clientY - touch.y) / r.width;
      if (phase === 'defend') P.ta += dx * 2.75;
      else { P.tx += dx * 22; P.tz += dy * 22; }
      touch.x = e.clientX;
      touch.y = e.clientY;
      e.preventDefault();
    }
  };
  // the mouse has left the page: hover where they are in the morning, hold the line in a fight
  const onOut = () => { if (ptr.on && phase !== 'defend') { ptr.on = mouseAt.on = false; P.tx = P.x + P.vx * 0.12; P.tz = P.z + P.vz * 0.12; } };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === strokeId) { strokeId = -1; return; }
    if (pan && e.pointerId === pan.id) {
      const tap = !pan.moved && e.type === 'pointerup';
      pan = null;
      if (tap && active && !paused && phase === 'build') tapRing(e.clientX, e.clientY);
    }
    if (touch && e.pointerId === touch.id) touch = null;
    if (stick && e.pointerId === stick.id) {
      stickOff();
      // stop about where it is, rather than flying on to wherever the target got to
      P.tx = P.x + P.vx * 0.12; P.tz = P.z + P.vz * 0.12;
    }
  };
  const onKey = (e: KeyboardEvent, down: boolean) => {
    if (!active) return;
    if ((e.target as HTMLElement).closest?.('input[type="text"], textarea')) return;
    if (e.target === elTake && /^(Arrow|Home|End|Page)/.test(e.code)) return; // the jar's slider has its own
    if (going && down) return; // between two places
    const k = e.code;
    const { height, sheet } = views.at;
    // up at the apiary: Esc goes back a step, and nothing reaches the day underneath
    if (height === 'apiary' && !sheet) {
      if (down && k === 'Escape') { e.preventDefault(); apBack(); }
      else if (down && k === 'KeyG') { e.preventDefault(); openBook('guide'); }
      else if (down && k.startsWith('Arrow') && !apSel) { e.preventDefault(); ap3.step(k); }
      else if (down && (k === 'ArrowLeft' || k === 'ArrowRight') && !e.repeat) { e.preventDefault(); goNext(k === 'ArrowLeft' ? -1 : 1); }
      return;
    }
    if (sheet === 'menu') {
      if (down && k === 'Escape') openSaves();
      else if (down && k === 'Enter' && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); titleGo(); }
      return;
    }
    if (sheet === 'setup') { if (down) setupKey(e); return; }
    if (sheet === 'arrive') { if (down) arrival.key(e); return; }
    // the hive's gone: any key gets on with it, then the buttons answer for themselves
    if (sheet === 'over') {
      if (down && !e.repeat && overWait()) { e.preventDefault(); overReady(); }
      else if (down && k === 'Escape') { e.preventDefault(); followOn(); }
      return;
    }
    if (sheet === 'leave') {
      if (down && k === 'Escape') { e.preventDefault(); unpause(); }
      return;
    }
    // paused: Esc carries on, and nothing reaches the swarm
    if (sheet === 'pause') {
      if (down && k === 'Escape') { e.preventDefault(); outShed(); }
      else if (down && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); shed.nudge(k === 'ArrowLeft' ? -1 : 1); }
      return;
    }
    // the saves list: buttons work as buttons, Esc goes back (or backs out of a delete)
    if (sheet === 'saves') {
      if (down && k === 'Escape') { e.preventDefault(); if (savesAsk) { savesAsk = 0; savesList(); } else savesBack(); }
      return;
    }
    // looking in a hive: its buttons and bees answer for themselves, Esc goes back a step
    if (sheet === 'look') {
      if (down && k === 'Escape') { e.preventDefault(); closeLook(); }
      return;
    }
    // the book is open: Esc or Back closes it
    if (sheet === 'book') {
      if (!down) return;
      if (pages[bookTab].key(k)) e.preventDefault();
      else if (k === 'Escape' || k === 'Backspace' || (k === 'KeyG' && bookTab === 'guide')) { e.preventDefault(); closeBook(); }
      return;
    }
    // at night the buttons and the bees answer Enter and Space themselves
    if (phase === 'night' && (k === 'Enter' || k === 'Space') && (e.target as HTMLElement).closest?.('button:not([data-morning]), [data-cell]')) return;
    if (down && /^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(k)) mouseAt.on = ptr.on = false;
    if (k === 'ArrowLeft' || k === 'KeyA') { keys.l = down; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'KeyD') { keys.r = down; e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'KeyW') { keys.u = down; e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 'KeyS') { keys.d = down; e.preventDefault(); }
    else if (!down) return;
    else if (k === 'Space' || k === 'KeyE' || k === 'Enter') {
      e.preventDefault();
      if (phase === 'night' && k === 'Enter') { if (!elMorningBtn.disabled) nightNext(); }
      else if (phase === 'build' && k === 'Enter') { unnudge(); afternoon(); }
      else if (o.runs && phase === 'forage' && k === 'Enter' && elHomeB && !elHomeB.hidden) takeHome();
      else if (phase === 'evening') { if (k === 'Enter') goIn(); else if (settle.on) stroke(Math.max(0, swarm.findIndex((b) => b.landed && !stroked.has(b.w.n)))); }
      else heatBall();
    } else if (k === 'KeyL' && canLeave()) {
      e.preventDefault();
      askLeave();
    } else if (k === 'KeyG') {
      e.preventDefault();
      openGuide();
    } else if (k === 'KeyV' && (phase === 'forage' || phase === 'defend')) {
      if (down && !e.repeat) see();
    } else if (k === 'KeyF' && phase === 'forage') {
      e.preventDefault();
      callDance();
    } else if (phase === 'build' && /^(Digit|Numpad)[1-4]$/.test(k)) {
      e.preventDefault();
      const d = Number(k.slice(-1));
      if (d <= 3) buildKey(d - 1); else buy('reducer');
    } else if (k === 'Escape') {
      if (nudgeOn()) unnudge();
      else if (!elPop.hidden) elPop.hidden = true;
      else if (radialSlot >= 0) { closeRadial(); drawTip(); }
      else pause();
    }
  };
  const onKeyDown = (e: KeyboardEvent) => onKey(e, true);
  const onTapFrom = (e: PointerEvent) => {
    firstFlight.skip();
    const b = (e.target as HTMLElement).closest?.('button');
    lastTap = b && hud.contains(b) ? b.getBoundingClientRect() : new DOMRect(e.clientX - 1, e.clientY - 1, 2, 2);
  };
  const onKeyFrom = () => { lastTap = null; firstFlight.skip(); };
  const onKeyUp = (e: KeyboardEvent) => onKey(e, false);
  // ---- the music ----
  // which part of the day the band should be playing. Asked every frame, so nothing else has to remember to say
  const music = createMusic(), song = createSong(() => music.on);
  const musicFor = (): PartKey => {
    if (phase === 'over') return 'fallen';
    if (views.at.height === 'inside') return harvested && phase === 'night' ? 'harvest' : 'night';
    if (phase === 'menu' || apOn()) return 'apiary';
    return phase === 'build' ? 'midday' : phase === 'defend' ? 'afternoon' : phase === 'evening' ? 'evening' : phase === 'night' ? 'night' : 'morning';
  };
  // the day and the evening are made by playing (see hive/music/song.ts), and the score has the rest
  const playSong = (dt: number) => {
    const k = musicFor(), out = k === 'afternoon', on = k === 'morning' ? drinkingNow : null;
    return song.frame({
      at: k === 'morning' || k === 'midday' || k === 'afternoon' || k === 'evening' ? k : null, settled: settle.on, asleep: settle.asleep, paused, dt: paused ? 0 : Math.min(0.1, dt), day: `${colId}/${day}`,
      flowers: patches.map((pt) => SPECIES[pt.sp].key), on: on && { key: SPECIES[on.sp].key, x: on.x },
      vx: P.vx, vz: P.vz, turn: P.turn, angle: P.a / SWEEP, slide: P.va, stinging: volleyT > -0.15 && !dry,
      raiders: out ? enemies : [], rest: wavesDone < waves ? nextWave : Infinity, ready: heat >= 1 && heatOn(),
      built: towers.map((tw) => { const s = SLOTS[tw.slot]; return { slot: tw.slot, kind: tw.kind, lvl: tw.lvl, x: s.x, on: out && (tw.kind === 'guard' ? !tw.broke && tw.cd > -0.2 : tw.kind === 'trap' ? tw.caught < trapCap(tw) && enemies.length > 0 : enemies.some((e) => (e.x - s.x) ** 2 + (e.z - s.z) ** 2 < patchR(tw.lvl) ** 2)) }; }),
    });
  };
  const playMusic = (dt: number) => {
    music.part(playSong(dt) ? null : musicFor());
    music.hush(paused);
    if (roam()) music.fly(paused ? 1 : Math.hypot(P.vx, P.vz) / 6, settle.asleep);
    else if (phase === 'home') music.fly(1);
    if (phase === 'defend') music.press(Math.max((waves ? wavesDone / waves : 0) * 0.6, 1 - hiveHp / HIVE_HP, heatT >= 0 ? 1 : 0));
    else if (phase === 'build') music.press(0);
  };
  const drawMusic = () => hud.querySelectorAll<HTMLElement>('[data-music]').forEach((b) => {
    if (b.classList.contains('hg-soundb')) { b.setAttribute('aria-pressed', String(music.on)); b.setAttribute('aria-label', 'Music'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>${music.on ? '' : '<path d="M3 3l18 18"/>'}</svg>`; }
    else if (b.dataset.radio !== undefined) { b.setAttribute('aria-pressed', String(music.on)); b.firstElementChild!.textContent = music.on ? 'Radio on' : 'Radio off'; }
    else b.textContent = music.on ? 'Music on' : 'Music off';
  });
  hud.querySelectorAll('[data-music]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); music.toggle(); song.turned(); drawMusic(); }));
  drawMusic();
  // a browser won't make a sound until it's been touched, and a finger only counts once it's lifted
  const onWake = () => { if (navigator.userActivation?.isActive !== false) { music.wake(); song.wake(); } };
  const on = (sel: string, fn: () => void) => hud.querySelector(sel)?.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
  elHeat.addEventListener('click', (e) => { e.stopPropagation(); heatBall(); });
  const focusFor = () => FOCUS.t * (has('sight') ? 1.5 : 1);
  const see = () => {
    if (!sighted()) return;
    if (phase === 'forage') seeing = !seeing;
    else if (phase === 'defend' && sharpEye >= 1 && focusT <= 0) {
      sharpEye = 0; focusT = focusFor(); mark = null; picked = false;
      towers.forEach((tw) => { tw.look = 0; if (tw.out && tw.out.t < 0) tw.out.t = 0; }); // everybody's ready for this
      if (!learned('coach-focus')) learn('coach-focus');
    }
  };
  /** a touch or a click on a raider, near enough: every post goes for that one */
  const pickOut = (cx: number, cy: number) => {
    if (focusT <= 0) return;
    const r = o.root.getBoundingClientRect();
    let best = 74;
    for (const e of enemies) {
      if (!e.alive || e.kind === 'prize') continue;
      const p = project(e.x, FLY, e.z), d = Math.hypot(((p.x + 1) / 2) * r.width + r.left - cx, ((1 - p.y) / 2) * r.height + r.top - cy);
      if (p.z < 1 && d < best) { best = d; mark = e; picked = true; }
    }
  };
  elSee.addEventListener('click', (e) => { e.stopPropagation(); see(); });
  elGuideB.addEventListener('click', (e) => { e.stopPropagation(); elGuideB.blur(); openGuide(); }); // or Space would press it again
  on('[data-title-saves]', () => openSaves());
  on('[data-start]', titleGo);
  on('[data-title-look]', titleLook);
  elMenu.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button, .hg-challenge')) titleLook(); });
  on('[data-ap3-saves]', () => openSaves());
  on('[data-saves-menu]', () => menu());
  on('[data-saves-exit]', () => o.onExit());
  on('[data-pause-open]', pause);
  on('[data-resume]', outShed);
  on('[data-shed-out]', outMap);
  on('[data-shed-line]', () => openBook('line'));
  on('[data-shed-pics]', () => openBook('pics'));
  on('[data-shed-jars]', () => openBook('jars'));
  on('[data-shed-post]', () => openBook('post'));
  on('[data-shed-poster]', () => { if (arrival.on) arrival.read(); else openBook('poster'); });
  on('[data-shed-shop]', () => openBook('shop'));
  on('[data-shed-order]', openOrder);
  on('[data-shed-sheet]', () => { save.radio = true; store(save); shedDraw(); shedSpeak('A radio. It still works.'); });
  on('[data-shed-spares]', () => shedSpeak(spareSay()));
  on('[data-shed-slate]', () => { elMap.hidden = false; $('[data-map-shut]').focus({ preventScroll: true }); });
  on('[data-map-shut]', mapShut);
  on('[data-pause-saves]', () => openSaves());
  on('[data-pause-guide]', () => openBook('guide'));
  on('[data-pause-leave]', o.onExit);
  on('[data-saves-back]', savesBack);
  on('[data-leave]', askLeave);
  on('[data-leave-go]', leaveNow);
  on('[data-leave-stay]', unpause);
  on('[data-follow]', followOn);
  on('[data-over-share]', shareRun);
  elOver.addEventListener('click', () => { if (overWait()) overReady(); });
  on('[data-colony-back]', closeBook);
  // back from a hive to the whole apiary, then out
  on('[data-ap3-back]', apBack);
  on('[data-morning]', nightNext);
  on('[data-go-in]', goIn);
  if (o.runs) on('[data-take-home]', takeHome);
  on('[data-look-buy]', () => showStep('spend'));
  on('[data-look-back]', closeLook);
  on('[data-share2]', share);

  // ---------------- the loop ----------------
  const ahead = new THREE.Vector3();
  const elLeave = $<HTMLButtonElement>('[data-leave]');
  const clock = (label: string, secs: number) => {
    const s = Math.max(0, Math.ceil(secs));
    return `${label} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  // ---------------- the map of the meadow ----------------
  // Up the map is up the screen (the camera always looks down the meadow).
  // The hive at the bottom, the hedge round the edge, the patches you know
  // about in their colours, how much is left in each, the swarm, and any
  // hornets about.
  const drawMap = (t: number, aimAt: Patch | null) => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const cv = elMap.hidden ? slateCv : mapCv; // small on the slate, till it's picked up
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d')!, R = HEDGE_R + 1.5;
    const k = Math.min(W / (2 * R + 2), H / (R + 6)), cx = W / 2, cy = H - 5.5 * k;
    const X = (x: number) => cx + x * k, Y = (z: number) => cy + z * k;
    g.clearRect(0, 0, W, H);
    // the meadow inside the hedge
    g.save();
    g.beginPath();
    g.arc(cx, cy, FIELD * k, Math.PI * 0.95, Math.PI * 2.05);
    g.closePath();
    g.fillStyle = 'rgba(132, 160, 70, 0.32)';
    g.fill();
    g.restore();
    // the hedge
    g.beginPath();
    g.arc(cx, cy, HEDGE_R * k, Math.PI * 0.93, Math.PI * 2.07);
    g.lineWidth = 3.2 * k;
    g.strokeStyle = 'rgba(70, 104, 42, 0.95)';
    g.setLineDash([2.2 * k, 1.2 * k]);
    g.stroke();
    g.setLineDash([]);
    // the patches you know
    for (const pt of patches) {
      if (!pt.known) continue;
      const left = pt.n / pt.max;
      g.beginPath();
      g.arc(X(pt.x), Y(pt.z), Math.max(4.5 * dpr, pt.r * k * 1.6), 0, Math.PI * 2);
      if (left > 0) {
        g.fillStyle = SPECIES[pt.sp].mote;
        g.globalAlpha = 0.35 + 0.65 * left;
        g.fill();
        g.globalAlpha = 1;
        if (pt === aimAt) { g.lineWidth = 1.5 * dpr; g.strokeStyle = `rgba(245, 185, 66, ${0.6 + Math.sin(t * 6) * 0.4})`; g.stroke(); }
        if (pt.watch && phase === 'forage') {
          g.beginPath();
          g.arc(X(pt.x), Y(pt.z), Math.max(4.5 * dpr, pt.r * k * 1.6) + 2.5 * dpr, 0, Math.PI * 2);
          g.setLineDash([2 * dpr, 2 * dpr]);
          g.lineWidth = 1.4 * dpr;
          g.strokeStyle = 'rgba(255, 106, 74, 0.95)';
          g.stroke();
          g.setLineDash([]);
        }
      } else {
        g.lineWidth = 1 * dpr;
        g.strokeStyle = 'rgba(242, 239, 232, 0.3)';
        g.stroke();
      }
    }
    // the dance, pointing out across the map
    if (dance.beam >= 0) {
      const pt = patches[dance.patch];
      if (pt) {
        // the patch she's dancing for, lit up whether you've found it or not
        const pr = Math.max(5 * dpr, pt.r * k * 1.6), pulse = 0.5 + Math.sin(t * 5) * 0.5;
        g.beginPath();
        g.arc(X(pt.x), Y(pt.z), pr + pulse * 4 * dpr, 0, Math.PI * 2);
        g.lineWidth = 1.6 * dpr;
        g.strokeStyle = `rgba(245, 185, 66, ${0.35 + pulse * 0.6})`;
        g.stroke();
        g.beginPath();
        g.arc(X(pt.x), Y(pt.z), pr, 0, Math.PI * 2);
        g.fillStyle = SPECIES[pt.sp].mote;
        g.fill();
        // a pin above it
        g.beginPath();
        g.moveTo(X(pt.x), Y(pt.z) - pr - 1 * dpr);
        g.lineTo(X(pt.x) - 3.5 * dpr, Y(pt.z) - pr - 7 * dpr);
        g.lineTo(X(pt.x) + 3.5 * dpr, Y(pt.z) - pr - 7 * dpr);
        g.closePath();
        g.fillStyle = '#f5b942';
        g.fill();
        g.beginPath();
        g.moveTo(X(dance.x), Y(dance.z));
        g.lineTo(X(pt.x), Y(pt.z));
        g.setLineDash([2 * dpr, 2.5 * dpr]);
        g.lineDashOffset = -t * 12 * dpr;
        g.lineWidth = 1.4 * dpr;
        g.strokeStyle = 'rgba(245, 185, 66, 0.9)';
        g.stroke();
        g.setLineDash([]);
      }
    }
    // the trail of a dance you've read, to its flowers
    if (track.on && patches[track.patch]) {
      g.beginPath();
      g.moveTo(X(track.x), Y(track.z));
      g.lineTo(X(track.x + track.ux * track.len), Y(track.z + track.uz * track.len));
      g.lineWidth = 3 * dpr;
      g.strokeStyle = `rgba(255, 210, 122, ${0.55 + boost * 0.4})`;
      g.stroke();
    }
    // spray, and hornets
    for (const c of clouds) {
      g.beginPath();
      g.arc(X(c.x), Y(c.z), c.r * k, 0, Math.PI * 2);
      g.fillStyle = 'rgba(167, 184, 138, 0.35)';
      g.fill();
    }
    g.fillStyle = '#ff6a4a';
    for (const e of enemies) {
      if (!e.alive) continue;
      g.beginPath();
      g.arc(X(e.x), Y(e.z), 2 * dpr, 0, Math.PI * 2);
      g.fill();
    }
    // the hive
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      g.lineTo(X(0) + Math.cos(a) * 4.5 * dpr, Y(0) + Math.sin(a) * 4.5 * dpr);
    }
    g.closePath();
    g.fillStyle = '#f0a92a';
    g.fill();
    // the swarm: an arrowhead, the way it's flying
    g.save();
    g.translate(X(P.x), Y(P.z));
    g.rotate(P.a);
    g.beginPath();
    g.moveTo(0, -6 * dpr);
    g.lineTo(4.2 * dpr, 4.5 * dpr);
    g.lineTo(0, 2.4 * dpr);
    g.lineTo(-4.2 * dpr, 4.5 * dpr);
    g.closePath();
    g.fillStyle = '#f2efe8';
    g.fill();
    g.restore();
  };

  // Out of the shed's window: across the flowers to the hive, from about where you'd stand
  // at it. Where the view was is put back before anything else asks what's on the screen
  let winAt = false;
  const winWas = new THREE.Vector3(), winQ = new THREE.Quaternion();
  const fromShed = () => {
    winAt = true;
    if (apOn() || arrival.on) tod = todShown = 0.25; // no day going on, so it's a fine morning
    winWas.copy(camera.position); winQ.copy(camera.quaternion);
    // the same eye as the room's, so what's out there stays put behind the frame as you turn
    const at = shed.look();
    camera.fov = at.fov; camera.updateProjectionMatrix();
    camera.position.set(-3.4, 1.9, 7.6);
    camera.lookAt(-0.5, 1.9, -2);
    camera.translateX(at.eye.x); camera.translateZ(at.eye.z); camera.position.y += at.eye.y; // and it moves the right way as you go up to things
    camera.rotateY(at.yaw);
    camera.rotateX(at.pitch);
    camera.updateMatrixWorld();
  };
  // Out of the shed's door at the start: from where you're stood, so eye level out there is eye level on the
  // picture of the step, and it's as far off as the doorway is
  const fromDoor = () => {
    const way = arrival.out()!, eye = way.k * 2.6; // the pictures were taken 2.6 m back
    winAt = true;
    tod = todShown = 0.25;
    winWas.copy(camera.position); winQ.copy(camera.quaternion);
    camera.fov = Math.min(100, Math.atan(viewH / 2 / eye) * 2 * THREE.MathUtils.RAD2DEG); camera.updateProjectionMatrix();
    camera.position.set(-2.2, 1.62, 8.2);
    camera.lookAt(-0.15, 1.62, 0);
    camera.rotateY(Math.atan((way.x - viewW / 2) / eye));
    camera.rotateX(Math.atan((way.y - viewH / 2) / eye));
    camera.updateMatrixWorld();
  };
  // Setting the same words again still makes the browser lay the page out again, so don't
  const write = (el: Element, s: string) => { if (el.textContent !== s) el.textContent = s; };
  const update = (dtRaw: number, t: number) => {
    if (active) playMusic(dtRaw);
    if (views.at.height === 'inside') nightComb.update(Math.min(0.1, dtRaw), t);
    if (winAt) { camera.position.copy(winWas); camera.quaternion.copy(winQ); camera.updateMatrixWorld(); winAt = false; }
    if (apSeen()) { wind.value = o.reduceMotion ? 0 : t; ap3.offer(views.at.sheet === 'menu' ? '' : apOffer); ap3.update(Math.min(0.1, dtRaw), t); return; }
    if (!active) return;
    // Everything that's measured is measured here, before anything's changed. Asked for
    // after, each one makes the browser lay the whole page out again there and then: it was half the work in a frame
    const rr = o.root.getBoundingClientRect(), nr = (elLoad ?? elNecStat).getBoundingClientRect(), cr = (elLoad ?? elPolLeg).getBoundingClientRect();
    const tagW = elTag.offsetWidth, tagH = elTag.offsetHeight, nameW = elArrowName.offsetWidth;
    const dt = paused ? 0 : Math.min(0.05, dtRaw) * slow;
    if (phase === 'over') { slow += (1 - slow) * 0.02; ending?.tick(Math.min(0.05, dtRaw)); eve.tick(dt * 4); tod = eve.hour; lean(hive, ending?.down ?? 0); }
    const fighting = phase === 'defend' || phase === 'forage';
    if (fighting) time += dt;

    if (phase !== 'forage') firstFlight.end();
    firstFlight.tick(dt);
    hud.classList.toggle('is-flight', firstFlight.on);
    // the time of day, eased
    todShown += (tod - todShown) * Math.min(1, dtRaw * 1.5);
    weather = weatherSet ?? (place === 0 && phase !== 'menu' ? weatherOf(today1(), colId) : 'fair');
    eve.ease(dtRaw);
    setTod(todShown);

    // the meadow sways (in the shaders)
    wind.value = o.reduceMotion ? 0 : wind.value + dtRaw * windNow;
    // the hive shudders when it's hit
    hiveHit = Math.max(0, hiveHit - dtRaw);
    hive.rotation.z = (ending?.on ? hive.rotation.z : 0) + Math.sin(t * 60) * hiveHit * 0.08;
    hive.scale.setScalar(1 + hiveHit * 0.08);

    // ---- stages ----
    if (phase === 'forage') {
      if (o.runs) {
        // no clock: the sun goes by how much they've brought in. Back at the door with something on them, they go in
        tod = 0.05 + Math.min(1, (runNo - 1 + load1 / Math.max(1, room())) / runsToday) * 0.3;
        if (Math.hypot(P.x, P.z) > 5) awayK = true;
        doorK = awayK && Math.hypot(P.x, P.z) < 2.4 && load1 > room() * 0.2 ? doorK + dt : 0;
        if (doorK > 0.7) takeHome();
      } else {
        if (!coachHold() && !firstFlight.on) stageT -= dt;
        tod = 0.05 + (1 - Math.max(0, stageT) / forageT()) * 0.3;
      }
      // time's up: home for midday (the patch's wasps stay with their patch).
      // No foragers left and there's no one to drink, so home early too
      if (stageT <= 0) goHome();
      else if (!swarm.length) goHome('No foragers left. Back to the hive');
      // the odd drift of spray
      if (stageT > 0 && !coachHold() && !firstFlight.on && (nextCloud -= dt) <= 0) {
        nextCloud = (16 + Math.random() * 8) * (1 + Math.min(1, save.up.farmer));
        const ux = Math.sin(P.a), uz = -Math.cos(P.a);
        spray(P.x + ux * 9, P.z + uz * 9, P.x + ux * 6, P.z + uz * 6, 8);
        if (!learned('spray')) { toast('Spray ahead. Steer round the red ring', true); learn('spray'); }
      }
    } else if (phase === 'evening') {
      eve.tick(dt);
      tod = eve.hour;
      eveningTick(dt);
    } else if (phase === 'home') {
      P.tx = 0; P.tz = -ARC;
      if (o.runs && runNo < runsToday && swarm.length) {
        // in at the door and emptied out, then off again
        if (Math.hypot(P.x, P.z + ARC) < 0.6 && (emptyT += dt) > 0) {
          const k = Math.exp(-dt * 3.2);
          load1 *= k; loadP *= k;
          swarm.forEach((b) => loads.empty(b.w, dt * 2));
          if (emptyT > 1.5) { load1 = loadP = 0; emptyT = 0; runNo++; doorK = 0; awayK = false; phase = 'forage';
            patches.forEach((pt) => { if (pt.n < pt.max) { pt.at.forEach((f) => { f.n = Math.min(f.max, f.n + f.max * REFILL); }); pt.n = pt.at.reduce((a, f) => a + f.n, 0); } });
            toast(`Run ${runNo} of ${runsToday}`, false, true); }
        }
      } else if (Math.hypot(P.x, P.z + ARC) < 0.6) midday();
    } else if (phase === 'build') {
      // the first midday: once the reducer's dealt with, the coach shows how to build, and the clock waits for a first defence
      if (!coach && !nudgeOn() && !learned('coach-pm') && stageT > 6) {
        if (canSpend() >= priceOf('guard')) startCoach('coach-pm', pmSteps());
      }
      // and each day after, the new thing to build, if there's the honey and a ring for it
      const nb = !coach && !nudgeOn() && stageT > 6 ? newBuild() : undefined;
      if (nb && learned('coach-pm') && canSpend() >= priceOf(nb) && freeRing() >= 0) startCoach(`coach-${nb}`, buildSteps(nb));
      if (!nudgeOn() && !coachHold() && !choosing()) stageT -= dtRaw;
      if (stageT <= 0) afternoon();
    } else if (phase === 'defend') {
      if (!coach && sighted() && sharpEye >= 1 && !learned('coach-focus') && enemies.filter((e) => e.alive).length > 2) startCoach('coach-focus', focusSteps());
      if (!coach && heat >= 1 && heatOn() && save.bestDay < HORNET_DAY && !learned('coach-heat')
        && enemies.some((e) => e.alive && e.kind === 'hornet' && Math.hypot(e.x - P.x, e.z - P.z) < 12)) startCoach('coach-heat', heatSteps());
      if (wavesDone < waves && (nextWave -= dt) <= 0) {
        const met = formation();
        song.wave(enemies);
        wavesDone++;
        for (const tw of towers) if (tw.kind === 'trap' && tw.lvl > 2) tw.caught = 0; // emptied for the next lot
        nextWave = Math.max(3, 8 - raidOf(day) * 0.45) + (met ? 5 : 0); // time to look at a new one
        if (wavesDone === waves && nextBoss < 999) { spawn('giant', randA(0.5)); toast('Giant hornet', false, true); nextBoss = 999; }
      }
      // the sun goes down as the waves go by
      const left = waves - wavesDone;
      tod = 0.55 + (wavesDone / waves) * 0.4 - (left === 0 ? 0 : Math.max(0, nextWave) * 0.004);
      if (wavesDone >= waves && enemies.length === 0) {
        if (finale < 0) {
          finale = 1.6;
          slow = 0.3;
          shake = Math.max(shake, 0.25);
          burst(lastX, FLY, lastZ, 36, '#ffd27a', 4);
        } else {
          slow += (1 - slow) * Math.min(1, dtRaw * 1.2);
          if ((finale -= dtRaw) <= 0) { finale = -1; slow = 1; evening(); }
        }
      }
    }

    // ---- moving the swarm ----
    mouseTick();
    if (phase === 'defend') {
      if (keys.l) P.ta -= 2.6 * dt;
      if (keys.r) P.ta += 2.6 * dt;
      P.ta = THREE.MathUtils.clamp(P.ta, -SWEEP, SWEEP);
      // spray on the half circle is a wall: the swarm stays on its side of it
      for (const c of clouds) {
        if (!c.wall || c.fade <= 0.5 || Math.hypot(c.tx - c.x, c.tz - c.z) > 2) { c.side = 0; continue; }
        if (!c.side) c.side = P.a < c.ang ? -1 : 1;
        const edge = c.ang + c.side * c.half, want = P.ta;
        P.ta = c.side < 0 ? Math.min(P.ta, edge) : Math.max(P.ta, edge);
        if (Math.abs(want - P.ta) > 0.08 && !c.warned) {
          c.warned = true;
          toast(`The bees won't fly into spray. ${heatOn() && heat >= 1 ? `${coarse ? 'The heat ball' : 'Space'} burns it off` : 'It clears in a few seconds'}`, true);
        }
      }
      const na = P.a + (P.ta - P.a) * (1 - Math.pow(0.0008, dt));
      P.va = (na - P.a) / Math.max(dt, 1e-4);
      P.a = na;
      P.x = Math.sin(P.a) * ARC;
      P.z = -Math.cos(P.a) * ARC;
    } else if (roam() || phase === 'home') {
      // on a dance's trail the bees fly faster, and it carries them on towards the flowers
      const lan = onLane();
      boost += ((lan ? 1 : 0) - boost) * Math.min(1, dt * (lan ? 5 : 2.5));
      const fast = 1 + boost * LANE_BOOST;
      if (lan) {
        const tw = boost * 4.5 * dt;
        P.x += track.ux * tw; P.z += track.uz * tw; P.tx += track.ux * tw; P.tz += track.uz * tw;
      }
      if ((phase === 'forage' && firstFlight.on) || settle.homing) { P.tx = P.x; P.tz = P.z; } // not till they're out, or once they're going in
      else if (roam()) {
        steer = null;
        const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), kz = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
        if (kx || kz) steer = { x: kx, z: kz, push: 1 };
        else if (stick) {
          // the thumbstick: past a small dead zone, the further it's pushed the faster
          const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
          steer = { x: dx, z: dy, push: THREE.MathUtils.clamp((Math.hypot(dx, dy) - 6) / (STICK_R - 6), 0, 1) };
        } else if (ptr.on) {
          // the mouse: they fly towards it for as long as it's away from them, faster
          // the further it is. On them, they stop, and over flowers it needn't be exact
          const dx = mouseAt.x - P.x, dz = mouseAt.z - P.z, d = Math.hypot(dx, dz) || 1;
          // sat down, the view moves under the pointer: they stay until it's the pointer that moves
          const sat = settle.on && (onBees || Math.hypot(ptr.cx - satAt.cx, ptr.cy - satAt.cy) < 40);
          const still = drinkingNow ? 1.7 : phase === 'evening' ? 1.1 : 0.8;
          steer = { x: dx, z: dz, push: ptr.ui || sat ? 0 : THREE.MathUtils.clamp((d - still) / 2.4, 0, 1) };
        }
        if (steer && steer.push > 0.02) flying = true;
        const d = Math.hypot(P.tx, P.tz);
        if (d > FIELD) { P.tx *= FIELD / d; P.tz *= FIELD / d; }
        if (d > FIELD - 0.5 || P.tz > 3.9) edgeT = 1.8;
        P.tz = Math.min(P.tz, 4);
      }
      const top = phase === 'home' ? 12 : phase === 'evening' ? 5.5 : 7.5 * fast; // in no hurry, of an evening
      if (flying && roam() && !settle.homing) {
        // flown by hand: a heading and a speed, and a glide when they're let go
        steerSwarm(P, steer, top, dt, !!drinkingNow);
        const out = Math.hypot(P.x, P.z);
        if (out > FIELD) { P.x *= FIELD / out; P.z *= FIELD / out; }
        if (out > FIELD - 0.5 || P.z > 3.9) edgeT = 1.8;
        P.z = Math.min(P.z, 4);
        P.tx = P.x; P.tz = P.z;
        if (!(steer && steer.push > 0.02) && Math.hypot(P.vx, P.vz) < 0.05) flying = false;
      } else {
        // on their own way to somewhere: at it, up to a top speed
        flying = false; P.turn = 0;
        const dx = P.tx - P.x, dz = P.tz - P.z, d = Math.hypot(dx, dz), sp = Math.min(top, d * 3);
        const wx = d > 0.01 ? (dx / d) * sp : 0, wz = d > 0.01 ? (dz / d) * sp : 0;
        P.vx += (wx - P.vx) * Math.min(1, dt * 5);
        P.vz += (wz - P.vz) * Math.min(1, dt * 5);
        P.x += P.vx * dt;
        P.z += P.vz * dt;
      }
      if (phase === 'forage') flown += Math.hypot(P.vx, P.vz) * dt;
      const moving = Math.hypot(P.vx, P.vz);
      if (moving > 0.4) {
        let da = Math.atan2(P.vx, -P.vz) - P.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        P.va = da * 4;
        P.a += da * Math.min(1, dt * 4);
      } else P.va *= 0.9;
    } else if (phase === 'menu') {
      P.a = Math.sin(t * 0.5) * 0.7;
      P.va = Math.cos(t * 0.5) * 0.35;
      P.x = Math.sin(P.a) * ARC;
      P.z = -Math.cos(P.a) * ARC;
    }
    P.inv = Math.max(0, P.inv - dt);
    const ux = Math.sin(P.a), uz = -Math.cos(P.a); // facing
    const bob = Math.sin(t * 3) * 0.06;
    ahead.set(P.x + ux * 10 + Math.cos(P.a) * P.va * 2, FLY, P.z + uz * 10 + Math.sin(P.a) * P.va * 2);
    if (settle.homing) {
      const l = settle.led, down = THREE.MathUtils.smoothstep(l, 0, 0.9), into = THREE.MathUtils.smoothstep(l, 1, 1.9);
      bee.steer(v3.set(0, THREE.MathUtils.lerp(1.2, doorAt.y + 0.2, down), THREE.MathUtils.lerp(-0.1, doorAt.z - 0.45, down) + into * 0.95), { t, ease: 0.25, face: s3.set(0, 0.3, 20), faceAmount: 1, settled: 1 });
      bee.body.scale.setScalar(Math.max(0.001, beeSize * (1 - 0.45 * down) * (1 - THREE.MathUtils.smoothstep(l, 1.35, 1.8))));
    } else if (roam() || phase === 'home' || phase === 'build' || phase === 'night') {
      bee.steer(v3.set(0, 1.2, -0.1), { t, ease: 0.04, face: s3.set(0, 1.2, -20), faceAmount: 1, settled: 1 });
      bee.body.rotation.z *= 0.9;
    } else {
      qEase = Math.min(1, qEase + dt * 0.7);
      bee.steer(v3.set(P.x - ux * qBack, FLY + bob + (phase === 'over' ? -0.6 : 0), P.z - uz * qBack), { t, ease: 0.03 + qEase * qEase * 0.97, face: ahead, faceAmount: 1 });
      bee.body.rotation.z = THREE.MathUtils.clamp(-P.va * 0.25, -0.5, 0.5);
    }
    bee.bee.scale.setScalar(0.6);
    if (firstFlight.on) bee.bee.position.lerpVectors(v3.set(0, 0.3, -0.6), s3.set(P.x - ux * qBack, FLY + bob, P.z - uz * qBack), firstFlight.out(0, 1));
    bee.bee.visible = arrival.on ? false : P.inv > 0 ? Math.floor(t * 20) % 2 === 0 : phase !== 'over';

    // over a patch with nectar left, the swarm works it
    let drinking: Patch | null = null;
    if (phase === 'forage' && !full()) {
      for (const pt of patches) if (pt.n > 0 && (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < (pt.r + 0.4) ** 2) { drinking = pt; pt.known = true; found(SPECIES[pt.sp].key); if (!today.flowers.includes(SPECIES[pt.sp].name)) today.flowers.push(SPECIES[pt.sp].name); }
    }
    // of an evening they just sit in the flowers. Nothing's drunk
    if (roam()) for (const x of ruins) if (!x.said && Math.hypot(x.x - P.x, x.z - P.z) < 3.4) { x.said = true; toast(`Queen ${x.r.n}'s old hive. She had it for ${plural(x.r.days, 'day')}`, true); }
    if (drinking && drinking !== drinkingNow && !o.reduceMotion) sunlight.puff(drinking.x, drinking.z, drinking.r, SPECIES[drinking.sp].mote);
    drinkingNow = drinking;
    if (track.on && (phase !== 'forage' || !(patches[track.patch]?.n > 0))) track.on = false;
    let sipped = 0, pollenIn = 0;
    workedIn.fill(0);
    // ---- the swarm ----
    // In flight each bee keeps its slot round the lead bee. Over flowers each
    // one picks a flower of its own, lands on it and drinks, then hops to the
    // next: the more bees, the more flowers worked at once, and the faster a
    // patch is done. Midday and night, they're home: fanning at the door to
    // dry the nectar into honey, and the rest clustered round the hive.
    const home = phase === 'build' || phase === 'night';
    const kFly = 1 - Math.pow(0.004, dt), kHop = 1 - Math.pow(0.03, dt), kY = 1 - Math.pow(0.002, dt);
    let fanners = 0;
    swarm.forEach((b, bi) => {
      let tx: number, tz: number, ty = FLY + Math.sin(t * 3 + b.ph) * 0.07, ease = kFly;
      if (b.f && !drinking?.at.includes(b.f)) { b.f.on--; b.f = null; b.landed = false; }
      if (drinking) {
        b.hop -= dt;
        if (!b.f || b.f.n <= 0 || b.hop <= 0) {
          // somewhere new: a flower with nectar left, one nobody's on if there is one
          if (b.f) b.f.on--;
          let pick: Flower | null = null, best = Infinity;
          for (const f of drinking.at) {
            if (f.n <= 0 || f === b.f) continue;
            const score = f.on * 40 + (f.x - b.x) ** 2 + (f.z - b.z) ** 2 + Math.random() * 3;
            if (score < best) { best = score; pick = f; }
          }
          b.f = pick;
          if (pick) pick.on++;
          b.hop = rand(1.6, 3);
          b.landed = false;
        }
      }
      const f = b.f, seat = settle.on ? settle.seat(seatNo(bi)) : undefined, walk = settle.homing ? settle.walk(bi) : null;
      if (walk && !walk.off) {
        tx = walk.x; tz = walk.z; ty = walk.y + 0.05; ease = walk.land < 1 ? kHop : 1;
        b.landed = walk.land >= 1;
        const turn = yawOf(0, 1) + walk.back * Math.PI, da = Math.atan2(Math.sin(turn - b.yaw), Math.cos(turn - b.yaw));
        b.yaw += da * Math.min(1, dt * 9);
      } else if (seat && settle.t > seat.wait) {
        tx = seat.x; tz = seat.z;
        const d = Math.hypot(b.x - tx, b.z - tz);
        ease = 1 - Math.pow(0.12, dt);
        if (d < 0.08) b.landed = true;
        ty = b.landed ? seat.y + 0.05 : seat.y + 0.15 + Math.min(1, d) * 0.5;
        if (b.landed) { const da = Math.atan2(Math.sin(seat.turn - b.yaw), Math.cos(seat.turn - b.yaw)); b.yaw += da * Math.min(1, dt * 2.5); } else b.yaw = yawOf(tx - b.x, tz - b.z);
      } else if (f) {
        const ox = Math.sin(b.ph * 3.7) * 0.05, oz = Math.cos(b.ph * 2.3) * 0.05;
        tx = f.x + ox; tz = f.z + oz;
        const d = Math.hypot(b.x - tx, b.z - tz);
        ease = kHop;
        if (d < 0.1) {
          if (!b.landed) { b.landed = true; firstTo[SPECIES[f.m].name] ??= b.w.n; burst(tx, f.hy + 0.05, tz, 3, '#ffd27a', 0.7); }
          ty = f.hy * (1 - 0.25 * (1 - f.n / f.max)) + 0.05 + Math.abs(Math.sin(t * 9 + b.ph)) * 0.012;
          {
          const spc = SPECIES[f.m];
          const take = Math.min(f.n, dt * 0.42 * spc.sip * (tierOf(spc.key) >= 3 ? 1.25 : 1) * (drinking?.danced ? 1.5 : 1));
          workedIn[f.m] += take;
          f.n -= take;
          if (take > 0 && !today.flowers.includes(spc.name)) today.flowers.push(spc.name); // for the night's story
          sipped += take * (1 - spc.pollen);
          // pollen-only flowers trade nectar for it; the rest give a little pollen on top
          pollenIn += take * (spc.pollen + (spc.pb ?? 0));
          loads.take(b.w, take * (1 - spc.pollen), take * (spc.pollen + (spc.pb ?? 0)), spc.key);
          if (Math.random() < dt * 0.8) burst(tx, f.hy + 0.08, tz, 1, '#ffd27a', 0.5);
          }
        } else {
          b.landed = false;
          ty = f.hy + 0.12 + Math.min(1, d) * 0.45; // a little hop up and over
        }
      } else if (home) {
        b.landed = false;
        // on the board round the hive. The first dozen fan at the door
        const fan = fanners < 12;
        const a = fan ? -0.95 + (fanners / 11) * 1.9 : ((bi * 2.39996) % (Math.PI * 2));
        if (fan) fanners++;
        const r = fan ? 1.02 : 0.95 + (bi % 3) * 0.08;
        tx = Math.sin(a) * r; tz = -Math.cos(a) * r;
        ty = fan ? 0.11 : 0.11 + (bi % 3) * 0.22;
        ease = kHop;
      } else if (phase === 'over' && ending) {
        // to the branch, a few at a time
        const s = ending.seat(bi, swarm.length, t), go = o.reduceMotion || s.off ? 1 : THREE.MathUtils.smoothstep(ending.t, 0.6 + (bi % 9) * 0.22, 5 + (bi % 9) * 0.22);
        tx = THREE.MathUtils.lerp(b.x, s.x, go); tz = THREE.MathUtils.lerp(b.z, s.z, go); ty = THREE.MathUtils.lerp(b.y, s.y, go);
        ease = s.off || o.reduceMotion ? 1 : 0.12;
        b.landed = go > 0.97 && !s.off;
      } else {
        b.landed = false; // sat down last night, or she'd be towed about with her wings shut
        const s = slotPos(b);
        tx = s.x + Math.sin(t * 2.1 + b.ph) * 0.06; tz = s.z + Math.cos(t * 2.7 + b.ph) * 0.06;
      }
      const dx = tx - b.x, dz = tz - b.z;
      b.x += dx * ease;
      b.z += dz * ease;
      b.y += (ty - b.y) * (phase === 'over' ? ease : kY);
      // face the way it's going over flowers; at home, face the hive
      if ((walk && !walk.off) || (seat && settle.t > seat.wait)) { /* turned already */ } else if (home && !f) b.yaw = yawOf(-b.x, -b.z);
      else if (f && !b.landed && dx * dx + dz * dz > 0.0004) {
        let da = yawOf(dx, dz) - b.yaw;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        b.yaw += da * Math.min(1, dt * 18); // round to it before she's gone far, not sideways
      } else if (!f) b.yaw = b.landed ? bi * 2.39996 : phase === 'over' && dx * dx + dz * dz > 1e-4 ? yawOf(dx, dz) : -P.a;
    });
    // the lead bee drinks too, a little, alongside the rest
    if (drinking && swarm.length) {
      const f = drinking.at.find((x) => x.n > 0);
      if (f) { const take = Math.min(f.n, dt * 0.35); f.n -= take; sipped += take; }
    }

    // the foragers' posts: each on the nearest patch nobody's on, bringing home what they drink
    let brought = 0;
    // once the honey's going to have a name on it, the foragers go to that flower first
    const keepTo = phase === 'forage' && fighting && towers.some((tw) => tw.form === 'forage') ? honeyOf(season.flowers).key : '';
    if (phase === 'forage' && fighting) for (const tw of towers) {
      if (tw.form !== 'forage' || tw.broke) continue;
      const s = SLOTS[tw.slot], free = (i: number) => { const p = patches[i]; return !!p && p.n > p.max * 0.06 && p !== drinking && !towers.some((x) => x !== tw && x.on === i); };
      if (tw.on === undefined || !free(tw.on)) tw.on = patches.map((p, i) => ({ i, d: Math.hypot(p.x - s.x, p.z - s.z) })).filter(({ i }) => free(i) && !patches[i].watch && !patches[i].flow).sort((a, b) => Number(SPECIES[patches[b.i].sp].key === keepTo) - Number(SPECIES[patches[a.i].sp].key === keepTo) || a.d - b.d)[0]?.i;
      const f = tw.on === undefined ? undefined : patches[tw.on].at.reduce((a, b) => (b.n > a.n ? b : a));
      if (!f) continue;
      const take = Math.min(f.n, dt * FORAGE_RATE * haul(swarm.length));
      f.n -= take;
      workedIn[f.m] += take * (1 - SPECIES[f.m].pollen);
      brought += take * (1 - SPECIES[f.m].pollen);
      tw.load = (tw.load ?? 0) + take;
    }
    nectar += brought;
    // ---- nectar: what the bees drank this frame ----
    if (sipped > 0) {
      const before = Math.floor(nectar);
      nectar += sipped * (breed === 'ligustica' ? 1.1 : 1); // Italians: big honey makers
      if (Math.floor(nectar) > before) today.gathered += Math.floor(nectar) - before;
    }
    // pollen's what there is to spend
    pollen += pollenIn;
    if (o.runs && phase === 'forage' && (sipped || pollenIn)) {
      load1 += sipped + pollenIn; loadP += pollenIn;
      if (full()) { load1 = room(); toast("They're full. Take them home when you like", false, true); burst(P.x, FLY + 0.2, P.z, 16, '#ffd27a', 1.6); }
    }
    if (drinking) {
      tagPatch = drinking; tagT = 1.4;
      if (!drank++ && !learned('fly') && !coach) toast('Stay over the flowers. The bees drink while you wait', true);
      if (track.on && drinking === patches[track.patch]) track.on = false; // there: the trail's done its job
      learn('fly');
      dotN += sipped; dotP += pollenIn;
    } else {
      // coming up to one: its tag says what it's worth before you land
      let near: Patch | null = null, nd = Infinity;
      if (phase === 'forage') for (const pt of patches) { const d = Math.hypot(pt.x - P.x, pt.z - P.z) - pt.r; if (pt.n > 0 && d < 6 && d < nd) { nd = d; near = pt; } }
      if (near) { tagPatch = near; tagT = 1.4; } else tagT = Math.max(0, tagT - dt);
    }
    workedIn.forEach((w, i) => {
      if (!w) return;
      const key = SPECIES[i].key, before = tierOf(key);
      save.worked[key] = (save.worked[key] || 0) + w;
      season.flowers[key] = (season.flowers[key] || 0) + w;
      if (tierOf(key) > before && before > 0) levelUp(key);
    });
    for (const pt of patches) {
      if (pt.n <= 0) continue;
      const spc = SPECIES[pt.sp];
      if (phase === 'forage') {
        // borage fills back up once the bees move off; apple blossom goes over whether it's drunk or not
        if (spc.refill) for (const f of pt.at) if (f.on === 0 && f.n < f.max) f.n = Math.min(f.max, f.n + (dt * f.max) / 20);
        if (spc.fade) for (const f of pt.at) f.n = Math.max(0, f.n - (dt * f.max) / 38);
      }
      pt.n = pt.at.reduce((a, f) => a + Math.max(0, f.n), 0);
      // flowers go over as they're drunk
      for (const f of pt.at) {
        const left = f.max ? Math.max(0, f.n) / f.max : 0;
        if (Math.abs(left - f.shown) > 0.2 || (left === 0 && f.shown !== 0)) { f.shown = left; wilt(f, 1 - left); }
      }
      if (pt.n <= 0.01) {
        pt.n = 0;
        pt.at.forEach((f) => { f.n = 0; if (f.shown !== 0) { f.shown = 0; wilt(f, 1); } });
        toast(`That's the ${SPECIES[pt.sp].name} done`);
        learn('drink');
        nextDance = Math.min(nextDance, 0.5);
      }
    }
    drinkK += ((drinking ? 1 : 0) - drinkK) * Math.min(1, dt * 4);
    // a proper drink from flowers they found themselves: there's a dance in it
    if (drinking && !drinking.tasted && drinking.max - drinking.n >= 1) { drinking.tasted = true; if (!drinking.danced) waggles = Math.max(waggles, 1); }
    if (phase === 'forage') {
      // a patch you've flown near is on the map from then on
      for (const pt of patches) if (!pt.known && (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < 8 * 8) pt.known = true;
      if (!o.runs && patches.every((pt) => pt.n <= 0)) { toast('Every patch is dry. Home early'); goHome(); }
    }

    // ---- the dance: when the swarm's not drinking, a forager shows it where to go next ----
    if (phase === 'forage') {
      // the free one on the first morning comes by itself, once, so you see what it is
      if (!dance.on && !drinking && !learned('dance') && !coach && !firstFlight.on && waggles > 0 && (nextDance -= dt) <= 0) callDance();
      // stop in the air away from flowers, and she comes down and dances
      const waiting = waggles > 0 && learned('dance') && !drinking && !dance.on && dance.read !== 0 && !track.on && !coach && !firstFlight.on && flown > 2 && Math.hypot(P.vx, P.vz) < 0.6;
      hoverT = waiting ? hoverT + dt : Math.min(0, hoverT + dt);
      if (hoverT >= HOVER) { callDance(); if (dance.on) learn('hover'); }
    } else dance.on = false;
    let dancer: ReturnType<typeof dancePose> | null = null;
    // out in front, weaving about, till they stop for her. Then she comes down to where they can see her
    const eager = phase === 'forage' && waggles > 0 && !dance.on && !coach && !firstFlight.on && learned('dance');
    if (!dance.on) {
      const k = THREE.MathUtils.smoothstep(hoverT, 0.4, HOVER), w = o.reduceMotion ? 0 : 1, out = 1.5 * her.on;
      const side = Math.sin(t * 2.6) * 0.5 * w * her.on;
      her.on += ((eager ? 1 : 0) - her.on) * Math.min(1, dt * 3);
      her.x = P.x + Math.sin(P.a) * out + Math.cos(P.a) * side;
      her.z = P.z - Math.cos(P.a) * out + Math.sin(P.a) * side;
      her.y = FLY + (0.4 + Math.sin(t * 3.7) * 0.1 * w) * her.on - k * 0.5;
      if (eager && her.on > 0.4 && (her.spark -= dt) <= 0) { her.spark = 0.12; trail(her.x, her.z, '#ffd27a', 0.8, her.y - 0.1); }
    }
    if (dance.on) {
      dance.t += dt;
      const fly = 0.45, laps = DANCE_LAP * DANCE_LAPS;
      if (dance.t < fly) {
        // out of the swarm and down onto the grass
        const p0 = dancePose(0), k = dance.t / fly;
        dancer = { ...p0, x: her.x + (p0.x - her.x) * k, z: her.z + (p0.z - her.z) * k, run: false };
      } else if (dance.t < fly + laps) {
        dancer = dancePose(dance.t - fly);
        if ((dancer.x - dance.lx) ** 2 + (dancer.z - dance.lz) ** 2 > 0.045 ** 2) {
          trail(dancer.x, dancer.z, dancer.run ? '#ffc23d' : '#8a7a58', dancer.run ? 3.2 : 1.6);
          dance.lx = dancer.x; dance.lz = dancer.z;
        }
        // once the first waggle run's done, it's yours to read. The very
        // first dance ever shows the way itself, so you know what to look for
        if (dance.read < 0 && dance.t > fly + DANCE_LAP * 0.45) {
          if (!learned('dance')) {
            learn('dance'); dance.beam = 0; dance.read = 1;
            const pt = patches[dance.patch];
            if (pt) { pt.danced = true; startTrack(pt); }
          }
          else { dance.read = 0; dance.ox = P.x; dance.oz = P.z; }
        }
      } else {
        dance.on = false;
        dance.after = 4; // a few seconds after it stops to set off
      }
    }
    // which way did the swarm go? Along the waggle run, it's read
    if (dance.read === 0 && phase === 'forage') {
      if (!dance.on && (dance.after -= dt) <= 0) dance.read = -1; // never set off: no harm done
      const dx = P.x - dance.ox, dz = P.z - dance.oz, go = Math.hypot(dx, dz);
      if (dance.read === 0 && go > READ_GO) {
        const pt = patches[dance.patch];
        const right = (dx * dance.ux + dz * dance.uz) / go >= READ_COS;
        const far = dance.bd > 30 ? 'a long way out' : dance.bd > 18 ? 'a fair way out' : 'not far';
        if (right && pt) {
          dance.read = 1; dance.beam = 0; misread = 0;
          pt.danced = true;
          startTrack(pt);
          burst(P.x, FLY + 0.4, P.z, 22, '#ffd27a', 2);
          toast(`Read it. ${SPECIES[pt.sp].name.charAt(0).toUpperCase()}${SPECIES[pt.sp].name.slice(1)}, ${far}${pt.watch ? `, and it's guarded` : ''}. Get on her trail and the bees fly faster, and drink quicker when they get there`, true);
          learn('read');
        } else {
          dance.read = -1;
          misread++;
          // twice wrong while still learning: show where it was pointing
          if (misread >= 2 && !learned('read') && pt) { dance.beam = 0; pt.known = true; misread = 0; toast("That's where it was pointing. Follow the straight part, the waggle, not the loops", true); }
          else toast('Not the way the waggle pointed', false);
        }
      }
    }
    if (dance.beam >= 0) {
      const was = dance.beam;
      dance.beam += dt * 26;
      const end = Math.min(dance.beam, dance.bd - patches[dance.patch]?.r);
      for (let d = Math.ceil(was / 0.7) * 0.7; d < end; d += 0.7) trail(dance.x + dance.ux * d, dance.z + dance.uz * d, '#ffd27a', 2.4, 0.1);
      if (dance.beam >= dance.bd) { dance.beam = -1; if (patches[dance.patch]) patches[dance.patch].known = true; }
    }
    nectar = Math.round(nectar * 100) / 100;

    // ---- what comes for the hive ----
    if (phase === 'defend') {
      if ((nextPrize -= dt) <= 0) { spawn('prize', randA(0.85)); nextPrize = 10 + Math.random() * 5; }
      if ((nextBee -= dt) <= 0) {
        // the hive sends out a new bee now and then, up to the colony's size
        nextBee = 3;
        if (swarm.length < base) setSwarm(swarm.length + 1);
      }
      if ((nextCloud -= dt) <= 0) {
        // somewhere along the half circle, but never on top of the swarm: it takes away ground, it doesn't ambush
        let a = 0, best = -1;
        for (let k = 0; k < 12; k++) {
          const tryA = (Math.random() * 2 - 1) * SWEEP * 0.85, gap = Math.abs(tryA - P.ta);
          if (gap > best) { best = gap; a = tryA; }
          if (gap > 0.75) break;
        }
        spray(Math.sin(a) * 22, -Math.cos(a) * 22, Math.sin(a) * (ARC + 0.2), -Math.cos(a) * (ARC + 0.2), 9);
        nextCloud = 999; // one spray an afternoon
        toast('Spray coming. Your bees won\'t fly through it, but anything that does slows down and gets weaker', true);
      }
    }

    aimDir(ux, uz);
    // ---- stings: a volley at a time, each one a drop of venom, when there's something to sting ----
    // Venom comes back once the swarm has stopped stinging for a moment. Run it
    // dry and it stops until a good part has come back, so it pauses rather than stutters
    if (fighting) {
      const cap = venomCap();
      volleyT -= dt;
      venomIdle += dt;
      if (venomIdle > 0.5) venom = Math.min(cap, venom + cap * venomFill * dt);
      if (dry && venom >= cap * 0.4) dry = false;
      if (volleyT <= 0 && !dry) {
        // whatever's nearest the line it's aimed along, inside the cone and in reach
        const tgt = aimTarget(), best = tgt ? Math.hypot(tgt.x - P.x, tgt.z - P.z) : 0;
        if (tgt) {
          volleyT = fireEvery;
          venomIdle = 0;
          venom = Math.max(0, venom - 1);
          if (venom <= 0) { dry = true; found('venom'); }
          const n = swarm.length + 1;
          const shotsN = Math.min(n, 24);
          const each = (dmg * n) / shotsN;
          for (let i = 0; i < shotsN && shots.length < MAX_SHOT; i++) {
            const from = i === 0 ? P : swarm[Math.floor(Math.random() * swarm.length)];
            const lead = best / 24;
            let sx = tgt.x + tgt.hx * tgt.v * lead - from.x, sz = tgt.z + tgt.hz * tgt.v * lead - from.z;
            const d = Math.hypot(sx, sz) || 1, sp = (Math.random() - 0.5) * 0.06;
            sx /= d; sz /= d;
            shots.push({ x: from.x, z: from.z, vx: (sx - sz * sp) * 24, vz: (sz + sx * sp) * 24, dmg: each, life: 0 });
          }
        }
      }
    }

    // ---- bee sight, in a fight ----
    if (phase !== 'defend') { focusT = 0; mark = null; }
    else if (sighted()) {
      if (focusT > 0) focusT = Math.max(0, focusT - dt); else sharpEye = Math.min(1, sharpEye + dt / FOCUS.every);
      if (!focusT) mark = null;
      // nobody picked by hand: whoever the swarm's pointing at, or else the toughest in sight
      else if (!mark?.alive || !picked) { picked = false; mark = aimTarget() ?? enemies.filter((e) => e.alive && e.kind !== 'prize' && inView(e)).sort((a, b) => b.hp - a.hp)[0] ?? null; }
    }
    // ---- defences ----
    // heat ballers: they pick the toughest one near, smother it and shake till it cooks
    const cook = (tw: Tower, s: { x: number; z: number }, range: number, dt: number) => {
      if (phase !== 'defend') { tw.ball = undefined; tw.look = 1.5; return; }
      const b = tw.ball;
      const near = (x: Enemy, r: number) => x.alive && !x.balled && x.kind !== 'prize' && Math.hypot(x.x - s.x, x.z - s.z) < r;
      if (!b) {
        if ((tw.look = (tw.look ?? 1.5) - dt) > 0) return;
        // the thickest of them, or whoever's been picked out
        const could = enemies.filter((x) => near(x, range) && !x.held);
        const with_ = (e: Enemy) => could.reduce((n, x) => n + (Math.hypot(x.x - e.x, x.z - e.z) < BALL_R ? x.hpMax : 0), 0);
        const e = mark && near(mark, range * FOCUS.reach) ? mark : could.map((x) => ({ x, n: with_(x) })).sort((x, y) => y.n - x.n)[0]?.x;
        if (e) tw.ball = { e, t: 0 };
        return;
      }
      const at = b.e;
      b.t += dt;
      if (b.t < 0.35) { if (!at.alive) { tw.ball = undefined; tw.look = 0.5; } return; }
      const k = Math.min(1, (b.t - 0.35) / BALL_COOK), i = towers.indexOf(tw);
      const inIt = enemies.filter((x) => x.alive && !x.balled && x.kind !== 'prize' && Math.hypot(x.x - at.x, x.z - at.z) < BALL_R);
      inIt.forEach((x) => { x.held = 0.12; });
      postFx.ball(i, at.x, FLY, at.z, BALL_R * 0.8, k);
      if (Math.floor(b.t * 12) !== Math.floor((b.t - dt) * 12)) burst(at.x, FLY + 0.1, at.z, 2, '#ff8a3a', 1);
      if (k < 1) return;
      postFx.ball(i, 0, 0, 0, 0, -1);
      postFx.thump(at.x, at.z, BALL_R * 1.5);
      burst(at.x, FLY, at.z, 34, '#ff7a2a', 5);
      if (!o.reduceMotion) shake = Math.max(shake, 0.2 + 0.03 * Math.min(8, inIt.length));
      inIt.forEach((x) => { if (x.kind === 'giant') { x.hp -= x.hpMax * BALL_GIANT; x.hit = 0.2; if (x.hp <= 0) kill(x, tw); } else kill(x, tw); });
      tw.ball = undefined; tw.look = BALL_EVERY;
    };
    // a queen's own swarm: out to the thickest of them, sting whatever's there, then home for a breather
    const sortie = (tw: Tower, s: { x: number; z: number }, sharp: number, dt: number) => {
      const q = (tw.out ??= { x: s.x, z: s.z, t: -1, hit: 0 });
      if (phase !== 'defend') { q.x += (s.x - q.x) * Math.min(1, dt * 3); q.z += (s.z - q.z) * Math.min(1, dt * 3); q.t = -1; return; }
      const could = q.t >= 0 ? enemies.filter((x) => x.alive && !x.balled && x.kind !== 'prize' && Math.hypot(x.x - s.x, x.z - s.z) < SORTIE.far) : [];
      const e = mark && could.includes(mark) ? mark : could.sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
      if (q.t < 0 || e) q.t += dt;
      if (q.t > SORTIE.out) q.t = -SORTIE.home;
      const gx = (e?.x ?? s.x) - q.x, gz = (e?.z ?? s.z) - q.z, d = Math.hypot(gx, gz), go = Math.min(d, SORTIE.v * dt);
      if (d > 0.01) { q.x += (gx / d) * go; q.z += (gz / d) * go; }
      if (!e || d > SORTIE.r || (q.hit -= dt) > 0) return;
      q.hit = 0.5;
      burst(q.x, FLY, q.z, 5, '#ffd27a', 2);
      for (const x of could) if (x.alive && Math.hypot(x.x - q.x, x.z - q.z) < SORTIE.r) { x.hp -= SORTIE.dmg * sharp * (x === mark ? FOCUS.hit : 1); x.hit = 0.1; if (x.hp <= 0) kill(x, tw); }
    };
    // foragers: a line of them, out to the patch and back
    const commute = (tw: Tower, s: { x: number; z: number }, pt: Patch, gi: number, t: number) => {
      const far = Math.hypot(pt.x - s.x, pt.z - s.z) || 1, lap = 2 * far / 5.5 + 2;
      for (let i = 0; i < 8 && gi < MAX_SWARM + MAX_GUARDS; i++, gi++) {
        const w = t / lap + i / 8, u = (w - Math.floor(w)) * lap, f = pt.at[(i * 5 + Math.floor(w) * 3) % pt.at.length], go = far / 5.5;
        const at = u < go ? u / go : u < go + 2 ? 1 : 1 - (u - go - 2) / go, back = u > go + 2, side = Math.sin(at * Math.PI) * (i % 2 ? 0.7 : -0.7);
        const x = s.x + (f.x - s.x) * at + side, z = s.z + (f.z - s.z) * at, y = 0.35 + (f.hy - 0.3) * at + Math.sin(at * Math.PI) * 0.9;
        putInsect(swarmMesh, gi, x, y, z, 0.45, at === 1 ? i * 2.4 : yawOf((f.x - s.x) * (back ? -1 : 1), (f.z - s.z) * (back ? -1 : 1)), 0, at === 1 ? -0.7 : Math.sin(t * 50 + i));
      }
      return gi;
    };
    let gi = swarm.length; // guard bees are drawn after the swarm
    for (const tw of towers) {
      const s = SLOTS[tw.slot];
      if (tw.broke) continue;
      if (tw.kind === 'guard') {
        const range = tw.form ? FORMS[tw.form].reach : reachOfPost(tw.lvl), sharp = has('guards') ? 1.25 : 1;
        if (tw.form === 'heat') cook(tw, s, range, dt);
        if (tw.form === 'queen') sortie(tw, s, sharp, dt);
        tw.cd -= dt;
        if (phase === 'defend' && tw.cd <= 0) {
          let tgt: Enemy | null = mark && Math.hypot(mark.x - s.x, mark.z - s.z) < range * FOCUS.reach ? mark : null, bd = range;
          const all = !!tgt;
          if (!tgt) for (const e of enemies) { if (!e.alive || e.balled) continue; const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; tgt = e; } }
          if (tgt) {
            tw.cd = 0.7 / (1 + 0.35 * (tw.lvl - 1)) / (tw.form === 'forage' ? 1 + Math.min(1, (tw.load ?? 0) / FED) : 1);
            tw.dart = { x: tgt.x, z: tgt.z, t: 0 };
            const n = 1 + tw.lvl;
            for (let i = 0; i < n && shots.length < MAX_SHOT; i++) {
              // at where it'll be by the time they get there, not where it is
              const lead = Math.hypot(tgt.x - s.x, tgt.z - s.z) / 24;
              const sx = tgt.x + (tgt.vx ?? 0) * lead - s.x, sz = tgt.z + (tgt.vz ?? 0) * lead - s.z, d = Math.hypot(sx, sz) || 1, sp = (Math.random() - 0.5) * 0.1;
              shots.push({ x: s.x, z: s.z, vx: (sx / d - (sz / d) * sp) * 24, vz: (sz / d + (sx / d) * sp) * 24, dmg: STING[tw.lvl - 1] * sharp * (all ? FOCUS.hit : 1) * (tw.form === 'heat' ? 0.5 : 1), life: 0, by: tw });
            }
          }
        }
        // the guards, circling their post
        const n = phase === 'over' ? 0 : tw.form === 'queen' ? 14 : tw.form === 'heat' ? 9 : 2 + tw.lvl * 2; // gone with the rest
        const out = tw.form === 'forage' && phase === 'forage' ? patches[tw.on ?? -1] : null;
        if (out) gi = commute(tw, s, out, gi, t);
        const b = tw.ball, near = b ? Math.min(1, b.t / 0.35) : 0;
        // each volley they fly out at whoever it's for, and the skep gives a kick. Looks only
        const dart = tw.dart;
        if (dart && (dart.t += dt) > 0.45) tw.dart = undefined;
        const go = dart && tw.dart && !b && !o.reduceMotion ? Math.sin((dart.t / 0.45) * Math.PI) : 0;
        const dx = dart ? dart.x - s.x : 0, dz = dart ? dart.z - s.z : 0, dd = Math.hypot(dx, dz) || 1, reach = Math.min(dd * 0.7, 2.6) * go;
        tw.obj.scale.set(1 + go * 0.08, 1 - go * 0.1, 1 + go * 0.08);
        for (let i = 0; i < n && gi < MAX_SWARM + MAX_GUARDS; i++, gi++) {
          const a = t * 1.6 + (i / n) * Math.PI * 2 + tw.slot;
          // off to sit on somebody, packed in tight
          if (tw.form === 'queen' && tw.out && i > 2) { // her swarm, wherever it's got to
            const q = tw.out, far = Math.min(1, Math.hypot(q.x - s.x, q.z - s.z)), aa = a * (1 + far) + i * 1.3, rr = 0.9 - 0.25 * far * Math.sin(i * 3.1 + t * 4);
            putInsect(swarmMesh, gi, q.x + Math.cos(aa) * rr, FLY + 0.2 + Math.sin(t * 5 + i * 2) * 0.16, q.z + Math.sin(aa) * rr, 0.5, yawOf(-Math.sin(aa), Math.cos(aa)), 0.3, Math.sin(t * 50 + i));
            continue;
          }
          if (go) { // spread out a bit, so they're a handful of bees and not one
            const far = reach * (0.7 + 0.3 * Math.sin(i * 2.4)), r = 0.9 - go * 0.5;
            putInsect(swarmMesh, gi, s.x + (dx / dd) * far + Math.cos(a) * r, FLY + 0.2 + Math.sin(t * 3 + i) * 0.08, s.z + (dz / dd) * far + Math.sin(a) * r, 0.5, yawOf(dx, dz), 0, Math.sin(t * 50 + i));
            continue;
          }
          const r = 0.9 - near * 0.62, up = near * Math.sin(i * 2.4) * 0.28;
          putInsect(swarmMesh, gi, (b ? s.x + (b.e.x - s.x) * near : s.x) + Math.cos(a) * r, FLY + 0.2 * (1 - near) + up + Math.sin(t * 3 + i) * 0.08, (b ? s.z + (b.e.z - s.z) * near : s.z) + Math.sin(a) * r, 0.45, yawOf(-Math.sin(a), Math.cos(a)), 0.3, Math.sin(t * 50 + i));
        }
      } else if (tw.kind === 'trap' && tw.fill) {
        tw.fill.scale.y = Math.max(0.02, (tw.caught / trapCap(tw)) * 0.8);
        tw.fill.position.y = 0.06 + tw.fill.scale.y / 2;
      }
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.life += dt;
      let gone = s.life > 2;
      if (!gone) {
        for (const e of enemies) {
          if (!e.alive || e.balled) continue;
          const dx = s.x - e.x, dz = s.z - e.z;
          if (dx * dx + dz * dz < e.r * e.r * 1.4) {
            e.hp -= s.dmg * (s.by ? SHRUG[e.kind] ?? 1 : 1);
            e.hit = 0.08;
            if (e.hp <= 0) kill(e, s.by);
            else if (Math.random() < 0.25) burst(s.x, FLY, s.z, 2, '#ffd27a', 1.5);
            gone = true;
            break;
          }
        }
      }
      if (gone) shots.splice(i, 1);
    }

    // ---- the heat ball landing ----
    // The count here decides. The chord can only move it by `SLACK` either way, so they drop with
    // it: a sound's clock can stop, and they'd stand there for good and the day would never end
    if (balling && phase !== 'defend') { balling = false; for (const e of enemies) e.balled = false; }
    else if (balling && dt > 0) {
      landT -= dtRaw;
      const chord = song.toLand();
      if (landT <= (chord === null ? 0 : chord <= 0 ? SLACK : -SLACK)) heatLands();
    }
    // ---- hornets: for the hive in the afternoon, for the swarm in the morning ----
    const slower = phase === 'defend' && focusT > 0 ? dt * FOCUS.slow : dt, frame = dt;
    for (const e of enemies) {
      if (!e.alive || e.balled) continue;
      const dt = slower; // to a bee, we're all in slow motion
      const ox = e.x, oz = e.z;
      e.t += dt;
      e.hit = Math.max(0, e.hit - dt);
      if (e.sick) e.sick = Math.max(0, e.sick - dt);
      // in the afternoon they go for the hive, but an Asian hornet that comes
      // close to the swarm goes for the bees instead: that's how they hunt
      const hunt = phase === 'defend' && (e.kind === 'hornet' || e.kind === 'scout') && (e.x - P.x) ** 2 + (e.z - P.z) ** 2 < 9;
      const off = phase === 'over'; // they've got what they came for
      let gx = off ? e.x * 9 : phase === 'defend' && !hunt ? 0 : P.x, gz = off ? e.z * 9 - 30 : phase === 'defend' && !hunt ? 0 : P.z, pace = off ? 1.6 : 1;
      // the big ones go for the guard posts first, and stop at one till it's down
      const prey = !hunt && !off ? preyOf(e) : null;
      let biting = false;
      if (prey) {
        gx = SLOTS[prey.slot].x; gz = SLOTS[prey.slot].z;
        biting = Math.hypot(e.x - gx, e.z - gz) < 0.75 + e.r * 0.5;
      }
      // a patch's guards go round it, and only come for the swarm once it's close
      const gp = e.guard !== undefined && phase === 'forage' ? patches[e.guard] : null;
      if (gp && (P.x - gp.x) ** 2 + (P.z - gp.z) ** 2 > (gp.r + 5) ** 2) {
        const a = (e.ga ?? 0) + e.t * 0.6, rr = gp.r + 1.3;
        gx = gp.x + Math.cos(a) * rr; gz = gp.z + Math.sin(a) * rr; pace = 0.5;
      }
      const d = Math.hypot(e.x - gx, e.z - gz) || 1;
      let ix = (gx - e.x) / d, iz = (gz - e.z) / d;
      // stuck in propolis?
      let slowBy = 1, bog: Tower | undefined;
      for (const tw of towers) {
        if (tw.kind !== 'patch') continue;
        const r = patchR(tw.lvl), s = SLOTS[tw.slot];
        if ((e.x - s.x) ** 2 + (e.z - s.z) ** 2 < r * r) {
          slowBy = Math.min(slowBy, e.kind === 'giant' ? 0.6 : 0.3);
          if (tw.lvl > 2 && (e.kind === 'wasp' || e.kind === 'scout')) { e.hp -= e.hpMax * 0.35 * dt; bog = tw; }
        }
      }
      if (e.held && e.held > 0) { e.held -= dt; slowBy = Math.min(slowBy, e.kind === 'giant' ? 0.5 : 0.04); }
      if (e.hp <= 0 && fighting) { kill(e, bog); continue; } // the bog got it
      // spray gets them too: they slow down in it, and it wears them down while they're in it
      let sprayed = false;
      for (const c of clouds) {
        if (c.fade > 0.5 && (e.x - c.x) ** 2 + (e.z - c.z) ** 2 < c.r * c.r) { sprayed = true; slowBy = Math.min(slowBy, e.kind === 'giant' ? 0.8 : 0.5); break; }
      }
      if (off && Math.hypot(e.x, e.z) > 40) { e.alive = false; continue; }
      if (biting) gnaw(prey!, BITE[e.kind] * dt * Math.max(0.3, slowBy));
      if (e.kind === 'giant' && phase === 'defend' && Math.random() < dt * 0.6) makeEnemy('hornet', e.x, e.z);
      if (biting) { ix *= 0.01; iz *= 0.01; } // it's got its jaws in
      else if (e.kind === 'giant' && !off && !prey) {
        // it comes most of the way, then holds off, sending hornets in and lunging now and then
        const hold = ARC + 5;
        const want = d > hold + 0.5 ? d - e.v * slowBy * dt : hold - Math.max(0, Math.sin(e.t * 0.5)) ** 8 * 4.5;
        const k = (d + THREE.MathUtils.clamp(want - d, -9 * dt, 9 * dt)) / d; // back from the last post, not there in one go
        e.x *= k; e.z *= k;
      } else {
        const tx = -iz, tz = ix; // across
        const w = e.weave * Math.cos(e.t * 2.2) * 1.6;
        const v = e.v * slowBy * pace;
        e.x += (ix * v + tx * w) * dt;
        e.z += (iz * v + tz * w) * dt;
        ix = ix * v + tx * w; iz = iz * v + tz * w;
      }
      if (frame > 0) { e.vx = (e.x - ox) / frame; e.vz = (e.z - oz) / frame; }
      const hl = Math.hypot(ix, iz) || 1;
      e.hx += (ix / hl - e.hx) * Math.min(1, dt * 6);
      e.hz += (iz / hl - e.hz) * Math.min(1, dt * 6);
      if (!fighting) continue;
      if (sprayed) {
        e.hp -= SPRAY_DMG * dt;
        e.sick = 0.25;
        if (e.hp <= 0) { kill(e); continue; }
      }
      // traps
      if (e.kind !== 'giant') {
        const tr = towers.find((tw) => tw.kind === 'trap' && tw.caught < trapCap(tw) && (e.x - SLOTS[tw.slot].x) ** 2 + (e.z - SLOTS[tw.slot].z) ** 2 < 0.9 * 0.9);
        if (tr) { tr.caught++; kill(e, tr); continue; }
      }
      if (phase === 'defend' && Math.hypot(e.x, e.z) < 0.9 + e.r * 0.5) { hitHive(e); continue; }
      const rr = e.r + 0.3;
      if ((e.x - P.x) ** 2 + (e.z - P.z) ** 2 < rr * rr) {
        lose(e.x, e.z);
        e.hp -= 2;
        if (e.kind !== 'giant' && e.kind !== 'prize') { e.alive = false; stopped(); burst(e.x, FLY, e.z, 8, '#f1c040'); }
        else if (e.hp <= 0) kill(e);
      } else {
        for (let i = swarm.length - 1; i >= 0; i--) {
          const b = swarm[i];
          if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 < (e.r + 0.18) ** 2) {
            swarm.splice(i, 1);
            today.lost++;
            remember(b.w, LOST);
            reslot();
            burst(b.x, FLY, b.z, 10, '#e9a21a');
            e.hp -= 2;
            if (e.hp <= 0) { kill(e); break; }
          }
        }
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (!enemies[i].alive) { dropSprites(enemies[i]); enemies.splice(i, 1); }

    // ---- honey: flies home to the hive ----
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const dist = Math.hypot(d.x, d.z) || 1;
      const pull = dist > 12 ? 30 : 14;
      d.vx += (-d.x / dist) * pull * dt;
      d.vz += (-d.z / dist) * pull * dt;
      d.vx *= 1 - dt * 1.2;
      d.vz *= 1 - dt * 1.2;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.y = FLY + 0.3 + Math.min(1, dist / 6) * 0.4;
      d.spin += dt * 4;
      if (dist < 0.7) {
        if (phase !== 'menu') { honey += Math.floor(lootOf(today.loot + 1)) - Math.floor(lootOf(today.loot)); today.loot++; heat = Math.min(1, heat + 0.035 * (1 + save.up.heat * 0.2)); }
        burst(d.x, 1, d.z, 4, '#f0a92a', 1.2);
        drops.splice(i, 1);
      }
    }

    // ---- spray: drifts in and sits; a bee lost every so often while the swarm's in it ----
    for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i];
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
      if (d > 0.1) { c.x += (dx / d) * Math.min(d, 2.4 * dt); c.z += (dz / d) * Math.min(d, 2.4 * dt); }
      else if ((c.hold -= dt) <= 0) c.fade -= dt * 0.5;
      if (c.fade < 1) c.fade -= dt * 0.5;
      c.sprites.forEach((s) => {
        const u = s.userData.o;
        s.position.set(c.x + u.x + Math.sin(t * 0.7 + u.p) * 0.2, FLY + u.y, c.z + u.z);
        s.scale.setScalar(u.s * (1 + Math.sin(t + u.p) * 0.05));
        s.material.opacity = 0.5 * Math.max(0, c.fade);
      });
      const inIt = fighting && !c.wall && c.fade > 0.5 && (P.x - c.x) ** 2 + (P.z - c.z) ** 2 < c.r * c.r;
      if (inIt) {
        c.tick -= dt;
        if (c.tick <= 0) { c.tick = 0.7; P.inv = 0; lose(P.x, P.z); }
        if (!c.warned) {
          c.warned = true;
          toast(`In the spray. Fly out of it${heatOn() && heat >= 1 ? `, or ${coarse ? 'the heat ball' : 'Space'} burns it off` : ''}`, true);
        }
      } else c.tick = 0.9; // a moment's grace on the way in, to get out again
      // the ground marker turns slowly, and pulses while the spray's on its way or the swarm's in it
      const on = Math.max(0, Math.min(1, c.fade * 1.5 - 0.3));
      const pulse = d > 0.1 || inIt ? 0.5 + Math.sin(t * (inIt ? 14 : 6)) * 0.5 : 0.6;
      (c.mark.material as THREE.MeshBasicMaterial).opacity = (0.55 + pulse * 0.4) * on;
      c.mark.rotation.y = t * 0.25;
      if (c.fade <= 0) { clearCloud(c); clouds.splice(i, 1); }
    }

    // ---- the heat ball ----
    const hm = heatMesh.material as THREE.MeshBasicMaterial;
    if (heatT >= 0) {
      heatT += dtRaw;
      const k = heatT / 1.0;
      heatMesh.position.set(P.x, FLY, P.z);
      heatMesh.scale.setScalar(0.5 + k * 13);
      hm.opacity = Math.max(0, 1 - k) * 0.85;
      for (const b of swarm) { b.x += (P.x - b.x) * 0.2 * (1 - k); b.z += (P.z - b.z) * 0.2 * (1 - k); }
      if (k >= 1) heatT = -1;
    } else hm.opacity = 0;
    if (balling) for (const b of swarm) { b.x += (P.x - b.x) * 0.2; b.z += (P.z - b.z) * 0.2; } // packed tight, shivering

    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life > s.max) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy -= 4 * dt * (s.g ?? 1);
    }

    // ---------- draw ----------
    if (phase !== 'forage') seeing = false;
    sight.tick(seeing || focusT > 0, o.reduceMotion, patches, t, dtRaw, phase === 'defend' ? enemies.filter((e) => e.alive && e.kind !== 'prize').map((e) => ({ x: e.x, z: e.z, r: e.r, pick: e === mark })) : undefined);
    postFx.update(dt);
    const homeNow = phase === 'build' || phase === 'night';
    // on the wing they're a loose cloud, not a rank. Only how they're drawn
    const loose = homeNow || o.reduceMotion ? 0 : phase === 'defend' ? 0.4 : 1; // in a fight they mostly hold their places, so they're where you're aiming from
    // of an evening they're off duty, and wander. Round the hive they keep close, so you can see what you're aiming with
    if (phase === 'defend') { cloudVX += ((P.x - cloudX) / Math.max(dt, 1e-3) - cloudVX) * Math.min(1, dt * 12); cloudVZ += ((P.z - cloudZ) / Math.max(dt, 1e-3) - cloudVZ) * Math.min(1, dt * 12); } else { cloudVX = P.vx; cloudVZ = P.vz; }
    cloudX = P.x; cloudZ = P.z;
    const pack = { x: P.x, y: FLY + 0.05, z: P.z, vx: cloudVX, vz: cloudVZ, a: P.a, count: swarm.length, loose: phase === 'evening' ? 1.5 : phase === 'defend' ? 0.7 : 1 };
    if (loose && dt > 0) flock.apart(swarm.length, (i) => (strewn[i] ?? 0) > 0.3);
    const laden = phase === 'forage' || phase === 'home';
    swarm.forEach((b, i) => {
      if (!laden) loads.empty(b.w, dt, o.reduceMotion);
      const heavy = loads.heavy(b.w); // she hangs lower, tail down
      const seated = settle.on || settle.homing, on = !b.landed && !b.f && !seated ? loose : 0, was = strewn[i] ?? 0;
      // taking off, she's flying from the first beat, from right where she was. Then she eases back to her place, if she has one to hold
      const k = (strewn[i] = on && was <= 0 && flock.wings[i] ? 1 : was + THREE.MathUtils.clamp(on - was, -3.2 * dtRaw, 2.5 * dtRaw));
      const w = k <= 0 ? flock.from(i, b.x, b.y, b.z, -b.yaw) : flock.fly(i, pack, dt);
      if ((!b.landed || (k > 0 && !seated && phase !== 'over')) && !homeNow && !settle.homing) { // down on the flower only once she's flown all the way to it
        // the first morning, out of the door one after another
        const go = firstFlight.out(i, swarm.length), arc = Math.sin(go * Math.PI), ease = k * k * (3 - 2 * k);
        // in a fight they face out, but on the way round the hive they face the way they're going
        const face = phase === 'defend' ? Math.max(ease, THREE.MathUtils.smoothstep(Math.hypot(cloudVX, cloudVZ), 0.8, 2.6)) : ease;
        // coming in to a flower she sits back on the air and hovers, legs down
        // and never quite still: a hum of small loops, and only a tremble once she's going in to a flower or holding her place in a fight
        const hm = o.reduceMotion ? null : hum(i, t, Math.min(1, w.s / 7)), hk = hm ? go * (phase === 'defend' ? 0.4 : b.f ? 0.25 : 1) : 0;
        const near = b.f ? THREE.MathUtils.clamp(1 - Math.hypot(b.f.x - b.x, b.f.z - b.z) / 0.8, 0, 1) : 0, off = Math.atan2(Math.sin(-w.h - b.yaw), Math.cos(-w.h - b.yaw));
        putInsect(swarmMesh, i, THREE.MathUtils.lerp(Math.sin(i * 2.4) * 0.12, THREE.MathUtils.lerp(b.x, w.x, ease), go) - arc * (0.25 + 0.25 * Math.sin(i * 1.9)) + (hm ? hm.x * hk : 0), THREE.MathUtils.lerp(0.3, THREE.MathUtils.lerp(b.y, w.y, ease), go) - heavy * 0.09 + arc * 0.25 + (hm ? hm.y * hk : 0), THREE.MathUtils.lerp(-0.6, THREE.MathUtils.lerp(b.z, w.z, ease), go) + (hm ? hm.z * hk : 0), BEE, b.yaw + off * face + (hm ? hm.nose * hk : 0), w.bank * face + (hm ? hm.roll * hk : 0), Math.sin(t * 50 + b.ph), THREE.MathUtils.lerp(near * 0.5, w.pitch, ease) + heavy * 0.2);
      } else if (settle.homing) {
        const w = settle.walk(i);
        putInsect(swarmMesh, i, b.x, b.y, b.z, w.gone ? 0.0001 : BEE * 0.8, b.yaw, Math.sin(t * 24 + b.ph) * 0.05 * (w.w > 0 && w.w < 1 ? 1 : 0), w.land < 1 ? Math.sin(t * 50 + b.ph) : -1.2, 0, w.land < 1 ? 0 : 1.12);
      } else if (b.landed && settle.on) {
        const s = settle.pose(seatNo(i), t);
        putInsect(swarmMesh, i, b.x, b.y + s.lift, b.z, BEE * 0.72, b.yaw, s.bank, s.flap, s.pitch, 1.12);
      } else if (b.landed) {
        // head down in the flower, wings still but for the odd flick
        putInsect(swarmMesh, i, b.x, b.y, b.z, phase === 'over' ? HUNG : BEE, b.yaw, Math.sin(t * 2 + b.ph) * 0.08, -0.75 + Math.max(0, Math.sin(t * 3 + b.ph * 5) - 0.85) * 4, -0.35);
      } else if (b.f) {
        putInsect(swarmMesh, i, b.x, b.y, b.z, BEE, b.yaw, 0, Math.sin(t * 50 + b.ph));
      } else if (homeNow) {
        // fanning: tail up, wings going hard
        const fan = i < 12 && Math.hypot(b.x, b.z) < 1.1 && b.y < 0.2;
        putInsect(swarmMesh, i, b.x, b.y, b.z, BEE, b.yaw, 0, fan ? Math.sin(t * 70 + b.ph) : -0.7 + Math.sin(t * 4 + b.ph) * 0.1, fan ? -0.2 : 0);
      }
      loads.dress(i, m4, b.w, swarmMesh.ab);
    });
    if (dancer) {
      // on the grass, buzzing its wings and shaking its body through the waggle run
      const k = Math.min(1, dance.t / 0.45);
      putInsect(swarmMesh, gi++, dancer.x, her.y + (0.13 - her.y) * k, dancer.z, 0.55, yawOf(dancer.hx, dancer.hz), dancer.run ? dancer.lat * 5 : 0, dancer.run ? Math.sin(t * 90) * 0.5 + 0.5 : -0.6 + Math.sin(t * 30) * 0.2);
    }
    else if (her.on > 0.05 && phase === 'forage') {
      // shaking herself in bursts, the way she will on the grass
      const wag = o.reduceMotion ? 0 : Math.max(0, Math.sin(t * 2.6 + 1)) * Math.sin(t * 42);
      putInsect(swarmMesh, gi++, her.x, her.y, her.z, 0.57 * Math.min(1, her.on * 1.3), P.a + wag * 0.45, wag * 0.3, Math.sin(t * 50), 0);
    }
    // the last foragers, on their way in
    if (eve.on && phase === 'evening' && !o.reduceMotion) for (let i = 0; i < eve.LATE && gi < MAX_SWARM + MAX_GUARDS; i++) {
      const b = eve.late(i);
      if (b && Math.hypot(b.x - camera.position.x, b.z - camera.position.z) > (settle.k > 0.5 ? 6 : 3)) putInsect(swarmMesh, gi++, b.x, b.y, b.z, BEE, yawOf(b.dx, b.dz), 0, Math.sin(t * 50 + i));
    }
    if (arrival.on) gi = 0; // no bees out there till you've been given some
    swarmMesh.ab.count = swarmMesh.front.count = swarmMesh.fur!.count = gi;
    swarmMesh.wings.count = gi * 2;
    for (let i = swarm.length; i < gi; i++) loads.dress(i, m4, null, swarmMesh.ab);
    loads.done(gi);
    swarmMesh.ab.instanceColor!.needsUpdate = true;
    // each kind in its own model: wasps, European hornets, and the Asian hornet for the rest
    const used = new Map(foeSets.map((m) => [m, 0]));
    enemies.forEach((e) => {
      const y = FLY + Math.sin(e.t * 4) * 0.08 + (e.kind === 'giant' ? 0.9 : e.kind === 'prize' ? 0.2 : 0);
      const set = e.kind === 'wasp' || (e.kind === 'prize' && !hornetsOut()) ? waspMesh : e.kind === 'euro' ? euroMesh : enemyMesh;
      const i = used.get(set)!;
      used.set(set, i + 1);
      // nose down, swooping in: from above that shows the striped back as well as the face. Wasps' wings beat faster
      // far off they'd be a few pixels against the hedge, so they're drawn bigger out there and true size by the time they're close
      const far = THREE.MathUtils.clamp(camera.position.distanceTo(v3.set(e.x, y, e.z)) / 16, 1, 2.2);
      // and the first few days' wasps are drawn bigger all the way in, while you're learning what they look like
      const early = e.kind === 'wasp' && phase === 'defend' ? 1 + Math.max(0, 4 - dd()) / 6 : 1;
      const tall = phase === 'defend' && camera.aspect < 0.8 ? 1.35 : 1; // a phone's view takes in more, so everything on it is smaller
      putInsect(set, i, e.x, y, e.z, e.scale * 1.35 * far * early * tall, yawOf(e.hx, e.hz), Math.sin(e.t * 5) * 0.12, Math.sin(t * (set === waspMesh ? 60 : 46) + e.t * 3), -0.22);
      col.set(e.kind === 'scout' ? '#ffd890' : '#ffffff');
      if (e.kind === 'prize') col.setScalar(1.5);
      if (e.sick) col.multiply(SICK); // sprayed: a sickly green, the spray's own colour
      if (e.hit > 0) col.setScalar(2.2);
      set.ab.setColorAt(i, col);
      if (e.tag) {
        // grows with distance, so it reads the same far off as close up
        const k = THREE.MathUtils.clamp(camera.position.distanceTo(v3.set(e.x, y, e.z)) / 11, 1, 1.8);
        e.tag.position.set(e.x, y + 0.75 + 0.3 * k, e.z);
        e.tag.scale.set(2.2 * k, 0.55 * k, 1);
      }
      if (e.glow) {
        e.glow.position.set(e.x, y, e.z);
        e.glow.material.opacity = 0.4 + Math.sin(t * 5) * 0.12;
      }
    });
    for (const [set, n] of used) {
      set.ab.count = set.front.count = n;
      if (set.eyes) set.eyes.count = n;
      set.wings.count = n * 2;
      if (set.ab.instanceColor) set.ab.instanceColor.needsUpdate = true;
    }
    for (const set of [swarmMesh, ...foeSets]) {
      set.ab.instanceMatrix.needsUpdate = true;
      set.front.instanceMatrix.needsUpdate = true;
      set.wings.instanceMatrix.needsUpdate = true;
      if (set.eyes) set.eyes.instanceMatrix.needsUpdate = true;
      if (set.fur) set.fur.instanceMatrix.needsUpdate = true;
    }
    shots.forEach((s, i) => {
      q.setFromAxisAngle(UP, yawOf(s.vx, s.vz));
      m4.compose(v3.set(s.x, FLY, s.z), q, s3.setScalar(s.by ? 1.6 : 1)); // a post's are bigger, so you can tell them from the swarm's
      shotMesh.setMatrixAt(i, m4);
    });
    shotMesh.count = shots.length;
    shotMesh.instanceMatrix.needsUpdate = true;
    drops.forEach((d, i) => {
      e3.set(0.2, d.spin, 0, 'XYZ');
      q.setFromEuler(e3);
      m4.compose(v3.set(d.x, d.y, d.z), q, s3.setScalar(1));
      dropMesh.setMatrixAt(i, m4);
    });
    dropMesh.count = drops.length;
    dropMesh.instanceMatrix.needsUpdate = true;
    sparks.forEach((s, i) => {
      sparkPos.set([s.x, s.y, s.z], i * 3);
      const k = 1 - s.life / s.max;
      sparkCol.set([s.col.r * k * 2, s.col.g * k * 2, s.col.b * k * 2], i * 3);
    });
    sparkGeo.setDrawRange(0, sparks.length);

    // the meadow's life: pollen over the patches, dust in the sun, butterflies, the swarm's shadow
    const morningish = phase === 'forage' || phase === 'home' ? 1 : phase === 'menu' ? 0.4 : 0.15;
    patches.forEach((pt, p) => {
      const glow = (pt.known ? 1 : 0.22) * (pt.n / pt.max) * morningish;
      for (let i = 0; i < MOTES; i++) {
        const m = moteSeed[p * MOTES + i], f = (t * 0.22 + m.ph) % 1, j = (p * MOTES + i) * 3;
        motePos[j] = pt.x + Math.cos(m.a + f * 2) * m.d * pt.r * 0.8;
        motePos[j + 1] = 0.7 + f * 3.2;
        motePos[j + 2] = pt.z + Math.sin(m.a + f * 2) * m.d * pt.r * 0.8;
        const b = glow * Math.sin(f * Math.PI) * 1.6;
        col.set(SPECIES[pt.sp].mote);
        moteCol[j] = col.r * b; moteCol[j + 1] = col.g * b; moteCol[j + 2] = col.b * b;
      }
    });
    moteGeo.setDrawRange(0, patches.length * MOTES);
    moteGeo.attributes.position.needsUpdate = true;
    moteGeo.attributes.color.needsUpdate = true;
    const fx = camOff.x, fz = camOff.z - ARC;
    airSeed.forEach((a, i) => {
      // they drift with the breeze, and wrap round the view
      const x = a.x + t * 0.25 + Math.sin(t * 0.3 + a.ph) * 0.6, z = a.z + Math.cos(t * 0.23 + a.ph) * 0.6;
      airPos[i * 3] = fx + ((((x - fx) % 36) + 54) % 36) - 18;
      airPos[i * 3 + 1] = a.y + Math.sin(t * 0.5 + a.ph) * 0.25;
      airPos[i * 3 + 2] = fz + ((((z - fz) % 30) + 54) % 30) - 24;
    });
    airGeo.attributes.position.needsUpdate = true;
    airMat.opacity = 0.45 * THREE.MathUtils.clamp(1.15 - todShown, 0, 1);
    cloud.value = THREE.MathUtils.clamp(1.2 - todShown, 0, 1) * cloudNow;
    butterflies.forEach((b, i) => {
      if (Math.abs(b.x - fx) > 20 || b.z - fz > 8 || b.z - fz < -28) { b.x = fx + rand(-14, 14); b.z = fz + rand(-24, -4); }
      const tt = t * 0.5 + b.ph;
      const x = b.x + Math.sin(tt) * 2.2 + Math.sin(tt * 2.3) * 0.6, z = b.z + Math.cos(tt * 0.8) * 2.2;
      const dx = Math.cos(tt) * 2.2 + Math.cos(tt * 2.3) * 1.4, dz = -Math.sin(tt * 0.8) * 1.76;
      b.g.position.set(x, 0.6 + Math.abs(Math.sin(t * 2.2 + i)) * 0.5, z);
      b.g.rotation.y = Math.atan2(dx, dz);
      const flap = 0.15 + (Math.sin(t * 13 + i * 2) * 0.5 + 0.5) * 1.1;
      b.wings[0].rotation.z = flap;
      b.wings[1].rotation.z = -flap;
      b.g.visible = (i < 2 || i === 5) && todShown < 1.1 && !(eve.on && eve.late1 > 0.25); // they're day people
    });
    shadow.position.set(P.x, 0.03, P.z + 0.35);
    shadow.scale.set(2.2 + swarm.length * 0.04 + drinkK, 1.6 + swarm.length * 0.03 + drinkK, 1);
    (shadow.material as THREE.MeshBasicMaterial).opacity = phase === 'over' ? 0 : 0.12 * (1 - Math.max(0, todShown - 1) * 2);
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;
    // the rings glow at midday, and show where something's built the rest of the time
    rings.forEach((r, i) => {
      const built = towers.some((tw) => tw.slot === i);
      const on = i === radialSlot;
      const pulse = o.reduceMotion ? 0.7 : 0.55 + Math.sin(t * 4 + i) * 0.25;
      (r.material as THREE.MeshBasicMaterial).opacity = !ringOpen(i) ? 0 : phase === 'build' ? (on ? 1 : built && !towers.some((tw) => tw.slot === i && tw.broke) ? 0.35 : pulse) : 0;
      const empty = phase === 'build' && ringOpen(i) && !built;
      (sockets[i].fill.material as THREE.MeshBasicMaterial).opacity = empty ? (on ? 0.32 : 0.12) : 0;
      (sockets[i].plus.material as THREE.MeshBasicMaterial).opacity = empty && !on ? pulse : 0;
    });
    // at midday, up over the trees, clear of the rings: how many are fed for winter, or how the jars are coming on
    if (phase !== 'night') frost(0);
    { const say = phase === 'build' && !coach && !choosing() && !paused && !elHint.textContent && (!!elPop.hidden || o.root.clientWidth >= 760);
      elJarSay.classList.toggle('is-on', say);
      if (say) {
        const j = jarNowIs(), n = beesNow(), fed = fedOf(j, n), html = `${jarPic(fed < n ? 0 : j.jars ? 1 : j.part / JAR, honeyOf(season.flowers).col)}<span>${outlook(j, n, due ? 0 : nightsTo(day))}</span>`;
        if (elJarSay.innerHTML !== html) elJarSay.innerHTML = html;
        const over = elWho.offsetHeight ? elWho : elTime;
        elJarSay.style.transform = `translate(-50%, ${(over.getBoundingClientRect().bottom - o.root.getBoundingClientRect().top + 8).toFixed(1)}px)`;
      }
    }
    // the reach of what's being looked at
    reach.visible = phase === 'build' && !!reachOf && (!elRadial.hidden || !elPop.hidden);
    if (reach.visible && reachOf) {
      const s = SLOTS[reachOf.slot];
      reach.position.set(s.x, 0, s.z);
      const k = reach.scale.x + (reachOf.r - reach.scale.x) * Math.min(1, dtRaw * 14);
      reach.scale.set(k, 1, k);
    } else reach.scale.set(0.5, 1, 0.5);
    if (!elRadial.hidden) placeRadial();
    if (panMax && phase === 'build' && !elPop.hidden) placePop();
    // an arrow at each edge there's a ring past
    for (const b of elPans) {
      const side = Number(b.dataset.pan);
      b.hidden = !(phase === 'build' && panMax > 0 && !coach && radialSlot < 0 && elPop.hidden && elNudge.hidden && SLOTS.some((s, i) => ringOpen(i) && project(s.x, 0, s.z).x * side > 0.86));
    }

    // the first day's coach, its beam of light, and the dance's trail
    coachTick(dt);
    beaconTick(dtRaw, t);
    track.fade += ((track.on ? 1 : 0) - track.fade) * Math.min(1, dtRaw * (track.on ? 3 : 1.6));
    lane.visible = track.fade > 0.01;
    if (lane.visible) {
      laneMat.uniforms.uT.value = t;
      laneMat.uniforms.uBoost.value = boost;
      laneMat.uniforms.uFade.value = track.fade;
    }
    if (boost > 0.6) boostT += dt;
    boostShown += (boost - boostShown) * Math.min(1, dtRaw * 6);
    if (boost > 0.5 && !boostWas) {
      // onto the trail: a rush of gold, and the swarm picks up
      boostWas = true;
      burst(P.x, FLY, P.z, 24, '#ffe08a', 3.2);
      if (!o.reduceMotion) shake = Math.max(shake, 0.18);
      learn('lane');
    } else if (boost < 0.2) boostWas = false;
    if (boostShown > 0.3 && !o.reduceMotion) {
      // gold left hanging in the air behind every few bees, so the swarm streaks
      for (let k = 0; k < 4; k++) { const b = swarm[Math.floor(Math.random() * swarm.length)]; if (b) trail(b.x, b.z, '#ffd27a', 0.5, b.y); }
      trail(P.x, P.z, '#fff1c4', 0.6, FLY);
    }
    elSpeed.style.opacity = o.reduceMotion ? '0' : (boostShown * 0.9).toFixed(3);
    const fov = baseFov + (o.reduceMotion ? 0 : boostShown * 7);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    // the view: out over the meadow with the swarm in the morning, back at the hive after
    const followMeadow = roam() || phase === 'home';
    const out = !followMeadow ? 0 : phase === 'evening' ? Math.min(1, eve.t / 2) : 1; // of an evening it lets go of the hive slowly
    const ox = P.x * out, oz = (P.z + ARC) * out;
    const kc = 1 - Math.pow(0.02, dtRaw);
    camOff.x += (ox - camOff.x) * kc;
    camOff.z += (oz - camOff.z) * kc;
    shake = Math.max(0, shake - dtRaw);
    const sh = o.reduceMotion ? 0 : shake * shake * 0.5;
    roamK += ((followMeadow ? 1 : 0) - roamK) * (1 - Math.pow(0.08, dtRaw));
    camPull.lerp(phase === 'build' ? buildPull : v0, 1 - Math.pow(0.03, dtRaw));
    camera.position.set(camBase.x + camOff.x + camPull.x + (Math.random() - 0.5) * sh, camBase.y + camPull.y + roamK * ROAM.up, camBase.z + camOff.z + camPull.z + roamK * ROAM.back);
    for (const s of skies) s.position.x = camOff.x;
    // in a fight the view swings part way round the hive after the swarm, so
    // whatever it's turned to meet is in front of it, not at the edge
    camYaw += ((phase === 'build' ? panTo : phase !== 'defend' ? 0 : ptr.on ? mouseLook() : P.a * camTurn()) - camYaw) * (1 - Math.pow(0.08, dtRaw));
    qYaw.setFromAxisAngle(UP, -camYaw);
    camera.position.applyQuaternion(qYaw);
    camera.quaternion.copy(camQ).premultiply(qYaw);
    // flown by hand it comes round after them a little and tips into the turn, so a curve's something you feel
    const flownNow = roam() && !settle.on && !settle.homing && !firstFlight.on && !o.reduceMotion;
    swung += ((flownNow ? -P.vx * 0.012 : 0) - swung) * (1 - Math.exp(-1.8 * dtRaw));
    tipped += ((flownNow ? THREE.MathUtils.clamp(P.turn * Math.min(1, Math.hypot(P.vx, P.vz) / 6), -5, 5) * -0.011 : 0) - tipped) * (1 - Math.exp(-4 * dtRaw));
    if (Math.abs(swung) > 1e-4) {
      qYaw.setFromAxisAngle(UP, swung);
      camera.position.sub(v3.set(camOff.x, 0, camOff.z - ARC)).applyQuaternion(qYaw).add(v3);
      camera.quaternion.premultiply(qYaw);
    }
    camera.rotateX(ROAM.tilt * roamK);
    camera.rotateZ(tipped);
    if (eve.warm > 0 && phase !== 'over') camera.rotateX(0.13 * eve.warm); // looking up a little, at the sky
    if (phase === 'evening') settle.view(camera);
    firstFlight.view(camera);
    ending?.view(camera, aspect);
    if (arrival.out()) fromDoor(); else if (inShed()) fromShed();
    grass.update(camera);
    const slowly = light || grass.amount < 0.7; // frames are precious: shadows and the reflection every other one
    castFrom(camOff.x * 0.9 + (inShed() ? 0 : -Math.sin(-camYaw) * 6), camOff.z - 7, slowly);
    pond.slow = slowly;
    grass.stand([{ x: 0, z: 0, r: 1.15 }, ...towers.map((tw) => ({ x: SLOTS[tw.slot].x, z: SLOTS[tw.slot].z, r: 0.7 })), ...ruins.map((r) => ({ x: r.x, z: r.z, r: 1 }))]);
    eve.paint(camera, t, o.reduceMotion, settle.homing);
    eve.update(camera, { t, x: P.x, z: P.z, calm: Math.hypot(P.vx, P.vz) < 0.6 ? 1 : 0, still: o.reduceMotion });
    wildflowers.update(dt);
    const lampsOn = phase === 'evening';
    eve.lamps(lampsOn, t, o.reduceMotion);
    grass.pools([...(lampsOn ? [{ x: 0, z: doorAt.z - 0.9, mote: '#ff9a3a', k: 0.9 * eve.lit('door') }] : []), ...patches.map((pt) => ({ x: pt.x, z: pt.z, mote: SPECIES[pt.sp].mote, k: (pt.max ? 0.3 + 0.7 * (pt.n / pt.max) : 0) * THREE.MathUtils.clamp(1.4 - todShown, 0.25, 1) }))]);
    if (farm.group.visible) farm.update(wind.value);
    if (homestead.group.visible) homestead.update(wind.value, THREE.MathUtils.clamp(todShown, 0, 1.3), (i) => (lampsOn ? eve.lit(i) : playing() ? 0 : 1), eve.warm * eve.late1); // off all day
    if (dive !== diveTo) dive = o.reduceMotion ? diveTo : diveTo > dive ? Math.min(1, dive + dtRaw / 1.1) : Math.max(0, dive - dtRaw / 1.5);
    if (dive > 0 && !o.reduceMotion) {
      const e = dive * dive * (3 - 2 * dive);
      camera.position.lerp(HIVE_NEAR, e);
      diveQ.setFromRotationMatrix(diveM.lookAt(diveAt.copy(camera.position), HIVE_MID, UP));
      camera.quaternion.slerp(diveQ, e);
    }
    // the sky turns with it, nearly: it's far off, but the photo has edges
    for (const s of skies) {
      const sa = -camYaw * 0.88 + swung, sz = s.position.z;
      s.position.x = camOff.x * Math.cos(sa) + sz * Math.sin(sa);
      s.rotation.y = sa;
    }

    camera.updateMatrixWorld();
    sunlight.update(camera, dt, t, { low: lowNow, red: THREE.MathUtils.clamp(todShown, 0, 1), day: THREE.MathUtils.clamp(1.1 - todShown, 0, 1), x: P.x, z: P.z, vx: P.vx, vz: P.vz, still: o.reduceMotion });

    pond.update(sun, toSun, hemi, scene.fog as THREE.Fog);
    // a breath of mist first thing and last, a lot on a misty morning, and none in a fight, which is when frames matter
    const early = 1 - THREE.MathUtils.smoothstep(todShown, 0.05, 0.42), late = eve.warm * 0.09, much = weather === 'mist' ? 0.32 : weather === 'heavy' ? 0.15 : weather === 'golden' ? 0.13 : weather === 'breezy' ? 0.03 : 0.085;
    mist.update(camera, { thick: grass.amount < 0.5 || phase === 'defend' || phase === 'build' ? 0 : early * much + late, toSun, sun, hemi, haze: (scene.fog as THREE.Fog).color, x: P.x, z: P.z });

    // HUD
    // one honey: what's banked plus what's been made today
    const honeyNow = purse();
    let honeyShown = honeyNow;
    if (honeyRollT > 0) {
      honeyRollT = Math.max(0, honeyRollT - dtRaw);
      // holds while the first drops are in the air, then counts up as they land
      const k = THREE.MathUtils.clamp((1 - honeyRollT / HONEY_ROLL - 0.35) / 0.65, 0, 1);
      honeyShown = Math.round(honeyFrom + (honeyNow - honeyFrom) * k);
      if (necPour) write(elNec, String(Math.round(necPour * (1 - k))));
      if (honeyRollT === 0) { bump(elHoney.parentElement!, honeyNow >= honeyFrom); necPour = 0; }
    } else necPour = 0;
    write(elHoney, String(honeyShown));
    write(elHive, String(Math.ceil(hiveHp)));
    elHive.parentElement!.classList.toggle('is-out', hiveHp <= 5);
    write(elBees, String(swarm.length + 1));

    // what's happening, shown where it happens
    const onStage = hud.classList.contains('is-playing') && phase !== 'over';
    const at = (x: number, y: number, z: number) => { const p = project(x, y, z); return { x: ((p.x + 1) / 2) * rr.width, y: ((1 - p.y) / 2) * rr.height, on: p.z < 1 }; };
    const bees = swarm.length + 1;
    // the label over the patch you're on: what it is, what's left, what you've had, and how close the next bee is
    const showTag = onStage && phase === 'forage' && tagPatch && tagT > 0;
    const slot = oneSlot.matches;
    elTag.classList.toggle('is-slot', slot);
    elTag.classList.toggle('is-on', !!showTag && !(slot && elHint.textContent));
    if (showTag && tagPatch) {
      const pt = tagPatch, spc = SPECIES[pt.sp], g = GUIDE.find((x) => x.key === spc.key);
      const q = at(pt.x, 2.2, pt.z);
      const tw = tagW / 2 + 8, tx = THREE.MathUtils.clamp(q.x, tw, rr.width - tw);
      const ty = Math.max(q.y, tagH + 112); // under the clock, however close the flowers are
      elTag.style.transform = slot ? '' : `translate(${tx}px, ${ty}px) translate(-50%, -100%)`;
      elTag.style.setProperty('--nub', `${THREE.MathUtils.clamp(q.x - tx, -tw + 18, tw - 18).toFixed(0)}px`);
      const dry = pt.at.every((f) => f.n <= 0.01);
      write(elTagName, g?.name ?? spc.name);
      const left = pt.max > 0 ? THREE.MathUtils.clamp(pt.n / pt.max, 0, 1) : 0;
      const on = drinkK > 0.5 && pt.at.some((f) => f.on > 0);
      const worth = pt.max >= 30 ? 'Very rich' : pt.max >= 20 ? 'Rich' : pt.max >= 12 ? 'Good' : 'A little';
      const pollenToo = spc.pollen > 0 || (spc.pb ?? 0) >= 0.18;
      const note = dry ? 'Drunk dry' : on ? '' : `${worth} ${spc.pollen >= 1 ? 'pollen, no nectar' : `nectar${pollenToo ? ', and pollen' : ''}`}${pt.danced ? ' · you know the way in' : ''}`;
      if (elTagNote.textContent !== note) elTagNote.textContent = note;
      const guards = pt.watch ? enemies.filter((e) => e.alive && e.guard === patches.indexOf(pt)).length : 0;
      const risk = guards ? `${guards} on guard` : '';
      if (elTagRisk.textContent !== risk) elTagRisk.textContent = risk;
      elTag.classList.toggle('is-guarded', guards > 0);
      // new in the guide (or a level up): said here, with Read
      elTagBar.style.transform = `scaleX(${left.toFixed(3)})`;
      elTag.classList.toggle('is-dry', dry);
      elTag.classList.toggle('is-drinking', !dry && drinkK > 0.5);
    }
    // spray's name, in the middle of its ring
    for (const c of clouds) {
      const show = onStage && c.fade > 0.4;
      c.tag.classList.toggle('is-on', show);
      // on its way, it's spray; once it's settled, how long until it clears
      const settled = Math.hypot(c.tx - c.x, c.tz - c.z) <= 0.1;
      const txt = settled && c.fade >= 1 ? `Spray · clears in ${Math.max(1, Math.ceil(c.hold))}` : 'Spray';
      if (c.tag.textContent !== txt) c.tag.textContent = txt;
      if (show) { const q = at(c.tx, 0.1, c.tz); c.tag.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%)`; }
    }
    // the haul, flying home
    const gathering = onStage && (phase === 'forage' || phase === 'home');
    elNecStat.hidden = !((gathering && !elLoad) || necPour > 0); // nectar is only nectar until it's home, then it pours into the honey
    elPol.hidden = !(gathering && !elLoad) && phase !== 'build';
    drawLoad(gathering);
    // the top bar only carries what matters now. The hive's health is by the hive in the
    // afternoon, the venom's round the swarm and its size floats over it, so none of them go up here
    elHive.parentElement!.hidden = true;
    elBees.parentElement!.hidden = !(onStage && phase === 'defend'); // in the morning you can see them, and any gained or lost say so as they go
    // the top bar says what each number is on the first day, then it's icons
    hud.classList.toggle('is-new', day <= 1);
    // on a phone the fight has the screen to itself: the meadow shows what the boxes used to say
    const bare = oneSlot.matches && onStage && phase === 'defend';
    hud.classList.toggle('is-fight', bare);
    const mid1 = midday1() && onStage;
    hud.classList.toggle('is-mid', mid1);
    elWho.hidden = !mid1 || !!coach || !elMid.hidden;
    // the morning has only what they're carrying and the way out, and a countdown when it's nearly over
    hud.classList.toggle('is-morning', gathering);
    if (bare) {
      // the sun comes down a step with each wave, and it's sundown when it lands
      const gone = wavesDone / Math.max(1, waves);
      sunAt += (gone - sunAt) * (o.reduceMotion ? 1 : Math.min(1, dtRaw * 1.5));
      const a = (0.5 + sunAt * 0.5) * Math.PI;
      elSun.style.left = `${((40 - Math.cos(a) * 35) / 80 * 100).toFixed(1)}%`;
      elSun.style.top = `${((26 - Math.sin(a) * 22) / 30 * 100).toFixed(1)}%`;
      fightT += dtRaw;
    } else { sunAt = 0; fightT = 0; }
    if (!gathering || o.reduceMotion) { dotN = 0; dotP = 0; }
    const goal = { n: { x: nr.left - rr.left + 16, y: nr.top - rr.top + nr.height / 2 }, p: { x: cr.left - rr.left + cr.width / 2, y: cr.top - rr.top + cr.height / 2 } };
    const flyHome = (k: 'n' | 'p', amt: number) => {
      if (!tagPatch || dots.length >= 80) return false;
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.9;
      const q = at(tagPatch.x + Math.cos(a) * r, 0.6, tagPatch.z + Math.sin(a) * r), g = goal[k];
      const el = document.createElement('i');
      el.className = `hg-dot is-${k}`;
      elWorld.appendChild(el);
      dots.push({ el, k, amt, sx: q.x, sy: q.y, cx: q.x + (g.x - q.x) * 0.3 + (Math.random() - 0.5) * 140, cy: Math.min(q.y, g.y) - 40 - Math.random() * 90, t: -Math.random() * 0.3, dur: 0.8 + Math.random() * 0.35 });
      return true;
    };
    while (dotN >= 0.5 && flyHome('n', 0.5)) { dotN -= 0.5; flyN += 0.5; }
    while (dotP >= 0.1 && flyHome('p', 0.1)) { dotP -= 0.1; flyP += 0.1; }
    const now = performance.now();
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.t += dtRaw;
      const k = Math.max(0, d.t / d.dur);
      if (k >= 1 || !gathering) {
        d.el.remove(); dots.splice(i, 1);
        if (d.k === 'n') flyN -= d.amt; else flyP -= d.amt;
        // a little pulse where it lands, not one per dot
        const el = elLoad ?? (d.k === 'n' ? elNecStat : elPolLeg);
        if (gathering && now - fedAt[d.k] > 140) { fedAt[d.k] = now; el.classList.remove('is-fed'); void el.offsetWidth; el.classList.add('is-fed'); }
        continue;
      }
      const g = goal[d.k], e = k * k * 0.65 + k * 0.35, u = 1 - e;
      const x = u * u * d.sx + 2 * u * e * d.cx + e * e * g.x, y = u * u * d.sy + 2 * u * e * d.cy + e * e * g.y;
      d.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1.2 - e * 0.6).toFixed(2)})`;
      d.el.style.opacity = d.t < 0 ? '0' : String(Math.min(1, k * 6));
    }
    if (!dots.length) { flyN = 0; flyP = 0; }
    const shop = phase === 'build', shownP = shop ? canSpend() : Math.max(0, pollen - flyP - dotP), brood = Math.floor(shownP / 3 + 1e-6);
    if (!necPour) {
      const n = Math.max(0, nectar - flyN - dotN), k = Math.min(1, n / Math.max(1, usualOf(season.days ?? [], wasUsual())));
      write(elNec, String(Math.floor(n + 1e-6)));
      // it fills up like a jar would, to what a day usually brings in
      elNecStat.style.setProperty('--k', k.toFixed(3));
      elNecStat.classList.toggle('is-usual', k >= 1);
      if (k >= 1 && phase === 'forage' && !usualSaid && !o.runs) { usualSaid = true; if (season.days?.length) toast("That's a usual day's honey. The rest is extra"); }
    }
    write(elPolN, String(grains(shownP))); elPolPlus.hidden = shop;
    basketFill(elPolFill, shop ? 1 : Math.max(0, shownP / 3 - brood));
    if (brood > broodWas && gathering) {
      bump(elPol, true);
      elPolLeg.classList.remove('is-full'); void elPolLeg.getBoundingClientRect(); elPolLeg.classList.add('is-full');
      if (brood === 1) toast('A full basket. Enough to raise a bee');
      found('basket');
    }
    broodWas = brood;
    if (onStage && phase !== 'forage' && Math.abs(hiveHp - lastHp) > 0.01) {
      const d = hiveHp - lastHp;
      // beside the hive's bar, where the eye already is
      const br = elHiveBar.getBoundingClientRect();
      if (!bare || d > 0) float(d < 0 ? `-${num(-d)}` : `+${num(d)}`, 0, 0, 0, d < 0 ? 'is-bad is-big' : 'is-good', { x: br.right - rr.left + 28 + (Math.random() - 0.5) * 16, y: br.top - rr.top + br.height / 2 });
      bump(elHive.parentElement!, d > 0);
      if (d < 0) { hurtT = 0.55; bump(elHiveBar, false); }
    }
    if (onStage && bees !== lastBees) {
      const d = bees - lastBees;
      float(d > 0 ? `+${d}` : `${d}`, P.x, FLY + 0.5, P.z, d > 0 ? 'is-good' : 'is-bad');
      bump(elBees.parentElement!, d > 0);
    }
    lastHp = hiveHp; lastBees = bees;
    // the hive's health over the hive, with a pale trail that catches up so a hit reads as a chunk gone
    const showBar = onStage && (phase === 'defend' || (phase === 'home' && hiveHp < HIVE_HP)); // midday has the build bar there
    lagHp = lagHp < hiveHp ? hiveHp : lagHp + (hiveHp - lagHp) * Math.min(1, dtRaw * 2.5);
    const hf = hiveHp / HIVE_HP;
    elHiveBar.classList.toggle('is-on', showBar && phase !== 'forage');
    // on a phone: a look at it as the fight starts, then only once the hive's been hurt
    elHiveBar.classList.toggle('is-whole', bare && hiveHp >= HIVE_HP && lagHp >= HIVE_HP - 0.05 && fightT > 3);
    elHiveBar.classList.toggle('is-low', hf <= 0.3);
    elHiveBar.classList.toggle('is-mid', hf > 0.3 && hf <= 0.6);
    const go = canLeave() && !paused;
    if (elLeave.hidden === go) { elLeave.hidden = !go; if (go) toast("The hive's nearly gone"); }
    // each cell holds HIVE_HP / HIVE_CELLS: full, part full or empty, with
    // the pale trail behind showing what just went
    const per = HIVE_HP / HIVE_CELLS;
    elHiveCells.forEach((x, k) => {
      const v = THREE.MathUtils.clamp((hiveHp - k * per) / per, 0, 1), l = THREE.MathUtils.clamp((lagHp - k * per) / per, 0, 1);
      x.fill.style.transform = `scaleY(${v.toFixed(3)})`;
      x.lag.style.transform = `scaleY(${l.toFixed(3)})`;
      x.c.classList.toggle('is-empty', v <= 0);
    });
    write(elHiveNum, String(Math.ceil(hiveHp)));
    // the venom left, as a ring on the grass under the swarm: there all afternoon,
    // and in the morning only while it's filling again
    const vf = venom / venomCap();
    const vOn = onStage && (phase === 'defend' || (phase === 'forage' && vf < 0.999));
    venomShow += ((vOn ? 1 : 0) - venomShow) * Math.min(1, dtRaw * 6);
    venomBack.visible = venomRing.visible = venomShow > 0.01;
    if (venomBack.visible) {
      const vs = 0.9 + 0.22 * Math.sqrt(swarm.length + 1);
      venomBack.position.set(P.x, 0.04, P.z);
      venomRing.position.set(P.x, 0.05, P.z);
      venomBack.scale.setScalar(vs);
      venomRing.scale.setScalar(vs);
      venomGeo.setDrawRange(0, Math.round(vf * VENOM_SEG) * 6);
      const pulse = o.reduceMotion ? 1 : 0.7 + Math.sin(t * 10) * 0.3;
      venomMat.color.copy(dry ? VENOM_DRY : VENOM_ON);
      venomMat.opacity = venomShow * (dry || vf < 0.25 ? pulse : 0.8);
      (venomBack.material as THREE.MeshBasicMaterial).opacity = venomShow * (dry ? 0.28 : 0.14);
    }
    // the aim: all afternoon, and in the morning only when something's in reach
    const fightingNow = onStage && (phase === 'defend' || phase === 'forage');
    const near = fightingNow && enemies.some((e) => e.alive && Math.hypot(e.x - P.x, e.z - P.z) < REACH());
    const aOn = fightingNow && (phase === 'defend' || near);
    aimShow += ((aOn ? 1 : 0) - aimShow) * Math.min(1, dtRaw * 6);
    aimMesh.visible = aimShow > 0.01;
    aimLock = aOn && !dry ? aimTarget() : null;
    if (aimMesh.visible) {
      aimMesh.position.set(P.x, 0.03, P.z);
      aimMesh.rotation.y = -Math.atan2(aimV0.x, -aimV0.z);
      aimMesh.scale.setScalar(phase === 'forage' ? 9 : REACH());
      aimMat.opacity = aimShow * (dry ? 0.05 : aimLock ? 0.26 : 0.12);
    }
    lockShow += ((aimLock ? 1 : 0) - lockShow) * Math.min(1, dtRaw * 10);
    lockMesh.visible = lockShow > 0.01;
    if (aimLock) { lockMesh.position.set(aimLock.x, FLY - 0.35, aimLock.z); }
    if (lockMesh.visible) {
      // bigger further off, so it still reads down the meadow
      const far = 1.3 + Math.hypot(lockMesh.position.x - P.x, lockMesh.position.z - P.z) * 0.06;
      lockMesh.scale.setScalar(far * (o.reduceMotion ? 1 : 1 + Math.sin(t * 8) * 0.08));
      lockMat.opacity = lockShow * 0.85;
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const fl = floats[i];
      fl.t += dtRaw;
      if (fl.t > 1.1) { fl.el.remove(); floats.splice(i, 1); continue; }
      const q = fl.px ?? at(fl.x, fl.y, fl.z);
      fl.el.style.transform = `translate(${q.x}px, ${q.y - fl.t * 46}px) translate(-50%, -50%) scale(${fl.t < 0.12 ? 0.6 + fl.t * 4 : 1})`;
      fl.el.style.opacity = String(fl.t < 0.7 ? 1 : 1 - (fl.t - 0.7) / 0.4);
    }
    // red at the edges when the hive's hit, and a slow pulse when it's nearly gone
    hurtT = Math.max(0, hurtT - dtRaw);
    const low = onStage && phase === 'defend' && hf <= 0.3 ? (o.reduceMotion ? 0.4 : 0.34 + Math.sin(t * 5) * 0.14) : 0;
    elHurt.style.opacity = String(Math.max(hurtT * 1.5, low));
    elHeatFill.style.transform = coarse ? `scaleY(${heat})` : `scaleX(${heat})`;
    elHeat.classList.toggle('is-full', heat >= 1);
    elHeat.classList.toggle('is-none', heat < 0.04);
    elHeat.style.display = heatOn() ? '' : 'none';
    if (elHeat instanceof HTMLButtonElement) elHeat.disabled = heat < 1 || !fighting || !heatOn();
    if (bookT > 0 && !paused && ((bookT -= dtRaw) <= 0 || phase !== 'forage')) { bookT = 0; elGuideB.classList.remove('is-here'); }
    if (foesT > 0 && (foesT -= dtRaw) <= 0) hideFoes();
    elQueens.hidden = queens === 0;
    write(elQueens.querySelector('b')!, String(queens));
    if (cardT > 0 && (cardT -= dtRaw) <= 0) { elCard.classList.remove('is-on'); cardGap = 2.5; }
    // new guide finds wait for the coach to finish, and never turn up in a fight
    if (cardT <= 0 && (cardGap -= dtRaw) <= 0 && cardQ.length && phase === 'forage' && !coach && !paused && hud.classList.contains('is-playing')) showCard(cardQ.shift()!);
    write(elClock, phase === 'forage' && o.runs ? `Day ${day}, morning${runsToday > 1 ? ` · run ${runNo} of ${runsToday}` : ''}`
      : phase === 'forage' ? (coachHold() ? `Day ${day}, morning · waiting for you` : stageT > 10 ? clock(`Day ${day}, morning`, stageT) : stageT > 0 ? `Home in ${Math.ceil(stageT)}` : `Day ${day}, midday`)
        : phase === 'home' ? `Day ${day}, midday`
          : phase === 'build' ? `Day ${day}, midday`
            : phase === 'defend' ? `Day ${day}, afternoon · ${waves - wavesDone ? `${waves - wavesDone} ${waves - wavesDone === 1 ? 'wave' : 'waves'} to sundown` : 'last of them'}`
              : phase === 'evening' ? `Day ${day - 1}, evening` : '');
    // the time left, as a bar that drains: red for the last 10 seconds, and
    // the last 5 of midday counted down big in the middle
    const timed = (phase === 'forage' && !o.runs) || phase === 'defend';
    // midday's clock is the Afternoon button: it fills as midday runs out, and goes when it's full
    if (phase === 'build') {
      const waiting = nudgeOn() || coachHold() || choosing(), left = Math.max(0, Math.ceil(stageT));
      elGoFill.style.transform = `scaleX(${THREE.MathUtils.clamp(1 - stageT / BUILD_T, 0, 1).toFixed(4)})`;
      const say = waiting ? 'Waiting for you' : `Starts in 0:${String(left).padStart(2, '0')}`;
      if (elGoT.textContent !== say) elGoT.textContent = say;
      elGo.classList.toggle('is-low', !waiting && stageT <= 5);
    }
    elTime.classList.toggle('is-on', timed || !!elClock.textContent);
    elTime.classList.toggle('is-timed', timed);
    if (timed) {
      const frac = phase === 'forage' ? Math.min(1, Math.max(0, stageT) / forageT()) : 1 - wavesDone / Math.max(1, waves);
      elTimeFill.style.transform = `scaleX(${THREE.MathUtils.clamp(frac, 0, 1)})`;
      elTime.classList.toggle('is-low', phase !== 'defend' && stageT <= 10);
    }
    const cnt = phase === 'build' && stageT <= 5 ? Math.max(1, Math.ceil(stageT)) : 0;
    if (cnt !== countShown) {
      countShown = cnt;
      elCount.innerHTML = cnt ? `<small>${GUIDE.find((g) => g.key === foesToday()[0])!.name}s in</small>${cnt}` : '';
      elCount.classList.remove('is-tick');
      if (cnt) { void elCount.offsetWidth; elCount.classList.add('is-tick'); }
    }
    if (toastT > 0 && (toastT -= dtRaw) <= 0) elToast.classList.remove('is-on');
    // the message slot: something waiting cuts the one showing short, once it's had a second
    if (msgT > 0) { msgT -= dtRaw; msgOn += dtRaw; if (msgQ.length && msgOn > 1.1) msgT = Math.min(msgT, 0); }
    if (msgT <= 0 && msgQ.length) { const q = msgQ.shift()!; msgText = q.m; msgT = q.d; msgOn = 0; }

    // ---- the meadow: what to do, where the flowers are, how far you can go ----
    edgeT = Math.max(0, edgeT - dtRaw);
    const meadow = phase === 'forage' || phase === 'home';
    const live = patches.filter((pt) => pt.known && pt.n > 0);
    let aimAt: Patch | null = null;
    if (phase === 'forage' && !drinking && !full()) {
      const danced = patches[dance.patch];
      if (dance.read === 0) aimAt = null; // watch the dance, not the arrow
      else if (danced && danced.n > 0 && danced.danced) aimAt = danced;
      else for (const pt of live) if (!aimAt || (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < (aimAt.x - P.x) ** 2 + (aimAt.z - P.z) ** 2) aimAt = pt;
    }
    waveMsgT = Math.max(0, waveMsgT - dtRaw);
    const hint = coach ? ''
      : phase === 'home' ? (o.runs ? '' : 'Back to the hive for midday')
      : phase === 'defend' ? (waveMsgT > 0 && !bare ? waveMsg : '')
      : phase === 'evening' ? (edgeT > 0 ? "That's the hedge. The meadow stops here" : '')
      : phase !== 'forage' ? ''
        : edgeT > 0 ? "That's the hedge. The meadow stops here"
          : boost > 0.5 ? 'On her trail. The bees fly faster here'
          : track.on && !learned('lane') ? 'Get on the golden trail. The bees fly faster on it'
          : dance.read === 0 && patches[dance.patch] ? (learned('read') ? `A dance. It smells of ${SPECIES[patches[dance.patch].sp].name}` : `A dance. Fly the way its waggle run points`)
            : dance.on && patches[dance.patch] ? `A dance. It smells of ${SPECIES[patches[dance.patch].sp].name}`
            : drinking ? (learned('drink') ? '' : 'Stay here. The bees are drinking')
              : waggles > 0 && learned('dance') && !learned('hover') && !track.on ? 'A bee wants to dance. Stop in the air'
              : aimAt ? (learned('fly') ? '' : `Fly over the flowers and stay there. ${coarse ? 'Hold and push to fly' : 'They follow the mouse'}`)
                  : o.runs && !patches.some((pt) => pt.n > 0.05) ? 'The flowers are empty. Take them home'
                  : learned('dance') ? '' : 'Look about. A forager will be along';
    const news = msgT > 0;
    write(elHint, news ? msgText : hint);
    elHint.classList.toggle('is-news', news);
    if (oneSlot.matches && elHint.textContent) elTag.classList.remove('is-on'); // in the same frame, so they're never both there
    camera.updateMatrixWorld();
    focusY = (settle.homing ? project(0, doorAt.y + 0.1, doorAt.z - 0.3) : settle.k > 0.5 ? project(settle.mid.x, settle.mid.y, settle.mid.z) : project(P.x, FLY, P.z)).y * 0.5 + 0.5;
    // a pointer at the screen's edge when the flowers it's heading for are off it
    let arrowOn = false;
    if (aimAt) {
      const sx = v3.copy(project(P.x, FLY, P.z)).x, sy = v3.y;
      const pp = project(aimAt.x, 0.6, aimAt.z), behind = pp.z > 1;
      if (behind || Math.abs(pp.x) > 0.86 || Math.abs(pp.y) > 0.72) {
        const W = rr.width, H = rr.height;
        let dx = (behind ? -pp.x : pp.x) - sx, dy = (behind ? -pp.y : pp.y) - sy;
        const m = Math.max(Math.abs(dx) / 0.82, Math.abs(dy) / 0.62) || 1;
        dx /= m; dy /= m;
        const low = coach && !elCoach.hidden && !elCoach.classList.contains('is-top') ? -0.2 : -0.62; // clear of the coach's card
        const px = ((sx + dx) * 0.5 + 0.5) * W, py = (1 - ((THREE.MathUtils.clamp(sy + dy, low, 0.62)) * 0.5 + 0.5)) * H;
        const ax = THREE.MathUtils.clamp(px, 56, W - 56);
        // on a phone the guide and bee sight come up down the right: over them, not under
        const ay = Math.max(oneSlot.matches && ax > W - 150 ? Math.min(py, H - 220) : py, coach && !elCoach.hidden && coachFoot ? coachFoot + 26 : 0);
        elArrow.style.transform = `translate(${ax.toFixed(0)}px, ${ay.toFixed(0)}px)`;
        (elArrow.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(-dy * H, dx * W).toFixed(3)}rad)`;
        write(elArrowName, SPECIES[aimAt.sp].name);
        // the arrow goes right to the edge; its name stops short of it
        const half = nameW / 2 + 8;
        elArrowName.style.transform = `translateX(${(THREE.MathUtils.clamp(ax, half, W - half) - ax).toFixed(0)}px)`;
        arrowOn = true;
      }
    }
    elArrow.classList.toggle('is-on', arrowOn);
    // incoming waves: over the front runner while it's far off, pinned to the edge if it's off screen
    for (let i = incoming.length - 1; i >= 0; i--) {
      const inc = incoming[i], { el, w, h, meet } = inc;
      // the front one's gone: the name moves on to the next of them
      if (meet && !inc.e.alive) inc.e = meet.filter((m) => m.alive).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0] ?? inc.e;
      const e = inc.e;
      if (!e.alive || phase !== 'defend' || (!meet && Math.hypot(e.x, e.z) < ARC + 6)) { dropIncoming(i); continue; }
      const p = project(e.x, FLY + 1.1, e.z), W = rr.width, H = rr.height;
      const behind = p.z > 1, sx = ((behind ? -p.x : p.x) + 1) / 2 * W, sy = (1 - (behind ? -p.y : p.y)) / 2 * H;
      // the box the tag keeps to: below the clock and the wave's line, clear of the bottom bar
      const pad = el.classList.contains('is-brief') ? 24 : 12, x0 = pad + w / 2, x1 = W - pad - w / 2, y0 = bare ? 118 + h : 170, y1 = H - 140;
      const edge = behind || sx < x0 || sx > x1 || sy < y0 || sy > y1;
      el.classList.toggle('is-edge', edge);
      if (!edge) { el.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px)`; continue; }
      // too high up for a tag over it, but in plain sight: the tag goes beside it, not on top
      if (!behind && sy < y0 && sy > 0 && sx > x0 && sx < x1) {
        const side = sx > W / 2 ? -1 : 1;
        el.style.transform = `translate(${(sx + side * (w / 2 + 40)).toFixed(0)}px, ${Math.max(sy, y0 - 12).toFixed(0)}px)`;
        el.style.setProperty('--a', `${(side < 0 ? -Math.PI / 2 : Math.PI / 2).toFixed(3)}rad`);
        el.style.setProperty('--r', `${(w / 2 + 9).toFixed(1)}px`);
        continue;
      }
      // off screen: along the line from the middle towards them, to the box's edge, the arrow pointing their way
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min(dx ? Math.abs((x1 - cx) / dx) : Infinity, dy ? Math.abs((y1 - cy) / dy) : Infinity);
      el.style.transform = `translate(${(cx + dx * k).toFixed(0)}px, ${(cy + dy * k).toFixed(0)}px)`;
      const a = Math.atan2(dy, dx), ux = Math.cos(a), uy = Math.sin(a);
      const r = 1 / Math.hypot(ux / (w / 2 + 9), uy / (h / 2 + 9)); // just outside the tag, all the way round
      el.style.setProperty('--a', `${(a - Math.PI / 2).toFixed(3)}rad`);
      el.style.setProperty('--r', `${r.toFixed(1)}px`);
    }
    elSee.hidden = (phase !== 'forage' && phase !== 'defend') || !sighted();
    elSee.disabled = phase === 'defend' && focusT <= 0 && sharpEye < 1;
    elSee.classList.toggle('is-charge', phase === 'defend');
    elSee.classList.toggle('is-ready', phase === 'defend' && sharpEye >= 1);
    elSee.style.setProperty('--eye', phase === 'defend' ? (focusT > 0 ? focusT / focusFor() : sharpEye).toFixed(3) : '1');
    if (elSee.getAttribute('aria-pressed') !== String(seeing || focusT > 0)) elSee.setAttribute('aria-pressed', String(seeing || focusT > 0));
    // the map's on the slate in the shed, so there's time to read it
    if (paused && views.at.sheet === 'pause') {
      if (meadow) {
        const say = live.length ? "Flowers you've found. The paler they are, the less is left." : 'No flowers found yet. Fly near some and they go on here.';
        if (elMapSay.textContent !== say) elMapSay.textContent = say;
        drawMap(t, aimAt);
      }
    }
  };

  // her eyes are nearly mirrors, and the low sun in them is bright enough to flash the whole screen
  bee.bee.traverse((m: { material?: unknown }) => {
    const mat = m.material as (THREE.Material & { isMeshStandardMaterial?: boolean }) | undefined;
    if (mat?.isMeshStandardMaterial) mat.onBeforeCompile = (sh: { fragmentShader: string }) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(max(outgoingLight, 0.0), 6.0);\n#include <opaque_fragment>'); };
  });
  const start = () => {
    active = true;
    setTimeout(() => { if (views.at.sheet !== 'pause' && views.at.sheet !== 'book') shedDraw(); shed.load(); }, 6000); // once everything the day needs has come
    hud.classList.add('is-on');
    scene.add(bee.bee);
    bee.setReal(1);
    window.addEventListener('pointerdown', onTapFrom, true);
    window.addEventListener('keydown', onKeyFrom, true);
    window.addEventListener('pointerup', onWake, true);
    window.addEventListener('keydown', onWake, true);
    window.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onOut);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    menu();
  };
  const stop = () => {
    active = false;
    hud.classList.remove('is-on', 'is-playing');
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerdown', onTapFrom, true);
    window.removeEventListener('keydown', onKeyFrom, true);
    window.removeEventListener('pointerup', onWake, true);
    window.removeEventListener('keydown', onWake, true);
    music.stop(); song.stop(); shed.stop(); arrival.stop(); foley.stop();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onOut);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };

  // For tests/hive.test.ts only: the state a bot needs to see, and the moves it can make
  const probe = {
    scene, firstFlight, eve, settle, visitors, wildflowers, farm, set weather(k: WeatherKey | null) { weatherSet = k; }, set hour(k: number) { tod = todShown = k; },
    get run() { return { load: load1, room: room(), no: runNo, of: runsToday, full: full() }; }, set load(k: number) { load1 = k * room(); loadP = load1 * 0.2; }, takeHome,
    P, enemies, patches, towers, today, save, mouseAt, aimV: aimV0, RING_ORDER, TOWERS,
    get swarm() { return swarm; }, swarmMesh, loads, dance, get waggles() { return waggles; }, set left(n: number) { stageT = n; }, get phase() { return phase; }, get day() { return day; }, set day(n: number) { day = n; }, get bees() { return swarm.length; }, get base() { return base; }, set base(v: number) { base = v; }, get cell() { return cell; }, set cell(v: 0 | 1 | 2) { cell = v; }, night, evening, goIn,
    get hp() { return hiveHp; }, set hp(v: number) { hiveHp = v; }, get honey() { return honey; }, set honey(v: number) { honey = v; }, get mites() { return mites; }, set mites(v: number) { mites = v; }, get queens() { return queens; }, set queens(v: number) { queens = v; },
    get reducer() { return reducer; }, get place() { return place; }, set place(v: number) { place = v; }, get moves() { return moves; }, get heat() { return heat; }, set heat(v: number) { heat = v; },
    ringsAt: () => { const r = o.root.getBoundingClientRect(); return SLOTS.map((s, i) => { const p = project(s.x, 0, s.z); return { i, x: Math.round(((p.x + 1) / 2) * r.width), y: Math.round(((1 - p.y) / 2) * r.height) }; }); },
    stroked, get seeing() { return seeing; }, views, beginDays, arrival, openSlot, placeTower, see, pickOut, get focusT() { return focusT; }, get eye() { return sharpEye; }, set eye(v: number) { sharpEye = v; }, get mark() { return mark; }, season: () => season, jarNow: () => jarNowIs(), get pollen() { return pollen; }, get larder() { return larder; }, raise, haul: () => haul(swarm.length), get due() { return due; }, fall: gameOver, askLeave, coachOff: () => endCoach(), canSpend, buyTower, mendPost, mendCost, buy, openRadial, afternoon, heatBall, found, showCard, levelUp, guideKeys: GUIDE.map((e) => e.key), get paused() { return paused; },
  };
  // a way in for tests/phone.ts, on the dev server only
  if (import.meta.env.DEV) Object.assign(window, { __hive: { probe, midday, night, evening, music, song } });
  return { mist, scene, camera, /** in the shed, with the meadow out of the window */ indoors: inShed, /** none of what's drawn can be seen: the start of the game's over it */ unseen: () => arrival.unseen() || (views.at.sheet === 'pause' && !elPause.classList.contains('is-map') && !shed.look().window), /** a frame's been drawn */ drew: () => { meadowN++; }, /** how far into bee sight it is, 0 to 1 */ see: () => (nightComb.on() || apSeen() ? 0 : sight.k), start, stop, update, resize, covered: () => closeUp > 0 && performance.now() - closeUp > 500, view: () => (nightComb.on() ? nightComb : apSeen() ? ap3 : { scene, camera }), focus: () => (nightComb.on() ? nightComb.focusY() : apSeen() ? ap3.focus() : focusY), blur: () => (nightComb.on() ? 0.32 : arrival.out() ? 0.1 : 1 - firstFlight.glow * 0.6),
    /** how quickly it goes soft towards the foot of the screen: hardly at all when that's where the hive is */
    foot: () => (nightComb.on() || (apSeen() && apWhere() < 0) ? 1.6 : 0.4 + 1.2 * roamK),
    /** how much grass there is, 0 to 1 */
    thin: grass.thin,
    /** what's on the screen, for timing it */
    part: () => (inShed() ? 'shed' : apSeen() ? 'apiary' : nightComb.on() ? 'hive' : ({ forage: 'morning', home: 'morning', build: 'midday', defend: 'fight' } as Record<string, string>)[phase] ?? phase), probe };
}

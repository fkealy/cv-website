// The trees and the hedge on a phone: pictures of the real ones with every leaf on,
// standing up as flat cards that turn to face you. 2 triangles each, where the
// models were 1,500, and they look better than a model with its leaves thinned out.
// The pictures are made by models/cards.ts: the colour, and which way each bit
// faces, so the game's own sun lights them at any time of day.
import * as THREE from 'three';
import { lit } from './surface';

export const CARDS = ['oak', 'lime', 'apple', 'hedge'] as const, SIDES = 3, CELL = 384;
export type Card = (typeof CARDS)[number];
/** how far out each goes, its foot and its top, as models/cards.ts prints them */
const SIZE: Record<Card, [number, number, number]> = { oak: [1.502, -0.064, 2.904], lime: [1.21, -0.057, 2.942], apple: [1.327, -0.076, 2.386], hedge: [1.223, -0.12, 1.299] };

export type Cards = { colour: THREE.Texture; facing: THREE.Texture };
export async function loadCards(): Promise<Cards> {
  const load = new THREE.TextureLoader(), [colour, facing] = await Promise.all(['colour', 'facing'].map((n) => load.loadAsync(`/assets/hive/cards/${n}.webp`)));
  colour.colorSpace = THREE.SRGBColorSpace;
  for (const t of [colour, facing]) t.anisotropy = 2;
  return { colour, facing };
}

/** the card for one of them. Which side of it you see goes by how each one's turned */
export const cardGeo = (name: Card) => {
  const [r, foot, top] = SIZE[name], row = CARDS.indexOf(name), inset = 1 / CELL;
  const g = new THREE.PlaneGeometry(r * 2, top - foot);
  g.translate(0, (top + foot) / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (inset + uv.getX(i) * (1 - inset * 2)) / SIDES, (row + inset + uv.getY(i) * (1 - inset * 2)) / CARDS.length);
  return g;
};

/** clouds: the game's own shader code for them, so their shadows cross the trees too */
export const cardMat = (c: Cards, clouds: string, cloud: { value: number }, wind: { value: number }) => {
  const mat = new THREE.MeshLambertMaterial({ map: c.colour, normalMap: c.facing, alphaTest: 0.5 });
  mat.alphaToCoverage = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind; sh.uniforms.uCloud = cloud;
    sh.vertexShader = 'uniform float uWind; varying vec2 vGround;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        float turned = fract(atan(instanceMatrix[0].z, instanceMatrix[0].x) / 6.28319 + 1.0), which = floor(turned * ${SIDES}.0);
        vMapUv.x += which / ${SIDES}.0; vNormalMapUv.x += which / ${SIDES}.0;`)
      .replace('#include <defaultnormal_vertex>', `vec3 foot = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz, to = cameraPosition - foot; to.y = 0.0; to = normalize(to);
        vec3 transformedNormal = (viewMatrix * vec4(to, 0.0)).xyz;`)
      .replace('#include <project_vertex>', `vec3 stands = foot + vec3(to.z, 0.0, -to.x) * transformed.x * length(instanceMatrix[0].xyz) + vec3(0.0, transformed.y * length(instanceMatrix[1].xyz), 0.0);
        float high = max(0.0, transformed.y);
        stands += vec3(to.z, 0.0, -to.x) * (sin(uWind * 0.9 + foot.x * 0.35 + foot.z * 0.21) + 0.5 * sin(uWind * 2.1 + foot.x)) * 0.014 * high * high;
        vGround = foot.xz;
        vec4 mvPosition = viewMatrix * vec4(stands, 1.0);
        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = clouds + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 1.55 * cloudShade(vGround);\n  diffuseColor.a = texture2D(normalMap, vNormalMapUv).a;');
  };
  mat.customProgramCacheKey = () => 'tree-cards';
  return lit(mat, { through: 0.9, flesh: '#e6f58a' });
};

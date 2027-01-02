// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy, drying through
// the fall, greening through the spring with dandelions in late May. Snow (snow.ts) and fallen leaves (litter.ts) lie over it.
// The aerial (satellite.ts) is the colour at every distance; near the eye, where it runs out of pixels, grain goes over it. Nothing
// natural may repeat: grain and flowers are hashed from their place, and patches go through lifeTex, never a bare tiling texture.
// High draws the ground near the eye as what it is: slabs with joints, asphalt, mown grass (ground/), each with relief.
// Rain wets all of it (ground/wet.ts). The roads and paths carry the winter's sanding gravel till the spring sweep.
import type { Stage } from "../../stage";
import { bare, dandelions, greenUp, grit, winter } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { mirrorU } from "../light/windows/mirror";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { satUniforms } from "../../map/ground/satellite";
import { SAT_GLSL } from "../../map/ground/satelliteGlsl";
import { STANDING } from "./blades/sward";
import { ASPHALT_GLSL } from "./ground/asphalt";
import { BANDS_GLSL } from "./ground/bands";
import { CLAIMS_GLSL } from "./ground/claims";
import { closeUniforms, freeClose, loadClose, RELIEF_GLSL } from "./ground/close";
import { PAVING_GLSL } from "./ground/paving";
import { SHOWN_GLSL } from "./ground/shown";
import { TURF_GLSL } from "./ground/turf";
import { WET_GLSL, wetU } from "./ground/wet";
import { GROUND_GLSL, PAVED_GLSL } from "./kinds";

const CLOSE_GLSL = `#ifdef LIT\n${PAVED_GLSL}${RELIEF_GLSL}${CLAIMS_GLSL}${PAVING_GLSL}${ASPHALT_GLSL}${TURF_GLSL}${WET_GLSL}\n#endif`;

/** How much the grass shows 0..1 (0 with Textures off); how green it is 0..1 (straw in winter). */
const grassU = { value: 0 };
export const greenU = { value: 1 };
/** Dandelions in flower 0..1; sanding gravel on the paving 0..1. */
const flowersU = { value: 0 }, gritU = { value: 0 };
/** How far the lawns dry out while the trees are bare: Calgary's go tan in fall and stay so till May; watered campus lawns hold some green. */
const DRY = 0.7;

/** lifeNear: 1 underfoot to 0 where the aerial has pixels enough. lifeAsphalt: road and parking fills, the only bluish paving.
 *  lifeGrain: clumps to blades at world xz p, mean 0.5, each size gone before it is under two pixels (px: metres a pixel).
 *  lifeDetail: grain and stains over the aerial past the reach of the grounds below, as its 0.4 m pixels look airbrushed there.
 *  lifeHeads: dandelion heads, a share `thick` of the places for one; from afar the tint they add up to. */
const NEAR_GLSL = `
float lifeNear(vec3 w) { return 1.0 - smoothstep(30.0, 260.0, distance(cameraPosition, w)); }
float lifeAsphalt(vec3 c) { return step(0.02, c.b - c.r); }
float lifeV(vec2 p) {
  vec2 c = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lifeTileHash(c), lifeTileHash(c + vec2(1.0, 0.0)), f.x), mix(lifeTileHash(c + vec2(0.0, 1.0)), lifeTileHash(c + 1.0), f.x), f.y) - 0.5;
}
float lifeGrain(vec2 p, float px) {
  float g = 0.0;
  if (px < 0.22) g += 0.16 * lifeV(mat2(0.28, 0.96, -0.96, 0.28) * p * 2.3) * smoothstep(0.22, 0.1, px);
  if (px < 0.08) g += 0.55 * lifeV(mat2(0.96, -0.28, 0.28, 0.96) * p * 9.0) * smoothstep(0.08, 0.035, px);
  if (px < 0.027) g += 0.7 * lifeV(mat2(0.6, -0.8, 0.8, 0.6) * p * 27.0) * smoothstep(0.027, 0.012, px);
  return 0.5 + g * (1.0 + 0.9 * lifeV(mat2(0.8, 0.6, -0.6, 0.8) * p * 0.7)); // coarser and finer stretches
}
float lifeHeads(vec2 p, float thick, float px) {
  float close = smoothstep(0.05, 0.02, px), k = 0.0;
  if (close > 0.0) for (int i = 0; i < 2; i++) {
    vec2 q = (i == 0 ? mat2(0.28, 0.96, -0.96, 0.28) : mat2(0.8, 0.6, -0.6, 0.8)) * p / 0.23 + float(i) * 37.3, c = floor(q);
    float h = lifeTileHash(c + 91.7), r = 0.1 + 0.06 * fract(h * 57.0), e = px / 0.23;
    vec2 at = 0.2 + 0.6 * vec2(lifeTileHash(c + 13.1), lifeTileHash(c + 47.9));
    k = max(k, step(h, thick) * smoothstep(r + e, r - e, distance(fract(q), at)));
  }
  return mix(0.08 * thick, k, close);
}
float lifeDetail(vec2 p, float far, float power, float from) {
  float k = power * smoothstep(from, 2.7 * from, far);
  if (k <= 0.0) return 1.0;
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 a = turn * p / 11.3, b = p / 37.0;
  float fine = lifeN(a).r - textureLod(lifeNoise, a, 5.0).r, wide = lifeN(b).g - textureLod(lifeNoise, b, 6.0).g; // less what is broad in each, which would show the repeat
  return clamp(1.0 + k * (1.1 * fine + 0.8 * wide), 0.6, 1.4);
}`;

export function grass(st: Stage) {
  const set = () => {
    grassU.value = st.graphics().textures ? 1 : 0;
    grassU.value && st.graphics().lighting ? loadClose(st) : freeClose();
    const d = lookDate();
    // spring greens on its own clock, ahead of the trees; the fall dries with them
    greenU.value = 1 - Math.max(winter(d), d.getMonth() < 6 ? 1 - greenUp(d) : DRY * bare(d));
    flowersU.value = dandelions(d);
    gritU.value = grit(d);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "grass", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeGrass: grassU, lifeGreen: greenU, lifeFlowers: flowersU, lifeGrit: gritU, ...satUniforms, ...closeUniforms, ...wetU, cfSkyCube: mirrorU.cfSkyCube, cfPaneSky: mirrorU.cfPaneSky });
    fragDecl(s, "#define LIFE_SAT_HANDOFF", SHOWN_GLSL, "uniform float lifeGrass;", "uniform float lifeGreen;", "uniform float lifeFlowers, lifeGrit;", GROUND_GLSL, CLOSE_GLSL, SAT_GLSL, NEAR_GLSL, BANDS_GLSL); // each goes over the ones before it
    s.fragmentShader = s.fragmentShader.replace("vec3 lifeBase = diffuseColor.rgb;", `vec3 lifeBase = diffuseColor.rgb;
    #if defined( UNMAPPED ) && defined( LIT )
    if (lifeGrass > 0.0 && cfSatOn > 0.5) diffuseColor.rgb = lifeBase = lifeShown(vLifeW.xz, lifeBase);
    #endif`);
    afterNormal(s, `#ifdef GROUND
    vec3 cfSatRaw = vec3(0.0);
    float cfSatK = 0.0, near = lifeNear(vLifeW), lifePx = sqrt(length(dFdx(vLifeW.xz)) * length(dFdy(vLifeW.xz)));
    vec2 lifeDx = dFdx(vLifeW.xz), lifeDy = dFdy(vLifeW.xz);
    #ifdef LIT
    vec3 lifeMirrored = vec3(0.0);
    vec2 lifeSlope = vec2(0.0);
    float lifeFar = distance(cameraPosition, vLifeW);
    #endif
    #ifdef LIFE_SNOW
    if (lifeSnowK < 0.999 || cfSatOn > 0.5) {
    #endif
    if (lifeGrass > 0.0 && lifeIsTurf(lifeBase) > 0.5) diffuseColor.rgb = cfSatLit(mix(diffuseColor.rgb, vec3(0.16, 0.215, 0.105), lifeGrass)); // one even green all year
    else if (lifeGrass > 0.0 && lifeIsSoft(lifeBase) > 0.5) {
      vec2 p = vLifeW.xz;
      vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
      float satK = cfSatOn > 0.5 ? cfSatCover(p, satUv) : 0.0;
      cfSatK = satK;
      #ifdef LIFE_SNOW
      bool snowFull = lifeSnowK >= 0.99;
      #else
      bool snowFull = false;
      #endif
      vec3 c = diffuseColor.rgb;
      #ifndef LIT
      if (satK < 0.999 && !snowFull) {
        float big = lifeTex(lifeNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 43.0).r; // lush vs dry, ~20-40 m
        float mid = lifeTex(lifeNoise, p / 7.3).g; // clumps, a few m
        // linear colours: lush #66793a, dry #918f59, winter straw #c2b98a
        c = mix(vec3(0.133, 0.191, 0.042), vec3(0.283, 0.274, 0.1), smoothstep(0.38, 0.72, big));
        // the dry patches go to straw first: all of it at lifeGreen 0, none at 1
        c = mix(c, vec3(0.54, 0.48, 0.25), pow(1.0 - lifeGreen, 1.3 - 0.6 * big)) * (0.86 + 0.28 * mid);
        // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
        c *= lifeBase.g / 0.69;
      }
      #else
      if (!snowFull) c = lifeSward(p, lifeGreen) * lifeBase.g / 0.69; // as above
      #endif
      float leafy = 1.0; // grass, not the bare ground, roads and roofs that the aerial shows too
      if (satK > 0.0) {
        cfSatRaw = cfSatSample(p, satUv);
        vec3 satC = cfSatSeason(cfSatRaw, lifeGreen);
        leafy = mix(1.0, smoothstep(0.0, 0.03, cfSatRaw.g - max(cfSatRaw.r, cfSatRaw.b)), satK);
        satC = mix(vec3(dot(satC, vec3(0.2126, 0.7152, 0.0722))), satC, 1.0 - 0.12 * near * leafy) * mix(vec3(1.0), vec3(1.08, 1.0, 0.74), near * leafy); // up close grass is olive, without the air's blue
        #ifdef LIT
        if (!snowFull) {
          // the aerial from afar; toward the eye its broad tone alone, and nothing of it where it shows no lawn
          vec3 soft = cfSatSoft(p, cfSatRaw);
          float lawn = 1.0 - max(lifeNoLawn(cfSatRaw), lifeNoLawn(soft)), light = dot(soft, vec3(0.2126, 0.7152, 0.0722));
          c *= mix(1.0, clamp(light / 0.12, 0.7, 1.3), 0.6 * lawn);
          satK *= mix(1.0, lawn * mix(1.0, 0.1, 1.0 - smoothstep(50.0, 200.0, lifeFar)), near);
          satC = mix(satC, cfSatSeason(soft, lifeGreen), 1.0 - 0.6 * smoothstep(50.0, 200.0, lifeFar) - 0.4 * smoothstep(900.0, 2200.0, lifeFar));
          // the trees in the photo and their shade of that hour are dark blots on the lawn, green in January too, beside the trees and the shade
          // drawn here: where it, or what is round it, is much darker than a lawn, a lawn it is. By its own darkness alone the light gaps in that shade are left as blobs
          const vec3 k = vec3(0.2126, 0.7152, 0.0722);
          satC = mix(satC, c, (1.0 - smoothstep(0.45, 0.85, min(dot(satC, k), light) / max(dot(c, k), 0.02))) * (1.0 - smoothstep(900.0, 2200.0, lifeFar)));
        }
        #endif
        c = mix(c, satC, satK);
      }
      #ifdef LIT
      c *= 1.0 - 0.3 * (1.0 - lifeGreen) * smoothstep(60.0, 250.0, lifeFar); // dead blades shade each other: drawn near the eye, and from afar only darker. Paths show on it
      #endif
      if (!snowFull && near > 0.0) {
        #ifdef LIT
        if (lifeFar < 240.0) lifeTurf(p, lifePx, 1.0 - smoothstep(100.0, 240.0, lifeFar), c, lifeSlope);
        #ifdef LIFE_SNOW
        lifeSlope *= 1.0 - lifeSnowK;
        #endif
        #else
        c *= 1.0 + near * 1.5 * (lifeGrain(p, lifePx) - 0.5);
        #endif
        if (lifeFlowers > 0.0) {
          // dandelions (Calgary sprays few parks): yellow heads (#f2c81e), thick in some stretches, none in others
          float thick = smoothstep(0.45, 0.7, lifeTex(lifeNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 31.0).g);
          c = mix(c, vec3(0.88, 0.58, 0.01), lifeFlowers * near * lifeHeads(p, 0.6 * thick * leafy, lifePx));
        }
      }
      #ifdef LIT
      c *= 1.0 - 0.22 * lifeSoaked;
      #endif
      #ifdef LIT
      c *= lifeDetail(p, lifeFar, 0.6, 12.0) * (1.0 + 0.15 * smoothstep(90.0, 220.0, lifeFar) * lifeSpeck(p, lifePx)); // where lifeTurf ends
      #endif
      diffuseColor.rgb = cfSatLit(mix(diffuseColor.rgb, c, lifeGrass));
    } else if (lifeGrass > 0.0 && lifeIsWater(lifeBase) < 0.5) {
      #ifdef LIFE_SNOW
      if (lifeSnowK < 0.999) {
      #endif
      vec2 p = vLifeW.xz;
      // the map's pale fills as asphalt and weathered concrete
      float asphalt = lifeAsphalt(lifeBase);
      #ifdef LIT
      float close = 1.0 - smoothstep(150.0, 380.0, lifeFar), slab = lifeIsSlab(lifeBase);
      float laidTone = 1.0, slabLow = 0.0; // worked out here, as a claim held through the aerial below is slow
      LifeClaim claim;
      bool small;
      if (close > 0.0 && lifeLaid(p, normalize(vLifeW - cameraPosition), lifeBase, slab > 0.5, asphalt > 0.5, claim, small)) {
        // where paths lie over each other one of them has the ground: its slabs and its colour
        slab = 1.0;
        if (claim.more.y > 0u) diffuseColor.rgb = mix(diffuseColor.rgb, lifeFill(claim), close);
        laidTone = lifeSlabs(claim, p, lifeDx, lifeDy, close, small, lifeSlope);
        slabLow = 0.05 * (lifeTileHash(floor(claim.uv) + 3.3) - 0.5) - 0.02; // each lies a little higher or lower than the next
      } else if (close > 0.0 && lifeIsTar(lifeBase) > 0.5) laidTone = mix(1.0, 0.64 * lifeUsed(claim, p, lifeDx, lifeDy), close);
      #endif
      vec3 paving = diffuseColor.rgb * mix(vec3(0.74, 0.72, 0.68), vec3(0.37, 0.36, 0.34), asphalt);
      #ifdef LIT
      float paint = lifeIsPaint(lifeBase), tar = slab > 0.5 ? 0.0 : lifeIsTar(lifeBase);
      if (slab > 0.5) paving = mix(paving, vec3(dot(paving, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.86, 0.86, 0.83), 0.6 * close); // poured concrete is grey
      if (lifeIsCourt(lifeBase) > 0.5) paving = diffuseColor.rgb * vec3(0.45, 0.5, 0.62);
      if (tar > asphalt) (asphalt = 1.0, paving = diffuseColor.rgb * vec3(0.31, 0.3, 0.29)); // the paths' asphalt, a paler fill than the roads'
      #endif
      diffuseColor.rgb = mix(diffuseColor.rgb, paving, lifeGrass);
      if (cfSatOn > 0.5 && cfSatPaved > 0.0) {
        vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
        // up close the fills keep the edges the aerial blurs, asphalt stays dark enough for its paint to show, and paint has no aerial on it
        float fade = lifeIsPaint(lifeBase) > 0.5 ? 1.0 : mix(cfSatFade, 0.75, asphalt);
        float satK = cfSatCover(p, satUv) * cfSatPaved * (1.0 - fade * near);
        if (satK > 0.0) {
          vec3 satC = cfSatSample(p, satUv);
          #ifdef LIT
          // its broad colour alone: up close its smears are no part of the paving
          if (close > 0.0) satC = mix(satC, cfSatSoft(p, satC), 0.85 * close), satK *= 1.0 - 0.45 * (1.0 - tar) * close;
          // a path is a few pixels of the photo, mixed with the lawn beside it, and is lost on straw: from afar it keeps its own concrete
          satK *= 1.0 - 0.65 * (1.0 - asphalt) * (1.0 - close) * (1.0 - smoothstep(900.0, 2200.0, lifeFar));
          #endif
          satC = cfSatSeason(satC, lifeGreen);
          #ifdef LIT
          // the shadows of the hour it was taken lie in the photo as soft stains, under those of the hour shown: its brightness goes to that of
          // the paving round it, or to the fill's where all of that is in shade
          float even = 1.0 - smoothstep(900.0, 2200.0, lifeFar);
          if (even > 0.0) {
            const vec3 k = vec3(0.2126, 0.7152, 0.0722);
            vec3 round = cfSatSoft(p, satC), fill = 0.85 * diffuseColor.rgb;
            if (dot(round, k) < dot(fill, k)) round = fill;
            float own = dot(round, k) / max(dot(satC, k), 0.02);
            satC = mix(satC * mix(1.0, clamp(own, 0.6, 4.0), 0.75 * even), round, even * smoothstep(1.1, 2.0, own));
          } // shade is blue too: none of its colour stays
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, satC, satK * lifeGrass);
        }
      }
      if (lifeIsSlab(lifeBase) > 0.5) diffuseColor.rgb *= mix(1.0, lifeBands(vLifeW.xz, lifeDx, lifeDy), lifeGrass);
      #ifdef LIT
      if (slab > 0.5) {
        diffuseColor.rgb *= laidTone;
      } else if (tar > 0.5) {
        diffuseColor.rgb = mix(diffuseColor.rgb, 1.45 * vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))) * vec3(1.01, 1.0, 0.97) / WHITE, 0.35 + 0.55 * close); // old asphalt is a pale grey, a little warm in the sun: #948c7f on the city's aerial
        diffuseColor.rgb *= laidTone;
        if (lifeFar < 80.0) lifeTarmac(p, lifePx, 1.0 - smoothstep(45.0, 80.0, lifeFar), diffuseColor.rgb, lifeSlope);
      } else if (paint > 0.5) {
        if (lifeIsWorn(lifeBase) > 0.5 && lifeFar < 80.0) lifeWornPaint(p, 1.0 - smoothstep(45.0, 80.0, lifeFar), diffuseColor.rgb, lifeSlope);
      } else if (lifeIsLoose(lifeBase) > 0.5) {
        if (lifeFar < 80.0) lifeGravel(p, 1.0 - smoothstep(45.0, 80.0, lifeFar), diffuseColor.rgb, lifeSlope);
      } else
      #endif
      if (near > 0.0) diffuseColor.rgb *= 1.0 + lifeGrass * near * mix(0.35, 0.8, asphalt) * (lifeGrain(p, lifePx) - 0.5);
      if (lifeGrit > 0.0) {
        // the winter's sanding gravel, dusty grey-buff (#a59a86), in patches the tyres and the wind left
        // warped, rotated incommensurate scales so the patches never line up into a visible repeat
        vec2 gw = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 61.0 + 0.17).rg - 0.5;
        float g1 = lifeN(mat2(0.94, 0.34, -0.34, 0.94) * p / 17.3 + 1.2 * gw).r;
        float g2 = lifeN(mat2(0.42, -0.91, 0.91, 0.42) * p / 7.1 - 1.5 * gw + 0.8 * vec2(g1 - 0.5, 0.5 - g1)).g;
        float g = 0.6 * g1 + 0.4 * g2;
        float sand = lifeGrit * 0.5 * smoothstep(0.44, 0.64, g);
        #ifdef LIT
        if (lifeFar < 80.0) { // grain by grain near the eye
          vec4 grain = lifeStones(p.yx * 1.1);
          sand *= mix(1.0, 1.7 * smoothstep(0.46, 0.62, 0.5 * (grain.a + grain.b)), 1.0 - smoothstep(45.0, 80.0, lifeFar));
        } else sand *= 1.0 - 0.6 * smoothstep(80.0, 300.0, lifeFar); // the grains near the eye cover less than the patches they lie in
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.3, 0.21), sand);
      }
      #ifdef LIT
      if (paint < 0.5) diffuseColor.rgb *= lifeDetail(p, lifeFar, 0.7, 40.0) * (1.0 + 0.08 * smoothstep(25.0, 70.0, lifeFar) * lifeSpeck(p, lifePx));
      #endif
      diffuseColor.rgb = cfSatLit(diffuseColor.rgb);
      #ifdef LIT
      if (lifeSoaked > 0.0) {
        lifeMirrored = lifeWetted(p, vLifeW, normalize(vLifeW - cameraPosition), slab > 0.5 ? 0.85 : asphalt > 0.5 ? 1.0 : paint > 0.5 ? 0.9 : 0.3, slabLow, lifeFar, lifePx, diffuseColor.rgb, lifeSlope);
      }
      #ifdef LIFE_SNOW
      lifeMirrored *= 1.0 - lifeSnowK, lifeSlope *= 1.0 - lifeSnowK;
      #endif
      #endif
      #ifdef LIFE_SNOW
      }
      #endif
    }
    #ifdef LIT
    normal = normalize(normal - mat3(viewMatrix) * vec3(lifeSlope.x, 0.0, lifeSlope.y));
    totalEmissiveRadiance += lifeMirrored;
    #endif
    #ifdef LIFE_SNOW
    }
    #endif
    #endif`);
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", `#if defined( GROUND ) && defined( LIT ) && NUM_DIR_LIGHTS > 0
    if (lifeGrass > 0.0 && lifeIsSoft(lifeBase) > 0.5) reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * RECIPROCAL_PI * ${STANDING}
    #ifdef LIFE_SNOW
    * (1.0 - lifeSnowK)
    #endif
    ;
    #endif
    #include <lights_fragment_end>`);
  }));
}

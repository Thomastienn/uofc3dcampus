// The sun's second, finer shadow square round a walker (high only): 1.4 cm a texel in place of 6. It lies in one texture with the big one, as
// materials have no texture unit left for another, and each is drawn again on its own. What shows of it is a window round the eye that
// fades at its rim and moves with every frame, always inside what is drawn: so nothing is seen of a redraw. Its shader code is long and in every
// lit material, so shadows.ts fetches this only on high, and a shader has the code only while it is on: see `lamp`.
// From the map's height the same strip of texture holds the wide square instead: the streets around campus, past the big square's edge.
import * as THREE from "three";
import { ShaderChunk, ShaderLib, UniformsLib } from "three"; // taken out of THREE, they would bring all of three.js into the start script
import type { Fit } from "./shadows.ts";

/** Half its size along the light's level axis and its other one, m; m the eye goes before it is drawn again; how far ahead of the eye its middle is. */
const HALF = { u: 28, v: 14 }, KEEP = { u: 4, v: 2 }, AHEAD = 12;
/** The wide square, over the houses and trees around campus: its middle on the map, and half its size, a metre or so a texel. */
const WIDE = { x: -250, z: 300, u: 1900, v: 1500 };
/** The big square's height in the texture is 1; this one's is as wide, and this high. */
const HIGH = HALF.v / HALF.u, ALL = 1 + HIGH;
/** Eye heights (m) it shows from, and fully from. */
const FADE = { from: 14, full: 9 };
/** m a surface is held off its own shadow, and in the wide square. */
const BIAS = 0.02, WIDE_BIAS = 1.2;
/** How much wider an edge gets per m from its caster (the sun is a disc), as a radius, and the widest, m. */
const WIDEN = 0.0048, WIDEST = 0.065;

/** What the shader reads: [0] near = big * xy + zw; [1] the window's middle and 1 / half its size; [2] depth offset, depth per m towards the sun,
 *  texture units per m across and up; [3] on, the big square's share of the texture's height, how much the near one shows, 1 where the wide one is in its place. A plain array, as three
 *  hands those to every material uncopied. */
export const nearU = new Float32Array(16);

for (const { uniforms } of [...Object.values(ShaderLib), { uniforms: UniformsLib.lights as Record<string, THREE.IUniform> }])
  if ("directionalLightShadows" in uniforms) uniforms.cfNear = { value: nearU };

/** n points spread evenly over a disc of radius r, for a loop unrolled by hand: no sines, and no turning per pixel, which shows as dots. */
const disc = (n: number, r = 1, turn = 0) => Array.from({ length: n }, (_, i) => {
  const l = r * Math.sqrt((i + 0.5) / n), a = turn + i * 2.39996;
  return `vec2(${(l * Math.cos(a)).toFixed(4)}, ${(l * Math.sin(a)).toFixed(4)})`;
});
const taps = (at: string[], f: (o: string) => string) => at.map(f).join(" + ");
/** Where to look for a caster: at the spot itself, so a rail is not missed, and as far off as the widest edge reaches. */
const LOOK = [...disc(4, 0.022), ...disc(4, WIDEST * 1.05, 0.6)];
const FAR = disc(12);

const chunk = ShaderChunk.shadowmap_pars_fragment;
const own = chunk.match(/float getShadow\( sampler2DShadow [^)]*\) \{/)?.[0];
if (!own) throw new Error("three changed getShadow: see nearShadow.ts");
ShaderChunk.shadowmap_pars_fragment = `${chunk.replace(own, `#ifdef USE_LIGHT_PROBES
    uniform vec4 cfNear[ 4 ];
    /** Share of the sun at p in the near square, its edge sharp by the caster and wider away from it; least: its least softness, m. */
    float cfNearSun( sampler2DShadow map, vec3 p, float least ) {
      vec2 m = cfNear[2].zw;
      vec4 a = vec4( ${LOOK.slice(0, 4).map((o) => `texture( map, p + vec3( m * ${o}, 0.0 ) )`).join(", ")} );
      vec4 b = vec4( ${LOOK.slice(4).map((o) => `texture( map, p + vec3( m * ${o}, 0.0 ) )`).join(", ")} );
      float lit = dot( a + b, vec4( 1.0 ) );
      if ( lit < 0.01 ) return 0.0;
      if ( lit > 7.99 ) return 1.0;
      // how far the casters are: which of them still stand in the way 2 m and 8 m up towards the sun
      float up = cfNear[2].y, high = 8.0 - ( ${taps([...LOOK.slice(0, 1), ...LOOK.slice(4)], (o) => `texture( map, p + vec3( m * ${o}, 2.0 * up ) )`)} ) * 1.6;
      float top = 8.0 - ( ${taps([...LOOK.slice(0, 1), ...LOOK.slice(4)], (o) => `texture( map, p + vec3( m * ${o}, 8.0 * up ) )`)} ) * 1.6;
      float r = max( least, min( ${WIDEST}, ${WIDEN} * ( 1.0 + ( 4.0 * high + 9.0 * top ) / ( 8.0 - lit ) ) ) );
      m *= r;
      return ( ${taps(disc(16), (o) => `texture( map, p + vec3( m * ${o}, 0.0 ) )`)} ) / 16.0;
    }
    /** The same for the big square: one softness; r: its radius in texture units, top: where the square ends. */
    float cfFarSun( sampler2DShadow map, vec3 p, vec2 r, float top ) {
      #define cfFarTap( o ) texture( map, vec3( p.x + r.x * o.x, min( p.y + r.y * o.y, top ), p.z ) )
      float lit = ${taps(FAR.slice(8), (o) => `cfFarTap( ${o} )`)} + cfFarTap( ${FAR[0]} );
      if ( lit < 0.01 ) return 0.0;
      if ( lit > 4.99 ) return 1.0;
      return ( lit + ${taps(FAR.slice(1, 8), (o) => `cfFarTap( ${o} )`)} ) / 12.0;
    }
    /** m a level roof is held off its own shadow besides: under a low sun its depth changes by more than the bias from texel to texel, and it
     *  lay in stripes. The ground throws none, so it keeps the shadows of what is small. c: in the big square, perM: its texture units per m, reach: what the taps and a texel span, m. */
    float cfLevel( vec3 c, vec2 perM, float reach ) {
      #ifdef GROUND
      return 0.0;
      #else
      vec3 dx = dFdx( c ), dy = dFdy( c );
      float det = dx.x * dy.y - dx.y * dy.x;
      vec2 tilt = abs( vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) * perM / ( abs( det ) > 1e-14 ? det : 1e-14 ) / cfNear[2].y );
      return tilt.x < 0.1 ? min( tilt.y, 5.0 ) * reach * cfNear[2].y : 0.0;
      #endif
    }
    float cfSunLit( sampler2DShadow map, float size, float bias, float radius, vec3 c ) {
      vec2 n = c.xy * cfNear[0].xy + cfNear[0].zw, off = abs( n - cfNear[1].xy ) * cfNear[1].zw;
      float near = cfNear[3].z * ( 1.0 - smoothstep( 0.72, 1.0, max( off.x, off.y ) ) ), top = cfNear[3].y, lit = 1.0;
      vec2 perM = cfNear[2].zw / vec2( 1.0, 1.0 - top ) / cfNear[0].xy;
      // no edge is finer than a pixel, or than 1.3 texels, under which a wire turns into dashes
      vec2 px = fwidth( n ) * vec2( ${(2 * HALF.u).toFixed(1)}, ${(2 * HALF.v).toFixed(1)} );
      if ( near < 1.0 && all( greaterThanEqual( c.xy, vec2( 0.0 ) ) ) && all( lessThanEqual( c, vec3( 1.0 ) ) ) )
        lit = cfFarSun( map, vec3( c.x, c.y * top, c.z + bias + cfLevel( c, perM, ( radius + 1.0 ) / ( size * perM.x ) ) ), radius / size * vec2( 1.0, top ), top - 0.5 * top / size );
      else if ( cfNear[3].w > 0.0 && all( greaterThan( n, vec2( 0.005 ) ) ) && all( lessThan( n, vec2( 0.995 ) ) ) ) {
        float level = cfLevel( c, perM, 2.0 / ( size * cfNear[2].z ) );
        lit = ( ${taps(["vec2(0.9, 0.3)", "vec2(-0.3, 0.9)", "vec2(-0.9, -0.3)", "vec2(0.3, -0.9)"], (o) => `texture( map, vec3( vec2( n.x, top + n.y * ( 1.0 - top ) ) + ${o} / size * vec2( 1.0, top ), c.z + cfNear[2].x + level ) )`)} ) * 0.25; // a texel is a metre or so: no more taps show
      }
      if ( near > 0.0 ) lit = mix( lit, cfNearSun( map, vec3( n.x, top + n.y * ( 1.0 - top ), c.z + cfNear[2].x ), max( min( 0.6 * max( px.x, px.y ), 0.06 ), ${(2.6 * HALF.u).toFixed(1)} / size ) ), near );
      return lit;
    }
    #endif
    ${own}
      #ifdef USE_LIGHT_PROBES
      if ( cfNear[3].x > 0.0 ) return mix( 1.0, cfSunLit( shadowMap, shadowMapSize.x, shadowBias * sign( - cfNear[2].y ), shadowRadius, shadowCoord.xyz ), shadowIntensity );
      #endif
`)}
#undef USE_LIGHT_PROBES
`; // undef: nothing after this adds the light of `lamp`, which is black

/** What three's shadow maps ask of a light's shadow for each part of its texture. */
interface Parts { _frameExtents: THREE.Vector2; getViewportCount(): number; getViewport(i: number): THREE.Vector4; getCamera(i?: number): THREE.Camera; getFrustum(i?: number): THREE.Frustum }
interface Part { camera: THREE.OrthographicCamera; frustum: THREE.Frustum; at: THREE.Vector4 }

export function nearShadow(renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight) {
  const { shadow } = sun, parts = shadow as unknown as Parts, aim = shadow.updateMatrices, { shadowMap } = renderer;
  const big: Part = { camera: shadow.camera, frustum: shadow.getFrustum(), at: new THREE.Vector4(0, 0, 1, 1) };
  const near: Part = { camera: new THREE.OrthographicCamera(-HALF.u, HALF.u, HALF.v, -HALF.v), frustum: new THREE.Frustum(), at: new THREE.Vector4(0, 1, 1, HIGH) };
  // three says so only as it first draws the shadows, after their matrices are made: until the next refit every roof lay in its own shade
  for (const { camera } of [big, near]) Object.assign(camera, { _reversedDepth: renderer.capabilities.reversedDepthBuffer });
  let on = false, drawn: Part[] = [big];
  /** Shines nothing: the app has no other light probe, so while this one shows, three builds every lit shader with USE_LIGHT_PROBES, and without it after. */
  const lamp = new THREE.LightProbe();
  lamp.visible = false;
  sun.add(lamp);
  /** Its middle, and whether it must be drawn again (ask), is drawn this frame (due), was ever drawn since it went on (known). */
  const mid = new THREE.Vector3();
  let ask = false, due = false, known = false, wide = false, moved = false;
  const focus = new THREE.Vector3(), look = new THREE.Vector3(), d = new THREE.Vector3(), vp = new THREE.Matrix4();

  /** three asks this first, once each time it draws the shadows: what is drawn now. Others ask for all by needsUpdate; the near one alone goes by autoUpdate. */
  parts.getViewportCount = () => {
    const all = !on || shadowMap.needsUpdate;
    drawn = [...(all ? [big] : []), ...(due ? [near] : [])];
    if (on) ask = all && !due && !(wide && moved); // what changed for the big one shows in the near one a frame later, so no frame pays for both
    if (on) due = shadowMap.autoUpdate = false;
    return drawn.length;
  };
  parts.getViewport = (i) => drawn[i].at;
  parts.getCamera = (i = 0) => drawn[i].camera;
  parts.getFrustum = (i = 0) => drawn[i].frustum;
  shadow.updateMatrices = (light, camera?: THREE.Camera) => {
    if (drawn.includes(big)) (aim as (l: THREE.Light, c?: THREE.Camera) => void).call(shadow, light, camera);
    if (!on) return;
    const { map, mapSize: { x: w } } = shadow, one = drawn.length < 2 ? drawn[0] : null; // the clear keeps to the part that is drawn
    map!.scissorTest = true;
    map!.scissor.set(0, one ? one.at.y * w : 0, w, (one ? one.at.w : ALL) * w);
  };

  /** The texture for both. three would give it four colour channels nobody reads; one takes a quarter of the memory. */
  function texture() {
    const { x: w } = shadow.mapSize, h = w * ALL, map = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat });
    const depth = (map.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType));
    depth.compareFunction = renderer.capabilities.reversedDepthBuffer ? THREE.GreaterEqualCompare : THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    shadow.camera.updateProjectionMatrix();
    return map;
  }

  return {
    /** Both squares in one texture, or three's plain one. */
    set(yes: boolean) {
      if (on === yes) return void (on && !shadow.map && ((shadow.map = texture()), (known = false)));
      on = lamp.visible = yes;
      parts._frameExtents.set(1, on ? ALL : 1);
      shadow.map?.dispose();
      shadow.map = on ? texture() : null;
      nearU.fill(0);
      drawn = [big];
      ask = due = known = shadowMap.autoUpdate = false;
      shadowMap.needsUpdate = true;
    },
    /** The sun turned: what is drawn no longer fits. */
    turned: () => void (known = false),
    /** Every frame, once the big square lies at f: u, v, dir: the light's axes; back: m its camera stands off; gy: the ground under the eye;
     *  refit: the shadows are drawn again only as the big square moved, which leaves the wide one as it is.
     *  True when a frame must be drawn for it. */
    frame(f: Fit, u: THREE.Vector3, v: THREE.Vector3, dir: THREE.Vector3, back: number, camera: THREE.Camera, gy: number, refit = false) {
      if (!on) return false;
      moved = refit;
      const size = shadow.mapSize.x, texel = (2 * HALF.u) / size, eye = camera.position;
      const shows = THREE.MathUtils.clamp((FADE.from - (eye.y - gy)) / (FADE.from - FADE.full), 0, 1);
      if (wide !== !shows) (wide = !shows), (known = false);
      camera.getWorldDirection(look).setY(0).normalize();
      if (wide) focus.set(WIDE.x, f.y, WIDE.z);
      else focus.set(eye.x + look.x * AHEAD, gy + 1.5, eye.z + look.z * AHEAD); // 1.5: what stands there counts too
      const off = () => wide ? 0 : (d.copy(focus).sub(mid), Math.max(Math.abs(d.dot(u)) / KEEP.u, Math.abs(d.dot(v)) / KEEP.v));
      if (!known || (!shadowMap.needsUpdate && (ask || off() > 1))) {
        // whole texels, so a shadow's edge stays where it was
        mid.copy(focus);
        if (!wide) for (const axis of [u, v]) mid.addScaledVector(axis, Math.round(focus.dot(axis) / texel) * texel - focus.dot(axis));
        const { camera: c } = near, { u: w, v: h } = wide ? WIDE : HALF;
        Object.assign(c, { left: -w, right: w, top: h, bottom: -h });
        (c.near = 1), (c.far = 2 * back);
        c.position.copy(mid).addScaledVector(dir, back);
        c.lookAt(mid);
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        near.frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
        due = known = shadowMap.autoUpdate = true;
        ask = false;
      }
      nearU.set(places(f, mid, focus, u, v, dir, back, renderer.capabilities.reversedDepthBuffer, wide));
      nearU[14] = known && off() <= 1.5 ? shows : 0;
      return due || !known || ask;
    },
  };
}

/** What the shader reads, for the big square at f and the near one (or the wide one) at mid, showing round focus. */
export function places(f: Fit, mid: THREE.Vector3, focus: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, dir: THREE.Vector3, back: number, reversed: boolean, wide = false) {
  const half = wide ? WIDE : HALF;
  const from = new THREE.Vector3(f.x, f.y, f.z).sub(mid), at = focus.clone().sub(mid);
  const x = f.r / half.u, y = f.r / half.v, up = (reversed ? 1 : -1) / (2 * back - 1);
  return [
    x, y, 0.5 - 0.5 * x + from.dot(u) / (2 * half.u), 0.5 - 0.5 * y + from.dot(v) / (2 * half.v),
    0.5 + at.dot(u) / (2 * HALF.u), 0.5 + at.dot(v) / (2 * HALF.v), (2 * HALF.u) / (HALF.u - 1.5 * KEEP.u), (2 * HALF.v) / (HALF.v - 1.5 * KEEP.v),
    (from.dot(dir) + (wide ? WIDE_BIAS : BIAS)) * up, up, 1 / (2 * half.u), HIGH / ALL / (2 * half.v),
    1, 1 / ALL, 0, +wide,
  ];
}

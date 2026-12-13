// Streams the prepared files straight to the GPU, so the page never holds a full copy of the photos in RAM.
// Textures are bound through three's state, as the app draws frames between two strips.
import * as THREE from "three";

export const stats = { bytes: 0, gpu: 0, label: "" };
/** Bytes of all files together, for progress. */
export const TOTAL = 2.2e9;
/** Where the files are, and the app's own (models.json, models/, terrain.json, images/). files: of parts.json (build/pack.mjs) when they are packed. */
export const from = { base: "data/", app: "data/app/", files: null };

const get = async (name, o) => {
  const r = await fetch(from.base + name, o);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r;
};
/** A zipped part's bytes, unpacked in a worker of its own. */
const unzip = (name) => new Promise((ok, no) => {
  const w = new Worker(new URL("./unzip.js", import.meta.url), { type: "module" }), end = (f, v) => (w.terminate(), f(v));
  w.onmessage = ({ data }) => (data.error ? end(no, new Error(data.error)) : end(ok, new Uint8Array(data.b)));
  w.onerror = (e) => end(no, new Error(`${name}: ${e.message}`));
  w.postMessage(new URL(from.base + name, location.href).href); // a worker's own address is another
});
/** A packed file's parts as one stream, two more parts under way while one is used. */
function joined(name, [n, zipped]) {
  let i = 0, reader;
  const ask = () => {
    const p = i < n ? (zipped ? unzip : get)(`${name}.${i++}.bin`) : null;
    p?.catch(() => {}); // told when its turn comes
    return p;
  };
  const next = [ask(), ask()];
  return new ReadableStream({
    async pull(out) {
      for (;;) {
        if (!reader) {
          const part = next.shift();
          if (!part) return out.close();
          const got = await part;
          next.push(ask());
          if (zipped) return out.enqueue(got);
          reader = got.body.getReader();
        }
        const { done, value } = await reader.read();
        if (!done) return out.enqueue(value);
        reader = null;
      }
    },
  }, { highWaterMark: 0 });
}

/** Reads a file in exact byte counts. */
export class Cursor {
  static async open(name) {
    const pack = from.files?.[name], r = pack ? null : await get(name);
    stats.label = name;
    const c = new Cursor();
    c.reader = (r ? r.body : joined(name, pack)).getReader();
    c.rest = new Uint8Array(0);
    c.pos = 0;
    return c;
  }
  async read(n) {
    const out = new Uint8Array(n);
    let k = 0;
    while (k < n) {
      if (!this.rest.length) {
        const { done, value } = await this.reader.read();
        if (done) throw new Error("file ended early");
        this.rest = value;
        stats.bytes += value.length;
      }
      const m = Math.min(n - k, this.rest.length);
      out.set(this.rest.subarray(0, m), k);
      this.rest = this.rest.subarray(m);
      k += m;
    }
    this.pos += n;
    return out;
  }
}

/** three forgets reversed depth when its state is reset. */
function reset(renderer) {
  renderer.resetState();
  renderer.state.buffers.depth.setReversed(true);
  renderer.state.buffers.depth.setClear(1);
}

export const json = async (name, base = from.base) => {
  const r = await fetch(base + name);
  if (!r.headers.get("content-type")?.includes("json")) throw new Error(`${base}${name} is missing.`); // the app's server answers with its page instead
  return r.json();
};
export const bytes = async (name) => {
  const pack = from.files?.[name], b = await (pack ? new Response(joined(name, pack)) : await get(name)).arrayBuffer();
  stats.label = name;
  stats.bytes += b.byteLength;
  return b;
};

/** BC7 photo with its mip chain, uploaded in strips. skip: leave out that many of the sharpest levels. */
export async function bc7(renderer, name, meta, { srgb = true, repeat = false, skip = 0 } = {}) {
  const gl = renderer.getContext();
  const fmt = 0x8e8c + (srgb ? 1 : 0); // BPTC unorm / sRGB
  const tex = gl.createTexture();
  const lv = meta.levels.slice(skip);
  const cur = await Cursor.open(`${name}.bc7`);
  while (cur.pos < lv[0][2]) await cur.read(Math.min(1 << 22, lv[0][2] - cur.pos));
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, lv.length, fmt, lv[0][0], lv[0][1]);
  for (let l = 0; l < lv.length; l++) {
    const [w, h] = lv[l];
    const row = Math.ceil(w / 4) * 16;
    const rows = Math.ceil(h / 4);
    for (let y = 0; y < rows; y += 64) {
      const n = Math.min(64, rows - y);
      const data = await cur.read(n * row);
      renderer.state.bindTexture(gl.TEXTURE_2D, tex);
      gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, y * 4, w, Math.min(n * 4, h - y * 4), fmt, data);
    }
  }
  params(gl, gl.TEXTURE_2D, repeat, gl.LINEAR_MIPMAP_LINEAR);
  stats.gpu += lv.reduce((a, b) => a + b[3], 0);
  reset(renderer);
  return new THREE.ExternalTexture(tex);
}

/** Same-size BC7 files as the layers of one array texture. */
export async function bc7Array(renderer, names, metas, srgb) {
  const gl = renderer.getContext();
  const fmt = 0x8e8c + (srgb ? 1 : 0);
  const lv = metas[0].levels;
  const data = await Promise.all(names.map((n) => bytes(`${n}.bc7`)));
  const tex = gl.createTexture();
  renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv.length, fmt, lv[0][0], lv[0][1], names.length);
  data.forEach((d, i) => lv.forEach(([w, h, o, s], l) => gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, i, w, h, 1, fmt, new Uint8Array(d, o, s))));
  params(gl, gl.TEXTURE_2D_ARRAY, true, gl.LINEAR_MIPMAP_LINEAR);
  stats.gpu += data.reduce((a, d) => a + d.byteLength, 0);
  reset(renderer);
  const t = new THREE.ExternalTexture(tex);
  t.isArrayTexture = true;
  return t;
}

function params(gl, target, repeat, min) {
  const a = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, repeat || target === gl.TEXTURE_2D_ARRAY ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, repeat || target === gl.TEXTURE_2D_ARRAY ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameterf(target, a.TEXTURE_MAX_ANISOTROPY_EXT, 16);
}

/** Sky panorama, packed float, seven mips. */
export async function sky(renderer) {
  const gl = renderer.getContext();
  const cur = await Cursor.open("sky.r11");
  const tex = gl.createTexture();
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 7, gl.R11F_G11F_B10F, 8192, 2112);
  for (let l = 0, w = 8192, h = 2112; l < 7; l++, w /= 2, h /= 2) {
    const d = await cur.read(w * h * 4);
    renderer.state.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, l, 0, 0, w, h, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, new Uint32Array(d.buffer));
    stats.gpu += w * h * 4;
  }
  params(gl, gl.TEXTURE_2D, false, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  reset(renderer);
  return new THREE.ExternalTexture(tex);
}

const drop = (t) => {
  t.onUpdate = () => (t.image.data = null); // the GPU has it now
};

/** Plain 2D data: "rgba" bytes or "rg16f". */
export async function map2d(name, n, mips = false) {
  const b = await bytes(name);
  const half = name.endsWith("16f");
  const t = new THREE.DataTexture(half ? new Uint16Array(b) : new Uint8Array(b), n, n, half ? THREE.RGFormat : THREE.RGBAFormat, half ? THREE.HalfFloatType : THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = mips;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  stats.gpu += b.byteLength * (mips ? 4 / 3 : 1);
  drop(t);
  return t;
}

export async function map3d(name, w, h, d) {
  const b = await bytes(name);
  const half = name.endsWith("16f");
  const t = new THREE.Data3DTexture(half ? new Uint16Array(b) : new Uint8Array(b), w, h, d);
  t.format = THREE.RGBAFormat;
  t.type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  stats.gpu += b.byteLength;
  drop(t);
  return t;
}

/** One mesh per tile. The tile's range lives in the mesh matrix, its uv range in a one-instance attribute. drop(x, y): leave out
 *  building triangles centred there. */
export async function tiles(make, drop) {
  const man = await json("mesh.json");
  const cur = await Cursor.open("mesh.bin");
  const free = function () {
    this.array = null;
  };
  for (const m of man) {
    const g = new THREE.InstancedBufferGeometry();
    g.instanceCount = 1;
    const part = async (off, n, size, T, norm) => {
      if (off > cur.pos) await cur.read(off - cur.pos);
      const a = new THREE.BufferAttribute(new T((await cur.read(n * size * T.BYTES_PER_ELEMENT)).buffer), size, norm);
      a.onUpload(free);
      return a;
    };
    g.setAttribute("position", await part(m.v[0], m.nv, 4, Uint16Array, true));
    g.setAttribute("uv", await part(m.v[1], m.nv, 2, Uint16Array, true));
    g.setAttribute("normal", await part(m.v[2], m.nv, 4, Int8Array, true));
    g.setAttribute("color", await part(m.v[3], m.nv, 4, Uint8Array, true));
    const ix = await part(m.i, m.ni, 1, Uint32Array, false);
    if (drop && m.g.startsWith("inner")) cut(ix, g.attributes.position.array, m, drop);
    g.setIndex(ix);
    g.setAttribute("aUv", new THREE.InstancedBufferAttribute(new Float32Array([...m.tlo, ...m.tsz]), 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.8661);
    stats.gpu += m.nv * 20 + m.ni * 4;
    const o = make(m.g, g);
    o.position.set(...m.lo);
    o.scale.set(...m.sz);
    o.updateMatrix();
    o.matrixAutoUpdate = false;
    o.userData.group = m.g;
  }
}

/** Removes the triangles of an index whose centre `drop` picks. */
function cut(ix, p, m, drop) {
  const a = ix.array, at = (i, k) => m.lo[k] + (m.sz[k] * (p[a[i] * 4 + k] + p[a[i + 1] * 4 + k] + p[a[i + 2] * 4 + k])) / 3 / 65535;
  let n = 0;
  for (let i = 0; i < a.length; i += 3) if (!drop(at(i, 0), at(i, 1))) a[n++] = a[i], a[n++] = a[i + 1], a[n++] = a[i + 2];
  ix.array = a.slice(0, n);
  ix.count = n;
}

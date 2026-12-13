// Streams the prepared files straight to the GPU, so the page never holds a full copy of the photos in RAM.
// Textures are bound through three's state, as the app draws frames between two strips.
import * as THREE from "three";

export const stats = { bytes: 0, gpu: 0, label: "" };
/** Bytes of all files together, for progress. */
export const total = (lite) => (lite ? 1.2e9 : 1.97e9);
/** Where the files are, and the app's own (models.json, models/, terrain.json, images/). files: of parts.json (build/pack.mjs) when they are packed. */
export const from = { base: "data/", app: "data/app/", files: null };

const STRIP = 1 << 22; // bytes sent to the GPU at a time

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

/** Reads a file in exact byte counts. at: the first byte wanted. */
export class Cursor {
  static async open(name, at = 0) {
    const pack = from.files?.[name], r = pack ? null : await get(name, at ? { headers: { Range: `bytes=${at}-` } } : undefined);
    stats.label = name;
    const c = new Cursor();
    c.reader = (r ? r.body : joined(name, pack)).getReader();
    c.rest = new Uint8Array(0);
    c.pos = r?.status === 206 ? at : 0; // a server without ranges sends the whole file
    await c.skip(at - c.pos);
    return c;
  }
  /** Fills `out`, which may be used again for the next part. */
  async read(out) {
    await this.take(out.length, (part, k) => out.set(part, k));
    return out;
  }
  skip(n) {
    return this.take(n, () => {});
  }
  async take(n, use) {
    let k = 0;
    while (k < n) {
      if (!this.rest.length) {
        const { done, value } = await this.reader.read();
        if (done) throw new Error("file ended early");
        this.rest = value;
        stats.bytes += value.length;
      }
      const m = Math.min(n - k, this.rest.length);
      use(this.rest.subarray(0, m), k);
      this.rest = this.rest.subarray(m);
      k += m;
    }
    this.pos += n;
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
export async function bc7(renderer, name, meta, { srgb = true, repeat = false, skip = 0, anisotropy = 16 } = {}) {
  const gl = renderer.getContext();
  const fmt = 0x8e8c + (srgb ? 1 : 0); // BPTC unorm / sRGB
  const tex = gl.createTexture();
  const lv = meta.levels.slice(skip);
  const cur = await Cursor.open(`${name}.bc7`, lv[0][2]), strip = new Uint8Array(Math.ceil(lv[0][0] / 4) * 16 * 64);
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, lv.length, fmt, lv[0][0], lv[0][1]);
  for (let l = 0; l < lv.length; l++) {
    const [w, h] = lv[l];
    const row = Math.ceil(w / 4) * 16;
    const rows = Math.ceil(h / 4);
    for (let y = 0; y < rows; y += 64) {
      const n = Math.min(64, rows - y);
      const data = await cur.read(strip.subarray(0, n * row));
      renderer.state.bindTexture(gl.TEXTURE_2D, tex);
      gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, y * 4, w, Math.min(n * 4, h - y * 4), fmt, data);
    }
  }
  params(gl, gl.TEXTURE_2D, repeat, gl.LINEAR_MIPMAP_LINEAR, anisotropy);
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

function params(gl, target, repeat, min, anisotropy = 16) {
  const a = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, repeat || target === gl.TEXTURE_2D_ARRAY ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, repeat || target === gl.TEXTURE_2D_ARRAY ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameterf(target, a.TEXTURE_MAX_ANISOTROPY_EXT, anisotropy);
}

/** Sky panorama, packed float, seven mips. */
export async function sky(renderer) {
  const gl = renderer.getContext();
  const cur = await Cursor.open("sky.r11");
  const tex = gl.createTexture();
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 7, gl.R11F_G11F_B10F, 8192, 2112);
  for (let l = 0, w = 8192, h = 2112; l < 7; l++, w /= 2, h /= 2) {
    await strips(renderer, cur, tex, l, w, h, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, Uint32Array);
    stats.gpu += w * h * 4;
  }
  params(gl, gl.TEXTURE_2D, false, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  reset(renderer);
  return new THREE.ExternalTexture(tex);
}

/** Bytes as they are: the app's last upload may have left these on. */
function plainUpload(gl) {
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
}

/** One level of a texture with 4 bytes per pixel, uploaded a few rows at a time. T: the array type WebGL wants for `type`. */
async function strips(renderer, cur, tex, level, w, h, format, type, T) {
  const gl = renderer.getContext(), rows = Math.min(h, Math.floor(STRIP / (w * 4))), strip = new Uint8Array(rows * w * 4);
  for (let y = 0; y < h; y += rows) {
    const n = Math.min(rows, h - y);
    await cur.read(strip.subarray(0, n * w * 4));
    renderer.state.bindTexture(gl.TEXTURE_2D, tex);
    plainUpload(gl);
    gl.texSubImage2D(gl.TEXTURE_2D, level, 0, y, w, n, format, type, new T(strip.buffer, 0, (n * w * 4) / T.BYTES_PER_ELEMENT));
    reset(renderer);
  }
}

/** Plain 2D data: "rgba" bytes or "rg16f". */
export async function map2d(renderer, name, n, mips = false) {
  const gl = renderer.getContext(), half = name.endsWith("16f"), cur = await Cursor.open(name), tex = gl.createTexture();
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(n)) + 1 : 1, half ? gl.RG16F : gl.RGBA8, n, n);
  await strips(renderer, cur, tex, 0, n, n, half ? gl.RG : gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, half ? Uint16Array : Uint8Array);
  renderer.state.bindTexture(gl.TEXTURE_2D, tex);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  params(gl, gl.TEXTURE_2D, false, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, 1);
  stats.gpu += n * n * 4 * (mips ? 4 / 3 : 1);
  reset(renderer);
  return new THREE.ExternalTexture(tex);
}

export async function map3d(renderer, name, w, h, d) {
  const gl = renderer.getContext(), half = name.endsWith("16f"), cur = await Cursor.open(name), tex = gl.createTexture(), slice = new Uint8Array(w * h * (half ? 8 : 4));
  renderer.state.bindTexture(gl.TEXTURE_3D, tex);
  gl.texStorage3D(gl.TEXTURE_3D, 1, half ? gl.RGBA16F : gl.RGBA8, w, h, d);
  for (const k of ["MIN_FILTER", "MAG_FILTER"]) gl.texParameteri(gl.TEXTURE_3D, gl[`TEXTURE_${k}`], gl.LINEAR);
  for (const k of ["WRAP_S", "WRAP_T", "WRAP_R"]) gl.texParameteri(gl.TEXTURE_3D, gl[`TEXTURE_${k}`], gl.CLAMP_TO_EDGE);
  for (let z = 0; z < d; z++) {
    await cur.read(slice);
    renderer.state.bindTexture(gl.TEXTURE_3D, tex);
    plainUpload(gl);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, z, w, h, 1, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, half ? new Uint16Array(slice.buffer) : slice);
    reset(renderer);
  }
  stats.gpu += slice.length * d;
  const t = new THREE.Data3DTexture(null, w, h, d);
  renderer.properties.get(t).__webglTexture = tex; // ExternalTexture is for flat ones only
  return t;
}

/** One mesh per tile, each sent to the GPU as it arrives. The tile's range lives in the mesh matrix, its uv range in a one-instance
 *  attribute. drop(x, y): leave out building triangles centred there. */
export async function tiles(renderer, make, drop) {
  const gl = renderer.getContext(), man = await json("mesh.json"), cur = await Cursor.open("mesh.bin");
  const end = (m) => m.i + m.ni * 4, all = new ArrayBuffer(Math.max(...man.map((m) => end(m) - m.v[0])));
  const send = (target, data, type, size, count, norm) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    stats.gpu += data.byteLength;
    return new THREE.GLBufferAttribute(b, type, size, data.BYTES_PER_ELEMENT, count, norm);
  };
  for (const m of man) {
    const g = new THREE.InstancedBufferGeometry(), at = m.v.map((o) => o - m.v[0]);
    g.instanceCount = 1;
    await cur.skip(m.v[0] - cur.pos);
    await cur.read(new Uint8Array(all, 0, end(m) - m.v[0]));
    const pos = new Uint16Array(all, at[0], m.nv * 4);
    let ix = new Uint32Array(all, m.i - m.v[0], m.ni);
    if (drop && m.g.startsWith("inner")) ix = cut(ix, pos, m, drop);
    if (m.nv < 65536) ix = new Uint16Array(ix); // 65535 itself means "start again" to WebGL
    gl.bindVertexArray(null); // or the index buffer joins whatever was drawn last
    g.setAttribute("position", send(gl.ARRAY_BUFFER, pos, gl.UNSIGNED_SHORT, 4, m.nv, true));
    g.setAttribute("normal", send(gl.ARRAY_BUFFER, new Int8Array(all, at[2], m.nv * 4), gl.BYTE, 4, m.nv, true));
    if (m.g !== "ground" && m.g !== "far") { // the land's shader takes its colour from the photos alone
      g.setAttribute("uv", send(gl.ARRAY_BUFFER, new Uint16Array(all, at[1], m.nv * 2), gl.UNSIGNED_SHORT, 2, m.nv, true));
      g.setAttribute("color", send(gl.ARRAY_BUFFER, new Uint8Array(all, at[3], m.nv * 4), gl.UNSIGNED_BYTE, 4, m.nv, true));
    }
    g.setIndex(send(gl.ELEMENT_ARRAY_BUFFER, ix, ix.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 1, ix.length, false));
    reset(renderer);
    g.setAttribute("aUv", new THREE.InstancedBufferAttribute(new Float32Array([...m.tlo, ...m.tsz]), 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.8661);
    const o = make(m.g, g);
    o.position.set(...m.lo);
    o.scale.set(...m.sz);
    o.updateMatrix();
    o.matrixAutoUpdate = false;
    o.userData.group = m.g;
  }
}

/** The index without the triangles whose centre `drop` picks, in place. */
function cut(a, p, m, drop) {
  const at = (i, k) => m.lo[k] + (m.sz[k] * (p[a[i] * 4 + k] + p[a[i + 1] * 4 + k] + p[a[i + 2] * 4 + k])) / 3 / 65535;
  let n = 0;
  for (let i = 0; i < a.length; i += 3) if (!drop(at(i, 0), at(i, 1))) a[n++] = a[i], a[n++] = a[i + 1], a[n++] = a[i + 2];
  return a.subarray(0, n);
}

// A tiny protobuf wire-format reader (no schema, no dependencies), for the GTFS-Realtime feeds (realtime.ts).
// Pure, so the Worker, the viewer and the tests share it.

/** One field as read off the wire: its number, wire type and value. Varints are plain numbers (exact to 2^53, which every
 *  GTFS-RT time and id fits); fixed32 and fixed64 keep their raw bytes' views (read with f32 / f64), length-delimited the bytes. */
export interface Field { n: number; wire: number; v: number; lo?: number; bytes?: Uint8Array; at: number }

/** The fields of one message, in wire order, up to the first numbered `last` when given. Throws on a truncated or malformed buffer. */
export function fields(buf: Uint8Array, last?: number): Field[] {
  const out: Field[] = [];
  let i = 0;
  let lo = 0;
  const varint = () => {
    let v = 0, mul = 1;
    lo = 0;
    for (let k = 0; ; k++) {
      if (i >= buf.length) throw new Error("protobuf: truncated varint");
      const b = buf[i++];
      v += (b & 0x7f) * mul;
      if (k < 5) lo = (lo | ((b & 0x7f) << (7 * k))) >>> 0;
      if (b < 0x80) return v;
      mul *= 128;
      if (k >= 9) throw new Error("protobuf: varint too long");
    }
  };
  while (i < buf.length) {
    const key = varint(), n = Math.floor(key / 8), wire = key % 8, at = i;
    if (n === 0) throw new Error("protobuf: field 0");
    if (wire === 0) out.push({ n, wire, v: varint(), lo, at });
    else if (wire === 1 || wire === 5) {
      const len = wire === 1 ? 8 : 4;
      if (i + len > buf.length) throw new Error("protobuf: truncated fixed field");
      out.push({ n, wire, v: 0, bytes: buf.subarray(i, i + len), at });
      i += len;
    } else if (wire === 2) {
      const len = varint();
      if (i + len > buf.length) throw new Error("protobuf: truncated bytes");
      out.push({ n, wire, v: len, bytes: buf.subarray(i, i + len), at });
      i += len;
    } else throw new Error(`protobuf: wire type ${wire}`);
    if (n === last) break;
  }
  return out;
}

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
/** A fixed32 field as a float. */
export const f32 = (f: Field) => view(f.bytes!).getFloat32(0, true);
/** A fixed64 field as a double. */
export const f64 = (f: Field) => view(f.bytes!).getFloat64(0, true);
/** A varint field as a signed int32 (GTFS-RT delays): a negative one is sign-extended to 10 bytes on the wire, its low 32 bits
 *  hold the value. */
export const int = (f: Field) => (f.v >= 2 ** 31 ? f.lo! | 0 : f.v);
const utf8 = new TextDecoder();
/** A length-delimited field as UTF-8 text. */
export const str = (f: Field) => utf8.decode(f.bytes!);

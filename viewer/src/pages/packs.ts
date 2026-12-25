// Many small pictures in one file (data/cards/, by bake/cards.ts), as the host allows 20,000 files: a little-endian u32, the length of the JSON after it
// ({ name: [first byte after the JSON, length] }), then the pictures. Pure.

/** A name as a pack and a picture's address have it. */
export const slug = (name: string) => name.normalize("NFKD").replace(/[^\w]+/g, "_");

export function pack(pictures: ReadonlyMap<string, Uint8Array>): Uint8Array {
  const at: Record<string, [number, number]> = {};
  let end = 0;
  for (const [name, b] of pictures) (at[name] = [end, b.length]), (end += b.length);
  const head = new TextEncoder().encode(JSON.stringify(at)), out = new Uint8Array(4 + head.length + end);
  new DataView(out.buffer).setUint32(0, head.length, true);
  out.set(head, 4);
  for (const [name, b] of pictures) out.set(b, 4 + head.length + at[name][0]);
  return out;
}

/** The names of a pack's pictures. */
export const names = (file: Uint8Array): string[] => {
  const head = new DataView(file.buffer, file.byteOffset).getUint32(0, true);
  return Object.keys(JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + head))));
};

/** The picture called `name`; null for none. */
export function unpack(file: ArrayBuffer, name: string): Uint8Array<ArrayBuffer> | null {
  const head = new DataView(file).getUint32(0, true), at = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, head)));
  return Object.hasOwn(at, name) ? new Uint8Array(file, 4 + head + at[name][0], at[name][1]) : null;
}

// Studio layouts (local/refs/rooms/studio_music, studio_dance, design_studio NOTES.md): music chairs in arcs facing the
// teacher with stands, pianos; dance mirrors and barres; drafting rooms' layout tables. Generic photos, nothing measured.
import { overlap, type Rect } from "../roomProps.ts";
import { rect } from "./front.ts";
import { OFF, onWall, type Fixture } from "./kit.ts";
import { CHAIR, type Layout, type Piece, type Seat } from "./rows.ts";

const PITCH = 0.6; // m, chair centres along an arc
const SPREAD = 1.2; // rad, an arc's half angle at most
const STAND = { w: 0.5, d: 0.37 }; // rm_stand, its footprint (z -0.13..0.185) widened to sit centred on the origin
const READ = 0.6; // m, stand in front of its reader's chair centre
const TEACHER = 1.2; // m, the teacher's (conductor's) place off the front wall
const PIECE = 2.0; // m, rm_mirror and rm_barre width
const BARRE = 0.9; // m of barre per dancer

/** Chairs in arcs facing a point `front` off the front wall, the first `r0` from it, then `row` apart; a stand in front of
 * every `per` chairs (0: none). The inner arc first, each from the middle out. */
export const arcs = (front: number, r0: number, row: number, per: number): Layout => (f, cap, fits) => {
  const cv = f.d / 2 - front, out: Seat[] = [], stands: Rect[] = [];
  for (let r = r0; out.length < cap && r < Math.hypot(f.w / 2, f.d); r += row) {
    const n = Math.floor((2 * SPREAD * r) / PITCH) + 1, arc: (Seat & { a: number })[] = [];
    const at = (a: number, rr: number, w: number, d: number) => rect(f, rr * Math.sin(a), cv - rr * Math.cos(a), w, d, -a);
    let stand: Piece | undefined;
    for (let i = 0; i < n; i++) {
      const a = ((i - (n - 1) / 2) * PITCH) / r;
      if (per && i % per === 0) {
        // shared by this chair and the next per - 1, centred on them
        const s = at(a + (((Math.min(per, n - i) - 1) / 2) * PITCH) / r, r - READ, STAND.w, STAND.d);
        // fits() only knows what is taken, not this layout's other stands
        stand = fits(s) && !stands.some((o) => overlap(s, o)) && !!stands.push(s) ? { model: "rm_stand", r: s, step: STAND.w } : undefined;
      }
      const c = at(a, r, CHAIR.w, CHAIR.d);
      if ((!per || stand) && fits(c)) arc.push({ chair: { model: "rm_chair", r: c, step: PITCH }, desk: stand, a });
    }
    out.push(...arc.sort((p, q) => Math.abs(p.a) - Math.abs(q.a)).map(({ chair, desk }) => ({ chair, desk })));
  }
  return out;
};

/** Practice rooms (up to 4): an upright on the front wall; else the teacher's stand and a grand in a front corner. */
export const music: Fixture = (f, cap, take) => {
  if (cap <= 4) return onWall(f, 0, "rm_upright", 1.5, 0.6, 1.5, 1, take);
  const out: Piece[] = [], stand: Piece = { model: "rm_stand", r: rect(f, 0, f.d / 2 - TEACHER, STAND.w, STAND.d, Math.PI), step: STAND.w };
  if (take(stand)) out.push(stand);
  for (const s of [1, -1]) {
    // its tail toward the front wall, the pianist facing it
    const g: Piece = { model: "rm_grand", r: rect(f, s * Math.min(f.w / 2 - 1.05, 3.5), f.d / 2 - 1.25, 1.5, 1.9), step: 1.5 };
    if (take(g)) return [...out, g];
  }
  return out;
};

/** Mirrors along a long wall, barres in front of them and on the opposite wall, about 0.9 m a dancer (dance rooms strip). */
export const dance: Fixture = (f, cap, take) => {
  const k = f.w >= f.d ? 0 : 1, n = Math.ceil((cap * BARRE) / PIECE);
  const mirrors = onWall(f, k, "rm_mirror", PIECE, 0.03, PIECE, 99, take);
  const barres = onWall(f, k, "rm_barre", PIECE, 0.25, PIECE, n, take, OFF + 0.035);
  return [...mirrors, ...barres, ...onWall(f, k + 2, "rm_barre", PIECE, 0.25, PIECE, n - barres.length, take)];
};

/** Two layout tables on the back wall (design_studio/NOTES.md, a guess). */
export const layoutTables: Fixture = (f, _, take) => onWall(f, 2, "rm_worktable", 2.4, 1.2, 3.0, 2, take);

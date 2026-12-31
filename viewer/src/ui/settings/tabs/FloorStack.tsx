// An open building as its settings have it: three floors as far apart as the slider says, with the walls that are on.
const FLOORS = 3, WIDE = 62, DEEP = 25, HIGH = 10, APART = 9;
const at = (u: number, v: number) => [WIDE + 2 + (u - v) * WIDE, 111 + (u + v - 1) * DEEP];
const wall = ([u, v, u2, v2]: number[]) => `M${at(u, v)}L${at(u2, v2)}v${-HIGH}L${at(u, v)[0]} ${at(u, v)[1] - HIGH}z`;
const walls = (of: number[][]) => of.map(wall).join("");
const FLOOR = `M${at(0, 0)}L${at(1, 0)}L${at(1, 1)}L${at(0, 1)}z`;
const BACK = walls([[0, 0, 1, 0], [0, 0, 0, 1]]), FRONT = walls([[0, 1, 1, 1], [1, 0, 1, 1]]);
const ROOMS = walls([[0.35, 0, 0.35, 0.4], [0.7, 0, 0.7, 0.4], [0, 0.4, 1, 0.4], [0, 0.6, 1, 0.6], [0.5, 0.6, 0.5, 1]]);

export const FloorStack = ({ gap, outer, rooms }: { gap: number; outer: boolean; rooms: boolean }) => (
  <svg viewBox="0 0 128 138" className="ui-floors-picture" aria-hidden>
    {Array.from({ length: FLOORS }, (_, i) => (
      <g key={i} style={{ transform: `translateY(${-i * APART * gap}px)` }}>
        <path d={FLOOR} />
        {outer && <path d={BACK} data-wall />}
        {rooms && <path d={ROOMS} data-wall="room" />}
        {outer && <path d={FRONT} data-wall="front" />}
      </g>
    ))}
  </svg>
);

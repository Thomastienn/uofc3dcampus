// White pictograms of the signs, drawn on a unit square.
export type Icon = "stair" | "elevator" | "washroom" | "exit";

function person(c: CanvasRenderingContext2D, x: number, y: number, h: number) {
  const r = 0.12 * h;
  c.beginPath();
  c.arc(x, y + r, r, 0, 7);
  c.fill();
  c.beginPath();
  c.roundRect(x - 0.17 * h, y + 0.27 * h, 0.34 * h, 0.4 * h, 0.08 * h);
  c.rect(x - 0.12 * h, y + 0.5 * h, 0.1 * h, 0.5 * h);
  c.rect(x + 0.02 * h, y + 0.5 * h, 0.1 * h, 0.5 * h);
  c.fill();
}

const line = (c: CanvasRenderingContext2D, ...p: number[]) => {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};
const triangle = (c: CanvasRenderingContext2D, x: number, y: number, h: number) => {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - 0.11, y + h);
  c.lineTo(x + 0.11, y + h);
  c.fill();
};

const DRAW: Record<Icon, (c: CanvasRenderingContext2D) => void> = {
  stair(c) {
    c.beginPath();
    c.moveTo(0.06, 0.94);
    for (let i = 0; i < 4; i++) c.lineTo(0.06 + 0.22 * i, 0.76 - 0.2 * i), c.lineTo(0.28 + 0.22 * i, 0.76 - 0.2 * i);
    c.lineTo(0.94, 0.94);
    c.fill();
  },
  elevator(c) {
    c.strokeRect(0.12, 0.36, 0.76, 0.58);
    line(c, 0.5, 0.36, 0.5, 0.94);
    triangle(c, 0.32, 0.06, 0.18);
    triangle(c, 0.68, 0.24, -0.18);
  },
  // The plans do not say for whom a washroom is: two alike, with a wall between them.
  washroom(c) {
    person(c, 0.24, 0.1, 0.82);
    person(c, 0.76, 0.1, 0.82);
    line(c, 0.5, 0.08, 0.5, 0.94);
  },
  // out through a door
  exit(c) {
    c.lineWidth = 0.09;
    line(c, 0.5, 0.1, 0.92, 0.1, 0.92, 0.9, 0.5, 0.9);
    line(c, 0.06, 0.5, 0.64, 0.5);
    line(c, 0.42, 0.27, 0.66, 0.5, 0.42, 0.73);
  },
};

/** The pictogram in a square of side `s` px with its corner at (x, y). */
export function icon(c: CanvasRenderingContext2D, which: Icon, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineWidth = 0.07;
  DRAW[which](c);
  c.restore();
}

/** An arrow, `eighths` of a turn clockwise from up, in a square of side `s` px. */
export function drawArrow(c: CanvasRenderingContext2D, eighths: number, x: number, y: number, s: number) {
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.rotate(eighths * Math.PI / 4);
  c.scale(s, s);
  c.lineWidth = 0.13;
  line(c, 0, 0.42, 0, -0.36);
  line(c, -0.3, -0.08, 0, -0.38, 0.3, -0.08);
  c.restore();
}

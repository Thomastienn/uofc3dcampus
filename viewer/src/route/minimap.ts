// Route minimap: a north-up plan of the walked route in a corner of the view.
import type { View } from "../ui/store";
import type { Track } from "./walk";

export function minimap(app: HTMLElement) {
  const mini = document.createElement("canvas");
  mini.className = "minimap";
  mini.hidden = true;
  mini.setAttribute("role", "img");
  mini.setAttribute("aria-label", "Route minimap, north up");
  app.append(mini);

  return {
    /** Show it styled for a route view; null hides it. */
    view(v: View | null) {
      mini.hidden = !v;
      if (v) mini.dataset.view = v;
    },
    /** North-up plan of the route: walked part solid, the rest faded, start and end dots, the walker as an arrow facing yaw. */
    draw(t: Track, x: number, z: number, seg: number, yaw: number) {
      const pts = t.pts, size = mini.clientWidth, d = devicePixelRatio;
      if (mini.width !== size * d) mini.width = mini.height = size * d;
      const c = mini.getContext("2d")!;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, size, size);
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]);
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const k = (size - 28) / Math.max(x1 - x0, z1 - z0, 20);
      // canvas y grows down like world z (south), so north is up
      const to = (px: number, pz: number): [number, number] => [size / 2 + (px - (x0 + x1) / 2) * k, size / 2 + (pz - (z0 + z1) / 2) * k];
      const line = (ps: [number, number][], style: string) => {
        c.beginPath();
        for (const p of ps) c.lineTo(...p);
        c.strokeStyle = style;
        c.stroke();
      };
      c.lineJoin = c.lineCap = "round";
      c.lineWidth = 3;
      line(pts.map((p) => to(p[0], p[2])), "#c2410c55");
      line([...pts.slice(0, seg + 1).map((p) => to(p[0], p[2])), to(x, z)], "#c2410c");
      const dot = ([px, py]: [number, number], fill: string) => {
        c.beginPath();
        c.arc(px, py, 4, 0, 7);
        c.fillStyle = fill;
        c.fill();
      };
      dot(to(pts[0][0], pts[0][2]), "#16a34a");
      dot(to(pts[pts.length - 1][0], pts[pts.length - 1][2]), "#c2410c");
      c.translate(...to(x, z));
      c.rotate(-yaw); // camera looks along (-sin yaw, -cos yaw) in x, z
      c.beginPath();
      c.moveTo(0, -8);
      c.lineTo(5.5, 6);
      c.lineTo(0, 3);
      c.lineTo(-5.5, 6);
      c.closePath();
      c.fillStyle = "#1d4ed8";
      c.strokeStyle = "#fff";
      c.lineWidth = 1.5;
      c.fill();
      c.stroke();
    },
  };
}

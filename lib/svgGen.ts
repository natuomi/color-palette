export type LogoStyle = "geo" | "blob" | "grid" | "arc";

function rnd(min: number, max: number) { return Math.random() * (max - min) + min; }
function rndInt(min: number, max: number) { return Math.floor(rnd(min, max + 1)); }
function pick<T>(arr: T[]): T { return arr[rndInt(0, arr.length - 1)]; }

// Polygon points from center
function polygon(cx: number, cy: number, r: number, sides: number, rotate = 0): string {
  return Array.from({ length: sides }, (_, i) => {
    const a = (Math.PI * 2 * i) / sides - Math.PI / 2 + rotate;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");
}

// Smooth blob using cubic bezier
function blob(cx: number, cy: number, r: number, irregularity: number, points = 6): string {
  const angles = Array.from({ length: points }, (_, i) => (Math.PI * 2 * i) / points + rnd(-0.3, 0.3));
  const radii = angles.map(() => r * rnd(1 - irregularity, 1 + irregularity));
  const pts = angles.map((a, i) => ({ x: cx + radii[i] * Math.cos(a), y: cy + radii[i] * Math.sin(a) }));

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const cpx = (curr.x + next.x) / 2;
    const cpy = (curr.y + next.y) / 2;
    d += ` Q ${curr.x} ${curr.y} ${cpx} ${cpy}`;
  }
  return d + " Z";
}

export function generateSVGLogo(colors: string[], style: LogoStyle, seed = Math.random()): string {
  const size = 200;
  const cx = 100, cy = 100;
  // Use seed to make reproducible within same generation
  let s = seed;
  const sr = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const srInt = (min: number, max: number) => Math.floor(sr() * (max - min + 1)) + min;

  const c = colors.slice(0, 5);
  const bg = c[0];

  let inner = "";
  const defs: string[] = [];

  if (style === "geo") {
    // Layered polygons
    const shapes = [
      { sides: srInt(3, 8), r: 75, rot: sr() * Math.PI, ci: 2, op: 1 },
      { sides: srInt(3, 8), r: 52, rot: sr() * Math.PI, ci: 3, op: 0.9 },
      { sides: srInt(3, 6), r: 32, rot: sr() * Math.PI, ci: 4, op: 1 },
      { sides: srInt(3, 5), r: 16, rot: sr() * Math.PI, ci: 1, op: 0.85 },
    ];
    inner = shapes.map(sh =>
      `<polygon points="${polygon(cx, cy, sh.r, sh.sides, sh.rot)}" fill="${c[sh.ci % c.length]}" opacity="${sh.op}"/>`
    ).join("\n  ");

  } else if (style === "blob") {
    // Background blob + inner blobs
    defs.push(`<radialGradient id="bg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c[1]}"/>
      <stop offset="100%" stop-color="${c[0]}"/>
    </radialGradient>`);
    inner = [
      `<path d="${blob(cx, cy, 80, 0.35, 7)}" fill="url(#bg)"/>`,
      `<path d="${blob(cx - 8 + sr()*16, cy - 8 + sr()*16, 52, 0.4, 6)}" fill="${c[2]}" opacity="0.85"/>`,
      `<path d="${blob(cx - 5 + sr()*10, cy - 5 + sr()*10, 30, 0.45, 5)}" fill="${c[3]}" opacity="0.9"/>`,
      `<path d="${blob(cx - 3 + sr()*6, cy - 3 + sr()*6, 14, 0.3, 5)}" fill="${c[4]}" opacity="1"/>`,
    ].join("\n  ");

  } else if (style === "grid") {
    // Pixel grid icon
    const grid = 5;
    const cell = 28;
    const offset = (size - grid * cell) / 2;
    const cells: string[] = [];
    // Generate a symmetric pattern
    const pattern: boolean[][] = Array.from({ length: grid }, (_, r) =>
      Array.from({ length: grid }, (_, col) => {
        const mc = Math.min(col, grid - 1 - col);
        const mr = Math.min(r, grid - 1 - r);
        return sr() > 0.35 - (mc + mr) * 0.04;
      })
    );
    for (let r = 0; r < grid; r++) {
      for (let col = 0; col < grid; col++) {
        if (pattern[r][col]) {
          const ci = (r + col) % (c.length - 1) + 1;
          const rx = 3 + srInt(0, 4);
          cells.push(
            `<rect x="${offset + col * cell + 2}" y="${offset + r * cell + 2}" width="${cell - 4}" height="${cell - 4}" rx="${rx}" fill="${c[ci]}" opacity="${0.75 + sr() * 0.25}"/>`
          );
        }
      }
    }
    inner = cells.join("\n  ");

  } else { // arc
    // Concentric arcs / circles
    const count = 4;
    const radii = [72, 55, 38, 22];
    const gaps = [srInt(30, 80), srInt(30, 80), srInt(30, 80), srInt(20, 60)];

    const arcPath = (r: number, gapDeg: number, rotDeg: number): string => {
      const gap = (gapDeg * Math.PI) / 180;
      const rot = (rotDeg * Math.PI) / 180;
      const start = rot + gap / 2;
      const end = rot + Math.PI * 2 - gap / 2;
      const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      return `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2}`;
    };

    const rotations = [srInt(0, 359), srInt(0, 359), srInt(0, 359), srInt(0, 359)];
    inner = radii.map((r, i) =>
      `<path d="${arcPath(r, gaps[i], rotations[i])}" stroke="${c[(i + 1) % c.length]}" stroke-width="${srInt(6, 14)}" fill="none" stroke-linecap="round" opacity="${0.8 + sr() * 0.2}"/>`
    ).join("\n  ") + `\n  <circle cx="${cx}" cy="${cy}" r="10" fill="${c[srInt(1, 4)]}"/>`;
  }

  const defsBlock = defs.length ? `<defs>\n  ${defs.join("\n  ")}\n</defs>\n` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
${defsBlock}<rect width="${size}" height="${size}" rx="40" fill="${bg}"/>
  ${inner}
</svg>`;
}

export const LOGO_STYLE_LABELS: Record<LogoStyle, string> = {
  geo: "GEO", blob: "BLOB", grid: "GRID", arc: "ARC",
};

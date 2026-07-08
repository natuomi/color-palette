"use client";

import { useEffect, useRef } from "react";
import type { LogoStyle } from "@/lib/svgGen";

type Props = {
  colors: string[];
  style: LogoStyle;
  size?: number;
};

// ── Utilities ─────────────────────────────────────────
function polygon(cx: number, cy: number, r: number, sides: number, rotate: number): string {
  return Array.from({ length: sides }, (_, i) => {
    const a = (Math.PI * 2 * i) / sides - Math.PI / 2 + rotate;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");
}

function blobPath(
  cx: number, cy: number,
  baseR: number,
  offsets: { r: number; a: number }[], // per-point { radius offset, angle offset }
  t: number
): string {
  const count = offsets.length;
  const pts = offsets.map((o, i) => {
    const baseAngle = (Math.PI * 2 * i) / count;
    const angle = baseAngle + o.a * Math.sin(t * 0.7 + i * 1.3);
    const r = baseR + o.r * Math.sin(t * 1.1 + i * 0.9);
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
  let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < count; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % count];
    const cpx = ((curr.x + next.x) / 2).toFixed(2);
    const cpy = ((curr.y + next.y) / 2).toFixed(2);
    d += ` Q${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${cpx} ${cpy}`;
  }
  return d + "Z";
}

// ── GEO ───────────────────────────────────────────────
function initGeo(svg: SVGSVGElement, colors: string[], size: number) {
  const cx = size / 2, cy = size / 2;
  const ns = "http://www.w3.org/2000/svg";

  // bg
  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", String(size));
  bg.setAttribute("height", String(size));
  bg.setAttribute("rx", "32");
  bg.setAttribute("fill", colors[0]);
  svg.appendChild(bg);

  const shapes = [
    { sides: 6, r: 70, speed: 0.3,  color: colors[1], opacity: 0.95 },
    { sides: 5, r: 52, speed: -0.5, color: colors[2], opacity: 0.9  },
    { sides: 4, r: 36, speed: 0.8,  color: colors[3], opacity: 0.95 },
    { sides: 3, r: 20, speed: -1.2, color: colors[4 % colors.length], opacity: 1 },
  ];

  const polys = shapes.map(sh => {
    const el = document.createElementNS(ns, "polygon");
    el.setAttribute("fill", sh.color);
    el.setAttribute("opacity", String(sh.opacity));
    svg.appendChild(el);
    return el;
  });

  return (t: number) => {
    shapes.forEach((sh, i) => {
      const rot = t * sh.speed;
      const scale = 1 + 0.04 * Math.sin(t * 1.5 + i);
      polys[i].setAttribute("points", polygon(cx, cy, sh.r * scale, sh.sides, rot));
    });
  };
}

// ── BLOB ──────────────────────────────────────────────
function initBlob(svg: SVGSVGElement, colors: string[], size: number) {
  const cx = size / 2, cy = size / 2;
  const ns = "http://www.w3.org/2000/svg";

  const defs = document.createElementNS(ns, "defs");
  const grad = document.createElementNS(ns, "radialGradient");
  grad.id = "blobGrad";
  grad.setAttribute("cx", "40%"); grad.setAttribute("cy", "40%"); grad.setAttribute("r", "60%");
  const s1 = document.createElementNS(ns, "stop");
  s1.setAttribute("offset", "0%"); s1.setAttribute("stop-color", colors[1]);
  const s2 = document.createElementNS(ns, "stop");
  s2.setAttribute("offset", "100%"); s2.setAttribute("stop-color", colors[0]);
  grad.appendChild(s1); grad.appendChild(s2);
  defs.appendChild(grad); svg.appendChild(defs);

  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", String(size)); bg.setAttribute("height", String(size));
  bg.setAttribute("rx", "32"); bg.setAttribute("fill", colors[0]);
  svg.appendChild(bg);

  const layers = [
    { baseR: 72, offsets: Array.from({length:7},(_,i)=>({r:14,a:0.25+i*0.1})), color:"url(#blobGrad)", op:1 },
    { baseR: 50, offsets: Array.from({length:6},(_,i)=>({r:12,a:0.3+i*0.12})), color:colors[2], op:0.88 },
    { baseR: 32, offsets: Array.from({length:5},(_,i)=>({r:9, a:0.35+i*0.15})), color:colors[3], op:0.92 },
    { baseR: 16, offsets: Array.from({length:5},(_,i)=>({r:5, a:0.4+i*0.18})), color:colors[4%colors.length], op:1 },
  ];

  const paths = layers.map(l => {
    const el = document.createElementNS(ns, "path");
    el.setAttribute("fill", l.color);
    el.setAttribute("opacity", String(l.op));
    svg.appendChild(el);
    return el;
  });

  return (t: number) => {
    layers.forEach((l, i) => {
      paths[i].setAttribute("d", blobPath(cx, cy, l.baseR, l.offsets, t + i * 0.5));
    });
  };
}

// ── ARC ───────────────────────────────────────────────
function initArc(svg: SVGSVGElement, colors: string[], size: number) {
  const cx = size / 2, cy = size / 2;
  const ns = "http://www.w3.org/2000/svg";

  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", String(size)); bg.setAttribute("height", String(size));
  bg.setAttribute("rx", "32"); bg.setAttribute("fill", colors[0]);
  svg.appendChild(bg);

  const arcs = [
    { r: 72, width: 10, speed: 0.4,  gap: 60, color: colors[1] },
    { r: 55, width: 8,  speed: -0.65, gap: 80, color: colors[2] },
    { r: 40, width: 9,  speed: 0.9,  gap: 100, color: colors[3] },
    { r: 24, width: 7,  speed: -1.3, gap: 120, color: colors[4 % colors.length] },
  ];

  const paths = arcs.map(a => {
    const el = document.createElementNS(ns, "path");
    el.setAttribute("stroke", a.color);
    el.setAttribute("stroke-width", String(a.width));
    el.setAttribute("fill", "none");
    el.setAttribute("stroke-linecap", "round");
    svg.appendChild(el);
    return el;
  });

  // Center dot
  const dot = document.createElementNS(ns, "circle");
  dot.setAttribute("cx", String(cx)); dot.setAttribute("cy", String(cy));
  dot.setAttribute("r", "6"); dot.setAttribute("fill", colors[1]);
  svg.appendChild(dot);

  const arcPath = (r: number, gapDeg: number, rotRad: number) => {
    const gap = (gapDeg * Math.PI) / 180;
    const start = rotRad + gap / 2;
    const end = rotRad + Math.PI * 2 - gap / 2;
    const x1 = (cx + r * Math.cos(start)).toFixed(2), y1 = (cy + r * Math.sin(start)).toFixed(2);
    const x2 = (cx + r * Math.cos(end)).toFixed(2),   y2 = (cy + r * Math.sin(end)).toFixed(2);
    return `M${x1} ${y1} A${r} ${r} 0 1 1 ${x2} ${y2}`;
  };

  return (t: number) => {
    arcs.forEach((a, i) => {
      const opacity = 0.75 + 0.25 * Math.sin(t * 0.8 + i);
      paths[i].setAttribute("d", arcPath(a.r, a.gap, t * a.speed));
      paths[i].setAttribute("opacity", opacity.toFixed(3));
    });
    // Pulse center dot
    const s = 4 + 3 * Math.abs(Math.sin(t * 1.2));
    dot.setAttribute("r", s.toFixed(2));
  };
}

// ── GRID ──────────────────────────────────────────────
function initGrid(svg: SVGSVGElement, colors: string[], size: number) {
  const ns = "http://www.w3.org/2000/svg";
  const grid = 5, cell = 28, offset = (size - grid * cell) / 2;

  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", String(size)); bg.setAttribute("height", String(size));
  bg.setAttribute("rx", "32"); bg.setAttribute("fill", colors[0]);
  svg.appendChild(bg);

  type CellData = { el: SVGRectElement; phase: number; speed: number; ci: number; active: boolean };
  const cells: CellData[] = [];

  const pattern = [
    [0,1,1,1,0],
    [1,1,0,1,1],
    [1,0,1,0,1],
    [1,1,0,1,1],
    [0,1,1,1,0],
  ];

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (!pattern[r][c]) continue;
      const el = document.createElementNS(ns, "rect");
      el.setAttribute("x", String(offset + c * cell + 2));
      el.setAttribute("y", String(offset + r * cell + 2));
      el.setAttribute("width", String(cell - 4));
      el.setAttribute("height", String(cell - 4));
      el.setAttribute("rx", "5");
      const ci = ((r + c) % (colors.length - 1)) + 1;
      el.setAttribute("fill", colors[ci]);
      svg.appendChild(el);
      cells.push({ el, phase: (r + c) * 0.4, speed: 0.6 + Math.random() * 0.6, ci, active: true });
    }
  }

  return (t: number) => {
    cells.forEach(c => {
      const wave = Math.sin(t * c.speed + c.phase);
      const op = 0.35 + 0.65 * ((wave + 1) / 2);
      const scale = 0.82 + 0.18 * ((wave + 1) / 2);
      c.el.setAttribute("opacity", op.toFixed(3));
      const nx = parseFloat(c.el.getAttribute("x")!);
      const ny = parseFloat(c.el.getAttribute("y")!);
      const w  = parseFloat(c.el.getAttribute("width")!);
      const h  = parseFloat(c.el.getAttribute("height")!);
      const scx = nx + w / 2;
      const scy = ny + h / 2;
      c.el.setAttribute("transform", `translate(${scx},${scy}) scale(${scale.toFixed(3)}) translate(${-scx},${-scy})`);
    });
  };
}

// ── Main Component ─────────────────────────────────────
export default function AnimatedLogo({ colors, style, size = 200 }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // Clear previous content
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const initFns: Record<LogoStyle, (s: SVGSVGElement, c: string[], sz: number) => (t: number) => void> = {
      geo: initGeo, blob: initBlob, arc: initArc, grid: initGrid,
    };

    const tick = initFns[style](svg, colors, size);
    const startTime = performance.now();

    const loop = (now: number) => {
      const t = (now - startTime) / 1000;
      tick(t);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [colors, style, size]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      style={{ display:"block" }}
    />
  );
}

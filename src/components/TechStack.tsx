import { useRef, useEffect, useState, useCallback } from "react";
import "./styles/TechStack.css";

/* ───────────────────────────────────────────
   SKILL DATA
   Order within each cluster = inner → outer
   placement along that cluster's spoke.
   ─────────────────────────────────────────── */

type ClusterId = "lang" | "frontend" | "backend" | "data" | "ai" | "cs" | "tools";

interface SkillNode {
  id: string;
  label: string;
  cluster: ClusterId;
  size: "lg" | "md" | "sm";
}

interface Connection {
  from: string;
  to: string;
}

const CLUSTER_ORDER: ClusterId[] = ["lang", "frontend", "backend", "data", "ai", "cs", "tools"];

const CLUSTER_LABELS: Record<ClusterId, string> = {
  lang: "Languages & Fundamentals",
  frontend: "Frontend",
  backend: "Backend & APIs",
  data: "Data & Cloud",
  ai: "AI & Intelligent Systems",
  cs: "Core Computer Science",
  tools: "Development Tools",
};

const NODES: SkillNode[] = [
  // Languages & Fundamentals — concept → language
  { id: "dsa", label: "DSA", cluster: "lang", size: "sm" },
  { id: "oop", label: "OOP", cluster: "lang", size: "sm" },
  { id: "c", label: "C", cluster: "lang", size: "md" },
  { id: "cpp", label: "C++", cluster: "lang", size: "lg" },
  { id: "python", label: "Python", cluster: "lang", size: "lg" },

  // Frontend
  { id: "typescript", label: "TypeScript", cluster: "frontend", size: "lg" },
  { id: "tailwind", label: "Tailwind CSS", cluster: "frontend", size: "md" },
  { id: "react", label: "React", cluster: "frontend", size: "lg" },

  // Backend & APIs
  { id: "restapi", label: "REST APIs", cluster: "backend", size: "sm" },
  { id: "fastapi", label: "FastAPI", cluster: "backend", size: "lg" },

  // Data & Cloud
  { id: "sql", label: "SQL", cluster: "data", size: "md" },
  { id: "firebase", label: "Firebase", cluster: "data", size: "md" },
  { id: "postgresql", label: "PostgreSQL", cluster: "data", size: "lg" },

  // AI & Intelligent Systems
  { id: "prompt", label: "Prompt Engineering", cluster: "ai", size: "sm" },
  { id: "openai", label: "OpenAI API", cluster: "ai", size: "md" },

  // Core Computer Science
  { id: "os", label: "Operating Systems", cluster: "cs", size: "sm" },
  { id: "networks", label: "Computer Networks", cluster: "cs", size: "sm" },
  { id: "dbms", label: "DBMS", cluster: "cs", size: "sm" },

  // Development Tools
  { id: "git", label: "Git", cluster: "tools", size: "sm" },
  { id: "github", label: "GitHub", cluster: "tools", size: "sm" },
];

// Meaningful skill relationships — rendered as glowing "silk" strands
// that only appear when a node is hovered/focused (the web "sensing" them).
const CONNECTIONS: Connection[] = [
  { from: "cpp", to: "c" },
  { from: "cpp", to: "dsa" },
  { from: "cpp", to: "oop" },
  { from: "c", to: "python" },
  { from: "dsa", to: "oop" },
  { from: "react", to: "typescript" },
  { from: "react", to: "tailwind" },
  { from: "typescript", to: "tailwind" },
  { from: "python", to: "fastapi" },
  { from: "fastapi", to: "restapi" },
  { from: "react", to: "restapi" },
  { from: "sql", to: "postgresql" },
  { from: "sql", to: "dbms" },
  { from: "postgresql", to: "dbms" },
  { from: "firebase", to: "react" },
  { from: "firebase", to: "restapi" },
  { from: "firebase", to: "sql" },
  { from: "python", to: "openai" },
  { from: "openai", to: "prompt" },
  { from: "fastapi", to: "openai" },
  { from: "dbms", to: "networks" },
  { from: "dbms", to: "os" },
  { from: "networks", to: "os" },
  { from: "git", to: "github" },
  { from: "github", to: "firebase" },
  { from: "python", to: "oop" },
  { from: "react", to: "fastapi" },
  { from: "typescript", to: "fastapi" },
  { from: "openai", to: "git" },
  { from: "github", to: "networks" },
  { from: "firebase", to: "openai" },
  { from: "os", to: "c" },
];

/* ───────────────────────────────────────────
   HELPERS
   ─────────────────────────────────────────── */

const NODE_SIZES = { lg: 9.5, md: 7.5, sm: 6 };
const LABEL_SIZES = { lg: 14.5, md: 12.5, sm: 11 };

// Fine background mesh — pure texture, not interactive. This is what
// makes the canvas read as an actual dense orb web rather than a thin
// 7-spoke diagram: many more support threads than there are node spokes.
const FINE_SPOKES = 30;
// Ring spacing widens with radius — tight coils near the core, loose
// spirals near the rim — matching how a real orb web's capture spiral
// is spun (the classic reference look, not evenly-ruled circles).
const FINE_RINGS = [0.06, 0.13, 0.22, 0.33, 0.47, 0.65, 0.86];

// Five concentric capture-rings. Cluster sizes (2, 3 or 5 nodes) always
// land on exact multiples of 0.25, so nodes from different spokes share
// the exact same ring radius — that's what makes the rings read as rings
// instead of a scattered spiral.
// Ring radii — evenly spread across the available radius so nodes fill
// the web rather than clustering near the core (relationships already
// surface on hover, so radial position doesn't need to encode "how
// foundational" a skill is).
const RING_FRACS = [0, 0.27, 0.52, 0.76, 1];

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}
// Deterministic pseudo-random in [-1, 1] — stable across renders so the
// web doesn't jitter randomly frame to frame, only drifts smoothly.
function seededUnit(id: string, salt: number): number {
  const h = hashStr(`${id}_${salt}`);
  return ((h % 1000) / 1000) * 2 - 1;
}

function getConnectedIds(nodeId: string): Set<string> {
  const s = new Set<string>();
  for (const c of CONNECTIONS) {
    if (c.from === nodeId) s.add(c.to);
    if (c.to === nodeId) s.add(c.from);
  }
  return s;
}

const NODES_BY_CLUSTER: Record<ClusterId, SkillNode[]> = CLUSTER_ORDER.reduce(
  (acc, c) => {
    acc[c] = NODES.filter((n) => n.cluster === c);
    return acc;
  },
  {} as Record<ClusterId, SkillNode[]>
);

const CLUSTER_ANGLE: Record<ClusterId, number> = CLUSTER_ORDER.reduce((acc, c, i) => {
  acc[c] = -Math.PI / 2 + (i * (Math.PI * 2)) / CLUSTER_ORDER.length;
  return acc;
}, {} as Record<ClusterId, number>);

interface NodeLayout {
  id: string;
  angle: number;
  ring: number; // 0–4, index into RING_FRACS
  jitterA: number;
  jitterR: number;
}

const ANGLE_STEP = (Math.PI * 2) / CLUSTER_ORDER.length;
// Each cluster owns a wedge of the web. Nodes zigzag across that wedge as
// radius increases instead of stacking on one straight spoke line, so a
// 5-node cluster fills a 2D fan rather than 5 dots in a column.
const SECTOR_HALF_WIDTH = ANGLE_STEP * 0.34;

const LAYOUT: NodeLayout[] = NODES.map((n) => {
  const siblings = NODES_BY_CLUSTER[n.cluster];
  const idx = siblings.findIndex((s) => s.id === n.id);
  const frac = siblings.length > 1 ? idx / (siblings.length - 1) : 0.5;
  const ring = Math.round(frac * 4);
  const ampFactor = ring / 4; // little to no offset near the core, full spread near the rim
  const dir = idx % 2 === 0 ? -1 : 1;
  const zigzag = dir * SECTOR_HALF_WIDTH * 0.88 * ampFactor;
  return {
    id: n.id,
    angle: CLUSTER_ANGLE[n.cluster] + zigzag,
    ring,
    jitterA: seededUnit(n.id, 1) * 0.02,
    jitterR: seededUnit(n.id, 2) * 0.014,
  };
});
const LAYOUT_MAP = new Map(LAYOUT.map((l) => [l.id, l]));

type Pt = { x: number; y: number };

/* ───────────────────────────────────────────
   COMPONENT
   ─────────────────────────────────────────── */

const TechStack = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1;
  const reduceMotionRef = useRef(false);

  const pulseRef = useRef<{ id: string; kind: "spoke" | "ring"; t: number }[]>([]);
  const lastPulseRef = useRef(0);

  /* ---- Resolve pixel positions for every node + the core hub ---- */
  const getPositions = useCallback(
    (w: number, h: number, time: number) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      // Reserve room for the label + glow that sits outside each outer
      // node, so nothing gets clipped by the canvas edge.
      const labelMargin = 58;
      const maxR = Math.max(40, Math.min(w, h) * 0.5 - labelMargin);
      const innerR = maxR * 0.26;
      const outerR = maxR * 0.8;
      const stretch = Math.min(1.5, w / Math.max(h, 1));
      const drift = reduceMotionRef.current ? 0 : 1;

      const positions = new Map<string, Pt>();
      positions.set("core", { x: cx, y: cy });

      for (const l of LAYOUT) {
        const baseFrac = RING_FRACS[l.ring];
        const radius = innerR + (baseFrac + l.jitterR) * (outerR - innerR);
        const angle = l.angle + l.jitterA;
        const dx = drift * Math.sin(time * 0.18 + hashStr(l.id) * 0.001) * 2;
        const dy = drift * Math.cos(time * 0.15 + hashStr(l.id) * 0.001 + 1) * 1.6;
        positions.set(l.id, {
          x: cx + Math.cos(angle) * radius * stretch + dx,
          y: cy + Math.sin(angle) * radius + dy,
        });
      }
      return { positions, cx, cy, innerR, outerR, stretch };
    },
    []
  );

  const hitTest = useCallback(
    (mx: number, my: number, positions: Map<string, Pt>) => {
      for (let i = NODES.length - 1; i >= 0; i--) {
        const n = NODES[i];
        const p = positions.get(n.id);
        if (!p) continue;
        const r = NODE_SIZES[n.size] * dpr + 12;
        if ((mx - p.x) ** 2 + (my - p.y) ** 2 < r * r) return n.id;
      }
      return null;
    },
    [dpr]
  );

  const bowOut = (cx: number, cy: number, a: Pt, b: Pt, amount: number): Pt => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const vx = mx - cx;
    const vy = my - cy;
    const len = Math.hypot(vx, vy) || 1;
    return { x: mx + (vx / len) * amount, y: my + (vy / len) * amount };
  };

  /* ---- Main draw ---- */
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      ctx.clearRect(0, 0, w, h);
      const { positions, cx, cy } = getPositions(w, h, time);
      const activeId = focused || hovered;
      const connectedSet = activeId ? getConnectedIds(activeId) : new Set<string>();

      // Soft ambient vignette behind the web
      const vignette = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.6);
      vignette.addColorStop(0, "rgba(127, 64, 255, 0.05)");
      vignette.addColorStop(1, "rgba(127, 64, 255, 0)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);

      /* ---- Fine background mesh: dozens of faint support threads ---- */
      const meshMaxR = Math.max(40, Math.min(w, h) * 0.5 - 58) * 0.98;
      const meshStretch = Math.min(1.5, w / Math.max(h, 1));
      const meshPts: Pt[][] = FINE_RINGS.map((frac) => {
        const r = frac * meshMaxR;
        const pts: Pt[] = [];
        for (let s = 0; s < FINE_SPOKES; s++) {
          const a = (s / FINE_SPOKES) * Math.PI * 2 - Math.PI / 2;
          pts.push({ x: cx + Math.cos(a) * r * meshStretch, y: cy + Math.sin(a) * r });
        }
        return pts;
      });
      ctx.strokeStyle = "rgba(200, 175, 255, 0.32)";
      ctx.lineWidth = 0.7;
      for (let s = 0; s < FINE_SPOKES; s++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let ring = 0; ring < meshPts.length; ring++) {
          const p = meshPts[ring][s];
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      for (let ring = 0; ring < meshPts.length; ring++) {
        const pts = meshPts[ring];
        const ringAlpha = 0.2 + (ring / (meshPts.length - 1)) * 0.26;
        ctx.strokeStyle = `rgba(194, 164, 255, ${ringAlpha})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let s = 1; s <= pts.length; s++) {
          const a = pts[s % pts.length];
          const b = pts[(s - 1 + pts.length) % pts.length];
          // bow height scales with the gap between neighbouring spokes —
          // near-semicircular scallops, like a hand-spun capture spiral,
          // instead of a barely-visible ripple.
          const chord = Math.hypot(a.x - b.x, a.y - b.y);
          const ctrl = bowOut(cx, cy, a, b, -chord * 0.62);
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, a.x, a.y);
        }
        ctx.stroke();
      }

      /* ---- Corner anchor threads — pinned across the frame ---- */
      const outerMesh = meshPts[meshPts.length - 1];
      const corners: Pt[] = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: 0, y: h },
        { x: w, y: h },
      ];
      corners.forEach((corner) => {
        const angleToCorner = Math.atan2(corner.y - cy, corner.x - cx);
        let closest = outerMesh[0];
        let best = Infinity;
        for (const p of outerMesh) {
          const ang = Math.atan2(p.y - cy, p.x - cx);
          let diff = Math.abs(ang - angleToCorner);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < best) {
            best = diff;
            closest = p;
          }
        }
        const grad = ctx.createLinearGradient(closest.x, closest.y, corner.x, corner.y);
        grad.addColorStop(0, "rgba(194, 164, 255, 0.22)");
        grad.addColorStop(1, "rgba(194, 164, 255, 0)");
        ctx.beginPath();
        ctx.moveTo(closest.x, closest.y);
        const ctrl = bowOut(cx, cy, closest, corner, 14);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, corner.x, corner.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });

      /* ---- Radial spokes (gentle wavy threads through the zigzagged nodes) ---- */
      for (const cluster of CLUSTER_ORDER) {
        const siblings = NODES_BY_CLUSTER[cluster];
        let prev = positions.get("core")!;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        for (const n of siblings) {
          const p = positions.get(n.id)!;
          const ctrl = { x: (prev.x + p.x) / 2, y: (prev.y + p.y) / 2 };
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, p.x, p.y);
          prev = p;
        }
        // faint anchor thread continuing past the outermost node
        const layout = LAYOUT_MAP.get(siblings[siblings.length - 1].id)!;
        const tip = {
          x: cx + Math.cos(layout.angle) * (Math.min(w, h) * 0.62) * Math.min(1.5, w / Math.max(h, 1)),
          y: cy + Math.sin(layout.angle) * (Math.min(w, h) * 0.62),
        };
        ctx.strokeStyle = "rgba(194, 164, 255, 0.32)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        const grad = ctx.createLinearGradient(prev.x, prev.y, tip.x, tip.y);
        grad.addColorStop(0, "rgba(194, 164, 255, 0.22)");
        grad.addColorStop(1, "rgba(194, 164, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.7;
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
      }

      /* ---- Capture-spiral rings (bowed, like sagging silk) ---- */
      for (let ring = 0; ring < RING_FRACS.length; ring++) {
        const members = LAYOUT.filter((l) => l.ring === ring).sort((a, b) => a.angle - b.angle);
        if (members.length < 2) continue;
        const full = members.length === CLUSTER_ORDER.length;
        ctx.beginPath();
        const first = positions.get(members[0].id)!;
        ctx.moveTo(first.x, first.y);
        for (let i = 0; i < members.length - 1; i++) {
          const a = positions.get(members[i].id)!;
          const b = positions.get(members[i + 1].id)!;
          const chord = Math.hypot(a.x - b.x, a.y - b.y);
          const ctrl = bowOut(cx, cy, a, b, -Math.min(chord * 0.4, 46));
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
        }
        if (full) {
          const a = positions.get(members[members.length - 1].id)!;
          const b = first;
          const chord = Math.hypot(a.x - b.x, a.y - b.y);
          const ctrl = bowOut(cx, cy, a, b, -Math.min(chord * 0.4, 46));
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
        }
        ctx.strokeStyle = `rgba(194, 164, 255, ${0.34 + Math.sin(time * 0.4 + ring) * 0.03})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      /* ---- Cross-struts: short connector threads between neighboring
         spokes at similar ring depth, like the triangulating threads a
         real orb web has between loops of the spiral. Purely structural —
         denser mesh, no semantic meaning. ---- */
      for (let ci = 0; ci < CLUSTER_ORDER.length; ci++) {
        const a = CLUSTER_ORDER[ci];
        const b = CLUSTER_ORDER[(ci + 1) % CLUSTER_ORDER.length];
        for (const na of NODES_BY_CLUSTER[a]) {
          const la = LAYOUT_MAP.get(na.id)!;
          let best: SkillNode | null = null;
          let bestDiff = Infinity;
          for (const nb of NODES_BY_CLUSTER[b]) {
            const lb = LAYOUT_MAP.get(nb.id)!;
            const diff = Math.abs(lb.ring - la.ring);
            if (diff < bestDiff) {
              bestDiff = diff;
              best = nb;
            }
          }
          if (!best || bestDiff > 1) continue;
          const pa = positions.get(na.id)!;
          const pb = positions.get(best.id)!;
          const ctrl = bowOut(cx, cy, pa, pb, -4);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, pb.x, pb.y);
          ctx.strokeStyle = "rgba(194, 164, 255, 0.13)";
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      /* ---- Silk strands: meaningful relationships, only near the active node ---- */
      if (activeId) {
        for (const conn of CONNECTIONS) {
          if (conn.from !== activeId && conn.to !== activeId) continue;
          const a = positions.get(conn.from);
          const b = positions.get(conn.to);
          if (!a || !b) continue;
          const ctrl = bowOut(cx, cy, a, b, 10);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
          ctx.strokeStyle = "rgba(210, 190, 255, 0.75)";
          ctx.lineWidth = 1.4;
          ctx.shadowColor = "rgba(194, 164, 255, 0.6)";
          ctx.shadowBlur = 6;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }

      /* ---- Vibration pulses along the web ---- */
      if (!reduceMotionRef.current && time - lastPulseRef.current > 2.5 + Math.random() * 3) {
        lastPulseRef.current = time;
        const n = NODES[Math.floor(Math.random() * NODES.length)];
        pulseRef.current.push({ id: n.id, kind: Math.random() > 0.5 ? "spoke" : "ring", t: 0 });
      }
      pulseRef.current = pulseRef.current.filter((p) => {
        p.t += 0.014;
        if (p.t > 1) return false;
        const pos = positions.get(p.id);
        if (!pos) return false;
        for (let ring = 0; ring < 3; ring++) {
          const rt = Math.max(0, p.t - ring * 0.12);
          if (rt <= 0 || rt > 1) continue;
          const r = rt * 46;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(194, 164, 255, ${(1 - rt) * 0.14})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        return true;
      });

      /* ---- Core hub ---- */
      const core = positions.get("core")!;
      const spin = time * 0.25;
      ctx.save();
      ctx.translate(core.x, core.y);
      ctx.rotate(spin);
      ctx.beginPath();
      ctx.setLineDash([2, 5]);
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(194, 164, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const coreGlow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, 26);
      coreGlow.addColorStop(0, "rgba(255, 255, 255, 0.5)");
      coreGlow.addColorStop(0.4, "rgba(194, 164, 255, 0.25)");
      coreGlow.addColorStop(1, "rgba(127, 64, 255, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(core.x, core.y, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(core.x, core.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#f5f3fa";
      ctx.fill();

      ctx.font = `600 9px "Geist", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(245, 243, 250, 0.55)";
      ctx.fillText("CORE", core.x, core.y + 12);

      /* ---- Nodes ---- */
      NODES.forEach((node) => {
        const pos = positions.get(node.id);
        if (!pos) return;
        const baseR = NODE_SIZES[node.size];
        const isActive = activeId === node.id;
        const isConnected = activeId ? connectedSet.has(node.id) : false;
        const isFaded = !!activeId && !isActive && !isConnected;

        const breathe = 0.5 + 0.5 * Math.sin(time * 0.6 + hashStr(node.id) * 0.0007);

        let r = baseR;
        let glowAlpha = 0.34 + breathe * 0.16;
        let ringAlpha = 0.3 + breathe * 0.14;
        let labelAlpha = 0.85;

        if (isActive) {
          r = baseR * 1.55;
          glowAlpha = 0.9;
          ringAlpha = 0.95;
          labelAlpha = 1;
        } else if (isConnected) {
          r = baseR * 1.2;
          glowAlpha = 0.65;
          ringAlpha = 0.65;
          labelAlpha = 0.95;
        } else if (isFaded) {
          glowAlpha = 0.08;
          ringAlpha = 0.08;
          labelAlpha = 0.28;
        }

        // Outer glow halo
        const glowR = r * (isActive ? 6.5 : 5.5);
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, glowR);
        grad.addColorStop(0, `rgba(194, 164, 255, ${glowAlpha * 0.6})`);
        grad.addColorStop(0.45, `rgba(127, 64, 255, ${glowAlpha * 0.22})`);
        grad.addColorStop(1, "rgba(127, 64, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Faceted rotating outline — a "gem" silhouette, not a plain ring
        if (!isFaded) {
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(time * 0.15 + hashStr(node.id) * 0.0005);
          ctx.beginPath();
          const facets = 6;
          for (let f = 0; f <= facets; f++) {
            const fa = (f / facets) * Math.PI * 2;
            const fr = r + 5;
            const px = Math.cos(fa) * fr;
            const py = Math.sin(fa) * fr;
            if (f === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = `rgba(194, 164, 255, ${ringAlpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }

        // Core bead
        const coreGrad = ctx.createRadialGradient(
          pos.x - r * 0.3,
          pos.y - r * 0.3,
          0,
          pos.x,
          pos.y,
          r
        );
        coreGrad.addColorStop(0, `rgba(255, 255, 255, ${isActive ? 1 : 0.92})`);
        coreGrad.addColorStop(0.55, `rgba(194, 164, 255, ${isActive ? 0.85 : 0.55})`);
        coreGrad.addColorStop(1, `rgba(127, 64, 255, ${isActive ? 0.65 : 0.25})`);
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Dew-drop specular highlight
        if (!isFaded) {
          ctx.beginPath();
          ctx.ellipse(pos.x - r * 0.32, pos.y - r * 0.35, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${isActive ? 0.75 : 0.45})`;
          ctx.fill();
        }

        const fontSize = LABEL_SIZES[node.size];
        ctx.font = `${isActive ? 700 : 500} ${fontSize}px "Geist", sans-serif`;
        ctx.fillStyle = `rgba(255, 255, 255, ${labelAlpha})`;

        // Labels radiate outward along the node's own spoke direction rather
        // than always sitting below — on an upward spoke "below" points back
        // toward the center and piles straight into the next inner node.
        const layout = LAYOUT_MAP.get(node.id);
        const labelAngle = layout ? layout.angle + layout.jitterA : Math.PI / 2;
        const ux = Math.cos(labelAngle);
        const uy = Math.sin(labelAngle);
        const labelDist = r + 14;
        const lx = pos.x + ux * labelDist;
        const ly = pos.y + uy * labelDist;

        // Bias horizontal alignment by which side of the hub the label falls on,
        // and vertical baseline by whether it points up or down, so text doesn't
        // creep back over the node it belongs to.
        ctx.textAlign = ux > 0.35 ? "left" : ux < -0.35 ? "right" : "center";
        ctx.textBaseline = uy > 0.35 ? "top" : uy < -0.35 ? "bottom" : "middle";
        ctx.fillText(node.label, lx, ly);
      });

      if (activeId) {
        const activeNode = positions.get(activeId);
        if (activeNode) {
          const pulse = (Math.sin(time * 3) + 1) / 2;
          ctx.beginPath();
          ctx.arc(activeNode.x, activeNode.y, 20 + pulse * 15, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(194, 164, 255, ${0.1 + pulse * 0.08})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    },
    [hovered, focused, getPositions]
  );

  /* ---- Resize + animation loop ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    reduceMotionRef.current =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      w = rect.width * dpr;
      h = rect.height * dpr;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const loop = (t: number) => {
      const time = t * 0.001;
      draw(ctx, w / dpr, h / dpr, time);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
    };
  }, [draw, dpr]);

  /* ---- Mouse events ---- */
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const time = performance.now() * 0.001;
      const { positions } = getPositions(rect.width, rect.height, time);
      const id = hitTest(mx, my, positions);
      setHovered(id);
      canvas.style.cursor = id ? "pointer" : "default";
    },
    [getPositions, hitTest]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const time = performance.now() * 0.001;
      const { positions } = getPositions(rect.width, rect.height, time);
      const id = hitTest(mx, my, positions);

      setFocused((cur) => (id && id === cur ? null : id));
    },
    [getPositions, hitTest]
  );

  const handleMouseLeave = useCallback(() => setHovered(null), []);

  /* ---- Mobile fallback: grouped list ---- */
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="techstack-section" id="techstack">
      <div className="techstack-header section-container">
        <h2 className="techstack-title">
          MY TECH <span>STACK</span>
        </h2>
        <div className="techstack-header-line"></div>
      </div>

      {isMobile ? (
        <div className="techstack-mobile section-container">
          {CLUSTER_ORDER.map((cluster) => (
            <div className="techstack-mobile-cluster" key={cluster}>
              <h4 className="techstack-mobile-cluster-label">{CLUSTER_LABELS[cluster]}</h4>
              <div className="techstack-mobile-tags">
                {NODES_BY_CLUSTER[cluster].map((n) => (
                  <span key={n.id} className={`techstack-mobile-tag techstack-mobile-tag--${n.size}`}>
                    {n.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="techstack-canvas-wrap" ref={containerRef}>
          <canvas
            ref={canvasRef}
            className="techstack-canvas"
            role="img"
            aria-label={`Interactive spider-web diagram of skills: ${NODES.map((n) => n.label).join(", ")}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onClick={handleClick}
          />
          <p className="techstack-hint">HOVER TO EXPLORE</p>
          <span className="techstack-sr-only">
            {CLUSTER_ORDER.map((c) => `${CLUSTER_LABELS[c]}: ${NODES_BY_CLUSTER[c].map((n) => n.label).join(", ")}.`).join(" ")}
          </span>
        </div>
      )}
    </div>
  );
};

export default TechStack;

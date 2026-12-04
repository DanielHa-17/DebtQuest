// Atmospheric background shared by every non-battle screen: three mountain ridges
// (far → near) plus optional CSS ember particles. Pure decoration, hidden from AT.

const SVG_NS = "http://www.w3.org/2000/svg";

const RIDGES: Array<{ fill: string; points: string }> = [
  { fill: "#2a2228", points: "0,400 0,210 90,150 170,195 260,95 340,170 420,120 520,190 600,80 690,160 780,110 870,180 960,130 1040,200 1040,400" },
  { fill: "#221c21", points: "0,400 0,260 120,200 210,250 300,180 400,245 480,205 590,270 680,215 790,265 880,225 1040,280 1040,400" },
  { fill: "#1b171b", points: "0,400 0,320 140,285 260,330 380,295 500,340 640,300 760,345 900,310 1040,340 1040,400" },
];

export function backdrop(options: { embers?: boolean } = {}): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "dq-backdrop";
  wrap.setAttribute("aria-hidden", "true");

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 1040 400");
  svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
  for (const r of RIDGES) {
    const poly = document.createElementNS(SVG_NS, "polygon");
    poly.setAttribute("points", r.points);
    poly.setAttribute("fill", r.fill);
    svg.appendChild(poly);
  }
  wrap.appendChild(svg);

  if (options.embers) wrap.appendChild(embers(18));
  return wrap;
}

export function embers(count: number): HTMLElement {
  const layer = document.createElement("div");
  layer.className = "dq-embers";
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    // Deterministic spread so the layout is stable between renders.
    const left = (i * 37) % 100;
    const duration = 7 + ((i * 13) % 7);
    const delay = (i * 1.3) % 9;
    const drift = ((i % 5) - 2) * 18;
    s.style.left = `${left}%`;
    s.style.animationDuration = `${duration}s`;
    s.style.animationDelay = `${delay}s`;
    s.style.setProperty("--drift", `${drift}px`);
    if (i % 3 === 0) s.style.background = "var(--dq-gold)";
    layer.appendChild(s);
  }
  return layer;
}

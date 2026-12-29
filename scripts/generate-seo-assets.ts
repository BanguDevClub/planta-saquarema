import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MASTER_PLAN } from "../src/data/plan.ts";
import { renderMasterPlanSVG } from "../src/engine/svg-renderer.ts";

const root = join(import.meta.dir, "..");
const publicDir = join(root, "public");
const tempDir = mkdtempSync(join(tmpdir(), "planta-saquarema-seo-"));

mkdirSync(publicDir, { recursive: true });

try {
  // 1. Render inner floor plan SVG (terreo) cleanly without redundant outer framing text
  const rawPlan = renderMasterPlanSVG(MASTER_PLAN, {
    view: "terreo",
    layers: {
      furniture: true,
      dimensions: false,
      landscaping: true,
      labels: true,
      bioclimatic: false,
      grid: false,
      zones: false,
    },
    theme: "light",
    standalone: false,
  });

  // Strip outer <svg ...> and </svg> to nest cleanly inside the OG card
  const planInner = rawPlan
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "");

  const ogSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7F4EE"/>
      <stop offset="100%" stop-color="#ECE7DC"/>
    </linearGradient>
    <linearGradient id="accent-bar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#265C56"/>
      <stop offset="100%" stop-color="#1E4B46"/>
    </linearGradient>
    <pattern id="bg-grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(38,92,86,0.06)" stroke-width="1"/>
    </pattern>
    <filter id="card-shadow" x="-10%" y="-10%" width="125%" height="125%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1E2420" flood-opacity="0.16"/>
    </filter>
    <clipPath id="plan-clip">
      <rect x="708" y="34" width="448" height="562" rx="18"/>
    </clipPath>
    <clipPath id="plan-inner-clip">
      <rect x="720" y="46" width="424" height="538" rx="12"/>
    </clipPath>
  </defs>

  <!-- Editorial background -->
  <rect width="1200" height="630" fill="url(#bg-grad)"/>
  <rect width="1200" height="630" fill="url(#bg-grid)"/>
  <rect x="0" y="0" width="12" height="630" fill="url(#accent-bar)"/>

  <!-- Left brand & title column -->
  <g transform="translate(68, 72)">
    <!-- Eyebrow pill -->
    <rect x="0" y="0" width="296" height="32" rx="16" fill="#265C56" opacity="0.1"/>
    <rect x="0" y="0" width="296" height="32" rx="16" fill="none" stroke="#265C56" stroke-width="1.2" opacity="0.35"/>
    <circle cx="18" cy="16" r="4.5" fill="#265C56"/>
    <text x="32" y="21" fill="#265C56" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" letter-spacing="1.1">SAQUAREMA, RJ · 15 × 25 M</text>

    <!-- Main heading -->
    <text x="0" y="118" fill="#1E2420" font-family="DejaVu Serif, Georgia, serif" font-size="68" font-weight="700">Planta</text>
    <text x="0" y="186" fill="#265C56" font-family="DejaVu Serif, Georgia, serif" font-size="68" font-weight="700">Saquarema</text>

    <!-- Subtitle -->
    <text x="0" y="236" fill="#4E5B52" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="400">Planta arquitetônica detalhada, mobiliada</text>
    <text x="0" y="266" fill="#4E5B52" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="400">e interativa para terreno de 375 m²</text>

    <!-- Program pills -->
    <g transform="translate(0, 304)">
      <rect x="0" y="0" width="178" height="40" rx="10" fill="#FCFBF8" stroke="#D7CEBF" stroke-width="1.4"/>
      <circle cx="18" cy="20" r="5" fill="#265C56"/>
      <text x="31" y="25" fill="#1E2420" font-family="DejaVu Sans, sans-serif" font-size="14.5" font-weight="700">Casa Principal</text>

      <rect x="190" y="0" width="196" height="40" rx="10" fill="#FCFBF8" stroke="#D7CEBF" stroke-width="1.4"/>
      <circle cx="208" cy="20" r="5" fill="#B56345"/>
      <text x="221" y="25" fill="#1E2420" font-family="DejaVu Sans, sans-serif" font-size="14.5" font-weight="700">Casa Secundária</text>

      <rect x="398" y="0" width="136" height="40" rx="10" fill="#FCFBF8" stroke="#D7CEBF" stroke-width="1.4"/>
      <circle cx="416" cy="20" r="5" fill="#4F6D8A"/>
      <text x="429" y="25" fill="#1E2420" font-family="DejaVu Sans, sans-serif" font-size="14.5" font-weight="700">4 Kitnets</text>
    </g>

    <!-- Mini metrics bar -->
    <g transform="translate(0, 376)">
      <rect x="0" y="0" width="534" height="68" rx="12" fill="#265C56"/>
      <text x="24" y="28" fill="#CBE1DC" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700">OCUPAÇÃO</text>
      <text x="24" y="51" fill="#FFFFFF" font-family="DejaVu Sans Mono, monospace" font-size="21" font-weight="700">43,8%</text>

      <line x1="158" y1="16" x2="158" y2="52" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <text x="180" y="28" fill="#CBE1DC" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700">PERMEÁVEL</text>
      <text x="180" y="51" fill="#FFFFFF" font-family="DejaVu Sans Mono, monospace" font-size="21" font-weight="700">42,7%</text>

      <line x1="330" y1="16" x2="330" y2="52" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <text x="352" y="28" fill="#CBE1DC" font-family="DejaVu Sans Mono, monospace" font-size="11" font-weight="700">VAGAS</text>
      <text x="352" y="51" fill="#FFFFFF" font-family="DejaVu Sans Mono, monospace" font-size="21" font-weight="700">3 + BIKE</text>
    </g>

    <!-- Footer URL + Open Source -->
    <text x="0" y="492" fill="#5D685F" font-family="DejaVu Sans Mono, monospace" font-size="14" font-weight="600">bangudevclub.github.io/planta-saquarema</text>
    <text x="0" y="516" fill="#7B867D" font-family="DejaVu Sans, sans-serif" font-size="13.5">Open Source (MIT · BanguDevClub) · Feito com Bun</text>
  </g>

  <!-- Right architectural blueprint preview card -->
  <g filter="url(#card-shadow)">
    <rect x="708" y="34" width="448" height="562" rx="18" fill="#FCFBF8" stroke="#D7CEBF" stroke-width="1.5"/>
  </g>
  <g clip-path="url(#plan-inner-clip)">
    <rect x="720" y="46" width="424" height="538" fill="#F7F4EE"/>
    <svg x="720" y="46" width="424" height="538" viewBox="-20 -20 760 1245" preserveAspectRatio="xMidYMid meet">
      ${planInner}
    </svg>
  </g>
  <!-- Crisp subtle overlay tag on card -->
  <rect x="734" y="58" width="126" height="24" rx="12" fill="#265C56"/>
  <text x="797" y="74" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans Mono, monospace" font-size="10.5" font-weight="700">VISTA TÉRREO</text>
</svg>`;

  const iconSvg = (
    size: number,
    radius: number,
  ): string => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="#265C56"/>
  <path d="M14 50V14h36v36H14zm8-8h20V22H22v20z" fill="#F7F4EE"/>
  <rect x="28" y="28" width="8" height="8" rx="1" fill="#B88652"/>
  <line x1="32" y1="14" x2="32" y2="28" stroke="#265C56" stroke-width="3"/>
  <line x1="14" y1="32" x2="28" y2="32" stroke="#265C56" stroke-width="3"/>
</svg>`;

  const ogSvgPath = join(tempDir, "og-image.svg");
  const touchSvgPath = join(tempDir, "apple-touch-icon.svg");
  const icon512SvgPath = join(tempDir, "icon-512.svg");

  writeFileSync(ogSvgPath, ogSvg, "utf8");
  writeFileSync(touchSvgPath, iconSvg(180, 14), "utf8");
  writeFileSync(icon512SvgPath, iconSvg(512, 12), "utf8");

  const renders: Array<[string, string, number, number]> = [
    [ogSvgPath, join(publicDir, "og-image.png"), 1200, 630],
    [touchSvgPath, join(publicDir, "apple-touch-icon.png"), 180, 180],
    [icon512SvgPath, join(publicDir, "icon-512.png"), 512, 512],
  ];

  for (const [src, dst, w, h] of renders) {
    const proc = Bun.spawnSync(
      ["rsvg-convert", "-w", String(w), "-h", String(h), src, "-o", dst],
      { stdio: ["inherit", "inherit", "inherit"] },
    );
    if (proc.exitCode !== 0) {
      throw new Error(`Falha ao gerar ${dst} com rsvg-convert.`);
    }
    const kb = (Bun.file(dst).size / 1024).toFixed(1);
    console.log(`Gerado: ${dst.replace(`${root}/`, "")} (${w}×${h}, ${kb} kB)`);
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

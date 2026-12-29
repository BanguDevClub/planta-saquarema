import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MASTER_PLAN } from "../src/data/plan.ts";
import type { FloorView } from "../src/data/types.ts";
import { renderMasterPlanSVG } from "../src/engine/svg-renderer.ts";

const outDir = join(import.meta.dir, "..", "dist", "svg");
mkdirSync(outDir, { recursive: true });

const views: FloorView[] = ["implantacao", "terreo", "superior", "cobertura"];
const layers = {
  furniture: true,
  dimensions: true,
  landscaping: true,
  labels: true,
  bioclimatic: true,
  grid: false,
  zones: false,
};

for (const view of views) {
  const svg = renderMasterPlanSVG(MASTER_PLAN, {
    view,
    layers,
    theme: "light",
    standalone: true,
  });
  const file = join(outDir, `planta-saquarema-${view}.svg`);
  writeFileSync(file, svg, "utf8");
  console.log(
    `SVG gerado: dist/svg/planta-saquarema-${view}.svg (${(svg.length / 1024).toFixed(1)} kB)`,
  );
}

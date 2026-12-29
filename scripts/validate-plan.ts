import { MASTER_PLAN } from "../src/data/plan.ts";
import {
  computeUrbanIndices,
  formatArea,
  formatPercent,
  validateMasterPlan,
} from "../src/engine/geometry.ts";

const issues = validateMasterPlan(MASTER_PLAN);
const errors = issues.filter((i) => i.severity === "error");
const warnings = issues.filter((i) => i.severity === "warning");
const indices = computeUrbanIndices(MASTER_PLAN);

console.log("=== Validação Geométrica & Urbanística — Planta Saquarema ===");
console.log(
  `Terreno: ${MASTER_PLAN.meta.lotWidth}×${MASTER_PLAN.meta.lotDepth} m (${formatArea(indices.lotArea)})`,
);
console.log(
  `Projeção: ${formatArea(indices.footprintArea)} | TO: ${formatPercent(indices.occupancyRate)} | TP: ${formatPercent(indices.permeabilityRate)} | CA: ${indices.floorAreaRatio.toFixed(2)}`,
);
console.log(
  `Ambientes: ${MASTER_PLAN.rooms.length} | Móveis: ${MASTER_PLAN.furniture.length} | Espécimes paisagismo: ${MASTER_PLAN.trees.length}`,
);

if (warnings.length > 0) {
  console.log(`\nAvisos (${warnings.length}):`);
  for (const w of warnings) console.log(`  [AVISO] ${w.code}: ${w.message}`);
}

if (errors.length > 0) {
  console.error(`\nErros (${errors.length}):`);
  for (const e of errors) console.error(`  [ERRO] ${e.code}: ${e.message}`);
  process.exit(1);
}

console.log("\nOK: nenhum erro geométrico ou normativo encontrado.");

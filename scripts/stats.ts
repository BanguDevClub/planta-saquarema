import { MASTER_PLAN } from "../src/data/plan.ts";
import {
  computeBuildingSummaries,
  computeUrbanIndices,
  formatArea,
  formatPercent,
} from "../src/engine/geometry.ts";

const indices = computeUrbanIndices(MASTER_PLAN);
const summaries = computeBuildingSummaries(MASTER_PLAN);

console.log("\nPlanta Saquarema — Resumo Executivo");
console.log("===================================");
console.log(
  `Terreno:               ${MASTER_PLAN.meta.lotWidth} × ${MASTER_PLAN.meta.lotDepth} m (${formatArea(indices.lotArea)})`,
);
console.log(
  `Projeção edificada:    ${formatArea(indices.footprintArea)} (${formatPercent(indices.occupancyRate)})`,
);
console.log(
  `Área construída total: ${formatArea(indices.totalBuiltArea)} (CA ${indices.floorAreaRatio.toFixed(2)})`,
);
console.log(
  `Área permeável est.:   ${formatArea(indices.permeableArea)} (${formatPercent(indices.permeabilityRate)})`,
);
console.log(`Área livre descoberta: ${formatArea(indices.openArea)}`);
console.log(
  `Unidades:              ${indices.unitCount} (2 casas + ${indices.kitnetCount} kitnets)`,
);
console.log(`Vagas:                 ${indices.parkingSpots}`);
console.log(
  `Cisterna pluvial:      ${MASTER_PLAN.cistern.capacityLiters.toLocaleString("pt-BR")} L`,
);
console.log(
  `Caixas d'água cob.:    ${MASTER_PLAN.buildings.reduce((s, b) => s + b.waterTankLiters, 0).toLocaleString("pt-BR")} L`,
);
console.log(
  `Painéis solares:       ${MASTER_PLAN.buildings.reduce((s, b) => s + b.solarPanelCount, 0)} módulos`,
);

console.log("\nEdificações:");
for (const b of summaries) {
  console.log(
    `  - ${b.name.padEnd(26)} | ${b.floors} pav. | Proj: ${formatArea(b.footprintArea).padStart(10)} | Total: ${formatArea(b.totalBuiltArea).padStart(10)} | Vagas: ${b.parkingSpots}`,
  );
}
console.log("");

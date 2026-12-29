import type { BuildingId, MasterPlan, Rect, RoomDef } from "../data/types.ts";

export interface UrbanIndices {
  lotArea: number;
  footprintArea: number;
  totalBuiltArea: number;
  occupancyRate: number; // %
  floorAreaRatio: number; // Coeficiente de Aproveitamento (CA)
  permeableArea: number;
  permeabilityRate: number; // %
  openArea: number;
  parkingSpots: number;
  unitCount: number;
  kitnetCount: number;
}

export interface BuildingSummary {
  id: BuildingId;
  name: string;
  floors: number;
  footprintArea: number;
  totalBuiltArea: number;
  netGroundArea: number;
  netUpperArea: number;
  roomCount: number;
  parkingSpots: number;
}

export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
}

const EPS = 0.001;

export const rectArea = (r: Rect): number => r.w * r.h;

export const rectsOverlap = (a: Rect, b: Rect): boolean => {
  return (
    a.x + EPS < b.x + b.w &&
    a.x + a.w - EPS > b.x &&
    a.y + EPS < b.y + b.h &&
    a.y + a.h - EPS > b.y
  );
};

export const rectInside = (inner: Rect, outer: Rect): boolean => {
  return (
    inner.x >= outer.x - EPS &&
    inner.y >= outer.y - EPS &&
    inner.x + inner.w <= outer.x + outer.w + EPS &&
    inner.y + inner.h <= outer.y + outer.h + EPS
  );
};

export const formatArea = (value: number): string =>
  `${value.toFixed(2).replace(".", ",")} m²`;

export const formatMeters = (value: number): string =>
  `${value.toFixed(2).replace(".", ",")} m`;

export const formatPercent = (value: number): string =>
  `${value.toFixed(1).replace(".", ",")}%`;

export function computeUrbanIndices(plan: MasterPlan): UrbanIndices {
  const lotArea = plan.meta.lotWidth * plan.meta.lotDepth;
  const footprintArea = plan.buildings.reduce((sum, b) => sum + rectArea(b), 0);
  const totalBuiltArea = plan.buildings.reduce(
    (sum, b) => sum + rectArea(b) * b.floors,
    0,
  );
  const occupancyRate = (footprintArea / lotArea) * 100;
  const floorAreaRatio = totalBuiltArea / lotArea;

  // Estimate permeable area from exterior zones minus pool footprint
  let permeableArea = 0;
  for (const zone of plan.exteriorZones) {
    permeableArea += rectArea(zone) * zone.permeableRatio;
  }
  const permeabilityRate = (permeableArea / lotArea) * 100;

  const parkingSpots = plan.buildings.reduce(
    (sum, b) => sum + b.parkingSpots,
    0,
  );

  return {
    lotArea,
    footprintArea,
    totalBuiltArea,
    occupancyRate,
    floorAreaRatio,
    permeableArea,
    permeabilityRate,
    openArea: lotArea - footprintArea,
    parkingSpots,
    unitCount: 6, // 1 Casa Principal + 1 Casa Secundária + 4 Kitnets
    kitnetCount: 4,
  };
}

export function computeBuildingSummaries(plan: MasterPlan): BuildingSummary[] {
  return plan.buildings.map((b) => {
    const rooms = plan.rooms.filter((r) => r.buildingId === b.id);
    const groundRooms = rooms.filter((r) => r.floor === "terreo");
    const upperRooms = rooms.filter((r) => r.floor === "superior");
    return {
      id: b.id,
      name: b.name,
      floors: b.floors,
      footprintArea: rectArea(b),
      totalBuiltArea: rectArea(b) * b.floors,
      netGroundArea: groundRooms.reduce((s, r) => s + rectArea(r), 0),
      netUpperArea: upperRooms.reduce((s, r) => s + rectArea(r), 0),
      roomCount: rooms.length,
      parkingSpots: b.parkingSpots,
    };
  });
}

export function getRoomById(plan: MasterPlan, id: string): RoomDef | undefined {
  return plan.rooms.find((r) => r.id === id);
}

export function validateMasterPlan(plan: MasterPlan): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const lot: Rect = {
    x: 0,
    y: 0,
    w: plan.meta.lotWidth,
    h: plan.meta.lotDepth,
  };

  // 1. Building lot bounds & pairwise overlaps
  for (const b of plan.buildings) {
    if (!rectInside(b, lot)) {
      issues.push({
        severity: "error",
        code: "BUILDING_OUT_OF_BOUNDS",
        message: `Edificação "${b.name}" ultrapassa os limites do terreno 15×25 m.`,
      });
    }
    if (b.y < plan.meta.frontSetback - EPS) {
      issues.push({
        severity: "warning",
        code: "FRONT_SETBACK_VIOLATION",
        message: `Edificação "${b.name}" avança sobre o recuo frontal de ${plan.meta.frontSetback} m.`,
      });
    }
  }

  for (let i = 0; i < plan.buildings.length; i++) {
    for (let j = i + 1; j < plan.buildings.length; j++) {
      const a = plan.buildings[i]!;
      const b = plan.buildings[j]!;
      if (rectsOverlap(a, b)) {
        issues.push({
          severity: "error",
          code: "BUILDING_OVERLAP",
          message: `Sobreposição detectada entre "${a.name}" e "${b.name}".`,
        });
      }
    }
  }

  // 2. Room bounds inside parent building & pairwise overlaps per floor
  const buildingMap = new Map(plan.buildings.map((b) => [b.id, b]));
  for (const r of plan.rooms) {
    const parent = buildingMap.get(r.buildingId);
    if (!parent) {
      issues.push({
        severity: "error",
        code: "ORPHAN_ROOM",
        message: `Ambiente "${r.id}" referencia edificação inexistente "${r.buildingId}".`,
      });
      continue;
    }
    if (!rectInside(r, parent)) {
      issues.push({
        severity: "error",
        code: "ROOM_OUT_OF_BUILDING",
        message: `Ambiente "${r.name}" (${r.id}) ultrapassa o perímetro de "${parent.name}".`,
      });
    }
    if (r.w <= 0 || r.h <= 0) {
      issues.push({
        severity: "error",
        code: "ROOM_INVALID_DIM",
        message: `Ambiente "${r.id}" possui dimensão nula ou negativa.`,
      });
    }
  }

  const floors: Array<"terreo" | "superior"> = ["terreo", "superior"];
  for (const floor of floors) {
    const floorRooms = plan.rooms.filter((r) => r.floor === floor);
    for (let i = 0; i < floorRooms.length; i++) {
      for (let j = i + 1; j < floorRooms.length; j++) {
        const a = floorRooms[i]!;
        const b = floorRooms[j]!;
        if (rectsOverlap(a, b)) {
          issues.push({
            severity: "error",
            code: "ROOM_OVERLAP",
            message: `Sobreposição no pavimento ${floor}: "${a.id}" × "${b.id}".`,
          });
        }
      }
    }
  }

  // 3. Unique IDs
  const seenIds = new Set<string>();
  for (const r of plan.rooms) {
    if (seenIds.has(r.id)) {
      issues.push({
        severity: "error",
        code: "DUPLICATE_ROOM_ID",
        message: `ID de ambiente duplicado: "${r.id}".`,
      });
    }
    seenIds.add(r.id);
  }

  // 4. Exterior zones inside lot
  for (const ext of plan.exteriorZones) {
    if (!rectInside(ext, lot)) {
      issues.push({
        severity: "error",
        code: "EXTERIOR_OUT_OF_BOUNDS",
        message: `Zona externa "${ext.name}" ultrapassa o terreno.`,
      });
    }
  }

  // 5. Blondel stair comfort rule (2e + p = 0.63..0.65 m)
  const { riserHeight, treadDepth, risers } = plan.sharedStair;
  const blondel = 2 * riserHeight + treadDepth;
  if (blondel < 0.62 || blondel > 0.66) {
    issues.push({
      severity: "warning",
      code: "STAIR_BLONDEL",
      message: `Fórmula de Blondel fora da faixa ideal (${blondel.toFixed(2)} m).`,
    });
  }
  const totalRise = risers * riserHeight;
  if (Math.abs(totalRise - plan.meta.floorHeight) > 0.05) {
    issues.push({
      severity: "error",
      code: "STAIR_HEIGHT_MISMATCH",
      message: `Altura vencida pela escada (${totalRise.toFixed(2)} m) difere do pé-direito (${plan.meta.floorHeight.toFixed(2)} m).`,
    });
  }

  // 6. Urban indices checks
  const indices = computeUrbanIndices(plan);
  if (indices.occupancyRate > 55) {
    issues.push({
      severity: "warning",
      code: "HIGH_OCCUPANCY",
      message: `Taxa de ocupação elevada: ${indices.occupancyRate.toFixed(1)}%.`,
    });
  }
  if (indices.permeabilityRate < 20) {
    issues.push({
      severity: "warning",
      code: "LOW_PERMEABILITY",
      message: `Taxa de permeabilidade abaixo de 20%: ${indices.permeabilityRate.toFixed(1)}%.`,
    });
  }

  // 7. Program verification
  const principal = buildingMap.get("principal");
  const secundaria = buildingMap.get("secundaria");
  if (!principal || principal.floors !== 2 || principal.parkingSpots !== 2) {
    issues.push({
      severity: "error",
      code: "PROGRAM_PRINCIPAL",
      message: "Casa Principal deve possuir 2 pavimentos e 2 vagas.",
    });
  }
  if (!secundaria || secundaria.floors !== 2 || secundaria.parkingSpots !== 1) {
    issues.push({
      severity: "error",
      code: "PROGRAM_SECUNDARIA",
      message: "Casa Secundária deve possuir 2 pavimentos e 1 vaga.",
    });
  }
  const kitnetBuildings = plan.buildings.filter((b) =>
    b.id.startsWith("kitnet"),
  );
  if (
    kitnetBuildings.length !== 2 ||
    kitnetBuildings.some((b) => b.floors !== 2)
  ) {
    issues.push({
      severity: "error",
      code: "PROGRAM_KITNETS",
      message:
        "Devem existir 2 prédios de kitnets com 2 pavimentos cada (4 kitnets).",
    });
  }

  return issues;
}

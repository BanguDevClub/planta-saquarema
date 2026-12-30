import { describe, expect, test } from "bun:test";
import { MASTER_PLAN } from "../src/data/plan.ts";
import {
  computeBuildingSummaries,
  computeUrbanIndices,
  rectArea,
  rectsOverlap,
  validateMasterPlan,
} from "../src/engine/geometry.ts";
import { renderMasterPlanSVG } from "../src/engine/svg-renderer.ts";

describe("Planta Saquarema — Invariantes Arquitetônicos", () => {
  test("terreno é exatamente 15×25 m (375 m²)", () => {
    expect(MASTER_PLAN.meta.lotWidth).toBe(15);
    expect(MASTER_PLAN.meta.lotDepth).toBe(25);
    expect(computeUrbanIndices(MASTER_PLAN).lotArea).toBe(375);
  });

  test("atende ao programa completo: casa principal, secundária e 4 kitnets", () => {
    const principal = MASTER_PLAN.buildings.find((b) => b.id === "principal");
    const secundaria = MASTER_PLAN.buildings.find((b) => b.id === "secundaria");
    const kitnets = MASTER_PLAN.buildings.filter((b) =>
      b.id.startsWith("kitnet"),
    );

    expect(principal?.floors).toBe(2);
    expect(principal?.parkingSpots).toBe(2);
    expect(secundaria?.floors).toBe(2);
    expect(secundaria?.parkingSpots).toBe(1);
    expect(kitnets.length).toBe(2);
    expect(kitnets.every((k) => k.floors === 2)).toBe(true);
  });

  test("não possui erros geométricos, sobreposições ou violações de limite", () => {
    const issues = validateMasterPlan(MASTER_PLAN);
    const errors = issues.filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
  });

  test("mantém índices urbanísticos saudáveis (TO < 50%, TP >= 25%)", () => {
    const idx = computeUrbanIndices(MASTER_PLAN);
    expect(idx.occupancyRate).toBeLessThan(50);
    expect(idx.permeabilityRate).toBeGreaterThanOrEqual(25);
    expect(idx.parkingSpots).toBe(3);
  });

  test("soma de áreas úteis internas coincide com as caixas internas das edificações", () => {
    const summaries = computeBuildingSummaries(MASTER_PLAN);
    const principal = summaries.find((s) => s.id === "principal")!;
    const secundaria = summaries.find((s) => s.id === "secundaria")!;
    const kitnetA = summaries.find((s) => s.id === "kitnetA")!;
    const kitnetB = summaries.find((s) => s.id === "kitnetB")!;

    expect(principal.netGroundArea).toBeCloseTo(5.7 * 9.3, 2);
    expect(principal.netUpperArea).toBeCloseTo(5.7 * 9.3, 2);
    expect(secundaria.netGroundArea).toBeCloseTo(5.5 * 7.5, 2);
    expect(secundaria.netUpperArea).toBeCloseTo(5.5 * 7.5, 2);
    expect(kitnetA.netGroundArea).toBeCloseTo(5.7 * 4.9, 2);
    expect(kitnetA.netUpperArea).toBeCloseTo(5.7 * 4.9, 2);
    expect(kitnetB.netGroundArea).toBeCloseTo(5.5 * 4.9, 2);
    expect(kitnetB.netUpperArea).toBeCloseTo(5.5 * 4.9, 2);
  });

  test("escada compartilhada atende à fórmula de Blondel", () => {
    const { riserHeight, treadDepth, risers } = MASTER_PLAN.sharedStair;
    const blondel = 2 * riserHeight + treadDepth;
    expect(blondel).toBeGreaterThanOrEqual(0.63);
    expect(blondel).toBeLessThanOrEqual(0.65);
    expect(risers * riserHeight).toBeCloseTo(MASTER_PLAN.meta.floorHeight, 2);
  });

  test("mobiliário inclui exatamente 3 carros nas vagas frontais", () => {
    const cars = MASTER_PLAN.furniture.filter((f) => f.kind === "car");
    expect(cars.length).toBe(3);
    expect(
      cars.every((c) => c.y >= 0 && c.y + c.h <= MASTER_PLAN.meta.frontSetback),
    ).toBe(true);
  });

  test("orientação frontal aponta para Sul 180° (praia) com ventos marítimos", () => {
    expect(MASTER_PLAN.meta.streetName).toContain("SUL 180°");
    expect(MASTER_PLAN.meta.prevailingWind).toContain("S 180°");
  });

  test("jardim frontal da Casa Secundária inclui ducha externa e tanque", () => {
    const outdoorShowers = MASTER_PLAN.furniture.filter(
      (f) => f.kind === "outdoor-shower" && f.y < MASTER_PLAN.meta.frontSetback,
    );
    const frontTanks = MASTER_PLAN.furniture.filter(
      (f) => f.kind === "tank-sink" && f.y < MASTER_PLAN.meta.frontSetback,
    );
    expect(outdoorShowers.length).toBe(1);
    expect(frontTanks.length).toBe(1);
  });

  test("entrada do BWC nas 4 kitnets está livre de móveis por dentro e por fora", () => {
    for (const floor of ["terreo", "superior"] as const) {
      const bwcDoors = MASTER_PLAN.doors[floor].filter(
        (d) =>
          d.y === 22.05 && d.orientation === "h" && (d.x < 2.4 || d.x > 12.6),
      );
      expect(bwcDoors.length).toBe(2);
      const floorFurniture = MASTER_PLAN.furniture.filter(
        (f) => f.floor === floor && f.kind !== "rug",
      );
      for (const door of bwcDoors) {
        const insideClearance = {
          x: door.x,
          y: door.y,
          w: door.width,
          h: 0.65,
        };
        const outsideClearance = {
          x: door.x,
          y: door.y - 0.65,
          w: door.width,
          h: 0.65,
        };
        for (const item of floorFurniture) {
          expect(rectsOverlap(item, insideClearance)).toBe(false);
          expect(rectsOverlap(item, outsideClearance)).toBe(false);
        }
      }
    }
  });

  test("todas as 4 vistas renderizam SVG válido com rua Sul 180° e legenda", () => {
    const layers = {
      furniture: true,
      dimensions: true,
      landscaping: true,
      labels: true,
      bioclimatic: true,
      grid: true,
      zones: false,
    };

    for (const view of [
      "implantacao",
      "terreo",
      "superior",
      "cobertura",
    ] as const) {
      const svg = renderMasterPlanSVG(MASTER_PLAN, {
        view,
        layers,
        theme: "light",
      });
      expect(svg.startsWith("<svg ")).toBe(true);
      expect(svg.endsWith("</svg>")).toBe(true);
      expect(svg).toContain("RUA DAS ONDAS");
      expect(svg).toContain("SUL 180°");
      expect(svg).toContain("layer-legend");
      expect(svg).toContain("Planta Saquarema");
      const svgWithoutComments = svg.replace(/<!--[\s\S]*?-->/g, "");
      expect(svgWithoutComments).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#)/);
    }

    const totalRoomsArea = MASTER_PLAN.rooms.reduce(
      (s, r) => s + rectArea(r),
      0,
    );
    expect(totalRoomsArea).toBeGreaterThan(250);
  });
});

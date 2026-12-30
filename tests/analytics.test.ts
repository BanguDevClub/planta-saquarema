import { describe, expect, test } from "bun:test";
import { MASTER_PLAN } from "../src/data/plan.ts";
import {
  computePlanAnalytics,
  SAQUAREMA_CLIMATE_MONTHLY,
} from "../src/engine/analytics.ts";
import {
  renderEnergyChart,
  renderMonthlyChart,
  renderThermalDonut,
  renderThermalStackedChart,
  renderWaterChart,
} from "../src/engine/charts.ts";

describe("Dashboard & Analytics — Planta Saquarema", () => {
  test("calcula corretamente 12 meses de climatologia de Saquarema", () => {
    expect(SAQUAREMA_CLIMATE_MONTHLY.length).toBe(12);
    const avgHsp =
      SAQUAREMA_CLIMATE_MONTHLY.reduce((s, m) => s + m.hsp, 0) / 12;
    expect(avgHsp).toBeGreaterThan(4.8);
    expect(avgHsp).toBeLessThan(5.3);
  });

  test("calcula geração solar realista para 20 placas (11 kWp)", () => {
    const anual = computePlanAnalytics(MASTER_PLAN, "anual");
    expect(anual.totals.solarPanels).toBe(20);
    expect(anual.totals.solarKwP).toBeCloseTo(11, 2);
    expect(anual.totals.solarGenKwhMonth).toBeGreaterThan(1150);
    expect(anual.totals.solarGenKwhMonth).toBeLessThan(1500);
    expect(anual.totals.waterReserveLiters).toBe(9000);
    expect(anual.totals.cisternLiters).toBe(5000);
  });

  test("verão tem carga térmica e consumo de água/energia maiores que inverno", () => {
    const verao = computePlanAnalytics(MASTER_PLAN, "verao");
    const inverno = computePlanAnalytics(MASTER_PLAN, "inverno");

    expect(verao.totals.totalBtu).toBeGreaterThan(inverno.totals.totalBtu);
    expect(verao.totals.energyUseKwhMonth).toBeGreaterThan(
      inverno.totals.energyUseKwhMonth,
    );
    expect(verao.totals.waterUseLitersDay).toBeGreaterThan(
      inverno.totals.waterUseLitersDay,
    );
    expect(verao.totals.solarGenKwhMonth).toBeGreaterThan(
      inverno.totals.solarGenKwhMonth,
    );
  });

  test("todos os 47 cômodos possuem BTU/h positivo e soma bate com os imóveis", () => {
    const data = computePlanAnalytics(MASTER_PLAN, "anual");
    expect(data.rooms.length).toBe(47);
    expect(data.rooms.every((r) => r.thermal.totalBtu > 0)).toBe(true);

    const roomsSumBtu = data.rooms.reduce((s, r) => s + r.thermal.totalBtu, 0);
    const buildingsSumBtu = data.buildings.reduce(
      (s, b) => s + b.thermal.totalBtu,
      0,
    );
    expect(buildingsSumBtu).toBe(roomsSumBtu);
    expect(data.totals.totalBtu).toBe(buildingsSumBtu);
  });

  test("todos os 5 gráficos SVG interativos renderizam XML válido", () => {
    const data = computePlanAnalytics(MASTER_PLAN, "anual");
    const svgs = [
      renderThermalStackedChart(data.buildings, "light"),
      renderEnergyChart(data.buildings, "light"),
      renderWaterChart(data.buildings, "light"),
      renderMonthlyChart(data.monthlySeries, "dark"),
      renderThermalDonut(data.totals.thermalBreakdown, "light"),
    ];

    for (const svg of svgs) {
      expect(svg.startsWith("<svg ")).toBe(true);
      expect(svg.endsWith("</svg>")).toBe(true);
      expect(svg).toContain("data-chart-tip=");
      const clean = svg.replace(/<!--[\s\S]*?-->/g, "");
      expect(clean).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#)/);
    }
  });
});

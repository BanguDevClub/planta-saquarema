import { MASTER_PLAN } from "./data/plan.ts";
import type { BuildingId, RoomCategory } from "./data/types.ts";
import {
  type ClimateScenario,
  computePlanAnalytics,
  ENGINEERING_CONSTANTS,
  type RoomAnalytics,
  SCENARIO_META,
} from "./engine/analytics.ts";
import {
  renderEnergyChart,
  renderMonthlyChart,
  renderThermalDonut,
  renderThermalStackedChart,
  renderWaterChart,
} from "./engine/charts.ts";
import { formatArea, formatMeters, rectArea } from "./engine/geometry.ts";

export interface DashboardFilterState {
  scenario: ClimateScenario;
  building: "all" | BuildingId;
  floor: "all" | "terreo" | "superior";
  category: "all" | RoomCategory;
  search: string;
  sortKey: "name" | "area" | "btu" | "btuM2" | "solar" | "ac";
  sortDir: "asc" | "desc";
}

export const defaultDashboardState = (): DashboardFilterState => ({
  scenario: "anual",
  building: "all",
  floor: "all",
  category: "all",
  search: "",
  sortKey: "btu",
  sortDir: "desc",
});

const esc = (s: string): string =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const fmtInt = (n: number): string => Math.round(n).toLocaleString("pt-BR");
const fmtDec = (n: number, d = 1): string => n.toFixed(d).replace(".", ",");

const CATEGORY_LABELS: Record<RoomCategory, string> = {
  social: "Social",
  cozinha: "Cozinha",
  intimo: "Íntimo",
  banho: "Banho",
  servico: "Serviço",
  circulacao: "Circulação",
  externo: "Externo",
  garagem: "Garagem",
};

function filterRooms(
  rooms: RoomAnalytics[],
  filters: DashboardFilterState,
): RoomAnalytics[] {
  const q = filters.search.trim().toLowerCase();
  const list = rooms.filter((r) => {
    if (filters.building !== "all" && r.room.buildingId !== filters.building) {
      return false;
    }
    if (filters.floor !== "all" && r.room.floor !== filters.floor) {
      return false;
    }
    if (filters.category !== "all" && r.room.category !== filters.category) {
      return false;
    }
    if (q) {
      const hay =
        `${r.room.name} ${r.room.unitLabel} ${CATEGORY_LABELS[r.room.category]}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = filters.sortDir === "asc" ? 1 : -1;
  list.sort((a, b) => {
    switch (filters.sortKey) {
      case "name":
        return a.room.name.localeCompare(b.room.name, "pt-BR") * dir;
      case "area":
        return (a.areaM2 - b.areaM2) * dir;
      case "btu":
        return (a.thermal.totalBtu - b.thermal.totalBtu) * dir;
      case "btuM2":
        return (a.btuPerM2 - b.btuPerM2) * dir;
      case "solar":
        return (a.thermal.solarWindowsBtu - b.thermal.solarWindowsBtu) * dir;
      case "ac":
        return ((a.recommendedAcBtu ?? 0) - (b.recommendedAcBtu ?? 0)) * dir;
    }
  });
  return list;
}

export function exportRoomsCsv(filters: DashboardFilterState): void {
  const data = computePlanAnalytics(MASTER_PLAN, filters.scenario);
  const rows = filterRooms(data.rooms, filters);
  const header = [
    "Unidade",
    "Ambiente",
    "Pavimento",
    "Categoria",
    "Largura (m)",
    "Comprimento (m)",
    "Area (m2)",
    "Janelas",
    "Faces",
    "BTU/h Sol Janelas",
    "BTU/h Paredes+Teto",
    "BTU/h Ventilacao",
    "BTU/h Interno",
    "BTU/h Credito Brisa",
    "BTU/h Total Liquido",
    "BTU/m2",
    "AC Sugerido (BTU/h)",
    "AC kWh/mes est.",
  ].join(";");

  const lines = rows.map((r) =>
    [
      r.room.unitLabel,
      r.room.name,
      r.room.floor === "terreo" ? "Térreo" : "2º Pavimento",
      CATEGORY_LABELS[r.room.category],
      r.room.w.toFixed(2),
      r.room.h.toFixed(2),
      r.areaM2.toFixed(2),
      r.windowCount,
      r.orientations.join("/"),
      r.thermal.solarWindowsBtu,
      r.thermal.wallsRoofBtu,
      r.thermal.ventilationBtu,
      r.thermal.internalLoadBtu,
      r.thermal.breezeCreditBtu,
      r.thermal.totalBtu,
      r.btuPerM2,
      r.recommendedAcBtu ?? "",
      r.estAcKwhMonth.toFixed(1),
    ].join(";"),
  );

  const blob = new Blob([`\uFEFF${header}\n${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `planta-saquarema-dashboard-${filters.scenario}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function renderDashboardView(
  container: HTMLElement,
  filters: DashboardFilterState,
  theme: "light" | "dark",
  callbacks: {
    onFilterChange: (patch: Partial<DashboardFilterState>) => void;
    onResetFilters: () => void;
    onJumpToRoom: (roomId: string, floor: "terreo" | "superior") => void;
    onExportCsv: () => void;
    showTip: (e: PointerEvent, text: string) => void;
    moveTip: (e: PointerEvent) => void;
    hideTip: () => void;
  },
): void {
  const data = computePlanAnalytics(MASTER_PLAN, filters.scenario);
  const sc = SCENARIO_META[filters.scenario];
  const visibleBuildings =
    filters.building === "all"
      ? data.buildings
      : data.buildings.filter((b) => b.building.id === filters.building);
  const visibleRooms = filterRooms(data.rooms, filters);

  const filteredArea = visibleRooms.reduce((s, r) => s + r.areaM2, 0);
  const filteredBtu = visibleRooms.reduce((s, r) => s + r.thermal.totalBtu, 0);
  const filteredSolarBtu = visibleRooms.reduce(
    (s, r) => s + r.thermal.solarWindowsBtu,
    0,
  );
  const filteredWallsBtu = visibleRooms.reduce(
    (s, r) => s + r.thermal.wallsRoofBtu,
    0,
  );
  const filteredVentBtu = visibleRooms.reduce(
    (s, r) => s + r.thermal.ventilationBtu,
    0,
  );
  const filteredIntBtu = visibleRooms.reduce(
    (s, r) => s + r.thermal.internalLoadBtu,
    0,
  );
  const filteredCreditBtu = visibleRooms.reduce(
    (s, r) => s + r.thermal.breezeCreditBtu,
    0,
  );

  const kpiSolarGen = visibleBuildings.reduce(
    (s, b) => s + b.solarGenKwhMonth,
    0,
  );
  const kpiSolarKwp = visibleBuildings.reduce((s, b) => s + b.solarKwP, 0);
  const kpiEnergyUse = visibleBuildings.reduce(
    (s, b) => s + b.energyUseKwhMonth,
    0,
  );
  const kpiWaterRes = visibleBuildings.reduce(
    (s, b) => s + b.waterReserveLiters,
    0,
  );
  const kpiWaterDay = visibleBuildings.reduce(
    (s, b) => s + b.waterUseLitersDay,
    0,
  );
  const kpiWaterM3 = visibleBuildings.reduce(
    (s, b) => s + b.waterUseM3Month,
    0,
  );
  const kpiSelfPct = Math.round(
    (kpiSolarGen / Math.max(1, kpiEnergyUse)) * 100,
  );
  const kpiAutonomy = kpiWaterRes / Math.max(1, kpiWaterDay);
  const kpiBalance = kpiSolarGen - kpiEnergyUse;
  const sortArrow = (k: DashboardFilterState["sortKey"]): string =>
    filters.sortKey === k ? (filters.sortDir === "asc" ? " ▲" : " ▼") : "";

  const isFiltered =
    filters.building !== "all" ||
    filters.floor !== "all" ||
    filters.category !== "all" ||
    filters.search.trim().length > 0;

  container.innerHTML = `
    <div class="dash-inner">
      <!-- Intro & Scenario Switch -->
      <div class="dash-hero">
        <div>
          <span class="eyebrow">Saquarema, RJ · Frente Sul 180° · Estudo Técnico Interativo</span>
          <h2>Dashboard Energético, Térmico & Hídrico</h2>
          <p>
            Estimativas baseadas na geometria real do terreno 15×25 m (47 cômodos, 20 placas FV, 9.000 L elevados e cisterna pluvial de 5.000 L), cruzadas com irradiação solar <strong>CRESESB/INPE</strong>, <strong>NBR 16401</strong>, <strong>NBR 5626</strong>, <strong>SNIS</strong> e <strong>Procel/EPE</strong>.
          </p>
        </div>
        <div class="dash-scenario-box">
          <span class="kpi-label">Cenário climático (${sc.outdoorTempC.toFixed(0)} °C · HSP ${fmtDec(sc.hsp, 2)})</span>
          <div class="scenario-pills" role="group" aria-label="Cenário climático">
            ${(["verao", "anual", "inverno"] as ClimateScenario[])
              .map(
                (s) =>
                  `<button type="button" class="dash-pill${filters.scenario === s ? " is-active" : ""}" data-dash-scenario="${s}">${SCENARIO_META[s].shortLabel}</button>`,
              )
              .join("")}
          </div>
        </div>
      </div>

      <!-- Sticky Filter Toolbar -->
      <div class="dash-filters" role="region" aria-label="Filtros do dashboard">
        <div class="dash-filter-group">
          <label for="dash-filter-building">Imóvel</label>
          <select id="dash-filter-building">
            <option value="all"${filters.building === "all" ? " selected" : ""}>Todos (4 blocos / 6 unid.)</option>
            ${MASTER_PLAN.buildings
              .map(
                (b) =>
                  `<option value="${b.id}"${filters.building === b.id ? " selected" : ""}>${esc(b.name)}</option>`,
              )
              .join("")}
          </select>
        </div>
        <div class="dash-filter-group">
          <label for="dash-filter-floor">Pavimento</label>
          <select id="dash-filter-floor">
            <option value="all"${filters.floor === "all" ? " selected" : ""}>Todos</option>
            <option value="terreo"${filters.floor === "terreo" ? " selected" : ""}>Térreo</option>
            <option value="superior"${filters.floor === "superior" ? " selected" : ""}>2º Pavimento</option>
          </select>
        </div>
        <div class="dash-filter-group">
          <label for="dash-filter-category">Categoria</label>
          <select id="dash-filter-category">
            <option value="all"${filters.category === "all" ? " selected" : ""}>Todas</option>
          </select>
        </div>
        <div class="dash-filter-group dash-filter-search">
          <label for="dash-search">Buscar cômodo</label>
          <input id="dash-search" type="search" placeholder="Ex.: suíte, cozinha, kitnet..." value="${esc(filters.search)}" />
        </div>
        <div class="dash-filter-actions">
          ${isFiltered ? `<button type="button" class="clear-btn" id="dash-reset">Limpar</button>` : ""}
          <button type="button" class="action-btn dash-csv-btn" id="dash-export-csv" title="Exportar tabela filtrada em CSV">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            <span>CSV</span>
          </button>
        </div>
      </div>

      <!-- Executive KPI Row -->
      <div class="dash-kpi-grid">
        <div class="dash-kpi">
          <span class="kpi-label">Carga Térmica</span>
          <strong>${(filteredBtu / 1000).toFixed(1).replace(".", ",")}k <small>BTU/h</small></strong>
          <span class="kpi-sub">${fmtInt(filteredBtu / Math.max(1, filteredArea))} BTU/m² · crédito brisa −${(filteredCreditBtu / 1000).toFixed(1).replace(".", ",")}k</span>
        </div>
        <div class="dash-kpi dash-kpi-teal">
          <span class="kpi-label">Geração Solar FV</span>
          <strong>${fmtInt(kpiSolarGen)} <small>kWh/mês</small></strong>
          <span class="kpi-sub">${fmtDec(kpiSolarKwp, 2)} kWp · ${visibleBuildings.reduce((s, b) => s + b.building.solarPanelCount, 0)} placas (550 Wp)</span>
        </div>
        <div class="dash-kpi dash-kpi-warm">
          <span class="kpi-label">Consumo Energia Est.</span>
          <strong>${fmtInt(kpiEnergyUse)} <small>kWh/mês</small></strong>
          <span class="kpi-sub">${kpiSelfPct}% coberto · saldo ${kpiBalance >= 0 ? "+" : ""}${fmtInt(kpiBalance)} kWh</span>
        </div>
        <div class="dash-kpi dash-kpi-blue">
          <span class="kpi-label">Reserva de Água</span>
          <strong>${fmtInt(kpiWaterRes)} <small>L</small></strong>
          <span class="kpi-sub">Autonomia ~${fmtDec(kpiAutonomy)} dias · cisterna 5.000 L</span>
        </div>
        <div class="dash-kpi">
          <span class="kpi-label">Consumo Água Est.</span>
          <strong>${fmtDec(kpiWaterM3)} <small>m³/mês</small></strong>
          <span class="kpi-sub">${fmtInt(kpiWaterDay)} L/dia · ~${fmtDec(kpiWaterM3 * ENGINEERING_CONSTANTS.rainwaterOffsetShare)} m³ pluvial</span>
        </div>
        <div class="dash-kpi">
          <span class="kpi-label">Ambientes Filtrados</span>
          <strong>${visibleRooms.length} <small>de ${data.totals.totalRooms}</small></strong>
          <span class="kpi-sub">${formatArea(filteredArea)} úteis · ${visibleRooms.reduce((s, r) => s + r.windowCount, 0)} janelas</span>
        </div>
      </div>

      <!-- Interactive Charts Grid -->
      <div class="dash-charts-grid">
        <section class="dash-card">
          <div class="dash-card-head">
            <div>
              <h3>Carga Térmica por Imóvel (BTU/h)</h3>
              <p>Clique em uma barra para filtrar o imóvel · passe o mouse para detalhar</p>
            </div>
            <div class="mini-legend">
              <span><i style="background:#cf8422"></i>Sol</span>
              <span><i style="background:#b56345"></i>Paredes</span>
              <span><i style="background:#1f8086"></i>Ar</span>
              <span><i style="background:#4f6d8a"></i>Interno</span>
            </div>
          </div>
          <div class="dash-chart-scroll">
            ${renderThermalStackedChart(visibleBuildings, theme)}
          </div>
          <p class="dash-chart-hint">Deslize para ver o gráfico completo →</p>
        </section>

        <section class="dash-card">
          <div class="dash-card-head">
            <div>
              <h3>Geração Solar × Consumo (kWh/mês)</h3>
              <p>Estimativa com módulos 550 Wp (PR 0,79) em Saquarema, RJ</p>
            </div>
            <div class="mini-legend">
              <span><i style="background:#265c56"></i>Geração FV</span>
              <span><i style="background:#b56345"></i>Consumo</span>
            </div>
          </div>
          <div class="dash-chart-scroll">
            ${renderEnergyChart(visibleBuildings, theme)}
          </div>
          <p class="dash-chart-hint">Deslize para ver o gráfico completo →</p>
        </section>

        <section class="dash-card">
          <div class="dash-card-head">
            <div>
              <h3>Reserva Elevada × Uso Diário de Água</h3>
              <p>Barra superior: caixa coberta (L) · inferior: uso diário (L/dia)</p>
            </div>
            <div class="mini-legend">
              <span><i style="background:#5fa8a5"></i>Reserva</span>
              <span><i style="background:#2b79a8"></i>Uso/dia</span>
            </div>
          </div>
          <div class="dash-chart-scroll">
            ${renderWaterChart(visibleBuildings, theme)}
          </div>
          <p class="dash-chart-hint">Deslize para ver o gráfico completo →</p>
        </section>

        <section class="dash-card">
          <div class="dash-card-head">
            <div>
              <h3>Fontes de Calor (Seleção Atual)</h3>
              <p>Distribuição bruta antes do crédito passivo da brisa marítima</p>
            </div>
          </div>
          <div class="dash-chart-scroll dash-chart-scroll--donut">
            ${renderThermalDonut(
              {
                solarWindowsBtu: filteredSolarBtu,
                wallsRoofBtu: filteredWallsBtu,
                ventilationBtu: filteredVentBtu,
                internalLoadBtu: filteredIntBtu,
                breezeCreditBtu: filteredCreditBtu,
                totalBtu: filteredBtu,
              },
              theme,
            )}
          </div>
        </section>

        <section class="dash-card dash-card-wide">
          <div class="dash-card-head">
            <div>
              <h3>Sazonalidade em Saquarema (12 Meses — Conjunto Completo)</h3>
              <p>Geração solar FV (linha cheia) × consumo elétrico estimado (linha tracejada) em kWh/mês</p>
            </div>
            <div class="mini-legend">
              <span><i style="background:#265c56"></i>Geração FV</span>
              <span><i style="background:#b56345"></i>Consumo Est.</span>
            </div>
          </div>
          <div class="dash-chart-scroll dash-chart-scroll--wide">
            ${renderMonthlyChart(data.monthlySeries, theme)}
          </div>
          <p class="dash-chart-hint">Deslize para ver todos os 12 meses →</p>
        </section>
      </div>

      <!-- Building Properties Cards -->
      <section class="dash-section">
        <div class="dash-section-head">
          <h3>Propriedades por Imóvel</h3>
          <span>Clique em um imóvel para filtrar os cômodos abaixo</span>
        </div>
        <div class="dash-building-grid">
          ${visibleBuildings
            .map(
              (
                b,
              ) => `<article class="dash-bcard${filters.building === b.building.id ? " is-active" : ""}" data-dash-select-building="${b.building.id}">
                <div class="dash-bcard-top">
                  <div>
                    <span class="bcard-dot" style="background:${b.building.accent}"></span>
                    <strong>${esc(b.building.name)}</strong>
                  </div>
                  <span class="pill">${b.building.floors} pav. · ${b.building.parkingSpots} vaga${b.building.parkingSpots === 1 ? "" : "s"}</span>
                </div>
                <div class="dash-bcard-metrics">
                  <div><span>Área construída</span><strong>${formatArea(b.builtAreaM2)}</strong></div>
                  <div><span>Carga térmica</span><strong>${fmtInt(b.thermal.totalBtu)} BTU/h</strong></div>
                  <div><span>Geração solar</span><strong>${fmtInt(b.solarGenKwhMonth)} kWh/mês</strong></div>
                  <div><span>Consumo energia</span><strong>${fmtInt(b.energyUseKwhMonth)} kWh/mês</strong></div>
                  <div><span>Autossuficiência</span><strong>${b.energySelfSufficiencyPct}%</strong></div>
                  <div><span>Economia solar est.</span><strong>R$ ${fmtInt(b.solarSavingsBrl)}/mês</strong></div>
                  <div><span>Reserva elevada</span><strong>${fmtInt(b.waterReserveLiters)} L</strong></div>
                  <div><span>Consumo água</span><strong>${fmtInt(b.waterUseLitersDay)} L/dia (${fmtDec(b.waterUseM3Month)} m³)</strong></div>
                  <div><span>Autonomia caixa</span><strong>${fmtDec(b.waterAutonomyDays)} dias</strong></div>
                  <div><span>Conta água est.</span><strong>R$ ${fmtInt(b.estWaterBillBrl)}/mês</strong></div>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </section>

      <!-- Full Room Table (All 47 Rooms) -->
      <section class="dash-card">
        <div class="dash-card-head">
          <div>
            <h3>Todos os Cômodos (${visibleRooms.length})</h3>
            <p>Clique no cabeçalho para ordenar · clique na linha para abrir o cômodo direto na <strong>Planta</strong></p>
          </div>
        </div>
        <p class="dash-table-hint">Deslize horizontalmente para ver todas as colunas →</p>
        <div class="dash-table-wrap">
          <table class="dash-table">
            <thead>
              <tr>
                <th data-sort="name">Cômodo / Unidade${sortArrow("name")}</th>
                <th>Pav.</th>
                <th>Faces</th>
                <th class="num" data-sort="area">Área${sortArrow("area")}</th>
                <th class="num" data-sort="solar">Sol Jan.${sortArrow("solar")}</th>
                <th class="num" data-sort="btu">BTU/h${sortArrow("btu")}</th>
                <th class="num" data-sort="btuM2">BTU/m²${sortArrow("btuM2")}</th>
                <th class="num" data-sort="ac">A/C Sug.${sortArrow("ac")}</th>
              </tr>
            </thead>
            <tbody>
              ${visibleRooms
                .map(
                  (
                    r,
                  ) => `<tr data-dash-jump-room="${r.room.id}" data-dash-jump-floor="${r.room.floor}">
                    <td>
                      <strong>${esc(r.room.name)}</strong>
                      <small>${esc(r.room.unitLabel)} · ${CATEGORY_LABELS[r.room.category]}</small>
                    </td>
                    <td>${r.room.floor === "terreo" ? "Térreo" : "2º Pav."}</td>
                    <td><span class="face-tag">${r.orientations.length ? r.orientations.join("·") : "Int."}</span></td>
                    <td class="num">${formatArea(r.areaM2)}</td>
                    <td class="num">${fmtInt(r.thermal.solarWindowsBtu)}</td>
                    <td class="num"><strong>${fmtInt(r.thermal.totalBtu)}</strong></td>
                    <td class="num">${fmtInt(r.btuPerM2)}</td>
                    <td class="num">${r.recommendedAcBtu ? `${fmtInt(r.recommendedAcBtu)}` : "—"}</td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Exterior Zones Summary -->
      <section class="dash-card">
        <div class="dash-card-head">
          <div>
            <h3>Áreas Externas & Paisagismo (${MASTER_PLAN.exteriorZones.length})</h3>
            <p>Terreno ${formatArea(data.totals.lotAreaM2)} · cisterna pluvial de 5.000 L para rega e lavagens</p>
          </div>
        </div>
        <p class="dash-table-hint">Deslize horizontalmente para ver todas as colunas →</p>
        <div class="dash-table-wrap">
          <table class="dash-table">
            <thead>
              <tr>
                <th>Zona Externa</th>
                <th class="num">Dimensões</th>
                <th class="num">Área</th>
                <th class="num">Permeável</th>
              </tr>
            </thead>
            <tbody>
              ${MASTER_PLAN.exteriorZones
                .map(
                  (z) => `<tr>
                    <td><strong>${esc(z.name)}</strong><small>${esc(z.description)}</small></td>
                    <td class="num">${formatMeters(z.w)} × ${formatMeters(z.h)}</td>
                    <td class="num">${formatArea(rectArea(z))}</td>
                    <td class="num">${Math.round(z.permeableRatio * 100)}%</td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Methodology & Sources -->
      <footer class="dash-sources">
        <h4>Metodologia & Referências Técnicas (Estudo Preliminar)</h4>
        <ul>
          <li><strong>Solar FV (CRESESB / INPE):</strong> irradiação média anual em Saquarema, RJ de ~5,05 kWh/m²/dia (5,76 verão / 4,26 inverno), módulos de 550 Wp e Performance Ratio 0,79 (~121 kWh/kWp/mês).</li>
          <li><strong>BTU/h (ABNT NBR 16401):</strong> cálculo componentizado usando orientação real (topo = Sul 180°, Leste à esquerda, Oeste à direita, Norte aos fundos), altura/área real de janelas, paredes externas, cobertura termoacústica, infiltração/ar e ocupação/equipamentos.</li>
          <li><strong>Energia (Procel / EPE / Enel RJ):</strong> estimativa com A/C Inverter (IDRS ~5,5), geladeiras, chuveiro elétrico litorâneo, eletros/LED, bomba da piscina e tarifa base de referência R$ 1,06/kWh (sem tributos/bandeiras).</li>
          <li><strong>Água (ABNT NBR 5626 / SNIS / Águas de Juturnaíba):</strong> 130–165 L/pessoa/dia conforme perfil da unidade, autonomia calculada sobre as caixas cobertas (9.000 L) e economia pluvial estimada pela cisterna de 5.000 L.</li>
        </ul>
      </footer>
    </div>
  `;

  // Populate category select cleanly
  const catSelect = container.querySelector<HTMLSelectElement>(
    "#dash-filter-category",
  );
  if (catSelect) {
    const cats: RoomCategory[] = [
      "social",
      "cozinha",
      "intimo",
      "banho",
      "servico",
      "circulacao",
    ];
    catSelect.innerHTML =
      `<option value="all"${filters.category === "all" ? " selected" : ""}>Todas</option>` +
      cats
        .map(
          (c) =>
            `<option value="${c}"${filters.category === c ? " selected" : ""}>${CATEGORY_LABELS[c]}</option>`,
        )
        .join("");
    catSelect.addEventListener("change", () => {
      callbacks.onFilterChange({
        category: catSelect.value as DashboardFilterState["category"],
      });
    });
  }

  // Bind controls
  container
    .querySelectorAll<HTMLButtonElement>("[data-dash-scenario]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = btn.dataset.dashScenario as ClimateScenario | undefined;
        if (s) callbacks.onFilterChange({ scenario: s });
      });
    });

  container
    .querySelector<HTMLSelectElement>("#dash-filter-building")
    ?.addEventListener("change", (e) => {
      const val = (e.target as HTMLSelectElement).value as "all" | BuildingId;
      callbacks.onFilterChange({ building: val });
    });

  container
    .querySelector<HTMLSelectElement>("#dash-filter-floor")
    ?.addEventListener("change", (e) => {
      const val = (e.target as HTMLSelectElement).value as
        "all" | "terreo" | "superior";
      callbacks.onFilterChange({ floor: val });
    });

  const searchInput = container.querySelector<HTMLInputElement>("#dash-search");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      callbacks.onFilterChange({ search: searchInput.value });
    });
  }

  container
    .querySelector("#dash-reset")
    ?.addEventListener("click", callbacks.onResetFilters);

  container
    .querySelector("#dash-export-csv")
    ?.addEventListener("click", callbacks.onExportCsv);

  // Building card & chart click cross-filter
  container
    .querySelectorAll<HTMLElement>("[data-dash-select-building]")
    .forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.dataset.dashSelectBuilding as BuildingId | undefined;
        if (!id) return;
        callbacks.onFilterChange({
          building: filters.building === id ? "all" : id,
        });
      });
    });

  // Sortable table headers
  container.querySelectorAll<HTMLElement>("[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort as DashboardFilterState["sortKey"];
      if (filters.sortKey === key) {
        callbacks.onFilterChange({
          sortDir: filters.sortDir === "asc" ? "desc" : "asc",
        });
      } else {
        callbacks.onFilterChange({
          sortKey: key,
          sortDir: key === "name" ? "asc" : "desc",
        });
      }
    });
  });

  // Jump from table row to Room on floor plan
  container
    .querySelectorAll<HTMLTableRowElement>("[data-dash-jump-room]")
    .forEach((row) => {
      row.addEventListener("click", () => {
        const id = row.dataset.dashJumpRoom;
        const floor = row.dataset.dashJumpFloor as
          "terreo" | "superior" | undefined;
        if (id && floor) callbacks.onJumpToRoom(id, floor);
      });
    });

  // Interactive SVG chart hover tooltips + click filter
  container.querySelectorAll<SVGElement>("[data-chart-tip]").forEach((el) => {
    const tip = el.dataset.chartTip;
    if (!tip) return;
    el.addEventListener("pointerenter", (e) => callbacks.showTip(e, tip));
    el.addEventListener("pointermove", callbacks.moveTip);
    el.addEventListener("pointerleave", callbacks.hideTip);

    const bId = el.dataset.chartBuilding as BuildingId | undefined;
    if (bId) {
      el.addEventListener("click", () => {
        callbacks.onFilterChange({
          building: filters.building === bId ? "all" : bId,
        });
      });
    }
  });
}

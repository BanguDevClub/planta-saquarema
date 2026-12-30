import {
  type DashboardFilterState,
  defaultDashboardState,
  exportRoomsCsv,
  renderDashboardView,
} from "./dashboard.ts";
import { MASTER_PLAN } from "./data/plan.ts";
import { BOTANICAL_PALETTE, TECHNIQUES } from "./data/techniques.ts";
import type {
  BuildingId,
  FloorView,
  LayerState,
  UnitFocus,
} from "./data/types.ts";
import { computePlanAnalytics } from "./engine/analytics.ts";
import {
  computeBuildingSummaries,
  computeUrbanIndices,
  formatArea,
  formatMeters,
  formatPercent,
  getRoomById,
  rectArea,
} from "./engine/geometry.ts";
import {
  getFullViewBox,
  renderMasterPlanSVG,
  SVG_SCALE,
} from "./engine/svg-renderer.ts";

type AppMode = "plan" | "dashboard";
type PanelTab = "inspetor" | "areas" | "tecnicas";
type AreaFilter = "all" | BuildingId;

interface AppState {
  mode: AppMode;
  view: FloorView;
  tab: PanelTab;
  areaFilter: AreaFilter;
  focus: UnitFocus;
  selectedRoomId: string | null;
  selectedZoneId: string | null;
  theme: "light" | "dark";
  layers: LayerState;
  zoom: number;
  tx: number;
  ty: number;
  dashFilters: DashboardFilterState;
}

const savedTheme = (() => {
  try {
    return localStorage.getItem("planta-saquarema-theme") === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
})();

const state: AppState = {
  mode: "plan",
  view: "terreo",
  tab: "inspetor",
  areaFilter: "all",
  focus: "all",
  selectedRoomId: null,
  selectedZoneId: null,
  theme: savedTheme,
  layers: {
    furniture: true,
    dimensions: true,
    landscaping: true,
    labels: true,
    bioclimatic: true,
    grid: false,
    zones: false,
  },
  zoom: 1,
  tx: 0,
  ty: 0,
  dashFilters: defaultDashboardState(),
};

const indices = computeUrbanIndices(MASTER_PLAN);
const buildingSummaries = computeBuildingSummaries(MASTER_PLAN);
const anualAnalytics = computePlanAnalytics(MASTER_PLAN, "anual");
const fullVb = getFullViewBox(MASTER_PLAN);

// DOM references
const planWorkspace = document.getElementById("plan-workspace") as HTMLElement;
const planViewSwitcher = document.getElementById(
  "plan-view-switcher",
) as HTMLElement;
const exportMenuWrap = document.getElementById(
  "export-menu-wrap",
) as HTMLElement;
const dashboardScreen = document.getElementById(
  "dashboard-screen",
) as HTMLElement;
const svgHost = document.getElementById("svg-host") as HTMLElement;
const viewport = document.getElementById("canvas-viewport") as HTMLElement;
const panelBody = document.getElementById("panel-body") as HTMLElement;
const inspectorPanel = document.getElementById(
  "inspector-panel",
) as HTMLElement;
const panelBackdrop = document.getElementById("panel-backdrop") as HTMLElement;
const panelToggleBtn = document.getElementById(
  "btn-panel-toggle",
) as HTMLElement;
const sheetHandle = document.getElementById("sheet-handle") as HTMLElement;
const exportToggleBtn = document.getElementById(
  "btn-export-toggle",
) as HTMLButtonElement;
const exportDropdown = document.getElementById(
  "export-dropdown",
) as HTMLElement;
const legendBtn = document.getElementById("btn-legend") as HTMLButtonElement;
const legendPopover = document.getElementById("legend-popover") as HTMLElement;
const legendCloseBtn = document.getElementById(
  "btn-legend-close",
) as HTMLButtonElement;
const hoverTooltip = document.getElementById("hover-tooltip") as HTMLElement;
const zoomReadout = document.getElementById("zoom-readout") as HTMLElement;
const scaleLine = document.getElementById("scale-line") as HTMLElement;
const scaleLabel = document.getElementById("scale-label") as HTMLElement;
const iconSun = document.getElementById("icon-sun") as HTMLElement;
const iconMoon = document.getElementById("icon-moon") as HTMLElement;

const escapeHtml = (s: string): string =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function applyTheme(): void {
  document.documentElement.setAttribute("data-theme", state.theme);
  iconSun.style.display = state.theme === "light" ? "block" : "none";
  iconMoon.style.display = state.theme === "dark" ? "block" : "none";
  try {
    localStorage.setItem("planta-saquarema-theme", state.theme);
  } catch {
    // ignore storage errors
  }
}

function updateTransform(): void {
  svgHost.style.transform = `translate(${state.tx.toFixed(1)}px, ${state.ty.toFixed(1)}px) scale(${state.zoom.toFixed(4)})`;
  zoomReadout.textContent = `${Math.round(state.zoom * 100)}%`;

  // Update dynamic graphic scale bar
  const rect = viewport.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    const svgFitScale = Math.min(rect.width / fullVb.w, rect.height / fullVb.h);
    const pxPerMeter = svgFitScale * SVG_SCALE * state.zoom;
    const candidates = [0.5, 1, 2, 5, 10];
    let chosen = 2;
    for (const c of candidates) {
      const px = c * pxPerMeter;
      if (px >= 42 && px <= 120) {
        chosen = c;
        break;
      }
      if (px < 42) chosen = 5;
    }
    const barPx = Math.max(36, Math.min(130, chosen * pxPerMeter));
    scaleLine.style.width = `${barPx.toFixed(0)}px`;
    scaleLabel.textContent = `${chosen.toString().replace(".", ",")} m`;
  }
}

function resetZoom(): void {
  state.zoom = 1;
  state.tx = 0;
  state.ty = 0;
  state.focus = "all";
  syncFocusButtons();
  updateTransform();
}

function zoomToMetersRect(x: number, y: number, w: number, h: number): void {
  const rect = viewport.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const baseScale = Math.min(rect.width / fullVb.w, rect.height / fullVb.h);
  const offsetX = (rect.width - fullVb.w * baseScale) / 2;
  const offsetY = (rect.height - fullVb.h * baseScale) / 2;

  const targetX = (x * SVG_SCALE - fullVb.x) * baseScale + offsetX;
  const targetY = (y * SVG_SCALE - fullVb.y) * baseScale + offsetY;
  const targetW = w * SVG_SCALE * baseScale;
  const targetH = h * SVG_SCALE * baseScale;

  const pad = 0.78;
  const nextZoom = Math.max(
    0.85,
    Math.min(
      4.2,
      Math.min((rect.width * pad) / targetW, (rect.height * pad) / targetH),
    ),
  );
  const cx = targetX + targetW / 2;
  const cy = targetY + targetH / 2;

  state.zoom = nextZoom;
  state.tx = rect.width / 2 - cx * nextZoom;
  state.ty = rect.height / 2 - cy * nextZoom;
  updateTransform();
}

function focusUnit(focus: UnitFocus): void {
  state.focus = focus;
  syncFocusButtons();
  if (focus === "all") {
    resetZoom();
    return;
  }
  if (focus === "paisagismo") {
    zoomToMetersRect(0.2, 12.6, 14.6, 6.8);
    return;
  }
  const b = MASTER_PLAN.buildings.find((item) => item.id === focus);
  if (!b) return;
  const extraTop = b.parkingSpots > 0 ? 4.8 : 0.8;
  const extraBottom =
    b.id === "principal" ? 3.8 : b.id === "secundaria" ? 4.4 : 0.8;
  zoomToMetersRect(
    b.x - 0.6,
    b.y - extraTop,
    b.w + 1.2,
    b.h + extraTop + extraBottom,
  );
}

function syncViewButtons(): void {
  document.querySelectorAll<HTMLButtonElement>(".view-btn").forEach((btn) => {
    const active = btn.dataset.view === state.view;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function syncFocusButtons(): void {
  document.querySelectorAll<HTMLButtonElement>(".focus-chip").forEach((btn) => {
    const active = btn.dataset.focus === state.focus;
    btn.classList.toggle("is-active", active);
    if (active) {
      btn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  });
}

function syncLayerButtons(): void {
  document
    .querySelectorAll<HTMLButtonElement>(".layer-toggle")
    .forEach((btn) => {
      const key = btn.dataset.layer as keyof LayerState | undefined;
      if (!key) return;
      btn.classList.toggle("is-on", state.layers[key]);
    });
}

function syncTabButtons(): void {
  document.querySelectorAll<HTMLButtonElement>(".panel-tab").forEach((btn) => {
    const active = btn.dataset.tab === state.tab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function renderSvg(): void {
  svgHost.innerHTML = renderMasterPlanSVG(MASTER_PLAN, {
    view: state.view,
    layers: state.layers,
    selectedRoomId: state.selectedRoomId,
    selectedZoneId: state.selectedZoneId,
    theme: state.theme,
  });
  bindSvgInteractions();
  updateTransform();
}

function bindSvgInteractions(): void {
  const rooms = svgHost.querySelectorAll<SVGRectElement>(".interactive-room");
  rooms.forEach((el) => {
    const id = el.dataset.roomId;
    if (!id) return;
    const room = getRoomById(MASTER_PLAN, id);
    if (!room) return;

    el.addEventListener("pointerenter", (e) =>
      showTooltip(
        e,
        room.name,
        `${room.unitLabel} · ${formatArea(rectArea(room))} · ${formatMeters(room.w)} × ${formatMeters(room.h)}`,
      ),
    );
    el.addEventListener("pointermove", positionTooltip);
    el.addEventListener("pointerleave", hideTooltip);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      selectRoom(id);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectRoom(id);
      }
    });
  });

  const zones = svgHost.querySelectorAll<SVGGElement>(".exterior-zone");
  zones.forEach((el) => {
    const id = el.dataset.zoneId;
    if (!id) return;
    const zone = MASTER_PLAN.exteriorZones.find((z) => z.id === id);
    if (!zone) return;

    el.addEventListener("pointerenter", (e) =>
      showTooltip(
        e,
        zone.name,
        `Área externa · ${formatArea(rectArea(zone))} · Permeável: ${Math.round(zone.permeableRatio * 100)}%`,
      ),
    );
    el.addEventListener("pointermove", positionTooltip);
    el.addEventListener("pointerleave", hideTooltip);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      selectZone(id);
    });
  });
}

function showTooltip(e: PointerEvent, title: string, meta: string): void {
  hoverTooltip.innerHTML = `<strong>${escapeHtml(title)}</strong><span class="tt-meta">${escapeHtml(meta)}</span>`;
  hoverTooltip.hidden = false;
  positionTooltip(e);
}

function positionTooltip(e: PointerEvent): void {
  if (hoverTooltip.hidden) return;
  const pad = 14;
  const left = Math.min(window.innerWidth - 256, e.clientX + pad);
  const top = Math.max(12, e.clientY - 56);
  hoverTooltip.style.left = `${left}px`;
  hoverTooltip.style.top = `${top}px`;
}

function hideTooltip(): void {
  hoverTooltip.hidden = true;
}

const mobileDrawerMq = window.matchMedia("(max-width: 880px)");

function setPanelOpen(open: boolean): void {
  const isMobile = mobileDrawerMq.matches;
  const shouldOpenSheet = open && isMobile;
  inspectorPanel.classList.toggle("is-open", shouldOpenSheet);
  panelBackdrop.classList.toggle("is-open", shouldOpenSheet);
  panelBackdrop.hidden = !shouldOpenSheet;
  panelToggleBtn.setAttribute("aria-expanded", String(shouldOpenSheet));
  if (!shouldOpenSheet) {
    inspectorPanel.style.transform = "";
    inspectorPanel.classList.remove("is-dragging");
  }
}

function selectRoom(id: string): void {
  if (suppressNextClick) return;
  state.selectedRoomId = id;
  state.selectedZoneId = null;
  state.tab = "inspetor";
  syncTabButtons();
  setPanelOpen(true);
  renderSvg();
  renderPanel();
}

function selectZone(id: string): void {
  if (suppressNextClick) return;
  state.selectedZoneId = id;
  state.selectedRoomId = null;
  state.tab = "inspetor";
  syncTabButtons();
  setPanelOpen(true);
  renderSvg();
  renderPanel();
}

function renderInspectorTab(): string {
  if (state.selectedRoomId) {
    const room = getRoomById(MASTER_PLAN, state.selectedRoomId);
    if (room) {
      const building = MASTER_PLAN.buildings.find(
        (b) => b.id === room.buildingId,
      );
      const roomStats = anualAnalytics.rooms.find((r) => r.room.id === room.id);
      const siblingRooms = MASTER_PLAN.rooms.filter(
        (r) =>
          r.buildingId === room.buildingId &&
          r.floor === room.floor &&
          r.id !== room.id,
      );
      return `
        <button type="button" class="clear-btn" data-action="clear-selection">← Voltar ao resumo geral</button>
        <div class="detail-card">
          <div class="eyebrow">${escapeHtml(room.unitLabel)} · ${room.floor === "terreo" ? "Térreo" : "2º Pavimento"}</div>
          <h2 class="detail-title">${escapeHtml(room.name)}</h2>
          <div class="meta-row">
            <span class="pill">${formatArea(rectArea(room))}</span>
            <span class="pill">${formatMeters(room.w)} × ${formatMeters(room.h)}</span>
            ${building ? `<span class="pill">${building.floors} pav.</span>` : ""}
            ${roomStats ? `<span class="pill">${roomStats.thermal.totalBtu.toLocaleString("pt-BR")} BTU/h</span>` : ""}
          </div>
          ${
            roomStats
              ? `<div class="kpi-grid">
                  <div class="kpi-card">
                    <div class="kpi-label">Carga Térmica</div>
                    <div class="kpi-value">${roomStats.thermal.totalBtu.toLocaleString("pt-BR")}</div>
                    <div class="kpi-sub">${roomStats.btuPerM2} BTU/m² · Sol: ${roomStats.thermal.solarWindowsBtu.toLocaleString("pt-BR")}</div>
                  </div>
                  <div class="kpi-card">
                    <div class="kpi-label">A/C Sugerido</div>
                    <div class="kpi-value">${roomStats.recommendedAcBtu ? `${roomStats.recommendedAcBtu.toLocaleString("pt-BR")}` : "N/A"}</div>
                    <div class="kpi-sub">${roomStats.recommendedAcBtu ? `BTU/h · ~${roomStats.estAcKwhMonth} kWh/mês` : "Ambiente não climatizado"}</div>
                  </div>
                </div>`
              : ""
          }
          <p class="detail-desc">${escapeHtml(room.description)}</p>
          <div class="section-heading">Ventilação & Luz Natural</div>
          <p class="detail-desc">${escapeHtml(room.ventilation)}</p>
          <div class="section-heading">Destaques Arquitetônicos</div>
          <ul class="check-list">
            ${room.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
          ${
            room.furnitureList.length > 0
              ? `<div class="section-heading">Mobiliário & Equipamentos</div>
                 <ul class="check-list">${room.furnitureList.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
              : ""
          }
        </div>
        ${
          siblingRooms.length > 0
            ? `<div class="section-heading">Outros ambientes no mesmo pavimento</div>
               <div class="building-list">
                 ${siblingRooms
                   .map(
                     (
                       sr,
                     ) => `<button type="button" class="building-row" data-select-room="${sr.id}">
                       <div><strong>${escapeHtml(sr.shortLabel ?? sr.name)}</strong><span>${formatMeters(sr.w)} × ${formatMeters(sr.h)}</span></div>
                       <div class="building-area">${formatArea(rectArea(sr))}</div>
                     </button>`,
                   )
                   .join("")}
               </div>`
            : ""
        }
      `;
    }
  }

  if (state.selectedZoneId) {
    const zone = MASTER_PLAN.exteriorZones.find(
      (z) => z.id === state.selectedZoneId,
    );
    if (zone) {
      return `
        <button type="button" class="clear-btn" data-action="clear-selection">← Voltar ao resumo geral</button>
        <div class="detail-card">
          <div class="eyebrow">Área Externa & Paisagismo</div>
          <h2 class="detail-title">${escapeHtml(zone.name)}</h2>
          <div class="meta-row">
            <span class="pill">${formatArea(rectArea(zone))}</span>
            <span class="pill">${formatMeters(zone.w)} × ${formatMeters(zone.h)}</span>
            <span class="pill">Permeável: ${Math.round(zone.permeableRatio * 100)}%</span>
          </div>
          <p class="detail-desc">${escapeHtml(zone.description)}</p>
        </div>
      `;
    }
  }

  return `
    <div class="detail-card">
      <div class="eyebrow">Saquarema · RJ · Estudo Preliminar</div>
      <h2 class="detail-title">Terreno 15 × 25 m otimizado</h2>
      <p class="detail-desc">
        Clique em qualquer cômodo, jardim, garagem ou piscina para inspecionar medidas, ventilação e mobília em escala. O topo da planta aponta para <strong>Sul 180° (frente praia)</strong> com ventos marítimos.
      </p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Terreno</div>
        <div class="kpi-value">${formatArea(indices.lotArea)}</div>
        <div class="kpi-sub">15,00 × 25,00 m</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Taxa Ocupação</div>
        <div class="kpi-value">${formatPercent(indices.occupancyRate)}</div>
        <div class="kpi-sub">${formatArea(indices.footprintArea)} projeção</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Permeabilidade</div>
        <div class="kpi-value">${formatPercent(indices.permeabilityRate)}</div>
        <div class="kpi-sub">${formatArea(indices.permeableArea)} drenante</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Área Construída</div>
        <div class="kpi-value">${formatArea(indices.totalBuiltArea)}</div>
        <div class="kpi-sub">CA: ${indices.floorAreaRatio.toFixed(2).replace(".", ",")} · ${indices.parkingSpots} vagas</div>
      </div>
    </div>

    <div class="section-heading">Edificações do Conjunto (6 Unidades)</div>
    <div class="building-list">
      ${buildingSummaries
        .map(
          (
            b,
          ) => `<button type="button" class="building-row" data-focus-building="${b.id}">
            <div>
              <strong>${escapeHtml(b.name)}</strong>
              <span>${b.floors} pavimentos${b.parkingSpots ? ` · ${b.parkingSpots} vaga${b.parkingSpots > 1 ? "s" : ""}` : " · Acesso alameda"}</span>
            </div>
            <div class="building-area">${formatArea(b.totalBuiltArea)}</div>
          </button>`,
        )
        .join("")}
    </div>

    <div class="detail-card">
      <div class="section-heading" style="margin-top:0">Atalhos rápidos</div>
      <p class="detail-desc">
        Use <strong>1–4</strong> para trocar pavimentos, <strong>D</strong> para Dashboard, <strong>L</strong> para legenda, <strong>arraste</strong> para mover, <strong>scroll</strong> para zoom, <strong>0</strong> para ajustar e <strong>T</strong> para tema.
      </p>
    </div>
  `;
}

function renderAreasTab(): string {
  const filters: Array<{ id: AreaFilter; label: string }> = [
    { id: "all", label: "Todas" },
    { id: "principal", label: "Principal" },
    { id: "secundaria", label: "Secundária" },
    { id: "kitnetA", label: "Kitnet A" },
    { id: "kitnetB", label: "Kitnet B" },
  ];

  const rows = MASTER_PLAN.rooms.filter(
    (r) => state.areaFilter === "all" || r.buildingId === state.areaFilter,
  );
  const totalNet = rows.reduce((sum, r) => sum + rectArea(r), 0);

  return `
    <div class="filter-pills">
      ${filters
        .map(
          (f) =>
            `<button type="button" class="filter-pill${state.areaFilter === f.id ? " is-active" : ""}" data-area-filter="${f.id}">${f.label}</button>`,
        )
        .join("")}
    </div>
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Ambientes listados</div>
        <div class="kpi-value">${rows.length}</div>
        <div class="kpi-sub">Soma de áreas úteis</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Área útil total</div>
        <div class="kpi-value">${formatArea(totalNet)}</div>
        <div class="kpi-sub">Descontando alvenaria</div>
      </div>
    </div>
    <table class="area-table">
      <thead>
        <tr>
          <th>Ambiente</th>
          <th class="num">Dimensões</th>
          <th class="num">Área</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r) => `<tr data-jump-room="${r.id}" data-jump-floor="${r.floor}">
              <td>${escapeHtml(r.name)}<small>${escapeHtml(r.unitLabel)} · ${r.floor === "terreo" ? "Térreo" : "2º Pav."}</small></td>
              <td class="num">${r.w.toFixed(1)}×${r.h.toFixed(1)}</td>
              <td class="num">${rectArea(r).toFixed(2).replace(".", ",")}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderTechniquesTab(): string {
  return `
    <p class="detail-desc">
      Soluções contemporâneas de arquitetura tropical, bioclimatismo costeiro e paisagismo pensadas especificamente para o clima ensolarado e ventoso de Saquarema.
    </p>
    ${TECHNIQUES.map(
      (t) => `<article class="tech-card">
        <span class="tech-tag">${escapeHtml(t.tag)}</span>
        <h3>${escapeHtml(t.title)}</h3>
        <p class="tech-sub">${escapeHtml(t.subtitle)}</p>
        <p>${escapeHtml(t.description)}</p>
      </article>`,
    ).join("")}
    <div class="section-heading">Paleta Botânica Recomendada</div>
    <div class="botanical-grid">
      ${BOTANICAL_PALETTE.map(
        (b) => `<div class="botanical-item">
          <strong>${escapeHtml(b.name)}</strong>
          <span>${escapeHtml(b.role)}</span>
        </div>`,
      ).join("")}
    </div>
  `;
}

function renderPanel(): void {
  if (state.tab === "inspetor") {
    panelBody.innerHTML = renderInspectorTab();
  } else if (state.tab === "areas") {
    panelBody.innerHTML = renderAreasTab();
  } else {
    panelBody.innerHTML = renderTechniquesTab();
  }

  // Bind internal panel events
  panelBody
    .querySelector('[data-action="clear-selection"]')
    ?.addEventListener("click", () => {
      state.selectedRoomId = null;
      state.selectedZoneId = null;
      renderSvg();
      renderPanel();
    });

  panelBody
    .querySelectorAll<HTMLButtonElement>("[data-focus-building]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.focusBuilding as BuildingId | undefined;
        if (id) focusUnit(id);
      });
    });

  panelBody
    .querySelectorAll<HTMLButtonElement>("[data-select-room]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.selectRoom;
        if (id) selectRoom(id);
      });
    });

  panelBody
    .querySelectorAll<HTMLButtonElement>("[data-area-filter]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        state.areaFilter = (btn.dataset.areaFilter as AreaFilter) || "all";
        renderPanel();
      });
    });

  panelBody
    .querySelectorAll<HTMLTableRowElement>("[data-jump-room]")
    .forEach((row) => {
      row.addEventListener("click", () => {
        const id = row.dataset.jumpRoom;
        const floor = row.dataset.jumpFloor as
          "terreo" | "superior" | undefined;
        if (!id || !floor) return;
        state.view = floor;
        syncViewButtons();
        selectRoom(id);
        const room = getRoomById(MASTER_PLAN, id);
        if (room) focusUnit(room.buildingId);
      });
    });
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getExportSvgString(): string {
  return renderMasterPlanSVG(MASTER_PLAN, {
    view: state.view,
    layers: state.layers,
    selectedRoomId: null,
    selectedZoneId: null,
    theme: state.theme,
    standalone: true,
  });
}

function exportAsRaster(format: "png" | "jpg"): void {
  const svgString = getExportSvgString();
  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const width = Math.max(1, Math.round(fullVb.w * scale));
    const height = Math.max(1, Math.round(fullVb.h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      URL.revokeObjectURL(url);
      return;
    }
    ctx.fillStyle = state.theme === "dark" ? "#121614" : "#F7F4EE";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);

    const mime = format === "png" ? "image/png" : "image/jpeg";
    const quality = format === "jpg" ? 0.92 : undefined;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        triggerDownload(blob, `planta-saquarema-${state.view}.${format}`);
      },
      mime,
      quality,
    );
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

function handleExport(format: "svg" | "png" | "jpg" | "pdf"): void {
  setExportMenuOpen(false);
  if (format === "svg") {
    const blob = new Blob([getExportSvgString()], {
      type: "image/svg+xml;charset=utf-8",
    });
    triggerDownload(blob, `planta-saquarema-${state.view}.svg`);
    return;
  }
  if (format === "pdf") {
    window.print();
    return;
  }
  exportAsRaster(format);
}

function setExportMenuOpen(open: boolean): void {
  exportDropdown.hidden = !open;
  exportToggleBtn.setAttribute("aria-expanded", String(open));
}

function setLegendOpen(open: boolean): void {
  legendPopover.hidden = !open;
  legendBtn.setAttribute("aria-expanded", String(open));
}

// ============ EVENT BINDINGS ============
document.querySelectorAll<HTMLButtonElement>(".view-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const view = btn.dataset.view as FloorView | undefined;
    if (!view) return;
    state.view = view;
    state.selectedRoomId = null;
    syncViewButtons();
    renderSvg();
    renderPanel();
  });
});

document.querySelectorAll<HTMLButtonElement>(".focus-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const focus = btn.dataset.focus as UnitFocus | undefined;
    if (focus) focusUnit(focus);
  });
});

document.querySelectorAll<HTMLButtonElement>(".layer-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.layer as keyof LayerState | undefined;
    if (!key) return;
    state.layers[key] = !state.layers[key];
    syncLayerButtons();
    renderSvg();
  });
});

document.querySelectorAll<HTMLButtonElement>(".panel-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab as PanelTab | undefined;
    if (!tab) return;
    state.tab = tab;
    syncTabButtons();
    renderPanel();
  });
});

function setMode(next: AppMode): void {
  state.mode = next;
  const isDash = next === "dashboard";
  planWorkspace.hidden = isDash;
  planViewSwitcher.hidden = isDash;
  exportMenuWrap.hidden = isDash;
  dashboardScreen.hidden = !isDash;
  setExportMenuOpen(false);
  setLegendOpen(false);
  hideTooltip();

  document.querySelectorAll<HTMLButtonElement>(".mode-btn").forEach((btn) => {
    const active = btn.dataset.mode === next;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  if (isDash) {
    renderDashboard();
  } else {
    updateTransform();
  }
}

function renderDashboard(): void {
  renderDashboardView(dashboardScreen, state.dashFilters, state.theme, {
    onFilterChange: (patch) => {
      const keepSearchFocus =
        "search" in patch &&
        Object.keys(patch).length === 1 &&
        document.activeElement?.id === "dash-search";
      const selStart = keepSearchFocus
        ? (document.activeElement as HTMLInputElement).selectionStart
        : null;
      state.dashFilters = { ...state.dashFilters, ...patch };
      renderDashboard();
      if (keepSearchFocus) {
        const input =
          dashboardScreen.querySelector<HTMLInputElement>("#dash-search");
        if (input) {
          input.focus();
          if (selStart !== null) input.setSelectionRange(selStart, selStart);
        }
      }
    },
    onResetFilters: () => {
      state.dashFilters = {
        ...defaultDashboardState(),
        scenario: state.dashFilters.scenario,
      };
      renderDashboard();
    },
    onJumpToRoom: (roomId, floor) => {
      setMode("plan");
      state.view = floor;
      syncViewButtons();
      selectRoom(roomId);
      const room = getRoomById(MASTER_PLAN, roomId);
      if (room) focusUnit(room.buildingId);
    },
    onExportCsv: () => exportRoomsCsv(state.dashFilters),
    showTip: (e, text) => {
      hoverTooltip.innerHTML = `<span class="tt-meta">${escapeHtml(text)}</span>`;
      hoverTooltip.hidden = false;
      positionTooltip(e);
    },
    moveTip: positionTooltip,
    hideTip: hideTooltip,
  });
}

document.querySelectorAll<HTMLButtonElement>(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode as AppMode | undefined;
    if (mode) setMode(mode);
  });
});

document.getElementById("btn-theme")?.addEventListener("click", () => {
  state.theme = state.theme === "light" ? "dark" : "light";
  applyTheme();
  renderSvg();
  if (state.mode === "dashboard") renderDashboard();
});

exportToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setExportMenuOpen(Boolean(exportDropdown.hidden));
});

exportDropdown
  .querySelectorAll<HTMLButtonElement>("[data-export]")
  .forEach((btn) => {
    btn.addEventListener("click", () => {
      const fmt = btn.dataset.export as
        "svg" | "png" | "jpg" | "pdf" | undefined;
      if (fmt) handleExport(fmt);
    });
  });

document.addEventListener("click", (e) => {
  const target = e.target as Node | null;
  if (
    !exportDropdown.hidden &&
    target &&
    !exportDropdown.contains(target) &&
    !exportToggleBtn.contains(target)
  ) {
    setExportMenuOpen(false);
  }
});

legendBtn.addEventListener("click", () => {
  setLegendOpen(Boolean(legendPopover.hidden));
});
legendCloseBtn.addEventListener("click", () => {
  setLegendOpen(false);
});

document.getElementById("btn-panel-toggle")?.addEventListener("click", () => {
  setPanelOpen(!inspectorPanel.classList.contains("is-open"));
});
document.getElementById("btn-panel-close")?.addEventListener("click", () => {
  setPanelOpen(false);
});
panelBackdrop.addEventListener("click", () => {
  setPanelOpen(false);
});

// Swipe-down gesture to close bottom sheet on touch devices
let sheetStartY = 0;
let sheetDeltaY = 0;
let sheetDragging = false;

sheetHandle.addEventListener("pointerdown", (e) => {
  if (!inspectorPanel.classList.contains("is-open")) return;
  sheetDragging = true;
  sheetStartY = e.clientY;
  sheetDeltaY = 0;
  sheetHandle.setPointerCapture(e.pointerId);
  inspectorPanel.classList.add("is-dragging");
});

sheetHandle.addEventListener("pointermove", (e) => {
  if (!sheetDragging) return;
  sheetDeltaY = Math.max(0, e.clientY - sheetStartY);
  inspectorPanel.style.transform = `translateY(${sheetDeltaY}px)`;
});

const endSheetDrag = (): void => {
  if (!sheetDragging) return;
  sheetDragging = false;
  inspectorPanel.classList.remove("is-dragging");
  if (sheetDeltaY > 90) {
    setPanelOpen(false);
  } else {
    inspectorPanel.style.transform = "";
  }
};

sheetHandle.addEventListener("pointerup", endSheetDrag);
sheetHandle.addEventListener("pointercancel", endSheetDrag);

const zoomBy = (factor: number, cx?: number, cy?: number): void => {
  const rect = viewport.getBoundingClientRect();
  const originX = cx ?? rect.width / 2;
  const originY = cy ?? rect.height / 2;
  const prevZoom = state.zoom;
  const nextZoom = Math.max(0.6, Math.min(4.5, prevZoom * factor));
  const ratio = nextZoom / prevZoom;
  state.tx = originX - (originX - state.tx) * ratio;
  state.ty = originY - (originY - state.ty) * ratio;
  state.zoom = nextZoom;
  updateTransform();
};

document
  .getElementById("btn-zoom-in")
  ?.addEventListener("click", () => zoomBy(1.25));
document
  .getElementById("btn-zoom-out")
  ?.addEventListener("click", () => zoomBy(0.8));
document.getElementById("btn-zoom-fit")?.addEventListener("click", resetZoom);

// Wheel zoom
viewport.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
  },
  { passive: false },
);

// Pan drag + 2-finger pinch-to-zoom (touch + mouse)
const activePointers = new Map<number, { x: number; y: number }>();
let dragging = false;
let suppressNextClick = false;
let dragStartX = 0;
let dragStartY = 0;
let startTx = 0;
let startTy = 0;
let lastPinchDist = 0;
let lastTapTime = 0;

const getPinchMetrics = (): { dist: number; cx: number; cy: number } | null => {
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return null;
  const a = pts[0]!;
  const b = pts[1]!;
  const rect = viewport.getBoundingClientRect();
  return {
    dist: Math.hypot(b.x - a.x, b.y - a.y),
    cx: (a.x + b.x) / 2 - rect.left,
    cy: (a.y + b.y) / 2 - rect.top,
  };
};

viewport.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    dragging = true;
    suppressNextClick = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    startTx = state.tx;
    startTy = state.ty;
    viewport.classList.add("is-dragging");
  } else if (activePointers.size === 2) {
    dragging = false;
    suppressNextClick = true;
    const pinch = getPinchMetrics();
    lastPinchDist = pinch?.dist ?? 0;
  }
});

window.addEventListener("pointermove", (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size >= 2) {
    const pinch = getPinchMetrics();
    if (pinch && lastPinchDist > 8 && pinch.dist > 8) {
      const factor = pinch.dist / lastPinchDist;
      zoomBy(factor, pinch.cx, pinch.cy);
      lastPinchDist = pinch.dist;
    }
    return;
  }

  if (!dragging) return;
  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;
  if (Math.hypot(dx, dy) > 6) {
    suppressNextClick = true;
  }
  state.tx = startTx + dx;
  state.ty = startTy + dy;
  updateTransform();
});

const handlePointerEnd = (e: PointerEvent): void => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.delete(e.pointerId);

  if (activePointers.size === 1) {
    const [remaining] = activePointers.values();
    if (remaining) {
      dragging = true;
      dragStartX = remaining.x;
      dragStartY = remaining.y;
      startTx = state.tx;
      startTy = state.ty;
    }
    lastPinchDist = 0;
    return;
  }

  if (activePointers.size === 0) {
    dragging = false;
    lastPinchDist = 0;
    viewport.classList.remove("is-dragging");
    // Double-tap zoom toggle for touch screens
    if (e.pointerType === "touch" && !suppressNextClick) {
      const now = Date.now();
      if (now - lastTapTime < 280) {
        const rect = viewport.getBoundingClientRect();
        if (state.zoom > 1.25) {
          resetZoom();
        } else {
          zoomBy(2, e.clientX - rect.left, e.clientY - rect.top);
        }
        lastTapTime = 0;
        return;
      }
      lastTapTime = now;
    }
    // Reset click guard right after click event tick
    setTimeout(() => {
      suppressNextClick = false;
    }, 30);
  }
};

window.addEventListener("pointerup", handlePointerEnd);
window.addEventListener("pointercancel", handlePointerEnd);

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
    const map: Record<string, FloorView> = {
      "1": "implantacao",
      "2": "terreo",
      "3": "superior",
      "4": "cobertura",
    };
    state.view = map[e.key]!;
    state.selectedRoomId = null;
    syncViewButtons();
    renderSvg();
    renderPanel();
  } else if (e.key === "+" || e.key === "=") {
    zoomBy(1.2);
  } else if (e.key === "-") {
    zoomBy(0.84);
  } else if (e.key === "0" || e.key.toLowerCase() === "f") {
    resetZoom();
  } else if (e.key.toLowerCase() === "t") {
    state.theme = state.theme === "light" ? "dark" : "light";
    applyTheme();
    renderSvg();
    if (state.mode === "dashboard") renderDashboard();
  } else if (e.key.toLowerCase() === "d") {
    setMode(state.mode === "dashboard" ? "plan" : "dashboard");
  } else if (e.key.toLowerCase() === "l") {
    if (state.mode === "plan") setLegendOpen(Boolean(legendPopover.hidden));
  } else if (e.key === "Escape") {
    state.selectedRoomId = null;
    state.selectedZoneId = null;
    setPanelOpen(false);
    setExportMenuOpen(false);
    setLegendOpen(false);
    renderSvg();
    renderPanel();
  }
});

window.addEventListener("resize", () => {
  if (!mobileDrawerMq.matches) {
    setPanelOpen(false);
  }
  updateTransform();
});
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(updateTransform).observe(viewport);
}

// Boot
applyTheme();
syncViewButtons();
syncFocusButtons();
syncLayerButtons();
syncTabButtons();
renderSvg();
renderPanel();

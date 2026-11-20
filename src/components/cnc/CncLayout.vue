<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import {
  Terminal,
  BookOpen,
  Wrench,
  GraduationCap,
  Layers,
  Calculator,
  FolderOpen,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-vue-next";
import { useViewStore } from "@/stores/view";
import { useIsMobile } from "@/hooks/useMobile";
import ControlBar from "./ControlBar.vue";
import ProgramPanel from "./ProgramPanel.vue";
import ProgramManager from "./ProgramManager.vue";
import ToolManager from "./ToolManager.vue";
import MaterialPanel from "./MaterialPanel.vue";
import FeedsCalculator from "./FeedsCalculator.vue";
import CodeReference from "./CodeReference.vue";
import GuidePanel from "./GuidePanel.vue";
import SceneOverlay from "./SceneOverlay.vue";
import CncScene from "./CncScene.vue";

const view = useViewStore();
const isMobile = useIsMobile();
const activeTab = ref("program");
const controlsExpanded = ref(false);

const layoutKey = computed(() =>
  isMobile.value ? "cnc-main-vertical" : "cnc-main-horizontal",
);

/** viewport share 0..1 */
const viewportRatio = ref(0.55);

function loadRatio() {
  try {
    const raw = localStorage.getItem(layoutKey.value);
    if (!raw) {
      viewportRatio.value = isMobile.value ? 0.42 : 0.55;
      return;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "number" && parsed > 0.2 && parsed < 0.85) {
      viewportRatio.value = parsed;
      return;
    }
    if (Array.isArray(parsed) && parsed.length >= 1) {
      const a = parsed[0];
      if (typeof a === "number" && a > 0 && a < 1) {
        viewportRatio.value = a;
        return;
      }
      if (typeof a === "string" && a.endsWith("%")) {
        const n = parseFloat(a);
        if (n > 20 && n < 85) {
          viewportRatio.value = n / 100;
          return;
        }
      }
    }
  } catch {
    /* ignore */
  }
  viewportRatio.value = isMobile.value ? 0.42 : 0.55;
}

loadRatio();
watch(isMobile, () => {
  loadRatio();
  if (!isMobile.value) controlsExpanded.value = false;
});

function persistRatio() {
  try {
    localStorage.setItem(layoutKey.value, JSON.stringify(viewportRatio.value));
  } catch {
    /* ignore */
  }
}

const splitRoot = ref<HTMLElement | null>(null);
const dragging = ref(false);

function onPointerDown(e: PointerEvent) {
  dragging.value = true;
  (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  e.preventDefault();
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value || !splitRoot.value) return;
  const rect = splitRoot.value.getBoundingClientRect();
  let ratio: number;
  if (isMobile.value) {
    // 只按视口区域量高度（不含底部控制/侧栏），用整个 split 近似即可
    ratio = (e.clientY - rect.top) / rect.height;
  } else {
    ratio = (e.clientX - rect.left) / rect.width;
  }
  const min = isMobile.value ? 0.22 : 0.4;
  const max = isMobile.value ? 0.62 : 0.8;
  viewportRatio.value = Math.min(max, Math.max(min, ratio));
}

function onPointerUp() {
  if (!dragging.value) return;
  dragging.value = false;
  persistRatio();
}

onMounted(() => {
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
});
onUnmounted(() => {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
});

const viewportStyle = computed(() =>
  isMobile.value
    ? { height: `${viewportRatio.value * 100}%`, width: "100%", flexShrink: "0" }
    : { width: `${viewportRatio.value * 100}%`, height: "100%" },
);

const sidebarStyle = computed(() =>
  isMobile.value
    ? { flex: "1 1 0", width: "100%", minHeight: "0" }
    : { width: `${(1 - viewportRatio.value) * 100}%`, height: "100%" },
);

function toggleControls() {
  controlsExpanded.value = !controlsExpanded.value;
}
</script>

<template>
  <div class="cnc-layout" :class="{ mobile: isMobile }">
    <div v-if="!isMobile" class="control-rail desktop">
      <ControlBar />
    </div>

    <div
      ref="splitRoot"
      class="split-root"
      :class="isMobile ? 'vertical' : 'horizontal'"
    >
      <div class="viewport-pane" :style="viewportStyle">
        <div class="viewport-wrap">
          <CncScene :key="view.resetKey" />
          <SceneOverlay />
        </div>
      </div>

      <div
        class="split-handle"
        :class="{ dragging }"
        @pointerdown="onPointerDown"
      />

      <div
        v-if="isMobile"
        class="control-rail mobile"
        :class="{ expanded: controlsExpanded }"
      >
        <div class="control-body">
          <ControlBar compact :expanded="controlsExpanded" />
        </div>
        <button
          type="button"
          class="controls-toggle"
          @click="toggleControls"
        >
          <SlidersHorizontal class="h-3.5 w-3.5" />
          <span>{{ controlsExpanded ? "收起控制台" : "展开控制台" }}</span>
          <ChevronUp v-if="controlsExpanded" class="ml-auto h-3.5 w-3.5" />
          <ChevronDown v-else class="ml-auto h-3.5 w-3.5" />
        </button>
      </div>

      <div class="sidebar-pane" :style="sidebarStyle">
        <el-tabs
          v-model="activeTab"
          class="cnc-tabs"
          :class="{ mobile: isMobile }"
        >
          <el-tab-pane name="program">
            <template #label>
              <span class="tab-label">
                <Terminal class="h-3 w-3 text-cyan-400" />
                <span class="tab-text">程序</span>
              </span>
            </template>
            <ProgramPanel />
          </el-tab-pane>
          <el-tab-pane name="library" lazy>
            <template #label>
              <span class="tab-label">
                <FolderOpen class="h-3 w-3 text-amber-400" />
                <span class="tab-text">程序库</span>
              </span>
            </template>
            <ProgramManager />
          </el-tab-pane>
          <el-tab-pane name="tools" lazy>
            <template #label>
              <span class="tab-label">
                <Wrench class="h-3 w-3 text-purple-400" />
                <span class="tab-text">刀具</span>
              </span>
            </template>
            <ToolManager />
          </el-tab-pane>
          <el-tab-pane name="materials" lazy>
            <template #label>
              <span class="tab-label">
                <Layers class="h-3 w-3 text-emerald-400" />
                <span class="tab-text">材料</span>
              </span>
            </template>
            <MaterialPanel />
          </el-tab-pane>
          <el-tab-pane name="feeds" lazy>
            <template #label>
              <span class="tab-label">
                <Calculator class="h-3 w-3 text-pink-400" />
                <span class="tab-text">进给</span>
              </span>
            </template>
            <FeedsCalculator />
          </el-tab-pane>
          <el-tab-pane name="reference" lazy>
            <template #label>
              <span class="tab-label">
                <BookOpen class="h-3 w-3 text-blue-400" />
                <span class="tab-text">参考</span>
              </span>
            </template>
            <CodeReference />
          </el-tab-pane>
          <el-tab-pane name="guide" lazy>
            <template #label>
              <span class="tab-label">
                <GraduationCap class="h-3 w-3 text-rose-400" />
                <span class="tab-text">指南</span>
              </span>
            </template>
            <GuidePanel />
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cnc-layout {
  display: flex;
  flex-direction: row;
  height: 100%;
  width: 100%;
  min-height: 0;
  overflow: hidden;
}
.cnc-layout.mobile {
  flex-direction: column;
}
.control-rail.desktop {
  width: 16rem;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(to bottom, #15181d, #0d0f13);
  scrollbar-width: thin;
}
.control-rail.mobile {
  flex-shrink: 0;
  width: 100%;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(to bottom, #15181d, #0d0f13);
  max-height: none;
  overflow: hidden;
}
.control-rail.mobile.expanded {
  max-height: min(48vh, 380px);
  display: flex;
  flex-direction: column;
}
.control-rail.mobile.expanded .control-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.controls-toggle {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(0, 0, 0, 0.25);
  color: #94a3b8;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  touch-action: manipulation;
}
.controls-toggle:active {
  background: rgba(255, 255, 255, 0.04);
}
.split-root {
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  display: flex;
}
.split-root.horizontal {
  flex-direction: row;
}
.split-root.vertical {
  flex-direction: column;
}
.viewport-pane,
.sidebar-pane {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.viewport-wrap {
  position: relative;
  height: 100%;
  width: 100%;
  background: #0b0d10;
  isolation: isolate;
  touch-action: none;
}
.viewport-wrap :deep(canvas) {
  width: 100% !important;
  height: 100% !important;
  display: block;
}
.split-handle {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.05);
  z-index: 5;
  touch-action: none;
}
.split-root.horizontal > .split-handle {
  width: 6px;
  cursor: col-resize;
}
.split-root.vertical > .split-handle {
  height: 8px;
  cursor: row-resize;
}
.split-handle:hover,
.split-handle.dragging {
  background: rgba(34, 211, 238, 0.4);
}
.sidebar-pane {
  display: flex;
  flex-direction: column;
  background: #0b0d10;
}
.cnc-tabs {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  --el-tabs-header-height: auto;
}
.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}
.cnc-tabs :deep(.el-tabs__header) {
  margin: 0;
  background: #0d0f13;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding: 6px 8px;
}
.cnc-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}
.cnc-tabs :deep(.el-tabs__item) {
  height: auto;
  padding: 0 10px;
  color: #cbd5e1;
  border-radius: 6px;
}
.cnc-tabs :deep(.el-tabs__item.is-active) {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}
.cnc-tabs :deep(.el-tabs__active-bar) {
  display: none;
}
.cnc-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.cnc-tabs :deep(.el-tab-pane) {
  height: 100%;
  overflow: hidden;
}
.cnc-tabs.mobile :deep(.el-tabs__header) {
  padding: 4px 4px 4px 6px;
}
.cnc-tabs.mobile :deep(.el-tabs__nav-scroll) {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.cnc-tabs.mobile :deep(.el-tabs__nav-scroll::-webkit-scrollbar) {
  display: none;
}
.cnc-tabs.mobile :deep(.el-tabs__item) {
  padding: 6px 8px;
  min-height: 36px;
}
.cnc-tabs.mobile .tab-label {
  flex-direction: column;
  gap: 2px;
  font-size: 9px;
}
.cnc-tabs.mobile .tab-text {
  line-height: 1;
}
</style>

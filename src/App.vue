<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { Cpu, GitBranch, BookOpen, Terminal, GraduationCap, Wrench } from "lucide-vue-next";
import { useSimStore } from "@/stores/sim";
import { CNC_EXAMPLES } from "@/lib/cnc/examples";
import CncLayout from "@/components/cnc/CncLayout.vue";
import CncScene from "@/components/cnc/CncScene.vue";
import { getMachineById } from "@/lib/cnc/machines";
import { getMaterialById } from "@/lib/cnc/materials";

const sim = useSimStore();
const ready = ref(false);
const productPage = ref(location.hash === "#/product");
const selectedProductId = ref("");
const hasProduct = computed(() => {
  const count = sim.parseResult?.moves.length ?? 0;
  return sim.machineMode === "run" && count > 0 && !sim.playing &&
    sim.currentMoveIndex === count - 1 && sim.currentT >= 1;
});
const selectedProduct = computed(() =>
  sim.productHistory.find((record) => record.id === selectedProductId.value) ??
  (hasProduct.value ? undefined : sim.productHistory[0]),
);
const productInfo = computed(() => selectedProduct.value ?? (hasProduct.value ? sim : null));
const completionDate = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "medium",
});

function updatePage() {
  productPage.value = location.hash === "#/product";
  if (productPage.value) {
    sim.pause();
    selectedProductId.value = hasProduct.value ? "" : sim.productHistory[0]?.id ?? "";
  }
}

onMounted(() => {
  sim.loadExample(CNC_EXAMPLES[0].id);
  updatePage();
  window.addEventListener("hashchange", updatePage);
  ready.value = true;
});
onUnmounted(() => window.removeEventListener("hashchange", updatePage));
</script>

<template>
  <div class="app-root">
    <header v-if="productPage" class="app-header product-header">
      <a class="product-link" href="#">← 返回模拟器</a>
      <h1>加工成品</h1>
      <span v-if="productInfo">拖动旋转 · 滚轮或双指缩放</span>
    </header>
    <header v-else class="app-header">
      <div class="brand">
        <div class="brand-icon">
          <Cpu :size="18" color="#fff" />
        </div>
        <div class="brand-text">
          <h1>CNC 模拟器 </h1>
          <span class="sub">三轴铣削 · G-code · 实时加工</span>
        </div>
      </div>

      <div class="badges hide-sm">
        <span class="badge online">
          <span class="dot" />
          在线
        </span>
        <span class="badge">v2.4.0</span>
      </div>

      <div class="meta hide-lg">
        <span><Terminal :size="12" /> Fanuc 风格</span>
        <span><BookOpen :size="12" /> {{ CNC_EXAMPLES.length }} 个示例</span>
        <span><Wrench :size="12" /> 28 把刀具</span>
        <span><GraduationCap :size="12" /> 学习模式</span>
      </div>

      <a v-if="hasProduct" class="product-link" href="#/product">查看成品</a>
      <a v-else class="product-link" href="#/product">加工历史</a>
      <a
        class="src-link"
        href="https://github.com/YQisme/cnc"
        target="_blank"
        rel="noreferrer"
      >
        <GitBranch :size="12" /> 源代码
      </a>
    </header>

    <div class="main">
      <div v-if="!ready" class="boot">
        <div class="spinner" />
        <span>正在启动 CNC 模拟器 …</span>
      </div>
      <div v-else-if="productPage" class="product-workspace">
        <aside class="product-details" aria-label="加工历史与详情">
          <label for="product-history">加工历史</label>
          <select v-if="productInfo" id="product-history" v-model="selectedProductId">
            <option v-if="hasProduct" value="">当前成品</option>
            <option v-for="record in sim.productHistory" :key="record.id" :value="record.id">
              {{ record.programName }} · {{ completionDate.format(record.completedAt) }}
            </option>
          </select>
          <p v-if="sim.productHistorySaveFailed" role="status">
            浏览器无法保存加工历史。本次新增记录仅在当前页面可用。
          </p>
          <dl v-if="productInfo">
            <dt>程序</dt><dd>{{ productInfo.programName }}</dd>
            <template v-if="selectedProduct">
              <dt>完成时间</dt><dd>{{ completionDate.format(selectedProduct.completedAt) }}</dd>
            </template>
            <dt>机床</dt><dd>{{ getMachineById(productInfo.machineId).name }}</dd>
            <dt>材料</dt><dd>{{ getMaterialById(productInfo.materialId).name }}</dd>
            <dt>毛坯尺寸</dt>
            <dd>{{ productInfo.workpiece.width }} × {{ productInfo.workpiece.depth }} × {{ productInfo.workpiece.height }} mm</dd>
            <dt>工件原点</dt><dd>{{ productInfo.originDatum === "front_left" ? "前左" : "中心" }}</dd>
            <dt>模拟耗时</dt><dd>{{ productInfo.elapsedTimeSec.toFixed(1) }} 秒</dd>
          </dl>
        </aside>
        <div class="product-viewport">
          <CncScene v-if="productInfo" :key="selectedProduct?.id ?? 'current'" :record="selectedProduct" product-only />
          <div v-else class="boot">暂无加工记录。请返回模拟器并运行一次加工。</div>
        </div>
      </div>
      <CncLayout v-else />
    </div>

    <footer v-if="!productPage" class="app-footer">
      <span>
        CNC 模拟器  — 拖动 3D 视图环视 ·
        <kbd>Space</kbd> 播放 ·
        <kbd>← →</kbd> 单步
      </span>
      <span class="hide-sm">基于 Vue 3 · TresJS · Element Plus · 自定义 G-code 解释器</span>
    </footer>
  </div>
</template>

<style scoped>
.product-link {
  flex-shrink: 0;
  color: #a5f3fc;
  border: 1px solid #207685;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12px;
  text-decoration: none;
}
.product-link:hover {
  background: #16363e;
}
.product-header {
  flex-wrap: wrap;
}
.product-header h1 {
  margin: 0;
  font-size: 16px;
}
.product-header span {
  margin-left: auto;
  color: #94a3b8;
  font-size: 12px;
}
.product-workspace {
  display: flex;
  flex: 1;
  min-height: 0;
}
.product-details {
  box-sizing: border-box;
  width: clamp(240px, 25vw, 320px);
  flex-shrink: 0;
  overflow: auto;
  padding: 16px;
  border-right: 1px solid #303944;
  background: #15181d;
  font-size: 13px;
}
.product-details select {
  width: 100%;
  margin-top: 8px;
  padding: 7px;
  border: 1px solid #465465;
  border-radius: 6px;
  color: inherit;
  background: #0d0f13;
}
.product-details dt {
  margin-top: 12px;
  color: #94a3b8;
}
.product-details dd {
  margin: 3px 0 0;
  overflow-wrap: anywhere;
}
.product-viewport {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
@media (max-width: 640px) {
  .product-workspace { flex-direction: column; }
  .product-details {
    width: 100%;
    max-height: 34dvh;
    border-right: 0;
    border-bottom: 1px solid #303944;
  }
}
.app-root {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #0b0d10;
  color: #f1f5f9;
  padding-top: env(safe-area-inset-top, 0);
  padding-bottom: env(safe-area-inset-bottom, 0);
}

.app-header {
  z-index: 20;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(90deg, #15181d, #0d0f13);
  padding: 10px 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon {
  display: flex;
  height: 32px;
  width: 32px;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  background: linear-gradient(135deg, #06b6d4, #f97316);
  box-shadow: 0 0 14px rgba(34, 211, 238, 0.4);
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-text h1 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
}

.brand-text .pro {
  color: #22d3ee;
}

.brand-text .sub {
  font-size: 10px;
  color: #64748b;
}

.badges {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: 12px;
}

.badge {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  padding: 2px 8px;
  font-size: 10px;
  color: #94a3b8;
}

.badge.online {
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(16, 185, 129, 0.1);
  color: #6ee7b7;
}

.dot {
  width: 6px;
  height: 6px;
  margin-right: 4px;
  border-radius: 50%;
  background: #34d399;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

.meta {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 10px;
  color: #64748b;
}

.meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.src-link {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  padding: 4px 10px;
  font-size: 10px;
  color: #94a3b8;
  text-decoration: none;
}

.src-link:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
}

.main {
  min-height: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 0; /* flex-1 fill trick */
}

.boot {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #64748b;
  font-size: 12px;
  font-family: ui-monospace, monospace;
}

.spinner {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid rgba(34, 211, 238, 0.3);
  border-top-color: #22d3ee;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.app-footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: #0d0f13;
  padding: 4px 16px;
  font-size: 10px;
  color: #475569;
}

.app-footer kbd {
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  padding: 0 4px;
  color: #94a3b8;
}

@media (max-width: 768px) {
  .hide-sm {
    display: none !important;
  }

  .app-header {
    gap: 8px;
    padding: 8px 10px;
  }

  .brand-icon {
    height: 28px;
    width: 28px;
  }

  .brand-text h1 {
    font-size: 13px;
  }

  .brand-text .sub {
    display: none;
  }

  .src-link {
    margin-left: auto;
    padding: 6px 8px;
  }

  .app-footer {
    display: none;
  }
}

@media (max-width: 1024px) {
  .hide-lg {
    display: none !important;
  }
  .src-link {
    margin-left: auto;
  }
}

@media (min-width: 1025px) {
  .src-link {
    margin-left: 8px;
  }
}
</style>

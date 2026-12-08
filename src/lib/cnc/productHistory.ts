import type { InjectionKey } from "vue";
import type { useSimStore } from "@/stores/sim";
import type { MachineType } from "./machines";
import type { OriginDatum, Workpiece } from "./types";

export interface ProductRecord {
  id: string;
  completedAt: number;
  programName: string;
  source: string;
  machineId: MachineType;
  materialId: string;
  workpiece: Workpiece;
  originDatum: OriginDatum;
  elapsedTimeSec: number;
}

export const productSceneState: InjectionKey<ReturnType<typeof useSimStore>["$state"]> =
  Symbol("productSceneState");

const storageKey = "cnc-product-history-v1";

export function loadProductHistory(): ProductRecord[] {
  try {
    const records = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

export function saveProductHistory(records: ProductRecord[]) {
  localStorage.setItem(storageKey, JSON.stringify(records));
}

import type { Sensitivity } from "../types";

export const SENSITIVITY_LABEL: Record<Sensitivity, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export function formatDateTime(iso: string) {
  return iso.replace("T", " ").slice(0, 19);
}

export function formatValue(v: unknown) {
  if (v === undefined || v === null) return "未设置";
  if (Array.isArray(v)) return v.length === 0 ? "[]" : v.join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  if (typeof v === "boolean") return v ? "是" : "否";
  return String(v);
}

export function dateOnlyLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

export function daysAgoDate(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return dateOnlyLocal(d);
}

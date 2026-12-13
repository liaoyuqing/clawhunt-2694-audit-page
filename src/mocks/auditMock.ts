import type {
  AuditLog,
  AuditLogDetail,
  AuditStats,
  ExportRequest,
  FilterState,
  IntegrityResult,
  Scenario,
} from "../types";
import { actors, buildIntegrity, buildLogDetail, buildLogs, initialExports } from "./fixtures";

const params = new URLSearchParams(window.location.search);
const scenario = (params.get("state") || "default") as Scenario;
const integrityScenario = params.get("integrity") || "pass";

const logs = buildLogs();
const detailCache = new Map<string, AuditLogDetail>();
const exportsStore: ExportRequest[] = initialExports();
let listAttempts = 0;

const stats: AuditStats = {
  listCalls: 0,
  detailCalls: 0,
  exportPosts: 0,
  exportListCalls: 0,
  integrityCalls: 0,
  actorSearchCalls: 0,
  lastQuery: null,
};

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function inRange(log: AuditLog, from: string, to: string) {
  const day = log.occurredAt.slice(0, 10);
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function filterLogs(filter: FilterState) {
  return logs.filter((log) => {
    if (!inRange(log, filter.from, filter.to)) return false;
    if (filter.actorId && log.actor.id !== filter.actorId) return false;
    if (filter.actionTypes.length > 0 && filter.actionTypes.indexOf(log.actionType) < 0) return false;
    if (filter.target.trim().length > 0) {
      const kw = filter.target.trim().toLowerCase();
      const hay = log.target.type + ":" + log.target.id;
      if (hay.toLowerCase().indexOf(kw) < 0) return false;
    }
    if (filter.sensitivity !== "all" && log.sensitivity !== filter.sensitivity) return false;
    return true;
  });
}

export const mockAuditApi = {
  async session() {
    await sleep(20);
    const viewer = params.get("role") === "viewer";
    return { role: viewer ? "viewer" : "auditor", name: viewer ? "访客账号" : "林一舟" };
  },

  async searchActors(keyword: string) {
    stats.actorSearchCalls += 1;
    await sleep(120);
    const kw = keyword.trim();
    if (kw.length < 2) return [];
    return actors.filter((a) => a.name.indexOf(kw) >= 0 || a.dept.indexOf(kw) >= 0);
  },

  async listLogs(filter: FilterState, page: number, pageSize = 10) {
    stats.listCalls += 1;
    stats.lastQuery = JSON.parse(JSON.stringify(filter)) as FilterState;
    if (scenario === "loading") {
      await sleep(20000);
    } else {
      await sleep(180);
    }
    listAttempts += 1;
    if (scenario === "error" && listAttempts === 1) {
      throw new ApiError(500, "审计查询服务暂时不可用，请稍后重试。");
    }
    if (scenario === "empty") {
      return { rows: [] as AuditLog[], total: 0, page };
    }
    const matched = filterLogs(filter);
    const start = (page - 1) * pageSize;
    return { rows: matched.slice(start, start + pageSize), total: matched.length, page };
  },

  async getLog(id: string) {
    stats.detailCalls += 1;
    await sleep(150);
    const cached = detailCache.get(id);
    if (cached) return cached;
    const log = logs.find((l) => l.id === id);
    if (!log) throw new ApiError(404, "审计记录不存在");
    const detail = buildLogDetail(log);
    detailCache.set(id, detail);
    return detail;
  },

  async listExports() {
    stats.exportListCalls += 1;
    await sleep(100);
    return exportsStore.slice();
  },

  async requestExport(input: { scope: string; reason: string; estimate: number }) {
    stats.exportPosts += 1;
    await sleep(220);
    const reason = input.reason.trim();
    if (reason.length < 8) throw new ApiError(422, "导出理由至少 8 个字，便于审批人判断用途。");
    const duplicated = exportsStore.some((e) => e.status === "pending" && e.scope === input.scope);
    if (duplicated) throw new ApiError(409, "该时间范围已有一条待审批的导出申请，请等待审批或调整范围。");
    const row: ExportRequest = {
      id: "ex-" + (2320 + stats.exportPosts),
      applicant: "林一舟",
      scope: input.scope,
      reason,
      status: "pending",
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    exportsStore.unshift(row);
    return row;
  },

  async integrity() {
    stats.integrityCalls += 1;
    await sleep(100);
    return buildIntegrity(integrityScenario === "anomaly" ? "anomaly" : "pass") as IntegrityResult;
  },

  stats() {
    return JSON.parse(JSON.stringify(stats)) as AuditStats;
  },
};

export type MockAuditApi = typeof mockAuditApi;

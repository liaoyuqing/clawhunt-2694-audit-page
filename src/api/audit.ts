import type { Actor, AuditLog, AuditLogDetail, ExportRequest, FilterState, IntegrityResult } from "../types";
import { mockAuditApi } from "../mocks/auditMock";

export interface AuditApi {
  searchActors(keyword: string): Promise<Actor[]>;
  listLogs(filter: FilterState, page: number, pageSize?: number): Promise<{ rows: AuditLog[]; total: number; page: number }>;
  getLog(id: string): Promise<AuditLogDetail>;
  listExports(): Promise<ExportRequest[]>;
  requestExport(input: { scope: string; reason: string; estimate: number }): Promise<ExportRequest>;
  integrity(): Promise<IntegrityResult>;
}

// Integration seam: the page only talks to this interface.
// Replace mockAuditApi with an HTTP implementation of the same shape to wire the real backend.
// Endpoints used by the mock: GET /api/audit/logs, GET /api/audit/logs/:id, GET /api/iam/users?kw=,
// GET /api/audit/exports, POST /api/audit/exports, GET /api/audit/integrity.
export const auditApi: AuditApi = mockAuditApi;

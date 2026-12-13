export type Sensitivity = "low" | "medium" | "high";
export type SensitivityFilter = Sensitivity | "all";

export type AuditActionType =
  | "iam.role.grant"
  | "iam.role.revoke"
  | "iam.user.disable"
  | "space.member.add"
  | "export.request"
  | "config.update";

export interface Actor {
  id: string;
  name: string;
  dept: string;
}

export interface AuditTarget {
  type: "user" | "space" | "role" | "export" | "config";
  id: string;
  label: string;
}

export interface AuditLog {
  id: string;
  occurredAt: string;
  actor: Actor;
  actionType: AuditActionType;
  actionLabel: string;
  target: AuditTarget;
  summary: string;
  sensitivity: Sensitivity;
}

export interface AuditLogDetail {
  id: string;
  requestId: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

export interface FilterState {
  from: string;
  to: string;
  actorId: string;
  actionTypes: AuditActionType[];
  target: string;
  sensitivity: SensitivityFilter;
}

export interface ExportRequest {
  id: string;
  applicant: string;
  scope: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedAt: string | null;
}

export interface IntegrityResult {
  checkedAt: string;
  conclusion: "pass" | "anomaly";
  coveredFrom: string;
  coveredTo: string;
  checkedCount: number;
  algorithm: string;
}

export type Scenario = "default" | "empty" | "loading" | "error";

export interface AuditStats {
  listCalls: number;
  detailCalls: number;
  exportPosts: number;
  exportListCalls: number;
  integrityCalls: number;
  actorSearchCalls: number;
  lastQuery: FilterState | null;
}
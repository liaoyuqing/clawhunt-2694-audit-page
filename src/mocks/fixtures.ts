import type { Actor, AuditActionType, AuditLog, AuditLogDetail, ExportRequest, IntegrityResult } from "../types";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function isoShanghai(d: Date) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000);
  return (
    t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate()) +
    "T" + pad(t.getUTCHours()) + ":" + pad(t.getUTCMinutes()) + ":" + pad(t.getUTCSeconds()) + "+08:00"
  );
}

export function dateOnly(d: Date) {
  return isoShanghai(d).slice(0, 10);
}

function daysAgo(offset: number, hour: number, minute: number) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export const actors: Actor[] = [
  { id: "u-01", name: "林一舟", dept: "合规审计" },
  { id: "u-02", name: "周岚", dept: "平台运营" },
  { id: "u-03", name: "陈斯远", dept: "系统管理" },
  { id: "u-04", name: "何知微", dept: "数据管理" },
  { id: "u-05", name: "顾南乔", dept: "空间运营" },
];

export const actionLabels: Record<AuditActionType, string> = {
  "iam.role.grant": "授予角色",
  "iam.role.revoke": "收回角色",
  "iam.user.disable": "停用账号",
  "space.member.add": "添加空间成员",
  "export.request": "发起导出申请",
  "config.update": "修改平台配置",
};

export const actionOptions = (Object.keys(actionLabels) as AuditActionType[]).map((value) => ({
  value,
  label: actionLabels[value] + "（" + value + "）",
}));

interface Seed {
  id: string;
  day: number;
  hour: number;
  minute: number;
  actorId: string;
  action: AuditActionType;
  targetType: "user" | "space" | "role" | "export" | "config";
  targetId: string;
  targetLabel: string;
  summary: string;
  sensitivity: "low" | "medium" | "high";
}

const seeds: Seed[] = [
  { id: "lg-1024", day: 0, hour: 10, minute: 12, actorId: "u-01", action: "iam.role.grant", targetType: "user", targetId: "u-1042", targetLabel: "会员账号 1042", summary: "为会员账号 1042 追加「组织管理员」角色", sensitivity: "high" },
  { id: "lg-1023", day: 0, hour: 9, minute: 40, actorId: "u-02", action: "export.request", targetType: "export", targetId: "ex-2211", targetLabel: "导出申请 ex-2211", summary: "提交近 30 天会员变更导出申请", sensitivity: "medium" },
  { id: "lg-1022", day: 0, hour: 9, minute: 5, actorId: "u-03", action: "config.update", targetType: "config", targetId: "retention_days", targetLabel: "配置 retention_days", summary: "审计日志留存期由 180 天调整为 365 天", sensitivity: "high" },
  { id: "lg-1021", day: 1, hour: 17, minute: 22, actorId: "u-01", action: "iam.user.disable", targetType: "user", targetId: "u-1042", targetLabel: "会员账号 1042", summary: "停用会员账号 1042 并保留席位 30 天", sensitivity: "high" },
  { id: "lg-1020", day: 1, hour: 16, minute: 48, actorId: "u-04", action: "space.member.add", targetType: "space", targetId: "sp-07", targetLabel: "空间 sp-07", summary: "向联合办公空间 07 添加 3 名成员", sensitivity: "low" },
  { id: "lg-1019", day: 1, hour: 14, minute: 3, actorId: "u-02", action: "iam.role.revoke", targetType: "role", targetId: "org-admin", targetLabel: "角色 org-admin", summary: "收回账号 1107 的组织管理员角色", sensitivity: "medium" },
  { id: "lg-1018", day: 2, hour: 11, minute: 36, actorId: "u-05", action: "config.update", targetType: "config", targetId: "export_quota_per_day", targetLabel: "配置 export_quota_per_day", summary: "导出审批额度由 5 次/日调整为 3 次/日", sensitivity: "high" },
  { id: "lg-1017", day: 2, hour: 10, minute: 2, actorId: "u-03", action: "space.member.add", targetType: "space", targetId: "sp-12", targetLabel: "空间 sp-12", summary: "添加外部协作成员并标记只读", sensitivity: "low" },
  { id: "lg-1016", day: 2, hour: 9, minute: 18, actorId: "u-01", action: "export.request", targetType: "export", targetId: "ex-2208", targetLabel: "导出申请 ex-2208", summary: "提交敏感级为高的审计记录导出申请", sensitivity: "high" },
  { id: "lg-1015", day: 3, hour: 18, minute: 55, actorId: "u-04", action: "iam.role.grant", targetType: "user", targetId: "u-1188", targetLabel: "会员账号 1188", summary: "为会员账号 1188 授予「空间运营」角色", sensitivity: "medium" },
  { id: "lg-1014", day: 3, hour: 15, minute: 7, actorId: "u-02", action: "iam.user.disable", targetType: "user", targetId: "u-0913", targetLabel: "会员账号 0913", summary: "停用离职成员账号 0913", sensitivity: "medium" },
  { id: "lg-1013", day: 3, hour: 11, minute: 44, actorId: "u-05", action: "config.update", targetType: "config", targetId: "seat_limit", targetLabel: "配置 seat_limit", summary: "席位上限由 120 调整为 150", sensitivity: "medium" },
  { id: "lg-1012", day: 4, hour: 16, minute: 29, actorId: "u-03", action: "iam.role.revoke", targetType: "role", targetId: "data-auditor", targetLabel: "角色 data-auditor", summary: "收回数据审计角色并要求重新审批", sensitivity: "high" },
  { id: "lg-1011", day: 4, hour: 13, minute: 12, actorId: "u-04", action: "space.member.add", targetType: "space", targetId: "sp-03", targetLabel: "空间 sp-03", summary: "向空间 03 添加 1 名访客成员", sensitivity: "low" },
  { id: "lg-1010", day: 4, hour: 9, minute: 58, actorId: "u-01", action: "export.request", targetType: "export", targetId: "ex-2199", targetLabel: "导出申请 ex-2199", summary: "导出 7 天运营摘要供季度复核", sensitivity: "medium" },
  { id: "lg-1009", day: 5, hour: 17, minute: 41, actorId: "u-02", action: "config.update", targetType: "config", targetId: "watermark_enabled", targetLabel: "配置 watermark_enabled", summary: "开启导出文件水印并绑定申请人", sensitivity: "low" },
  { id: "lg-1008", day: 5, hour: 14, minute: 26, actorId: "u-05", action: "iam.role.grant", targetType: "user", targetId: "u-1204", targetLabel: "会员账号 1204", summary: "授予「招商顾问」只读角色", sensitivity: "medium" },
  { id: "lg-1007", day: 5, hour: 10, minute: 15, actorId: "u-03", action: "iam.user.disable", targetType: "user", targetId: "u-0831", targetLabel: "会员账号 0831", summary: "停用重复注册账号 0831", sensitivity: "low" },
  { id: "lg-1006", day: 6, hour: 16, minute: 9, actorId: "u-04", action: "space.member.add", targetType: "space", targetId: "sp-09", targetLabel: "空间 sp-09", summary: "批量添加 12 名会员到空间 09", sensitivity: "low" },
  { id: "lg-1005", day: 6, hour: 12, minute: 33, actorId: "u-01", action: "iam.role.revoke", targetType: "role", targetId: "org-admin", targetLabel: "角色 org-admin", summary: "收回账号 0967 的临时管理员角色", sensitivity: "high" },
  { id: "lg-1004", day: 6, hour: 9, minute: 47, actorId: "u-02", action: "export.request", targetType: "export", targetId: "ex-2187", targetLabel: "导出申请 ex-2187", summary: "提交 30 天完整审计导出申请", sensitivity: "medium" },
  { id: "lg-1003", day: 7, hour: 15, minute: 20, actorId: "u-05", action: "config.update", targetType: "config", targetId: "retention_days", targetLabel: "配置 retention_days", summary: "留存期由 90 天调整为 180 天", sensitivity: "medium" },
];

const actorById = new Map(actors.map((a) => [a.id, a]));

export function buildLogs(): AuditLog[] {
  return seeds.map((s) => {
    const actor = actorById.get(s.actorId) as Actor;
    return {
      id: s.id,
      occurredAt: isoShanghai(daysAgo(s.day, s.hour, s.minute)),
      actor,
      actionType: s.action,
      actionLabel: actionLabels[s.action],
      target: { type: s.targetType, id: s.targetId, label: s.targetLabel },
      summary: s.summary,
      sensitivity: s.sensitivity,
    };
  });
}

const configKeys: Record<string, string | number> = {
  seat_limit: 150,
  storage_gb: 512,
  retention_days: 365,
  export_quota_per_day: 3,
  audit_page_size: 20,
  session_timeout_min: 30,
  mfa_required: 1,
  invite_expire_hours: 72,
  watermark_enabled: 1,
  watermark_text: "内部资料",
  export_approval_levels: 2,
  export_max_rows: 50000,
  log_archive_bucket: "archive-audit-cn",
  log_archive_days: 365,
  alert_on_high_export: 1,
  alert_channel: "compliance-mail",
  data_residency: "cn-east",
  soft_delete_days: 30,
  audit_chain_enabled: 1,
  audit_chain_algo: "SHA-256",
  login_attempt_limit: 5,
  ip_allowlist_enabled: 0,
  notify_on_role_change: 1,
  weekly_report_enabled: 1,
};

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function configBefore(keys: string[]) {
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = configKeys[k] ?? 0;
  return out;
}

export function buildLogDetail(log: AuditLog): AuditLogDetail {
  const base: AuditLogDetail = {
    id: log.id,
    requestId: "req-" + log.id.slice(3) + "-a41f",
    before: {},
    after: {},
  };
  const stamp = isoShanghai(new Date());
  switch (log.actionType) {
    case "iam.role.grant":
      base.before = { roles: ["member"], status: "active", space_ids: ["sp-03"], seat_limit: 120 };
      base.after = { roles: ["member", "org-admin"], status: "active", space_ids: ["sp-03", "sp-11"], seat_limit: 150 };
      break;
    case "iam.role.revoke":
      base.before = { roles: ["member", "org-admin"], effective_from: "2026-11-02", approval_ticket: "ap-7781" };
      base.after = { roles: ["member"], effective_from: "2026-12-01", approval_ticket: "ap-7781" };
      break;
    case "iam.user.disable":
      base.before = { status: "active", disabled_at: null, seat_release_days: 0, login_allowed: true };
      base.after = { status: "disabled", disabled_at: stamp, seat_release_days: 30, login_allowed: false };
      break;
    case "space.member.add":
      base.before = { member_count: 18, members: ["p-201", "p-202"], visibility: "internal" };
      base.after = { member_count: 21, members: ["p-201", "p-202", "p-233", "p-234", "p-235"], visibility: "internal" };
      break;
    case "export.request":
      base.before = { status: "none", last_export_at: null, export_scope: "all" };
      base.after = { status: "pending", last_export_at: stamp, export_scope: "30d" };
      break;
    case "config.update": {
      const keys = Object.keys(configKeys);
      const before = configBefore(keys);
      const after = clone(before);
      if (log.target.id === "retention_days") {
        after.retention_days = 365;
        after.log_archive_days = 365;
      } else if (log.target.id === "export_quota_per_day") {
        after.export_quota_per_day = 3;
        after.export_approval_levels = 2;
      } else if (log.target.id === "seat_limit") {
        after.seat_limit = 150;
      } else if (log.target.id === "watermark_enabled") {
        after.watermark_enabled = 1;
      }
      base.before = before;
      base.after = after;
      break;
    }
    default:
      break;
  }
  return base;
}

export function initialExports(): ExportRequest[] {
  const now = new Date();
  const from = daysAgo(7, 0, 0);
  const scope7 = dateOnly(from) + " 至 " + dateOnly(now);
  return [
    {
      id: "ex-2310",
      applicant: "何知微",
      scope: scope7,
      reason: "季度合规抽查，需要核对高敏操作的完整明细。",
      status: "pending",
      createdAt: isoShanghai(daysAgo(0, 9, 40)),
      decidedAt: null,
    },
    {
      id: "ex-2298",
      applicant: "林一舟",
      scope: dateOnly(daysAgo(30, 0, 0)) + " 至 " + dateOnly(daysAgo(8, 0, 0)),
      reason: "投诉核查，定位角色变更链路。",
      status: "approved",
      createdAt: isoShanghai(daysAgo(2, 10, 5)),
      decidedAt: isoShanghai(daysAgo(2, 11, 30)),
    },
    {
      id: "ex-2271",
      applicant: "周岚",
      scope: dateOnly(daysAgo(60, 0, 0)) + " 至 " + dateOnly(daysAgo(31, 0, 0)),
      reason: "月度运营复盘。",
      status: "rejected",
      createdAt: isoShanghai(daysAgo(5, 14, 12)),
      decidedAt: isoShanghai(daysAgo(5, 15, 2)),
    },
  ];
}

export function buildIntegrity(conclusion: "pass" | "anomaly"): IntegrityResult {
  const now = new Date();
  return {
    checkedAt: isoShanghai(new Date(now.getTime() - 42 * 60 * 1000)),
    conclusion,
    coveredFrom: isoShanghai(new Date(now.getTime() - 24 * 3600 * 1000)),
    coveredTo: isoShanghai(now),
    checkedCount: 128640,
    algorithm: "SHA-256 链式摘要，按小时分段复核 24 段",
  };
}

export const EXPORT_STATUS_LABEL: Record<ExportRequest["status"], string> = {
  pending: "待审批",
  approved: "已通过",
  rejected: "已驳回",
};
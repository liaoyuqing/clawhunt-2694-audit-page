import { Table, Tag } from "tdesign-react";
import type { ExportRequest } from "../../../types";
import { EXPORT_STATUS_LABEL } from "../../../mocks/fixtures";
import { formatDateTime } from "../../../utils/format";

const STATUS_THEME: Record<ExportRequest["status"], "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

const columns = [
  { colKey: "applicant", title: "申请人", width: 120 },
  { colKey: "scope", title: "范围", width: 260, cell: ({ row }: { row: ExportRequest }) => <span className="mono">{row.scope}</span> },
  { colKey: "reason", title: "理由", ellipsis: true },
  {
    colKey: "status",
    title: "状态",
    width: 110,
    cell: ({ row }: { row: ExportRequest }) => (
      <Tag theme={STATUS_THEME[row.status]} variant="light">{EXPORT_STATUS_LABEL[row.status]}</Tag>
    ),
  },
  {
    colKey: "decidedAt",
    title: "审批时间",
    width: 180,
    cell: ({ row }: { row: ExportRequest }) => (
      <span className="mono">{row.decidedAt ? formatDateTime(row.decidedAt) : "—"}</span>
    ),
  },
];

export function ExportApprovalList(props: { rows: ExportRequest[]; refreshedAt: string }) {
  const pending = props.rows.filter((r) => r.status === "pending").length;
  return (
    <section className="approval-card" data-testid="approval-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">导出审批</h2>
          <p className="section-sub">每 5 秒自动刷新，待审批 {pending} 条</p>
        </div>
        <span className="refresh-stamp" data-testid="approval-refreshed-at">最近刷新 {props.refreshedAt}</span>
      </div>
      <div data-testid="approval-table">
        <Table data={props.rows} rowKey="id" columns={columns as never} hover />
      </div>
    </section>
  );
}

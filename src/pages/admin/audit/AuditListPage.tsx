import { useEffect, useRef, useState } from "react";
import { Button, Pagination, Table, Tag } from "tdesign-react";
import { DownloadIcon } from "tdesign-icons-react";
import { auditApi } from "../../../api/audit";
import type {
  AuditLog,
  AuditLogDetail,
  ExportRequest,
  FilterState,
  IntegrityResult,
  Sensitivity,
} from "../../../types";
import { formatDateTime, SENSITIVITY_LABEL } from "../../../utils/format";
import { AuditDiffPanel } from "./AuditDiffPanel";
import { AuditFilterBar, defaultFilter } from "./AuditFilterBar";
import { AuditIntegrityCard } from "./AuditIntegrityCard";
import { ExportApprovalList } from "./ExportApprovalList";
import { ExportRequestDrawer } from "./ExportRequestDrawer";
import { TableEmptyState, TableErrorState, TableSkeleton } from "./TableStates";

const PAGE_SIZE = 10;

const SENS_THEME: Record<Sensitivity, "danger" | "warning" | "default"> = {
  high: "danger",
  medium: "warning",
  low: "default",
};

type Phase = "loading" | "ready" | "empty" | "error";

function syncUrl(filter: FilterState) {
  const url = new URL(window.location.href);
  const set = (key: string, value: string) => {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  };
  set("from", filter.from);
  set("to", filter.to);
  set("actor", filter.actorId);
  set("actions", filter.actionTypes.join(","));
  set("target", filter.target);
  set("sensitivity", filter.sensitivity === "all" ? "" : filter.sensitivity);
  window.history.replaceState(null, "", url.toString());
}

const columns = [
  {
    colKey: "occurredAt",
    title: "时间",
    width: 176,
    cell: ({ row }: { row: AuditLog }) => <span className="mono">{formatDateTime(row.occurredAt)}</span>,
  },
  {
    colKey: "actor",
    title: "操作人",
    width: 170,
    cell: ({ row }: { row: AuditLog }) => (
      <div className="actor-cell">
        <span className="actor-name">{row.actor.name}</span>
        <span className="actor-dept">{row.actor.dept}</span>
      </div>
    ),
  },
  {
    colKey: "actionLabel",
    title: "操作",
    width: 190,
    cell: ({ row }: { row: AuditLog }) => (
      <div className="action-cell">
        <span>{row.actionLabel}</span>
        <code className="action-code">{row.actionType}</code>
      </div>
    ),
  },
  {
    colKey: "target",
    title: "对象",
    width: 200,
    cell: ({ row }: { row: AuditLog }) => (
      <div className="target-cell">
        <code>{row.target.type}:{row.target.id}</code>
        <span className="target-label">{row.target.label}</span>
      </div>
    ),
  },
  { colKey: "summary", title: "摘要", ellipsis: true },
  {
    colKey: "sensitivity",
    title: "敏感级",
    width: 104,
    cell: ({ row }: { row: AuditLog }) => (
      <Tag theme={SENS_THEME[row.sensitivity]} variant="light">
        {SENSITIVITY_LABEL[row.sensitivity]}
      </Tag>
    ),
  },
];

export function AuditListPage() {
  const [applied, setApplied] = useState<FilterState>(defaultFilter);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorText, setErrorText] = useState("");
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
  const [detailMap, setDetailMap] = useState<Record<string, AuditLogDetail>>({});
  const [detailLoading, setDetailLoading] = useState<Record<string, boolean>>({});
  const detailCache = useRef<Map<string, AuditLogDetail>>(new Map());
  const [exports, setExports] = useState<ExportRequest[]>([]);
  const [refreshedAt, setRefreshedAt] = useState("--:--:--");
  const [integrity, setIntegrity] = useState<IntegrityResult | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  async function load(filter: FilterState, nextPage: number) {
    setPhase("loading");
    try {
      const result = await auditApi.listLogs(filter, nextPage, PAGE_SIZE);
      setRows(result.rows);
      setTotal(result.total);
      setPhase(result.total === 0 ? "empty" : "ready");
    } catch (e) {
      setErrorText(e instanceof Error ? e.message : "请求失败，请稍后重试。");
      setPhase("error");
    }
  }

  useEffect(() => {
    void load(applied, page);
  }, [applied, page]);

  useEffect(() => {
    let alive = true;
    auditApi.integrity().then((value) => {
      if (alive) setIntegrity(value);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    const pull = async () => {
      try {
        const list = await auditApi.listExports();
        if (!alive) return;
        setExports(list);
        setRefreshedAt(new Date().toLocaleTimeString("zh-CN", { hour12: false }));
      } catch {
        // polling failure is non-blocking; next tick retries
      }
    };
    void pull();
    const timer = window.setInterval(pull, 5000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  function applyFilters(next: FilterState) {
    setApplied(next);
    setPage(1);
    setExpandedKeys([]);
    syncUrl(next);
  }

  async function ensureDetail(id: string) {
    const cached = detailCache.current.get(id);
    if (cached) {
      setDetailMap((m) => ({ ...m, [id]: cached }));
      return;
    }
    setDetailLoading((m) => ({ ...m, [id]: true }));
    try {
      const detail = await auditApi.getLog(id);
      detailCache.current.set(id, detail);
      setDetailMap((m) => ({ ...m, [id]: detail }));
    } finally {
      setDetailLoading((m) => ({ ...m, [id]: false }));
    }
  }

  function handleExpandChange(keys: Array<string | number>, options: { expandedRowData: AuditLog[]; currentRowData: AuditLog }) {
    const next = keys.map(String);
    setExpandedKeys(next);
    if (next.indexOf(String(options.currentRowData.id)) >= 0) {
      void ensureDetail(options.currentRowData.id);
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">审计日志</h1>
          <p className="page-sub">
            记录会员数据与权限变更，支持按时间、操作人、操作类型、对象与敏感级定位；点击任意行展开变更摘要，导出需走审批。
          </p>
        </div>
        <Button theme="primary" icon={<DownloadIcon />} data-testid="export-open" onClick={() => setExportOpen(true)}>
          导出申请
        </Button>
      </div>

      <AuditIntegrityCard integrity={integrity} />

      <AuditFilterBar value={applied} onApply={applyFilters} />

      <section className="table-card" aria-label="审计结果">
        <div className="table-card-head">
          <h2 className="section-title">查询结果</h2>
          {phase === "ready" ? <span className="result-count" data-testid="result-count">共 {total} 条</span> : null}
          <span className="result-hint">按时间倒序 · 点击任意行展开变更摘要</span>
        </div>

        {phase === "loading" ? <TableSkeleton /> : null}
        {phase === "error" ? <TableErrorState message={errorText} onRetry={() => void load(applied, page)} /> : null}
        {phase === "empty" ? <TableEmptyState /> : null}
        {phase === "ready" ? (
          <>
            <div data-testid="audit-table">
              <Table
                data={rows}
                rowKey="id"
                columns={columns as never}
                expandedRowKeys={expandedKeys}
                expandedRow={(params) => (
                  <AuditDiffPanel detail={detailMap[params.row.id]} loading={Boolean(detailLoading[params.row.id])} />
                )}
                onExpandChange={handleExpandChange}
                expandOnRowClick
                hover
                size="medium"
              />
            </div>
            <div className="table-foot">
              <Pagination
                total={total}
                current={page}
                pageSize={PAGE_SIZE}
                showJumper={false}
                onChange={(next) => setPage(Number(next))}
              />
            </div>
          </>
        ) : null}
      </section>

      <ExportApprovalList rows={exports} refreshedAt={refreshedAt} />

      <ExportRequestDrawer
        visible={exportOpen}
        filter={applied}
        estimate={total}
        onClose={() => setExportOpen(false)}
        onSubmitted={(row) => setExports((prev) => [row, ...prev])}
      />
    </main>
  );
}
